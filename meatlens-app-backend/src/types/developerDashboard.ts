import type { Inspection } from "./inspection";

export interface DeveloperOverviewMetricPoint {
  runId: string;
  createdAt: string;
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  datasetRecordCount: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
}

export interface InAppClassBreakdown {
  class: string;
  modelIdentifiedCount: number;
  actualCount: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
}

export interface InAppMeatTypeBreakdown {
  meatType: string;
  totalCount: number;
  correctCount: number;
  accuracy: number;
}

export interface InAppModelMetrics {
  totalEvaluated: number;
  correctlyIdentified: number;
  incorrectlyIdentified: number;
  inAppAccuracy: number;
  inAppPrecision: number;
  inAppRecall: number;
  inAppF1Score: number;
  classBreakdown: InAppClassBreakdown[];
  meatTypeBreakdown: InAppMeatTypeBreakdown[];
}

export interface DeveloperOverviewResponse {
  highlightedFamilies: {
    mobilenetv2: DeveloperOverviewMetricPoint | null;
    mobilenetv3: DeveloperOverviewMetricPoint | null;
  };
  latestRuns: DeveloperOverviewMetricPoint[];
  inAppMetrics: InAppModelMetrics;
}

export interface DeveloperDatasetFilters {
  limit: number;
  offset: number;
  meatType?: string;
  classification?: string;
  inspector?: string;
  location?: string;
  hasImage?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

export type DeveloperDatasetClassification = Inspection["classification"];

export interface DeveloperDatasetListResponse {
  items: Inspection[];
  total: number;
  limit: number;
  offset: number;
}

export interface TrainingRunManifest {
  runId: string;
  createdAt: string;
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  datasetRecordCount: number;
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
  };
  notes?: string;
  artifactDescriptors?: Array<{ path: string; label: string }>;
}

export interface TrainingRunRecord extends TrainingRunManifest {
  manifestPath: string;
  artifactPaths: string[];
}

export interface DatasetExportManifest {
  exportedAt: string;
  filters: DeveloperDatasetFilters;
  totalRecordCount: number;
  exportedRecordCount: number;
  imageCount: number;
  rowsMissingImages: string[];
}

export type TrainingJobProvider = "aws_ec2" | "google_colab";

export type TrainingJobStatus =
  | "queued"
  | "preparing"
  | "downloading_dataset"
  | "training"
  | "evaluating"
  | "packaging"
  | "uploading_results"
  | "completed"
  | "failed"
  | "cancelled";

export interface TrainingJobHyperparameters {
  epochs: number;
  batchSize: number;
  learningRate: number;
  validationSplit: number;
  seed?: number;
}

export interface TrainingJobMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
}

export interface TrainingJobEpochMetric {
  epoch: number;
  loss?: number;
  accuracy?: number;
  valLoss?: number;
  valAccuracy?: number;
  recordedAt: string;
}

export interface TrainingJobLogEntry {
  timestamp: string;
  level: "info" | "warn" | "error";
  message: string;
}

export interface Ec2TrainingJobRecord {
  jobId: string;
  ownerId: string;
  runId: string;
  status: TrainingJobStatus;
  provider: TrainingJobProvider;
  instanceType: string;
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  datasetExportId: string | null;
  datasetFilters: DeveloperDatasetFilters;
  datasetRecordCount: number | null;
  hyperparameters: TrainingJobHyperparameters;
  progressPercent: number;
  stage: string;
  currentEpoch: number;
  totalEpochs: number;
  metrics: TrainingJobMetrics | null;
  epochHistory: TrainingJobEpochMetric[];
  logs: TrainingJobLogEntry[];
  notes: string;
  ec2InstanceId: string | null;
  workerJobId: string | null;
  resultManifestPath: string | null;
  resultArtifactPaths: string[];
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface Ec2TrainingConfigResponse {
  enabled: boolean;
  configured: boolean;
  region: string;
  defaultInstanceType: string;
  allowedInstanceTypes: string[];
  missingConfiguration: string[];
  limits: {
    minEpochs: number;
    maxEpochs: number;
    minBatchSize: number;
    maxBatchSize: number;
    minLearningRate: number;
    maxLearningRate: number;
    minValidationSplit: number;
    maxValidationSplit: number;
  };
}

export interface CreateEc2TrainingJobInput {
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  instanceType?: string;
  datasetFilters?: Partial<DeveloperDatasetFilters>;
  hyperparameters: TrainingJobHyperparameters;
  notes?: string;
}

export interface TrainingJobCallbackPayload {
  status?: TrainingJobStatus;
  stage?: string;
  progressPercent?: number;
  currentEpoch?: number;
  totalEpochs?: number;
  datasetRecordCount?: number;
  ec2InstanceId?: string;
  workerJobId?: string;
  metrics?: Partial<TrainingJobMetrics>;
  epochMetric?: {
    epoch: number;
    loss?: number;
    accuracy?: number;
    valLoss?: number;
    valAccuracy?: number;
  };
  log?: {
    level?: "info" | "warn" | "error";
    message: string;
  };
  errorMessage?: string;
}

export interface CreateColabTrainingJobInput {
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  datasetFilters?: Partial<DeveloperDatasetFilters>;
  hyperparameters: TrainingJobHyperparameters;
  notes?: string;
}

export interface ColabTrainingSessionResponse {
  job: Ec2TrainingJobRecord;
  notebookFilename: string;
  notebookJson: string;
  bootstrapSnippet: string;
  colabLaunchUrl: string;
  callbackTokenExpiresAt: string;
}
