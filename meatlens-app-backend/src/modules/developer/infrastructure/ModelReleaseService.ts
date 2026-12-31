import { randomUUID } from "node:crypto";
import { developerDashboardService } from "./DeveloperDashboardService";
import { developerDashboardStorageService } from "./DeveloperDashboardStorageService";

export interface ModelReleaseRecord {
  releaseId: string;
  runId: string;
  displayName: string;
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  releasedAt: string;
}

export type ModelReleaseArtifact = "model" | "metadata";

interface StoredModelRelease extends ModelReleaseRecord {
  releasedBy: string;
  modelArtifactPath: string;
  metadataArtifactPath: string;
}

function isSafeReleaseId(value: string): boolean {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

function isSafeRelativePath(value: string): boolean {
  const normalized = value.replace(/\\/g, "/");
  return normalized.trim().length > 0 && !normalized.startsWith("/") && !normalized.includes(":") &&
    !normalized.split("/").some((segment) => segment === ".." || segment.trim().length === 0);
}

function publicRelease(stored: StoredModelRelease): ModelReleaseRecord {
  return {
    releaseId: stored.releaseId,
    runId: stored.runId,
    displayName: stored.displayName,
    modelFamily: stored.modelFamily,
    modelVariant: stored.modelVariant,
    modelVersion: stored.modelVersion,
    releasedAt: stored.releasedAt,
  };
}

class ModelReleaseService {
  async listReleasedModels(): Promise<ModelReleaseRecord[]> {
    const releaseIds = await developerDashboardStorageService.listModelReleaseIds();
    const records: ModelReleaseRecord[] = [];
    for (const releaseId of releaseIds) {
      try {
        records.push(publicRelease(await this.readStoredRelease(releaseId)));
      } catch (error) {
        console.error("Failed to read released model manifest:", error);
      }
    }
    return records.sort((left, right) => Date.parse(right.releasedAt) - Date.parse(left.releasedAt));
  }

  async releaseTrainingRun(runId: string, releasedBy: string): Promise<ModelReleaseRecord> {
    const existing = (await this.listReleasedModels()).find((release) => release.runId === runId);
    if (existing) return existing;

    const run = await developerDashboardService.getTrainingRun(runId);
    const descriptors = run.artifactDescriptors ?? [];
    const model = descriptors.find((artifact) => artifact.path.toLowerCase().endsWith(".onnx"));
    const metadata = descriptors.find((artifact) => {
      const name = artifact.path.toLowerCase().split(/[\\/]/).pop() ?? "";
      return name === "model_metadata.json" || name.endsWith("_metadata.json");
    });
    if (!model || !metadata || !isSafeRelativePath(model.path) || !isSafeRelativePath(metadata.path)) {
      throw new Error("Training run must include an ONNX model and model metadata before it can be released");
    }
    const metadataBytes = await developerDashboardStorageService.downloadBuffer(
      developerDashboardStorageService.buildArtifactPath(run.runId, metadata.path),
    );
    const metadataPayload = JSON.parse(Buffer.from(metadataBytes).toString("utf8")) as Record<string, unknown>;
    const inputSize = metadataPayload.input_size;
    const hasSupportedInputSize = inputSize === 224 || (
      Array.isArray(inputSize) && inputSize.length === 2 && inputSize[0] === 224 && inputSize[1] === 224
    );
    const hasSupportedLabels = Array.isArray(metadataPayload.label_order) &&
      metadataPayload.label_order.length === 3 &&
      metadataPayload.label_order.every((label) =>
        typeof label === "string" && ["fresh", "not fresh", "spoiled"].includes(label.trim().toLowerCase()),
      ) && new Set(metadataPayload.label_order.map((label) => String(label).trim().toLowerCase())).size === 3;
    if (
      typeof metadataPayload.backbone !== "string" ||
      typeof metadataPayload.preprocess_function_name !== "string" ||
      typeof metadataPayload.image_crop_mode !== "string" ||
      !Array.isArray(metadataPayload.label_order) ||
      metadataPayload.preprocess_function_name !== "unit_range" ||
      metadataPayload.image_crop_mode !== "stretch" ||
      !hasSupportedInputSize ||
      !hasSupportedLabels
    ) {
      throw new Error("Only models trained with the supported 224px RGB unit-range preprocessing can be released");
    }

    const stored: StoredModelRelease = {
      releaseId: randomUUID(),
      runId: run.runId,
      displayName: `${run.modelFamily} ${run.modelVariant} (${run.modelVersion})`,
      modelFamily: run.modelFamily,
      modelVariant: run.modelVariant,
      modelVersion: run.modelVersion,
      releasedAt: new Date().toISOString(),
      releasedBy,
      modelArtifactPath: developerDashboardStorageService.buildArtifactPath(run.runId, model.path),
      metadataArtifactPath: developerDashboardStorageService.buildArtifactPath(run.runId, metadata.path),
    };
    await developerDashboardStorageService.uploadBuffer(
      developerDashboardStorageService.buildModelReleasePath(stored.releaseId),
      new TextEncoder().encode(JSON.stringify(stored)),
      "application/json",
    );
    return publicRelease(stored);
  }

  async unreleaseModel(releaseId: string): Promise<void> {
    if (!isSafeReleaseId(releaseId)) throw new Error("Invalid model release id");
    await developerDashboardStorageService.deleteObject(
      developerDashboardStorageService.buildModelReleasePath(releaseId),
    );
  }

  async downloadReleasedArtifact(releaseId: string, artifact: ModelReleaseArtifact): Promise<Uint8Array> {
    const release = await this.readStoredRelease(releaseId);
    const storagePath = artifact === "model" ? release.modelArtifactPath : release.metadataArtifactPath;
    return developerDashboardStorageService.downloadBuffer(storagePath);
  }

  private async readStoredRelease(releaseId: string): Promise<StoredModelRelease> {
    if (!isSafeReleaseId(releaseId)) throw new Error("Invalid model release id");
    const path = developerDashboardStorageService.buildModelReleasePath(releaseId);
    const parsed = JSON.parse(await developerDashboardStorageService.downloadText(path)) as Partial<StoredModelRelease>;
    if (
      parsed.releaseId !== releaseId ||
      typeof parsed.runId !== "string" ||
      typeof parsed.displayName !== "string" ||
      typeof parsed.modelFamily !== "string" ||
      typeof parsed.modelVariant !== "string" ||
      typeof parsed.modelVersion !== "string" ||
      typeof parsed.releasedAt !== "string" ||
      typeof parsed.releasedBy !== "string" ||
      !Number.isFinite(Date.parse(parsed.releasedAt)) ||
      typeof parsed.modelArtifactPath !== "string" ||
      typeof parsed.metadataArtifactPath !== "string" ||
      !isSafeRelativePath(parsed.modelArtifactPath) ||
      !isSafeRelativePath(parsed.metadataArtifactPath) ||
      !parsed.modelArtifactPath.endsWith(".onnx") ||
      !parsed.modelArtifactPath.startsWith(`developer/training-runs/${parsed.runId}/artifacts/`) ||
      !parsed.metadataArtifactPath.startsWith(`developer/training-runs/${parsed.runId}/artifacts/`) ||
      !parsed.metadataArtifactPath.toLowerCase().endsWith(".json")
    ) throw new Error("Model release manifest is invalid");
    return parsed as StoredModelRelease;
  }
}

export const modelReleaseService = new ModelReleaseService();
