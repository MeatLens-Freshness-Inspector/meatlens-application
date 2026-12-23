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
  isModelReady as getAnalysisReady,
  loadActiveAnalysisModel,
  setActiveAnalysisModel,
  type AnalysisModelOption,
} from "@/features/offline-analysis";

export function useInspectionDeveloperOptions(userId: string | null, isDeveloper: boolean) {
  const [developerFlags, setDeveloperFlags] = useState<DeveloperOptionsFlags>(
    DEFAULT_DEVELOPER_OPTIONS_FLAGS,
  );
  const [isDeveloperUnlocked, setIsDeveloperUnlocked] = useState(false);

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

    void developerOptionsClient
      .verify(session.token)
      .then((valid) => {
        if (valid) return;
        clearDeveloperOptionsSession(userId);
        setIsDeveloperUnlocked(false);
      })
      .catch(() => {
        // Keep local unlocked session while offline verification is unavailable.
      });
  }, [isDeveloper, userId]);

  return { developerFlags, isDeveloperUnlocked };
}

export function useAnalysisModelWarmup(selectedAnalysisModel: AnalysisModelOption) {
  const [isModelReady, setIsModelReady] = useState<boolean>(
    () => !navigator.onLine || getAnalysisReady(),
  );

  useEffect(() => {
    setActiveAnalysisModel(selectedAnalysisModel);
    let isCancelled = false;
    let retryTimerId: number | null = null;

    const updateReadiness = (ready: boolean) => {
      if (isCancelled) return;
      setIsModelReady(!navigator.onLine || ready);
    };

    const warmup = async () => {
      if (!navigator.onLine || getAnalysisReady()) {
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
      updateReadiness(true);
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

  return isModelReady;
}
