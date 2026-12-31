import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  EXPIRED_CERTIFICATE_REASON,
  isCertificateExpired,
} from "@/entities/inspection";
import type { AnalysisModelSelection } from "@/features/offline-analysis";
import type { PendingDocumentationPhoto } from "../model/documentation-photo-queue";
import { resolveQueuedInspectionLocation } from "../model/location-resolution-sync";
import type { MarketLocation } from "@/entities/market-location";

const FORCE_RETAKE_CONFIDENCE_THRESHOLD = 80;

type MeatType = "pork" | "beef" | "chicken" | "fish" | "other";
type FreshnessClassification = "fresh" | "not fresh" | "spoiled" | "acceptable" | "warning";
type InspectionDecisionSource = "ai" | "protocol_pre_scan";

type AnalysisResult = {
  classification: FreshnessClassification;
  confidence_score: number;
  flagged_deviations: string[];
  explanation: string;
};

type PendingScan = {
  id: string;
  imageData: ArrayBuffer;
  imageType: string;
  imageName: string;
  meatType: MeatType;
  location: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
  stallNumber: string | null;
  meatInspectionCertificateProof: string | null;
  meatExpiryDate: string | null;
  storageCorrect: boolean | null;
  lightColorCorrect: boolean | null;
  lightColorObserved: string | null;
  areaClean: boolean | null;
  inspectionDecisionSource: InspectionDecisionSource;
  protocolSpoiledReason: string | null;
  capturedAt?: string;
  queuedAt: string;
  userId: string;
  analysisResult?: AnalysisResult;
  modelVersionKey?: string | null;
};

type PendingAuditLog = {
  id: string;
  userId: string;
  eventType: string;
  eventTime: string;
  data?: Record<string, unknown>;
  source?: Record<string, unknown>;
};

type OfflineInspectionInsert = {
  user_id: string;
  client_submission_id: string;
  meat_type: MeatType;
  location: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  stall_number: string | null;
  meat_inspection_certificate_proof: string | null;
  meat_expiry_date: string | null;
  storage_correct: boolean | null;
  light_color_correct: boolean | null;
  light_color_observed: string | null;
  area_clean: boolean | null;
  regulatory_compliance: boolean | null;
  inspection_decision_source: InspectionDecisionSource;
  protocol_spoiled_reason: string | null;
  captured_at: string;
  classification: FreshnessClassification;
  confidence_score: number;
  flagged_deviations: string[];
  explanation: string;
  image_url: string | null;
  model_version_key?: string | null;
};

type OfflineDocumentationPhotoInsert = {
  client_submission_id: string;
  image_url: string;
  location: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  stall_number: string | null;
  captured_at: string;
};

type DeveloperOptionsFlags = {
  selectedModel: AnalysisModelSelection;
  verboseOfflineSyncLogs: boolean;
  skipModelPrewarm: boolean;
};

export type OfflineSyncDependencies = {
  uploadInspectionImage: (file: File) => Promise<string>;
  createInspection: (inspection: OfflineInspectionInsert) => Promise<unknown>;
  createDocumentationPhoto: (photo: OfflineDocumentationPhotoInsert) => Promise<unknown>;
  createAuditBatch: (events: Array<{
    client_event_id: string;
    event_type: string;
    event_time: string;
    data?: Record<string, unknown>;
    source?: Record<string, unknown>;
  }>) => Promise<number>;
  getPendingScans: () => Promise<PendingScan[]>;
  removeScan: (id: string) => Promise<void>;
  getPendingDocumentationPhotos: () => Promise<PendingDocumentationPhoto[]>;
  removeDocumentationPhoto: (id: string) => Promise<void>;
  getPendingAuditLogs: () => Promise<PendingAuditLog[]>;
  removeAuditLog: (id: string) => Promise<void>;
  getMarketLocations: () => Promise<MarketLocation[]>;
  protocolSpoiledReason: string;
  buildProtocolSpoiledAnalysisResult: (reason?: string) => AnalysisResult;
  analyzeOffline: (file: File, meatType: MeatType) => Promise<AnalysisResult>;
  prewarmModel: () => void;
  setActiveAnalysisModel: (selection: AnalysisModelSelection) => void;
  getDeveloperOptionsFlags: (userId: string) => DeveloperOptionsFlags;
  getDeveloperOptionsSession: (userId: string) => unknown;
  isDeveloperOptionsSessionExpired: (session: unknown) => boolean;
  isOfflineTrainingModelSelected: (userId: string) => boolean;
  hasInstalledTrainingModel: () => Promise<boolean>;
};

type SyncUser = { id: string };

export function resolveActiveModelSelection(
  user: SyncUser | null,
  isAdmin: boolean,
  isDeveloper: boolean,
  developerFlags: Pick<DeveloperOptionsFlags, "selectedModel">,
  isDeveloperUnlocked: boolean,
  hasOfflineTrainingModelSelected = false,
): AnalysisModelSelection {
  if (user && hasOfflineTrainingModelSelected) return "trained_local";
  if (!user || !isAdmin || !isDeveloper || !isDeveloperUnlocked) return "primary";
  return developerFlags.selectedModel === "trained_local" ? "primary" : developerFlags.selectedModel;
}

// A queued scan is replayed in the same order as the online flow: optional
// local inference, best-effort image upload, server persistence, then removal
// from the durable queue only after the inspection is accepted.
/**
 * Queued scans may already include analysisResult, or only a cached capture.
 * If analysis is missing we run local model inference during sync, then upload
 * and persist the inspection record.
 */
async function processScan(
  scan: PendingScan,
  queryClient: ReturnType<typeof useQueryClient>,
  dependencies: OfflineSyncDependencies,
): Promise<void> {
  const imageFile = new File([scan.imageData], scan.imageName, { type: scan.imageType });
  const expired = isCertificateExpired(scan.meatExpiryDate);
  const protocolDecision = scan.inspectionDecisionSource === "protocol_pre_scan" || expired;
  const protocolReason = expired
    ? EXPIRED_CERTIFICATE_REASON
    : scan.protocolSpoiledReason ?? dependencies.protocolSpoiledReason;
  const result =
    protocolDecision
      ? dependencies.buildProtocolSpoiledAnalysisResult(protocolReason)
      : scan.analysisResult ?? await dependencies.analyzeOffline(imageFile, scan.meatType);
  const shouldRecommendRetake = result.confidence_score < FORCE_RETAKE_CONFIDENCE_THRESHOLD;

  const marketLocations = await dependencies.getMarketLocations();
  const resolvedLocation = resolveQueuedInspectionLocation(scan, marketLocations);
  if (!resolvedLocation) {
    throw new Error("Queued inspection has no valid market location");
  }

  // An inspection without its evidence photo is incomplete. Keep the scan in
  // the durable queue when upload fails so it can retry without losing the image.
  const imageUrl = await dependencies.uploadInspectionImage(imageFile);

  // Compute regulatory_compliance from the three source boolean checks.
  // NULL when pre-scan was skipped; TRUE only when all three pass.
  const hasPreScan =
    scan.storageCorrect != null ||
    scan.lightColorCorrect != null ||
    scan.areaClean != null;
  const regulatoryCompliance = expired
    ? false
    : hasPreScan
      ? (scan.storageCorrect === true &&
        scan.lightColorCorrect === true &&
        scan.areaClean === true)
      : null;

  await dependencies.createInspection({
    user_id: scan.userId,
    client_submission_id: scan.id,
    meat_type: scan.meatType,
    location: resolvedLocation,
    location_latitude: scan.locationLatitude ?? null,
    location_longitude: scan.locationLongitude ?? null,
    stall_number: scan.stallNumber ?? null,
    meat_inspection_certificate_proof: scan.meatInspectionCertificateProof ?? null,
    meat_expiry_date: scan.meatExpiryDate ?? null,
    storage_correct: scan.storageCorrect ?? null,
    light_color_correct: scan.lightColorCorrect ?? null,
    light_color_observed: scan.lightColorObserved ?? null,
    area_clean: scan.areaClean ?? null,
    regulatory_compliance: regulatoryCompliance,
    inspection_decision_source: protocolDecision
      ? "protocol_pre_scan"
      : scan.inspectionDecisionSource,
    protocol_spoiled_reason:
      protocolDecision
        ? protocolReason
        : null,
    captured_at: scan.capturedAt ?? scan.queuedAt,
    classification: result.classification,
    confidence_score: result.confidence_score,
    flagged_deviations: result.flagged_deviations,
    explanation: result.explanation,
    image_url: imageUrl,
    model_version_key: scan.modelVersionKey ?? result.model_version_key ?? null,
  });

  await dependencies.removeScan(scan.id);

  queryClient.invalidateQueries({ queryKey: ["inspections"] });
  queryClient.invalidateQueries({ queryKey: ["inspection-stats"] });

  const label = scan.meatType.charAt(0).toUpperCase() + scan.meatType.slice(1);
  const locationSuffix = ` @ ${resolvedLocation}`;
  if (shouldRecommendRetake) {
    toast.warning(
      `Synced offline scan: ${label}${locationSuffix} - ${result.classification} (${result.confidence_score}%). Retake is recommended.`
    );
    return;
  }
  toast.success(`Synced offline scan: ${label}${locationSuffix} - ${result.classification}`);
}

async function processDocumentationPhoto(
  photo: PendingDocumentationPhoto,
  queryClient: ReturnType<typeof useQueryClient>,
  dependencies: OfflineSyncDependencies,
): Promise<void> {
  const imageFile = new File([photo.imageData], photo.imageName, { type: photo.imageType });
  const imageUrl = await dependencies.uploadInspectionImage(imageFile);

  await dependencies.createDocumentationPhoto({
    client_submission_id: photo.id,
    image_url: imageUrl,
    location: photo.location,
    location_latitude: photo.locationLatitude,
    location_longitude: photo.locationLongitude,
    stall_number: photo.stallNumber,
    captured_at: photo.capturedAt,
  });

  await dependencies.removeDocumentationPhoto(photo.id);
  queryClient.invalidateQueries({ queryKey: ["documentation-photos"] });
  toast.success("Synced documentation photo");
}

async function processAuditLogs(logs: PendingAuditLog[], dependencies: OfflineSyncDependencies): Promise<void> {
  if (logs.length === 0) return;

  await dependencies.createAuditBatch(
    logs.map((log) => ({
      client_event_id: log.id,
      event_type: log.eventType,
      event_time: log.eventTime,
      data: log.data,
      source: { ...(log.source ?? {}), is_offline: true },
    })),
  );

  for (const log of logs) {
    await dependencies.removeAuditLog(log.id);
  }
}

// Mounted once inside the authenticated shell; this component coordinates
// online transitions, model warmup, and draining both durable queues.
/**
 * Mount this component once inside <AuthProvider>.
 * - Drains the offline scan queue when the device comes back online.
 * - Pre-warms the active ONNX model path in the background for the next
 *   offline session.
 */
export type OfflineSyncManagerProps = {
  user: SyncUser | null;
  isAdmin: boolean;
  isDeveloper: boolean;
  isOnlineAuthenticated: boolean;
  dependencies: OfflineSyncDependencies;
};

export function OfflineSyncManager({
  user,
  isAdmin,
  isDeveloper,
  isOnlineAuthenticated,
  dependencies,
}: OfflineSyncManagerProps) {
  const queryClient = useQueryClient();
  const isRunning = useRef(false);

  const resolveActiveSelection = (
    developerFlags: DeveloperOptionsFlags,
    isDeveloperUnlocked: boolean,
    hasOfflineTrainingModelSelected = false,
  ) => resolveActiveModelSelection(
    user,
    isAdmin,
    isDeveloper,
    developerFlags,
    isDeveloperUnlocked,
    hasOfflineTrainingModelSelected,
  );

  const getActiveDeveloperFlags = (userId: string): DeveloperOptionsFlags =>
    isDeveloper
      ? dependencies.getDeveloperOptionsFlags(userId)
      : { selectedModel: "primary", verboseOfflineSyncLogs: false, skipModelPrewarm: false };

  const drainQueue = async () => {
    if (!navigator.onLine) return;
    if (!user) return;
    if (!isOnlineAuthenticated) return;
    if (isRunning.current) return;

    const developerFlags = getActiveDeveloperFlags(user.id);
    const developerSession = dependencies.getDeveloperOptionsSession(user.id);
    const isDeveloperUnlocked = Boolean(
      developerSession && !dependencies.isDeveloperOptionsSessionExpired(developerSession)
    );
    const hasOfflineModel = dependencies.isOfflineTrainingModelSelected(user.id) &&
      await dependencies.hasInstalledTrainingModel();
    dependencies.setActiveAnalysisModel(resolveActiveSelection(developerFlags, isDeveloperUnlocked, hasOfflineModel));

    isRunning.current = true;
    try {
      if (developerFlags.verboseOfflineSyncLogs) {
        console.info("[OfflineSyncManager] Queue drain started", { userId: user.id });
      }

      const pendingAuditLogs = await dependencies.getPendingAuditLogs();
      const mineAuditLogs = pendingAuditLogs.filter((log) => log.userId === user.id);
      if (mineAuditLogs.length > 0) {
        if (developerFlags.verboseOfflineSyncLogs) {
          console.info("[OfflineSyncManager] Syncing pending audit logs", { count: mineAuditLogs.length });
        }
        await processAuditLogs(mineAuditLogs, dependencies);
      }

      const pendingDocumentationPhotos = await dependencies.getPendingDocumentationPhotos();
      const mineDocumentationPhotos = pendingDocumentationPhotos.filter((photo) => photo.userId === user.id);
      if (mineDocumentationPhotos.length > 0) {
        toast.info(
          `Syncing ${mineDocumentationPhotos.length} documentation photo${mineDocumentationPhotos.length > 1 ? "s" : ""}...`,
        );
        for (const photo of mineDocumentationPhotos) {
          try {
            if (developerFlags.verboseOfflineSyncLogs) {
              console.info("[OfflineSyncManager] Syncing documentation photo", { id: photo.id });
            }
            await processDocumentationPhoto(photo, queryClient, dependencies);
          } catch (err) {
            console.error("[OfflineSyncManager] Failed to sync documentation photo:", err);
            toast.error("A documentation photo failed to sync - it will retry when reconnected.");
            break;
          }
        }
      }

      const pending = await dependencies.getPendingScans();
      const mine = pending.filter((s) => s.userId === user.id);
      if (mine.length === 0) return;

      toast.info(`Syncing ${mine.length} queued scan${mine.length > 1 ? "s" : ""}...`);

      for (const scan of mine) {
        try {
          if (developerFlags.verboseOfflineSyncLogs) {
            console.info("[OfflineSyncManager] Syncing pending scan", { id: scan.id });
          }
          await processScan(scan, queryClient, dependencies);
        } catch (err) {
          console.error("[OfflineSyncManager] Failed to sync scan:", err);
          toast.error("A queued scan failed to sync - will retry when reconnected.");
          break;
        }
      }
    } finally {
      if (developerFlags.verboseOfflineSyncLogs) {
        console.info("[OfflineSyncManager] Queue drain finished", { userId: user.id });
      }
      isRunning.current = false;
    }
  };

  useEffect(() => {
    const maybePrewarm = async () => {
      if (!user) {
        dependencies.setActiveAnalysisModel("primary");
        dependencies.prewarmModel();
        return;
      }

      const developerFlags = getActiveDeveloperFlags(user.id);
      const developerSession = dependencies.getDeveloperOptionsSession(user.id);
      const isDeveloperUnlocked = Boolean(
        developerSession && !dependencies.isDeveloperOptionsSessionExpired(developerSession)
      );
      const hasOfflineModel = dependencies.isOfflineTrainingModelSelected(user.id) &&
        await dependencies.hasInstalledTrainingModel();
      dependencies.setActiveAnalysisModel(resolveActiveSelection(developerFlags, isDeveloperUnlocked, hasOfflineModel));
      if (developerFlags.skipModelPrewarm) {
        if (developerFlags.verboseOfflineSyncLogs) {
          console.info("[OfflineSyncManager] Skipping model prewarm due to developer option");
        }
        return;
      }

      dependencies.prewarmModel();
    };

    void drainQueue();
    // Start loading MobileNetV3 weights while online.
    void maybePrewarm();

    const handleOnline = () => {
      void drainQueue();
      void maybePrewarm();
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dependencies, isAdmin, isDeveloper, isOnlineAuthenticated, user?.id]);

  return null;
}
