import type { MeatLensModelMetadata } from "./meat-lens-pipeline";

const CACHE_NAME = "meatlens-trained-model-v1";
const MODEL_KEY = "/__meatlens_training_model__/active/model.onnx";
const METADATA_KEY = "/__meatlens_training_model__/active/metadata.json";
const INFO_KEY = "/__meatlens_training_model__/active/info.json";
const USER_SELECTION_PREFIX = "meatlens-offline-training-model-selected:";

export interface InstalledTrainingModelInfo {
  runId: string;
  modelFamily: string;
  modelVersion: string;
  releaseId?: string;
  installedAt: string;
}

export interface InstalledTrainingModel {
  modelBytes: ArrayBuffer;
  metadata: MeatLensModelMetadata;
  info: InstalledTrainingModelInfo;
}

function cacheRequest(path: string): Request {
  return new Request(new URL(path, window.location.origin));
}

async function openModelCache(): Promise<Cache> {
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("This browser does not support offline model storage.");
  }
  return window.caches.open(CACHE_NAME);
}

export async function installOfflineTrainingModel(
  modelBytes: ArrayBuffer,
  metadata: MeatLensModelMetadata,
  info: Omit<InstalledTrainingModelInfo, "installedAt">,
): Promise<InstalledTrainingModelInfo> {
  if (modelBytes.byteLength === 0) throw new Error("The model artifact is empty.");
  if (!metadata || typeof metadata !== "object" || !Array.isArray(metadata.label_order)) {
    throw new Error("The model preprocessing metadata is invalid.");
  }

  const installedInfo: InstalledTrainingModelInfo = {
    ...info,
    installedAt: new Date().toISOString(),
  };
  const cache = await openModelCache();
  await cache.put(
    cacheRequest(MODEL_KEY),
    new Response(modelBytes, { headers: { "Content-Type": "application/onnx" } }),
  );
  await cache.put(
    cacheRequest(METADATA_KEY),
    new Response(JSON.stringify(metadata), { headers: { "Content-Type": "application/json" } }),
  );
  await cache.put(
    cacheRequest(INFO_KEY),
    new Response(JSON.stringify(installedInfo), { headers: { "Content-Type": "application/json" } }),
  );
  return installedInfo;
}

export async function getInstalledTrainingModelInfo(): Promise<InstalledTrainingModelInfo | null> {
  try {
    const cache = await openModelCache();
    const response = await cache.match(cacheRequest(INFO_KEY));
    if (!response) return null;
    const info = await response.json() as Partial<InstalledTrainingModelInfo>;
    if (
      typeof info.runId !== "string" ||
      typeof info.modelFamily !== "string" ||
      typeof info.modelVersion !== "string" ||
      typeof info.installedAt !== "string"
    ) return null;
    return info as InstalledTrainingModelInfo;
  } catch {
    return null;
  }
}

export async function getInstalledTrainingModel(): Promise<InstalledTrainingModel | null> {
  try {
    const cache = await openModelCache();
    const [modelResponse, metadataResponse, info] = await Promise.all([
      cache.match(cacheRequest(MODEL_KEY)),
      cache.match(cacheRequest(METADATA_KEY)),
      getInstalledTrainingModelInfo(),
    ]);
    if (!modelResponse || !metadataResponse || !info) return null;
    return {
      modelBytes: await modelResponse.arrayBuffer(),
      metadata: await metadataResponse.json() as MeatLensModelMetadata,
      info,
    };
  } catch {
    return null;
  }
}

export async function hasInstalledTrainingModel(): Promise<boolean> {
  try {
    const cache = await openModelCache();
    const [modelResponse, metadataResponse, infoResponse] = await Promise.all([
      cache.match(cacheRequest(MODEL_KEY)),
      cache.match(cacheRequest(METADATA_KEY)),
      cache.match(cacheRequest(INFO_KEY)),
    ]);
    return Boolean(modelResponse && metadataResponse && infoResponse);
  } catch {
    return false;
  }
}

function userSelectionKey(userId: string): string {
  return `${USER_SELECTION_PREFIX}${userId}`;
}

export function isOfflineTrainingModelSelected(userId: string): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(userSelectionKey(userId)) === "true";
}

export function setOfflineTrainingModelSelected(userId: string, selected: boolean): void {
  if (typeof window === "undefined") return;
  if (selected) window.localStorage.setItem(userSelectionKey(userId), "true");
  else window.localStorage.removeItem(userSelectionKey(userId));
  window.dispatchEvent(new CustomEvent("meatlens:offline-model-selection-updated", {
    detail: { userId, selected },
  }));
}
