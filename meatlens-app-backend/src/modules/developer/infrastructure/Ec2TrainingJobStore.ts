import { supabase } from "../../../integrations/supabase";
import type {
  DeveloperDatasetFilters,
  Ec2TrainingJobRecord,
  TrainingJobEpochMetric,
  TrainingJobHyperparameters,
  TrainingJobLogEntry,
  TrainingJobMetrics,
  TrainingJobProvider,
  TrainingJobStatus,
} from "../../../types/developerDashboard";

export interface StoredEc2TrainingJobRecord extends Ec2TrainingJobRecord {
  callbackTokenHash: string;
  callbackTokenExpiresAt: string;
}

export interface Ec2TrainingJobRepository {
  insert(record: StoredEc2TrainingJobRecord): Promise<void>;
  listByOwner(ownerId: string, limit?: number): Promise<StoredEc2TrainingJobRecord[]>;
  findByIdAndOwner(jobId: string, ownerId: string): Promise<StoredEc2TrainingJobRecord | null>;
  findById(jobId: string): Promise<StoredEc2TrainingJobRecord | null>;
  update(jobId: string, patch: Partial<StoredEc2TrainingJobRecord>): Promise<StoredEc2TrainingJobRecord>;
}

const DEFAULT_FILTERS: DeveloperDatasetFilters = {
  limit: 10_000,
  offset: 0,
};

const DEFAULT_HYPERPARAMETERS: TrainingJobHyperparameters = {
  epochs: 20,
  batchSize: 32,
  learningRate: 0.001,
  validationSplit: 0.2,
};

function fromRow(row: Record<string, unknown>): StoredEc2TrainingJobRecord {
  const filters = row.dataset_filters && typeof row.dataset_filters === "object"
    ? { ...DEFAULT_FILTERS, ...(row.dataset_filters as Partial<DeveloperDatasetFilters>) }
    : { ...DEFAULT_FILTERS };
  const hyperparameters = row.hyperparameters && typeof row.hyperparameters === "object"
    ? { ...DEFAULT_HYPERPARAMETERS, ...(row.hyperparameters as Partial<TrainingJobHyperparameters>) }
    : { ...DEFAULT_HYPERPARAMETERS };

  return {
    jobId: String(row.job_id),
    ownerId: String(row.owner_id),
    runId: String(row.run_id),
    status: String(row.status) as TrainingJobStatus,
    provider: (row.provider === "google_colab" ? "google_colab" : "aws_ec2") as TrainingJobProvider,
    instanceType: String(row.instance_type),
    modelFamily: String(row.model_family),
    modelVariant: String(row.model_variant),
    modelVersion: String(row.model_version),
    datasetName: String(row.dataset_name),
    datasetExportId: typeof row.dataset_export_id === "string" ? row.dataset_export_id : null,
    datasetFilters: filters,
    datasetRecordCount: typeof row.dataset_record_count === "number"
      ? row.dataset_record_count
      : row.dataset_record_count === null || row.dataset_record_count === undefined
        ? null
        : Number(row.dataset_record_count),
    hyperparameters,
    progressPercent: Number(row.progress_percent ?? 0),
    stage: String(row.stage ?? "queued"),
    currentEpoch: Number(row.current_epoch ?? 0),
    totalEpochs: Number(row.total_epochs ?? hyperparameters.epochs),
    metrics: row.metrics && typeof row.metrics === "object"
      ? (row.metrics as TrainingJobMetrics)
      : null,
    epochHistory: Array.isArray(row.epoch_history)
      ? (row.epoch_history as TrainingJobEpochMetric[])
      : [],
    logs: Array.isArray(row.logs)
      ? (row.logs as TrainingJobLogEntry[])
      : [],
    notes: typeof row.notes === "string" ? row.notes : "",
    ec2InstanceId: typeof row.ec2_instance_id === "string" ? row.ec2_instance_id : null,
    workerJobId: typeof row.worker_job_id === "string" ? row.worker_job_id : null,
    callbackTokenHash: String(row.callback_token_hash),
    callbackTokenExpiresAt: String(row.callback_token_expires_at),
    resultManifestPath: typeof row.result_manifest_path === "string" ? row.result_manifest_path : null,
    resultArtifactPaths: Array.isArray(row.result_artifact_paths)
      ? row.result_artifact_paths.filter((entry): entry is string => typeof entry === "string")
      : [],
    errorMessage: typeof row.error_message === "string" ? row.error_message : null,
    createdAt: String(row.created_at),
    startedAt: typeof row.started_at === "string" ? row.started_at : null,
    completedAt: typeof row.completed_at === "string" ? row.completed_at : null,
    updatedAt: String(row.updated_at),
  };
}

function toPublicRecord(record: StoredEc2TrainingJobRecord): Ec2TrainingJobRecord {
  const {
    callbackTokenHash: _callbackTokenHash,
    callbackTokenExpiresAt: _callbackTokenExpiresAt,
    ...publicRecord
  } = record;
  return publicRecord;
}

export function createSupabaseEc2TrainingJobRepository(): Ec2TrainingJobRepository {
  const table = () => supabase.from("developer_training_jobs") as any;

  return {
    async insert(record) {
      const { error } = await table().insert({
        job_id: record.jobId,
        owner_id: record.ownerId,
        run_id: record.runId,
        status: record.status,
        provider: record.provider,
        instance_type: record.instanceType,
        model_family: record.modelFamily,
        model_variant: record.modelVariant,
        model_version: record.modelVersion,
        dataset_name: record.datasetName,
        dataset_export_id: record.datasetExportId,
        dataset_filters: record.datasetFilters,
        dataset_record_count: record.datasetRecordCount,
        hyperparameters: record.hyperparameters,
        progress_percent: record.progressPercent,
        stage: record.stage,
        current_epoch: record.currentEpoch,
        total_epochs: record.totalEpochs,
        metrics: record.metrics,
        epoch_history: record.epochHistory,
        logs: record.logs,
        notes: record.notes,
        ec2_instance_id: record.ec2InstanceId,
        worker_job_id: record.workerJobId,
        callback_token_hash: record.callbackTokenHash,
        callback_token_expires_at: record.callbackTokenExpiresAt,
        result_manifest_path: record.resultManifestPath,
        result_artifact_paths: record.resultArtifactPaths,
        error_message: record.errorMessage,
        created_at: record.createdAt,
        started_at: record.startedAt,
        completed_at: record.completedAt,
        updated_at: record.updatedAt,
      });
      if (error) throw new Error(`Training job insert failed: ${error.message}`);
    },
    async listByOwner(ownerId, limit = 50) {
      const { data, error } = await table()
        .select("*")
        .eq("owner_id", ownerId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw new Error(`Training job list failed: ${error.message}`);
      return (data ?? []).map(fromRow);
    },
    async findByIdAndOwner(jobId, ownerId) {
      const { data, error } = await table()
        .select("*")
        .eq("job_id", jobId)
        .eq("owner_id", ownerId)
        .maybeSingle();
      if (error) throw new Error(`Training job lookup failed: ${error.message}`);
      return data ? fromRow(data) : null;
    },
    async findById(jobId) {
      const { data, error } = await table()
        .select("*")
        .eq("job_id", jobId)
        .maybeSingle();
      if (error) throw new Error(`Training job lookup failed: ${error.message}`);
      return data ? fromRow(data) : null;
    },
    async update(jobId, patch) {
      const payload: Record<string, unknown> = {
        ...(patch.status === undefined ? {} : { status: patch.status }),
        ...(patch.datasetExportId === undefined ? {} : { dataset_export_id: patch.datasetExportId }),
        ...(patch.datasetRecordCount === undefined ? {} : { dataset_record_count: patch.datasetRecordCount }),
        ...(patch.progressPercent === undefined ? {} : { progress_percent: patch.progressPercent }),
        ...(patch.stage === undefined ? {} : { stage: patch.stage }),
        ...(patch.currentEpoch === undefined ? {} : { current_epoch: patch.currentEpoch }),
        ...(patch.totalEpochs === undefined ? {} : { total_epochs: patch.totalEpochs }),
        ...(patch.metrics === undefined ? {} : { metrics: patch.metrics }),
        ...(patch.epochHistory === undefined ? {} : { epoch_history: patch.epochHistory }),
        ...(patch.logs === undefined ? {} : { logs: patch.logs }),
        ...(patch.ec2InstanceId === undefined ? {} : { ec2_instance_id: patch.ec2InstanceId }),
        ...(patch.workerJobId === undefined ? {} : { worker_job_id: patch.workerJobId }),
        ...(patch.resultManifestPath === undefined ? {} : { result_manifest_path: patch.resultManifestPath }),
        ...(patch.resultArtifactPaths === undefined ? {} : { result_artifact_paths: patch.resultArtifactPaths }),
        ...(patch.errorMessage === undefined ? {} : { error_message: patch.errorMessage }),
        ...(patch.startedAt === undefined ? {} : { started_at: patch.startedAt }),
        ...(patch.completedAt === undefined ? {} : { completed_at: patch.completedAt }),
        updated_at: patch.updatedAt ?? new Date().toISOString(),
      };
      const { data, error } = await table()
        .update(payload)
        .eq("job_id", jobId)
        .select("*")
        .single();
      if (error) throw new Error(`Training job update failed: ${error.message}`);
      return fromRow(data);
    },
  };
}

export { toPublicRecord };
