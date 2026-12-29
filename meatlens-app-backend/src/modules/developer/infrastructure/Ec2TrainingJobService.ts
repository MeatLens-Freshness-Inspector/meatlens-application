import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { rm } from "node:fs/promises";
import { Config } from "../../../config";
import type {
  ColabTrainingSessionResponse,
  CreateColabTrainingJobInput,
  CreateEc2TrainingJobInput,
  DeveloperDatasetFilters,
  Ec2TrainingConfigResponse,
  Ec2TrainingJobRecord,
  TrainingJobCallbackPayload,
  TrainingJobEpochMetric,
  TrainingJobHyperparameters,
  TrainingJobLogEntry,
  TrainingJobMetrics,
  TrainingJobStatus,
  TrainingRunRecord,
} from "../../../types/developerDashboard";
import { buildColabNotebook } from "./ColabNotebookBuilder";
import {
  developerDashboardService,
  type DeveloperDashboardService,
} from "./DeveloperDashboardService";
import {
  developerDatasetExportStore,
  type DatasetExportHistoryStore,
} from "./DeveloperDatasetExportStore";
import {
  HttpEc2TrainingDispatcher,
  type Ec2TrainingDispatcher,
} from "./Ec2TrainingDispatcher";
import {
  createSupabaseEc2TrainingJobRepository,
  toPublicRecord,
  type Ec2TrainingJobRepository,
  type StoredEc2TrainingJobRecord,
} from "./Ec2TrainingJobStore";

const CALLBACK_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_LOGS_PER_JOB = 200;
const MAX_EPOCH_HISTORY = 250;
const SAFE_IDENTIFIER_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

const HYPERPARAMETER_LIMITS = {
  minEpochs: 1,
  maxEpochs: 200,
  minBatchSize: 1,
  maxBatchSize: 256,
  minLearningRate: 0.000001,
  maxLearningRate: 1,
  minValidationSplit: 0.05,
  maxValidationSplit: 0.5,
} as const;

const ALLOWED_STATUSES = new Set<TrainingJobStatus>([
  "queued",
  "preparing",
  "downloading_dataset",
  "training",
  "evaluating",
  "packaging",
  "uploading_results",
  "completed",
  "failed",
  "cancelled",
]);

const TERMINAL_STATUSES = new Set<TrainingJobStatus>(["completed", "failed", "cancelled"]);

export class Ec2TrainingError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "Ec2TrainingError";
  }
}

export interface PreparedTrainingDataset {
  exportId: string;
  recordCount: number;
  downloadToken: string;
}

export interface Ec2TrainingConfigProvider {
  ec2TrainingEnabled: boolean;
  ec2TrainingWorkerUrl: string;
  ec2TrainingSharedSecret: string;
  ec2TrainingCallbackBaseUrl: string;
  ec2TrainingRegion: string;
  ec2TrainingDefaultInstanceType: string;
  ec2TrainingAllowedInstanceTypes: string[];
  ec2TrainingRequestTimeoutMs: number;
}

export interface Ec2TrainingJobServiceDependencies {
  repository: Ec2TrainingJobRepository;
  dispatcher: Ec2TrainingDispatcher;
  config: () => Ec2TrainingConfigProvider;
  prepareDataset: (
    ownerId: string,
    filters: DeveloperDatasetFilters,
  ) => Promise<PreparedTrainingDataset>;
  importTrainingRun: (zipPath: string) => Promise<TrainingRunRecord>;
  now?: () => number;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function tokensMatch(providedToken: string, expectedHash: string): boolean {
  const providedHash = Buffer.from(hashToken(providedToken), "hex");
  const storedHash = Buffer.from(expectedHash, "hex");
  if (providedHash.length !== storedHash.length) {
    return false;
  }
  return timingSafeEqual(providedHash, storedHash);
}

function assertSafeIdentifier(value: unknown, label: string): string {
  if (typeof value !== "string") {
    throw new Ec2TrainingError(400, `${label} is required`);
  }
  const trimmed = value.trim();
  if (!SAFE_IDENTIFIER_RE.test(trimmed)) {
    throw new Ec2TrainingError(
      400,
      `${label} must start with a letter or number and contain only letters, numbers, '.', '_', or '-' (max 80 chars)`,
    );
  }
  return trimmed;
}

function validateHyperparameters(raw: unknown): TrainingJobHyperparameters {
  if (!raw || typeof raw !== "object") {
    throw new Ec2TrainingError(400, "hyperparameters are required");
  }
  const input = raw as Record<string, unknown>;
  const epochs = Number(input.epochs);
  const batchSize = Number(input.batchSize);
  const learningRate = Number(input.learningRate);
  const validationSplit = Number(input.validationSplit);

  if (!Number.isInteger(epochs) || epochs < HYPERPARAMETER_LIMITS.minEpochs || epochs > HYPERPARAMETER_LIMITS.maxEpochs) {
    throw new Ec2TrainingError(
      400,
      `epochs must be an integer between ${HYPERPARAMETER_LIMITS.minEpochs} and ${HYPERPARAMETER_LIMITS.maxEpochs}`,
    );
  }
  if (!Number.isInteger(batchSize) || batchSize < HYPERPARAMETER_LIMITS.minBatchSize || batchSize > HYPERPARAMETER_LIMITS.maxBatchSize) {
    throw new Ec2TrainingError(
      400,
      `batchSize must be an integer between ${HYPERPARAMETER_LIMITS.minBatchSize} and ${HYPERPARAMETER_LIMITS.maxBatchSize}`,
    );
  }
  if (
    !Number.isFinite(learningRate)
    || learningRate < HYPERPARAMETER_LIMITS.minLearningRate
    || learningRate > HYPERPARAMETER_LIMITS.maxLearningRate
  ) {
    throw new Ec2TrainingError(
      400,
      `learningRate must be between ${HYPERPARAMETER_LIMITS.minLearningRate} and ${HYPERPARAMETER_LIMITS.maxLearningRate}`,
    );
  }
  if (
    !Number.isFinite(validationSplit)
    || validationSplit < HYPERPARAMETER_LIMITS.minValidationSplit
    || validationSplit > HYPERPARAMETER_LIMITS.maxValidationSplit
  ) {
    throw new Ec2TrainingError(
      400,
      `validationSplit must be between ${HYPERPARAMETER_LIMITS.minValidationSplit} and ${HYPERPARAMETER_LIMITS.maxValidationSplit}`,
    );
  }

  let seed: number | undefined;
  if (input.seed !== undefined && input.seed !== null && input.seed !== "") {
    const parsedSeed = Number(input.seed);
    if (!Number.isInteger(parsedSeed) || parsedSeed < 0 || parsedSeed > 2_147_483_647) {
      throw new Ec2TrainingError(400, "seed must be a non-negative integer");
    }
    seed = parsedSeed;
  }

  return {
    epochs,
    batchSize,
    learningRate,
    validationSplit,
    ...(seed === undefined ? {} : { seed }),
  };
}

function normalizeDatasetFilters(raw?: Partial<DeveloperDatasetFilters>): DeveloperDatasetFilters {
  const filters: DeveloperDatasetFilters = {
    limit: 10_000,
    offset: 0,
  };
  if (!raw || typeof raw !== "object") {
    return filters;
  }
  if (typeof raw.meatType === "string" && raw.meatType.trim()) filters.meatType = raw.meatType.trim();
  if (typeof raw.classification === "string" && raw.classification.trim()) filters.classification = raw.classification.trim();
  if (typeof raw.inspector === "string" && raw.inspector.trim()) filters.inspector = raw.inspector.trim();
  if (typeof raw.location === "string" && raw.location.trim()) filters.location = raw.location.trim();
  if (typeof raw.hasImage === "boolean") filters.hasImage = raw.hasImage;
  if (typeof raw.dateFrom === "string" && raw.dateFrom.trim()) filters.dateFrom = raw.dateFrom.trim();
  if (typeof raw.dateTo === "string" && raw.dateTo.trim()) filters.dateTo = raw.dateTo.trim();
  return filters;
}

function isUnitMetric(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function buildRunId(modelFamily: string, modelVersion: string, nowMs: number): string {
  const slug = `${modelFamily}-${modelVersion}`
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const stamp = new Date(nowMs).toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const suffix = randomBytes(3).toString("hex");
  return `${slug || "ec2-run"}-${stamp}-${suffix}`;
}

function resolveMissingConfiguration(config: Ec2TrainingConfigProvider): string[] {
  const missing: string[] = [];
  if (!config.ec2TrainingEnabled) missing.push("EC2_TRAINING_ENABLED=true");
  if (!config.ec2TrainingWorkerUrl) missing.push("EC2_TRAINING_WORKER_URL");
  if (!config.ec2TrainingSharedSecret) missing.push("EC2_TRAINING_SHARED_SECRET");
  return missing;
}

function createDefaultPrepareDataset(
  dashboard: Pick<DeveloperDashboardService, "exportDatasetZip">,
  exportStore: DatasetExportHistoryStore,
) {
  return async (ownerId: string, filters: DeveloperDatasetFilters): Promise<PreparedTrainingDataset> => {
    const exportId = randomUUID();
    const archive = await dashboard.exportDatasetZip(filters);
    try {
      await exportStore.saveCompletedExport({
        exportId,
        ownerId,
        filename: archive.filename,
        archivePath: archive.path,
        size: archive.size,
        recordCount: archive.recordCount,
        filters: { ...filters },
      });
    } finally {
      await rm(archive.directory, { recursive: true, force: true }).catch(() => undefined);
    }

    const access = await exportStore.createDownloadAccess(exportId, ownerId);
    return {
      exportId,
      recordCount: archive.recordCount,
      downloadToken: access.token,
    };
  };
}

function createDefaultDependencies(): Ec2TrainingJobServiceDependencies {
  return {
    repository: createSupabaseEc2TrainingJobRepository(),
    dispatcher: new HttpEc2TrainingDispatcher({
      workerUrl: Config.getInstance().ec2TrainingWorkerUrl,
      sharedSecret: Config.getInstance().ec2TrainingSharedSecret,
      timeoutMs: Config.getInstance().ec2TrainingRequestTimeoutMs,
    }),
    config: () => Config.getInstance(),
    prepareDataset: createDefaultPrepareDataset(developerDashboardService, developerDatasetExportStore),
    importTrainingRun: (zipPath) => developerDashboardService.importTrainingRunPackage(zipPath),
  };
}

export class Ec2TrainingJobService {
  private static instance: Ec2TrainingJobService;
  private readonly now: () => number;

  constructor(private readonly deps: Ec2TrainingJobServiceDependencies = createDefaultDependencies()) {
    this.now = deps.now ?? Date.now;
  }

  static getInstance(): Ec2TrainingJobService {
    if (!Ec2TrainingJobService.instance) {
      Ec2TrainingJobService.instance = new Ec2TrainingJobService();
    }
    return Ec2TrainingJobService.instance;
  }

  getConfig(): Ec2TrainingConfigResponse {
    const config = this.deps.config();
    const missingConfiguration = resolveMissingConfiguration(config);
    return {
      enabled: config.ec2TrainingEnabled,
      configured: missingConfiguration.length === 0,
      region: config.ec2TrainingRegion,
      defaultInstanceType: config.ec2TrainingDefaultInstanceType,
      allowedInstanceTypes: [...config.ec2TrainingAllowedInstanceTypes],
      missingConfiguration,
      limits: { ...HYPERPARAMETER_LIMITS },
    };
  }

  async listJobs(ownerId: string): Promise<Ec2TrainingJobRecord[]> {
    const records = await this.deps.repository.listByOwner(ownerId);
    return records.map(toPublicRecord);
  }

  async getJob(jobId: string, ownerId: string): Promise<Ec2TrainingJobRecord> {
    const record = await this.deps.repository.findByIdAndOwner(jobId, ownerId);
    if (!record) {
      throw new Ec2TrainingError(404, "Training job not found");
    }
    return toPublicRecord(record);
  }

  async createAndStartJob(
    ownerId: string,
    input: CreateEc2TrainingJobInput,
    requestBaseUrl: string,
  ): Promise<Ec2TrainingJobRecord> {
    const config = this.deps.config();
    const missingConfiguration = resolveMissingConfiguration(config);
    if (missingConfiguration.length > 0) {
      throw new Ec2TrainingError(
        503,
        `AWS EC2 training worker is not deployed yet (missing: ${missingConfiguration.join(", ")})`,
      );
    }

    const modelFamily = assertSafeIdentifier(input.modelFamily, "modelFamily");
    const modelVariant = assertSafeIdentifier(input.modelVariant, "modelVariant");
    const modelVersion = assertSafeIdentifier(input.modelVersion, "modelVersion");
    const datasetName = assertSafeIdentifier(input.datasetName, "datasetName");
    const hyperparameters = validateHyperparameters(input.hyperparameters);
    const datasetFilters = normalizeDatasetFilters(input.datasetFilters);
    const instanceType = input.instanceType?.trim() || config.ec2TrainingDefaultInstanceType;

    if (!config.ec2TrainingAllowedInstanceTypes.includes(instanceType)) {
      throw new Ec2TrainingError(
        400,
        `instanceType must be one of: ${config.ec2TrainingAllowedInstanceTypes.join(", ")}`,
      );
    }

    const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, 1_000) : "";
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const jobId = randomUUID();
    const runId = buildRunId(modelFamily, modelVersion, nowMs);
    const callbackToken = randomBytes(32).toString("base64url");
    const callbackBaseUrl = (config.ec2TrainingCallbackBaseUrl || requestBaseUrl).replace(/\/+$/, "");

    const preparedDataset = await this.deps.prepareDataset(ownerId, datasetFilters);

    const record: StoredEc2TrainingJobRecord = {
      jobId,
      ownerId,
      runId,
      status: "queued",
      provider: "aws_ec2",
      instanceType,
      modelFamily,
      modelVariant,
      modelVersion,
      datasetName,
      datasetExportId: preparedDataset.exportId,
      datasetFilters,
      datasetRecordCount: preparedDataset.recordCount,
      hyperparameters,
      progressPercent: 0,
      stage: "queued",
      currentEpoch: 0,
      totalEpochs: hyperparameters.epochs,
      metrics: null,
      epochHistory: [],
      logs: [
        {
          timestamp: nowIso,
          level: "info",
          message: `Prepared dataset export (${preparedDataset.recordCount} records). Dispatching to AWS EC2 (${instanceType})...`,
        },
      ],
      notes,
      ec2InstanceId: null,
      workerJobId: null,
      callbackTokenHash: hashToken(callbackToken),
      callbackTokenExpiresAt: new Date(nowMs + CALLBACK_TOKEN_TTL_MS).toISOString(),
      resultManifestPath: null,
      resultArtifactPaths: [],
      errorMessage: null,
      createdAt: nowIso,
      startedAt: null,
      completedAt: null,
      updatedAt: nowIso,
    };

    await this.deps.repository.insert(record);

    const encodedJobId = encodeURIComponent(jobId);
    const encodedExportId = encodeURIComponent(preparedDataset.exportId);
    const datasetDownloadUrl =
      `${callbackBaseUrl}/api/developer-dashboard/datasets/exports/${encodedExportId}/download`
      + `?token=${encodeURIComponent(preparedDataset.downloadToken)}`;
    const callbackUrl = `${callbackBaseUrl}/api/developer-dashboard/training-jobs/${encodedJobId}/callback`;
    const resultsUploadUrl = `${callbackBaseUrl}/api/developer-dashboard/training-jobs/${encodedJobId}/results`;

    try {
      const dispatchResult = await this.deps.dispatcher.dispatchJob({
        jobId,
        runId,
        modelFamily,
        modelVariant,
        modelVersion,
        datasetName,
        datasetRecordCount: preparedDataset.recordCount,
        datasetDownloadUrl,
        instanceType,
        region: config.ec2TrainingRegion,
        hyperparameters,
        notes,
        callbackUrl,
        resultsUploadUrl,
        callbackToken,
      });

      const updated = await this.deps.repository.update(jobId, {
        status: "preparing",
        stage: "dispatched_to_ec2",
        workerJobId: dispatchResult.workerJobId ?? null,
        ec2InstanceId: dispatchResult.ec2InstanceId ?? null,
        startedAt: nowIso,
        logs: [
          ...record.logs,
          {
            timestamp: new Date(this.now()).toISOString(),
            level: "info",
            message: dispatchResult.ec2InstanceId
              ? `Dispatched to EC2 instance ${dispatchResult.ec2InstanceId}.`
              : "Dispatched to EC2 training worker.",
          },
        ],
        updatedAt: new Date(this.now()).toISOString(),
      });
      return toPublicRecord(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to dispatch training job to AWS EC2";
      await this.deps.repository.update(jobId, {
        status: "failed",
        stage: "dispatch_failed",
        errorMessage: message,
        completedAt: new Date(this.now()).toISOString(),
        logs: [
          ...record.logs,
          {
            timestamp: new Date(this.now()).toISOString(),
            level: "error",
            message,
          },
        ],
        updatedAt: new Date(this.now()).toISOString(),
      });
      throw new Ec2TrainingError(502, message);
    }
  }

  async createColabSession(
    ownerId: string,
    input: CreateColabTrainingJobInput,
    requestBaseUrl: string,
  ): Promise<ColabTrainingSessionResponse> {
    const config = this.deps.config();
    const modelFamily = assertSafeIdentifier(input.modelFamily, "modelFamily");
    const modelVariant = assertSafeIdentifier(input.modelVariant, "modelVariant");
    const modelVersion = assertSafeIdentifier(input.modelVersion, "modelVersion");
    const datasetName = assertSafeIdentifier(input.datasetName, "datasetName");
    const hyperparameters = validateHyperparameters(input.hyperparameters);
    const datasetFilters = normalizeDatasetFilters(input.datasetFilters);
    const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, 1_000) : "";

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const jobId = randomUUID();
    const runId = buildRunId(`${modelFamily}-colab`, modelVersion, nowMs);
    const callbackToken = randomBytes(32).toString("base64url");
    const callbackTokenExpiresAt = new Date(nowMs + CALLBACK_TOKEN_TTL_MS).toISOString();
    const callbackBaseUrl = (config.ec2TrainingCallbackBaseUrl || requestBaseUrl).replace(/\/+$/, "");

    const preparedDataset = await this.deps.prepareDataset(ownerId, datasetFilters);

    const record: StoredEc2TrainingJobRecord = {
      jobId,
      ownerId,
      runId,
      status: "queued",
      provider: "google_colab",
      instanceType: "colab-t4",
      modelFamily,
      modelVariant,
      modelVersion,
      datasetName,
      datasetExportId: preparedDataset.exportId,
      datasetFilters,
      datasetRecordCount: preparedDataset.recordCount,
      hyperparameters,
      progressPercent: 0,
      stage: "awaiting_colab_run",
      currentEpoch: 0,
      totalEpochs: hyperparameters.epochs,
      metrics: null,
      epochHistory: [],
      logs: [
        {
          timestamp: nowIso,
          level: "info",
          message: `Prepared dataset export (${preparedDataset.recordCount} records). Waiting for Google Colab notebook to run.`,
        },
      ],
      notes,
      ec2InstanceId: null,
      workerJobId: null,
      callbackTokenHash: hashToken(callbackToken),
      callbackTokenExpiresAt,
      resultManifestPath: null,
      resultArtifactPaths: [],
      errorMessage: null,
      createdAt: nowIso,
      startedAt: null,
      completedAt: null,
      updatedAt: nowIso,
    };

    await this.deps.repository.insert(record);

    const encodedJobId = encodeURIComponent(jobId);
    const encodedExportId = encodeURIComponent(preparedDataset.exportId);
    const datasetDownloadUrl =
      `${callbackBaseUrl}/api/developer-dashboard/datasets/exports/${encodedExportId}/download`
      + `?token=${encodeURIComponent(preparedDataset.downloadToken)}`;
    const callbackUrl = `${callbackBaseUrl}/api/developer-dashboard/training-jobs/${encodedJobId}/callback`;
    const resultsUploadUrl = `${callbackBaseUrl}/api/developer-dashboard/training-jobs/${encodedJobId}/results`;

    const notebook = buildColabNotebook({
      jobId,
      runId,
      modelFamily,
      modelVariant,
      modelVersion,
      datasetName,
      datasetRecordCount: preparedDataset.recordCount,
      datasetDownloadUrl,
      callbackUrl,
      resultsUploadUrl,
      callbackToken,
      hyperparameters,
      notes,
    });

    return {
      job: toPublicRecord(record),
      notebookFilename: notebook.filename,
      notebookJson: notebook.notebookJson,
      bootstrapSnippet: notebook.bootstrapSnippet,
      colabLaunchUrl: notebook.colabLaunchUrl,
      callbackTokenExpiresAt,
    };
  }

  async cancelJob(jobId: string, ownerId: string): Promise<Ec2TrainingJobRecord> {
    const job = await this.deps.repository.findByIdAndOwner(jobId, ownerId);
    if (!job) {
      throw new Ec2TrainingError(404, "Training job not found");
    }
    if (TERMINAL_STATUSES.has(job.status)) {
      throw new Ec2TrainingError(409, `Training job is already ${job.status}`);
    }

    const nowIso = new Date(this.now()).toISOString();
    let cancelNote = "Cancellation requested by developer.";
    if (job.provider === "aws_ec2") {
      try {
        await this.deps.dispatcher.cancelJob(job.jobId, job.workerJobId);
      } catch (error) {
        cancelNote = `Marked cancelled locally; worker notification failed: ${
          error instanceof Error ? error.message : "unknown error"
        }`;
      }
    } else {
      cancelNote = "Marked cancelled in MeatLens. Stop the running cell in Google Colab if it is still executing.";
    }

    const updated = await this.deps.repository.update(job.jobId, {
      status: "cancelled",
      stage: "cancelled",
      completedAt: nowIso,
      logs: appendLog(job.logs, { timestamp: nowIso, level: "warn", message: cancelNote }),
      updatedAt: nowIso,
    });
    return toPublicRecord(updated);
  }

  async verifyCallbackAuthorization(jobId: string, bearerToken: string): Promise<void> {
    await this.verifyWorkerToken(jobId, bearerToken);
  }

  private async verifyWorkerToken(jobId: string, bearerToken: string): Promise<StoredEc2TrainingJobRecord> {
    const trimmed = bearerToken.trim();
    if (trimmed.length < 32) {
      throw new Ec2TrainingError(401, "Valid worker callback token is required");
    }
    const job = await this.deps.repository.findById(jobId);
    if (!job) {
      throw new Ec2TrainingError(404, "Training job not found");
    }
    if (Date.parse(job.callbackTokenExpiresAt) <= this.now()) {
      throw new Ec2TrainingError(401, "Worker callback token has expired");
    }
    if (!tokensMatch(trimmed, job.callbackTokenHash)) {
      throw new Ec2TrainingError(401, "Invalid worker callback token");
    }
    return job;
  }

  async handleWorkerCallback(
    jobId: string,
    bearerToken: string,
    payload: TrainingJobCallbackPayload,
  ): Promise<Ec2TrainingJobRecord> {
    const job = await this.verifyWorkerToken(jobId, bearerToken);
    if (TERMINAL_STATUSES.has(job.status)) {
      return toPublicRecord(job);
    }

    const nowIso = new Date(this.now()).toISOString();
    const nextStatus = payload.status;
    if (nextStatus !== undefined && !ALLOWED_STATUSES.has(nextStatus)) {
      throw new Ec2TrainingError(400, `Unsupported training job status: ${String(nextStatus)}`);
    }

    const patch: Partial<StoredEc2TrainingJobRecord> = {
      updatedAt: nowIso,
    };

    if (nextStatus) {
      patch.status = nextStatus;
      if (!job.startedAt && nextStatus !== "queued") {
        patch.startedAt = nowIso;
      }
      if (TERMINAL_STATUSES.has(nextStatus)) {
        patch.completedAt = nowIso;
      }
    }

    if (typeof payload.stage === "string" && payload.stage.trim()) {
      patch.stage = payload.stage.trim().slice(0, 80);
    }
    if (typeof payload.progressPercent === "number" && Number.isFinite(payload.progressPercent)) {
      patch.progressPercent = Math.min(100, Math.max(0, Math.round(payload.progressPercent)));
    }
    if (typeof payload.currentEpoch === "number" && Number.isInteger(payload.currentEpoch) && payload.currentEpoch >= 0) {
      patch.currentEpoch = payload.currentEpoch;
    }
    if (typeof payload.totalEpochs === "number" && Number.isInteger(payload.totalEpochs) && payload.totalEpochs >= 1) {
      patch.totalEpochs = payload.totalEpochs;
    }
    if (
      typeof payload.datasetRecordCount === "number"
      && Number.isInteger(payload.datasetRecordCount)
      && payload.datasetRecordCount >= 0
    ) {
      patch.datasetRecordCount = payload.datasetRecordCount;
    }
    if (typeof payload.ec2InstanceId === "string" && payload.ec2InstanceId.trim()) {
      patch.ec2InstanceId = payload.ec2InstanceId.trim().slice(0, 80);
    }
    if (typeof payload.workerJobId === "string" && payload.workerJobId.trim()) {
      patch.workerJobId = payload.workerJobId.trim().slice(0, 120);
    }
    if (typeof payload.errorMessage === "string" && payload.errorMessage.trim()) {
      patch.errorMessage = payload.errorMessage.trim().slice(0, 2_000);
    }

    if (payload.metrics && typeof payload.metrics === "object") {
      for (const key of ["accuracy", "precision", "recall", "f1Score"] as const) {
        const value = payload.metrics[key];
        if (value !== undefined && !isUnitMetric(value)) {
          throw new Ec2TrainingError(400, `metrics.${key} must be a number between 0 and 1`);
        }
      }
      const merged: TrainingJobMetrics = {
        accuracy: isUnitMetric(payload.metrics.accuracy) ? payload.metrics.accuracy : (job.metrics?.accuracy ?? 0),
        precision: isUnitMetric(payload.metrics.precision) ? payload.metrics.precision : (job.metrics?.precision ?? 0),
        recall: isUnitMetric(payload.metrics.recall) ? payload.metrics.recall : (job.metrics?.recall ?? 0),
        f1Score: isUnitMetric(payload.metrics.f1Score) ? payload.metrics.f1Score : (job.metrics?.f1Score ?? 0),
      };
      patch.metrics = merged;
    }

    if (payload.epochMetric && typeof payload.epochMetric === "object" && Number.isInteger(payload.epochMetric.epoch)) {
      const entry: TrainingJobEpochMetric = {
        epoch: payload.epochMetric.epoch,
        ...(typeof payload.epochMetric.loss === "number" && Number.isFinite(payload.epochMetric.loss)
          ? { loss: payload.epochMetric.loss }
          : {}),
        ...(isUnitMetric(payload.epochMetric.accuracy) ? { accuracy: payload.epochMetric.accuracy } : {}),
        ...(typeof payload.epochMetric.valLoss === "number" && Number.isFinite(payload.epochMetric.valLoss)
          ? { valLoss: payload.epochMetric.valLoss }
          : {}),
        ...(isUnitMetric(payload.epochMetric.valAccuracy) ? { valAccuracy: payload.epochMetric.valAccuracy } : {}),
        recordedAt: nowIso,
      };
      const filtered = job.epochHistory.filter((item) => item.epoch !== entry.epoch);
      patch.epochHistory = [...filtered, entry].slice(-MAX_EPOCH_HISTORY);
    }

    if (payload.log && typeof payload.log.message === "string" && payload.log.message.trim()) {
      const level = payload.log.level === "warn" || payload.log.level === "error" ? payload.log.level : "info";
      patch.logs = appendLog(job.logs, {
        timestamp: nowIso,
        level,
        message: payload.log.message.trim().slice(0, 1_000),
      });
    }

    const updated = await this.deps.repository.update(job.jobId, patch);
    return toPublicRecord(updated);
  }

  async importWorkerResults(
    jobId: string,
    bearerToken: string,
    zipPath: string,
  ): Promise<{ job: Ec2TrainingJobRecord; run: TrainingRunRecord }> {
    const job = await this.verifyWorkerToken(jobId, bearerToken);
    if (job.status === "cancelled" || job.status === "completed") {
      throw new Ec2TrainingError(409, `Training job is already ${job.status}`);
    }

    const run = await this.deps.importTrainingRun(zipPath);
    const nowIso = new Date(this.now()).toISOString();
    const updated = await this.deps.repository.update(job.jobId, {
      status: "completed",
      stage: "completed",
      progressPercent: 100,
      metrics: { ...run.metrics },
      datasetRecordCount: run.datasetRecordCount,
      resultManifestPath: run.manifestPath,
      resultArtifactPaths: run.artifactPaths,
      completedAt: nowIso,
      logs: appendLog(job.logs, {
        timestamp: nowIso,
        level: "info",
        message: `Imported training run ${run.runId} (accuracy ${(run.metrics.accuracy * 100).toFixed(1)}%).`,
      }),
      updatedAt: nowIso,
    });
    return {
      job: toPublicRecord(updated),
      run,
    };
  }
}

function appendLog(existing: TrainingJobLogEntry[], entry: TrainingJobLogEntry): TrainingJobLogEntry[] {
  return [...existing, entry].slice(-MAX_LOGS_PER_JOB);
}

export const ec2TrainingJobService = Ec2TrainingJobService.getInstance();
