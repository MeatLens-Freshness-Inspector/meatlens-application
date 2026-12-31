import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/entities/user";
import {
  DEFAULT_DEVELOPER_DATASET_FILTERS,
  developerDashboardClient,
  type ColabTrainingSessionResponse,
  type CreateColabTrainingJobInput,
  type CreateEc2TrainingJobInput,
  type DeveloperDatasetFilterState,
  type DeveloperDatasetExportHistoryItem,
  type DeveloperDatasetExportProgress,
  type DeveloperDatasetListResponse,
  type DeveloperOverviewResponse,
  type Ec2TrainingConfigResponse,
  type Ec2TrainingJobRecord,
  type ModelReleaseRecord,
  type TrainingRunRecord,
} from "@/entities/developer-metrics";
import {
  getInstalledTrainingModelInfo,
  installOfflineTrainingModel,
  setOfflineTrainingModelSelected,
  setActiveAnalysisModel,
  type InstalledTrainingModelInfo,
} from "@/features/offline-analysis";
import type { FreshnessClassification } from "@/entities/inspection";
import type { ExportProgress } from "@/shared/lib/use-export-task";
import type { DeveloperWorkspaceTabKey } from "./types";
import { getDeveloperOptionsFlags, setDeveloperOptionsFlags } from "./developer-options-storage";

const EC2_JOB_POLL_INTERVAL_MS = 5_000;
const ACTIVE_EC2_JOB_STATUSES = new Set([
  "queued",
  "preparing",
  "downloading_dataset",
  "training",
  "evaluating",
  "packaging",
  "uploading_results",
]);

function formatDatasetExportStage(progress: DeveloperDatasetExportProgress): string {
  switch (progress.stage) {
    case "querying":
      return "Finding matching records...";
    case "downloading-images":
      return "Downloading images...";
    case "assembling-zip":
      return "Assembling ZIP...";
    case "complete":
      return "Download ready";
    default:
      return "Preparing dataset export...";
  }
}

export function downloadDeveloperDatasetUrl(
  url: string,
  filename: string,
): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noreferrer";
  anchor.style.display = "none";
  document.body?.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function useDeveloperDashboard() {
  const { user } = useAuth();
  const [activeDeveloperTab, setActiveDeveloperTab] = useState<DeveloperWorkspaceTabKey>("overview");
  const [overview, setOverview] = useState<DeveloperOverviewResponse | null>(null);
  const [datasets, setDatasets] = useState<DeveloperDatasetListResponse | null>(null);
  const [datasetExports, setDatasetExports] = useState<DeveloperDatasetExportHistoryItem[]>([]);
  const [trainingRuns, setTrainingRuns] = useState<TrainingRunRecord[]>([]);
  const [releasedModels, setReleasedModels] = useState<ModelReleaseRecord[]>([]);
  const [releasingTrainingRunId, setReleasingTrainingRunId] = useState<string | null>(null);
  const [installedTrainingModel, setInstalledTrainingModel] = useState<InstalledTrainingModelInfo | null>(null);
  const [installingTrainingRunId, setInstallingTrainingRunId] = useState<string | null>(null);
  const [datasetFilters, setDatasetFilters] = useState<DeveloperDatasetFilterState>(
    DEFAULT_DEVELOPER_DATASET_FILTERS,
  );
  const [isLoadingOverview, setIsLoadingOverview] = useState(false);
  const [isLoadingDatasets, setIsLoadingDatasets] = useState(false);
  const [isLoadingDatasetExports, setIsLoadingDatasetExports] = useState(false);
  const [datasetExportsLoaded, setDatasetExportsLoaded] = useState(false);
  const [downloadingDatasetExportId, setDownloadingDatasetExportId] = useState<string | null>(null);
  const [isLoadingTrainingRuns, setIsLoadingTrainingRuns] = useState(false);
  const [ec2TrainingConfig, setEc2TrainingConfig] = useState<Ec2TrainingConfigResponse | null>(null);
  const [ec2TrainingJobs, setEc2TrainingJobs] = useState<Ec2TrainingJobRecord[]>([]);
  const [ec2TrainingLoaded, setEc2TrainingLoaded] = useState(false);
  const [isLoadingEc2Training, setIsLoadingEc2Training] = useState(false);
  const [isStartingEc2Training, setIsStartingEc2Training] = useState(false);
  const [isCreatingColabSession, setIsCreatingColabSession] = useState(false);
  const [colabSession, setColabSession] = useState<ColabTrainingSessionResponse | null>(null);
  const [cancellingEc2JobId, setCancellingEc2JobId] = useState<string | null>(null);
  const previousActiveJobIdsRef = useRef<Set<string>>(new Set());
  const [isExportingDatasets, setIsExportingDatasets] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportStage, setExportStage] = useState<string | null>(null);
  const [isImportingTrainingRun, setIsImportingTrainingRun] = useState(false);

  const loadOverview = useCallback(async () => {
    setIsLoadingOverview(true);
    try {
      setOverview(await developerDashboardClient.getOverview());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load developer overview");
    } finally {
      setIsLoadingOverview(false);
    }
  }, []);

  const loadDatasets = useCallback(async (nextOffset = datasetFilters.offset) => {
    setIsLoadingDatasets(true);
    try {
      const page = await developerDashboardClient.getDatasets(datasetFilters, nextOffset);
      setDatasets(page);
      setDatasetFilters((current) => ({ ...current, offset: page.offset }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load developer datasets");
    } finally {
      setIsLoadingDatasets(false);
    }
  }, [datasetFilters]);

  const loadTrainingRuns = useCallback(async () => {
    setIsLoadingTrainingRuns(true);
    try {
      const [runs, releases] = await Promise.all([
        developerDashboardClient.listTrainingRuns(),
        developerDashboardClient.listReleasedModels(),
      ]);
      setTrainingRuns(runs);
      setReleasedModels(releases);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load training runs");
    } finally {
      setIsLoadingTrainingRuns(false);
    }
  }, []);

  const loadDatasetExports = useCallback(async () => {
    setIsLoadingDatasetExports(true);
    try {
      setDatasetExports(await developerDashboardClient.listDatasetExports());
      setDatasetExportsLoaded(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load dataset export history");
    } finally {
      setIsLoadingDatasetExports(false);
      setDatasetExportsLoaded(true);
    }
  }, []);

  const updateDatasetManualClassification = useCallback(
    async (inspectionId: string, classification: FreshnessClassification) => {
      try {
        const updatedInspection = await developerDashboardClient.updateDatasetManualClassification(
          inspectionId,
          classification,
        );

        setDatasets((current) =>
          current
            ? {
                ...current,
                items: current.items.map((item) => (item.id === inspectionId ? updatedInspection : item)),
              }
            : current,
        );
        void loadOverview();

        return updatedInspection;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to update developer dataset classification");
        throw error;
      }
    },
    [loadOverview],
  );

  const exportDatasets = useCallback(async () => {
    setIsExportingDatasets(true);
    setExportProgress({ current: 0, total: 1 });
    setExportStage("Starting dataset export...");
    try {
      await developerDashboardClient.exportDatasets(datasetFilters, (progress) => {
        setExportProgress({ current: progress.current, total: progress.total });
        setExportStage(formatDatasetExportStage(progress));
      });
      await loadDatasetExports();
      toast.success("Dataset export is ready in download history");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to export developer datasets");
    } finally {
      setIsExportingDatasets(false);
      setExportProgress(null);
      setExportStage(null);
    }
  }, [datasetFilters, loadDatasetExports]);

  const downloadDatasetExport = useCallback(async (exportId: string) => {
    setDownloadingDatasetExportId(exportId);
    try {
      const download = await developerDashboardClient.getDatasetExportDownloadUrl(exportId);
      downloadDeveloperDatasetUrl(download.url, download.filename);
      await loadDatasetExports();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to download dataset export");
    } finally {
      setDownloadingDatasetExportId(null);
    }
  }, [loadDatasetExports]);

  const importTrainingRun = useCallback(async (file: File) => {
    setIsImportingTrainingRun(true);
    try {
      const run = await developerDashboardClient.importTrainingRun(file);
      setTrainingRuns((currentRuns) => [run, ...currentRuns.filter((currentRun) => currentRun.runId !== run.runId)]);
      toast.success("Training run imported");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to import training run");
    } finally {
      setIsImportingTrainingRun(false);
    }
  }, []);

  const releaseTrainingRunModel = useCallback(async (runId: string) => {
    setReleasingTrainingRunId(runId);
    try {
      const release = await developerDashboardClient.releaseTrainingRunModel(runId);
      setReleasedModels((current) => [release, ...current.filter((item) => item.releaseId !== release.releaseId)]);
      toast.success("Model released to admins and inspectors");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to release model");
    } finally {
      setReleasingTrainingRunId(null);
    }
  }, []);

  const unreleaseTrainingRunModel = useCallback(async (releaseId: string) => {
    try {
      await developerDashboardClient.unreleaseModel(releaseId);
      setReleasedModels((current) => current.filter((item) => item.releaseId !== releaseId));
      toast.success("Model removed from the installer catalog");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove model release");
    }
  }, []);

  const installTrainingRunOffline = useCallback(async (runId: string) => {
    const run = trainingRuns.find((candidate) => candidate.runId === runId);
    if (!run) {
      toast.error("Training run is no longer available. Refresh the list and try again.");
      return;
    }

    const descriptors = run.artifactDescriptors ?? [];
    const modelArtifact = descriptors.find((artifact) => artifact.path.toLowerCase().endsWith(".onnx"));
    const metadataArtifact = descriptors.find((artifact) => {
      const name = artifact.path.toLowerCase().split(/[\\/]/).pop() ?? "";
      return name === "model_metadata.json" || name.endsWith("_metadata.json");
    });
    if (!modelArtifact || !metadataArtifact) {
      toast.error("This run needs both an ONNX model and model metadata to install offline.");
      return;
    }

    setInstallingTrainingRunId(runId);
    try {
      const [modelBytes, metadataBytes] = await Promise.all([
        developerDashboardClient.downloadTrainingRunArtifact(runId, modelArtifact.path),
        developerDashboardClient.downloadTrainingRunArtifact(runId, metadataArtifact.path),
      ]);
      const metadata = JSON.parse(new TextDecoder().decode(metadataBytes)) as {
        backbone?: string;
        preprocess_function_name?: string;
        input_size?: number | [number, number];
        image_crop_mode?: string;
        label_order?: string[];
      };
      const installed = await installOfflineTrainingModel(modelBytes, metadata, {
        runId: run.runId,
        modelFamily: run.modelFamily,
        modelVersion: run.modelVersion,
      });
      setInstalledTrainingModel(installed);
      if (user?.id) {
        const flags = getDeveloperOptionsFlags(user.id);
        setDeveloperOptionsFlags(user.id, { ...flags, selectedModel: "trained_local" });
        setOfflineTrainingModelSelected(user.id, true);
      }
      setActiveAnalysisModel("trained_local");
      toast.success("Training model installed and activated for offline use");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to install training model");
    } finally {
      setInstallingTrainingRunId(null);
    }
  }, [trainingRuns, user?.id]);

  useEffect(() => {
    void getInstalledTrainingModelInfo().then(setInstalledTrainingModel);
  }, []);

  const loadEc2TrainingData = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) {
      setIsLoadingEc2Training(true);
    }
    try {
      const [config, jobs] = await Promise.all([
        developerDashboardClient.getEc2TrainingConfig(),
        developerDashboardClient.listEc2TrainingJobs(),
      ]);
      setEc2TrainingConfig(config);
      setEc2TrainingJobs(jobs);
      setEc2TrainingLoaded(true);

      const previousActive = previousActiveJobIdsRef.current;
      const completedFromActive = jobs.some(
        (job) => previousActive.has(job.jobId) && job.status === "completed",
      );
      previousActiveJobIdsRef.current = new Set(
        jobs.filter((job) => ACTIVE_EC2_JOB_STATUSES.has(job.status)).map((job) => job.jobId),
      );
      if (completedFromActive) {
        void loadTrainingRuns();
        void loadOverview();
      }
    } catch (error) {
      if (!silent) {
        toast.error(error instanceof Error ? error.message : "Failed to load EC2 training status");
      }
      setEc2TrainingLoaded(true);
    } finally {
      if (!silent) {
        setIsLoadingEc2Training(false);
      }
    }
  }, [loadOverview, loadTrainingRuns]);

  const startEc2TrainingJob = useCallback(async (input: CreateEc2TrainingJobInput) => {
    setIsStartingEc2Training(true);
    try {
      const job = await developerDashboardClient.createEc2TrainingJob(input);
      setEc2TrainingJobs((current) => [job, ...current.filter((item) => item.jobId !== job.jobId)]);
      previousActiveJobIdsRef.current.add(job.jobId);
      toast.success("EC2 training job queued");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start EC2 training job");
    } finally {
      setIsStartingEc2Training(false);
    }
  }, []);

  const createColabTrainingSession = useCallback(async (input: CreateColabTrainingJobInput) => {
    setIsCreatingColabSession(true);
    try {
      const session = await developerDashboardClient.createColabTrainingJob(input);
      setColabSession(session);
      setEc2TrainingJobs((current) => [
        session.job,
        ...current.filter((item) => item.jobId !== session.job.jobId),
      ]);
      previousActiveJobIdsRef.current.add(session.job.jobId);
      toast.success("Google Colab notebook ready — download and click Run All in Colab");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to prepare Google Colab session");
    } finally {
      setIsCreatingColabSession(false);
    }
  }, []);

  const clearColabSession = useCallback(() => {
    setColabSession(null);
  }, []);

  const cancelEc2TrainingJob = useCallback(async (jobId: string) => {
    setCancellingEc2JobId(jobId);
    try {
      const updated = await developerDashboardClient.cancelEc2TrainingJob(jobId);
      setEc2TrainingJobs((current) => current.map((job) => (job.jobId === jobId ? updated : job)));
      previousActiveJobIdsRef.current.delete(jobId);
      toast.success("EC2 training job cancelled");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to cancel EC2 training job");
    } finally {
      setCancellingEc2JobId(null);
    }
  }, []);

  useEffect(() => {
    if (activeDeveloperTab === "overview") {
      void loadOverview();
    }
  }, [activeDeveloperTab, loadOverview]);

  useEffect(() => {
    if (activeDeveloperTab === "datasets" && !datasets && !isLoadingDatasets) {
      void loadDatasets();
    }
  }, [activeDeveloperTab, datasets, isLoadingDatasets, loadDatasets]);

  useEffect(() => {
    if (activeDeveloperTab === "datasets" && !datasetExportsLoaded && !isLoadingDatasetExports) {
      void loadDatasetExports();
    }
  }, [activeDeveloperTab, datasetExportsLoaded, isLoadingDatasetExports, loadDatasetExports]);

  useEffect(() => {
    if (activeDeveloperTab === "training" && trainingRuns.length === 0 && !isLoadingTrainingRuns) {
      void loadTrainingRuns();
    }
  }, [activeDeveloperTab, isLoadingTrainingRuns, loadTrainingRuns, trainingRuns.length]);

  useEffect(() => {
    if (activeDeveloperTab === "training" && !ec2TrainingLoaded && !isLoadingEc2Training) {
      void loadEc2TrainingData();
    }
  }, [activeDeveloperTab, ec2TrainingLoaded, isLoadingEc2Training, loadEc2TrainingData]);

  const hasActiveEc2Jobs = ec2TrainingJobs.some((job) => ACTIVE_EC2_JOB_STATUSES.has(job.status));
  useEffect(() => {
    if (activeDeveloperTab !== "training" || !hasActiveEc2Jobs) {
      return undefined;
    }
    const timer = globalThis.setInterval(() => {
      void loadEc2TrainingData({ silent: true });
    }, EC2_JOB_POLL_INTERVAL_MS);
    return () => globalThis.clearInterval(timer);
  }, [activeDeveloperTab, hasActiveEc2Jobs, loadEc2TrainingData]);

  return {
    activeDeveloperTab,
    setActiveDeveloperTab,
    overview,
    datasets,
    datasetExports,
    trainingRuns,
    releasedModels,
    releasingTrainingRunId,
    installedTrainingModel,
    installingTrainingRunId,
    ec2TrainingConfig,
    ec2TrainingJobs,
    datasetFilters,
    setDatasetFilters,
    isLoadingOverview,
    isLoadingDatasets,
    isLoadingDatasetExports,
    isLoadingTrainingRuns,
    isLoadingEc2Training,
    isStartingEc2Training,
    isCreatingColabSession,
    colabSession,
    cancellingEc2JobId,
    isExportingDatasets,
    exportProgress,
    exportStage,
    downloadingDatasetExportId,
    isImportingTrainingRun,
    loadOverview,
    loadDatasets,
    loadDatasetExports,
    loadTrainingRuns,
    loadEc2TrainingData,
    startEc2TrainingJob,
    createColabTrainingSession,
    clearColabSession,
    cancelEc2TrainingJob,
    updateDatasetManualClassification,
    exportDatasets,
    downloadDatasetExport,
    importTrainingRun,
    installTrainingRunOffline,
    releaseTrainingRunModel,
    unreleaseTrainingRunModel,
  };
}
