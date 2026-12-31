import { useEffect, useState } from "react";
import {
  clearDeveloperOptionsSession,
  DEFAULT_DEVELOPER_OPTIONS_FLAGS,
  developerOptionsClient,
  getDeveloperOptionsFlags,
  getDeveloperOptionsSession,
  isDeveloperOptionsSessionExpired,
  type DeveloperOptionsFlags,
} from "@/features/developer-tools";
import {
  hasInstalledTrainingModel,
  isOfflineTrainingModelSelected,
  isModelReady as getAnalysisReady,
  loadActiveAnalysisModel,
  setActiveAnalysisModel,
} from "@/features/offline-analysis";
import { resolveInspectionModelSelection } from "./analysis-model-selection";
import { resolveInspectionSegmentationDisabled } from "./segmentation-selection";

type InspectionModelRuntimeOptions = {
  userId: string | null;
  isAdmin: boolean;
  isDeveloper: boolean;
};

export function useInspectionModelRuntime({
  userId,
  isAdmin,
  isDeveloper,
}: InspectionModelRuntimeOptions) {
  const [developerFlags, setDeveloperFlags] = useState<DeveloperOptionsFlags>(DEFAULT_DEVELOPER_OPTIONS_FLAGS);
  const [isDeveloperUnlocked, setIsDeveloperUnlocked] = useState(false);
  const [hasSelectedOfflineTrainingModel, setHasSelectedOfflineTrainingModel] = useState(false);
  const [isModelReady, setIsModelReady] = useState<boolean>(() => getAnalysisReady());

  useEffect(() => {
    if (!userId || !isDeveloper) {
      setDeveloperFlags(DEFAULT_DEVELOPER_OPTIONS_FLAGS);
      setIsDeveloperUnlocked(false);
      return;
    }

    const flags = getDeveloperOptionsFlags(userId);
    setDeveloperFlags(flags);

    const session = getDeveloperOptionsSession(userId);
    if (!session || isDeveloperOptionsSessionExpired(session)) {
      if (session) {
        clearDeveloperOptionsSession(userId);
      }
      setIsDeveloperUnlocked(false);
      return;
    }

    setIsDeveloperUnlocked(true);

    if (!navigator.onLine) {
      return;
    }

    void developerOptionsClient.verify(session.token).then((valid) => {
      if (valid) return;
      clearDeveloperOptionsSession(userId);
      setIsDeveloperUnlocked(false);
    }).catch(() => {
      // Keep local unlocked session while offline verification is unavailable.
    });
  }, [isDeveloper, userId]);

  useEffect(() => {
    if (!userId) {
      setHasSelectedOfflineTrainingModel(false);
      return;
    }
    let cancelled = false;
    const refreshSelection = async () => {
      const selected = isOfflineTrainingModelSelected(userId) && await hasInstalledTrainingModel();
      if (!cancelled) setHasSelectedOfflineTrainingModel(selected);
    };
    const handleSelectionChange = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string }>).detail;
      if (detail?.userId === userId) void refreshSelection();
    };
    void refreshSelection();
    window.addEventListener("meatlens:offline-model-selection-updated", handleSelectionChange);
    return () => {
      cancelled = true;
      window.removeEventListener("meatlens:offline-model-selection-updated", handleSelectionChange);
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !isDeveloper) return;
    const handleDeveloperOptionsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string; flags?: DeveloperOptionsFlags }>).detail;
      if (detail?.userId !== userId) return;
      if (detail.flags) setDeveloperFlags(detail.flags);
      const session = getDeveloperOptionsSession(userId);
      setIsDeveloperUnlocked(Boolean(session && !isDeveloperOptionsSessionExpired(session)));
    };
    window.addEventListener("meatlens:developer-options-updated", handleDeveloperOptionsUpdated);
    return () => window.removeEventListener("meatlens:developer-options-updated", handleDeveloperOptionsUpdated);
  }, [isDeveloper, userId]);

  const selectedAnalysisModel = resolveInspectionModelSelection(
    userId ? { id: userId } : null,
    isAdmin,
    isDeveloper,
    isDeveloperUnlocked,
    developerFlags.selectedModel,
    hasSelectedOfflineTrainingModel,
  );

  useEffect(() => {
    setActiveAnalysisModel(selectedAnalysisModel);
    let isCancelled = false;
    let retryTimerId: number | null = null;

    const updateReadiness = (ready: boolean) => {
      if (isCancelled) return;
      setIsModelReady(ready);
    };

    const warmup = async () => {
      if (!navigator.onLine) {
        updateReadiness(getAnalysisReady());
        const loaded = await loadActiveAnalysisModel({ forceRetry: true });
        updateReadiness(loaded || getAnalysisReady());
        return;
      }

      if (getAnalysisReady()) {
        updateReadiness(true);
        return;
      }

      updateReadiness(false);
      const loaded = await loadActiveAnalysisModel({ forceRetry: true });
      if (isCancelled) return;

      if (loaded || getAnalysisReady()) {
        updateReadiness(true);
        return;
      }

      retryTimerId = window.setTimeout(() => {
        void warmup();
      }, 1500);
    };

    const handleOnline = () => {
      void warmup();
    };

    const handleOffline = () => {
      void warmup();
    };

    void warmup();
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      isCancelled = true;
      if (retryTimerId !== null) {
        window.clearTimeout(retryTimerId);
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [selectedAnalysisModel]);

  const isPreScanBypassed = Boolean(
    userId &&
    isAdmin &&
    isDeveloperUnlocked &&
    developerFlags.bypassPreScanChecklist,
  );
  const disableRoiSegmentation = resolveInspectionSegmentationDisabled(
    isDeveloper,
    isDeveloperUnlocked,
    developerFlags.disableRoiSegmentation,
  );
  const isDebugFileUploadEnabled = Boolean(
    userId &&
    isAdmin &&
    isDeveloperUnlocked &&
    developerFlags.enableDebugFileUpload,
  );
  const isInAppCameraEnabled = Boolean(userId && isAdmin && isDeveloperUnlocked);

  return {
    developerFlags,
    disableRoiSegmentation,
    isDebugFileUploadEnabled,
    isDeveloperUnlocked,
    isInAppCameraEnabled,
    isModelReady,
    isPreScanBypassed,
  };
}
