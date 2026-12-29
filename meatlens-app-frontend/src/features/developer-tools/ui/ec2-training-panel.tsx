import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Play,
  RefreshCw,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import type {
  ColabTrainingSessionResponse,
  CreateColabTrainingJobInput,
  CreateEc2TrainingJobInput,
  Ec2TrainingConfigResponse,
  Ec2TrainingJobRecord,
} from "@/entities/developer-metrics";
import {
  CloudTrainingJobsList,
  formatCloudTrainingDate,
} from "./cloud-training-jobs-list";

const DEFAULT_INSTANCE_TYPES = [
  "g4dn.xlarge",
  "g4dn.2xlarge",
  "g5.xlarge",
  "c6i.2xlarge",
  "t3.large",
];

function describeInstanceType(instanceType: string): string {
  if (instanceType.startsWith("g4dn.") || instanceType.startsWith("g5.")) {
    return `${instanceType} (GPU)`;
  }
  return `${instanceType} (CPU)`;
}

function downloadNotebookFile(filename: string, notebookJson: string): void {
  const blob = new Blob([notebookJson], { type: "application/x-ipynb+json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noreferrer";
  anchor.style.display = "none";
  document.body?.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export interface DeveloperEc2TrainingPanelProps {
  config: Ec2TrainingConfigResponse | null;
  jobs: Ec2TrainingJobRecord[];
  isLoading: boolean;
  isStarting: boolean;
  isCreatingColab?: boolean;
  colabSession?: ColabTrainingSessionResponse | null;
  cancellingJobId: string | null;
  onStartJob: (input: CreateEc2TrainingJobInput) => Promise<void>;
  onStartColabJob?: (input: CreateColabTrainingJobInput) => Promise<void>;
  onClearColabSession?: () => void;
  onCancelJob: (jobId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function DeveloperEc2TrainingPanel({
  config,
  jobs,
  isLoading,
  isStarting,
  isCreatingColab = false,
  colabSession = null,
  cancellingJobId,
  onStartJob,
  onStartColabJob,
  onClearColabSession,
  onCancelJob,
  onRefresh,
}: DeveloperEc2TrainingPanelProps) {
  const allowedInstanceTypes = config?.allowedInstanceTypes?.length
    ? config.allowedInstanceTypes
    : DEFAULT_INSTANCE_TYPES;
  const defaultInstanceType = config?.defaultInstanceType || allowedInstanceTypes[0] || "g4dn.xlarge";
  const isReady = Boolean(config?.enabled && config?.configured);

  const [modelFamily, setModelFamily] = useState("mobilenetv3small");
  const [modelVariant, setModelVariant] = useState("cnn_only");
  const [modelVersion, setModelVersion] = useState("v1.0.0");
  const [datasetName, setDatasetName] = useState("meatlens-exported-dataset");
  const [instanceType, setInstanceType] = useState(defaultInstanceType);
  const [epochs, setEpochs] = useState("20");
  const [batchSize, setBatchSize] = useState("32");
  const [learningRate, setLearningRate] = useState("0.001");
  const [validationSplit, setValidationSplit] = useState("0.2");
  const [seed, setSeed] = useState("42");
  const [meatTypeFilter, setMeatTypeFilter] = useState("pork");
  const [hasImageOnly, setHasImageOnly] = useState(true);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const selectedInstanceType = allowedInstanceTypes.includes(instanceType)
    ? instanceType
    : defaultInstanceType;
  const isBusy = isStarting || isCreatingColab;

  function buildValidatedBaseInput(): CreateColabTrainingJobInput | null {
    setFormError(null);
    const parsedEpochs = Number.parseInt(epochs, 10);
    const parsedBatchSize = Number.parseInt(batchSize, 10);
    const parsedLearningRate = Number.parseFloat(learningRate);
    const parsedValidationSplit = Number.parseFloat(validationSplit);
    const parsedSeed = seed.trim() ? Number.parseInt(seed, 10) : undefined;

    if (!modelFamily.trim() || !modelVariant.trim() || !modelVersion.trim() || !datasetName.trim()) {
      setFormError("Model family, variant, version, and dataset name are required.");
      return null;
    }
    if (!Number.isInteger(parsedEpochs) || parsedEpochs < 1 || parsedEpochs > 200) {
      setFormError("Epochs must be a whole number between 1 and 200.");
      return null;
    }
    if (!Number.isInteger(parsedBatchSize) || parsedBatchSize < 1 || parsedBatchSize > 256) {
      setFormError("Batch size must be a whole number between 1 and 256.");
      return null;
    }
    if (!Number.isFinite(parsedLearningRate) || parsedLearningRate <= 0 || parsedLearningRate > 1) {
      setFormError("Learning rate must be between 0.000001 and 1.");
      return null;
    }
    if (!Number.isFinite(parsedValidationSplit) || parsedValidationSplit < 0.05 || parsedValidationSplit > 0.5) {
      setFormError("Validation split must be between 0.05 and 0.5.");
      return null;
    }
    if (parsedSeed !== undefined && (!Number.isInteger(parsedSeed) || parsedSeed < 0)) {
      setFormError("Seed must be a non-negative whole number.");
      return null;
    }

    return {
      modelFamily: modelFamily.trim(),
      modelVariant: modelVariant.trim(),
      modelVersion: modelVersion.trim(),
      datasetName: datasetName.trim(),
      datasetFilters: {
        ...(meatTypeFilter.trim() ? { meatType: meatTypeFilter.trim() } : {}),
        hasImage: hasImageOnly,
      },
      hyperparameters: {
        epochs: parsedEpochs,
        batchSize: parsedBatchSize,
        learningRate: parsedLearningRate,
        validationSplit: parsedValidationSplit,
        ...(parsedSeed === undefined ? {} : { seed: parsedSeed }),
      },
      notes: notes.trim(),
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const baseInput = buildValidatedBaseInput();
    if (!baseInput) return;
    await onStartJob({ ...baseInput, instanceType: selectedInstanceType });
  }

  async function handleLaunchColab() {
    if (!onStartColabJob) return;
    const baseInput = buildValidatedBaseInput();
    if (!baseInput) return;
    setCopiedSnippet(false);
    await onStartColabJob(baseInput);
  }

  async function handleCopySnippet() {
    if (!colabSession) return;
    try {
      await navigator.clipboard.writeText(colabSession.bootstrapSnippet);
      setCopiedSnippet(true);
      globalThis.setTimeout(() => setCopiedSnippet(false), 2_000);
    } catch {
      setCopiedSnippet(false);
    }
  }

  const selectClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-4">
      <Card className="border-border/70 bg-card/90">
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Cloud className="h-4 w-4" />
                In-App Cloud Training (AWS EC2 &amp; Google Colab)
              </CardTitle>
              <CardDescription>
                Export the filtered dataset, train on AWS EC2 or via a pre-linked Google Colab GPU notebook, and automatically import results into Training Runs.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={isReady ? "default" : "outline"} className="gap-1">
                {isReady ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Worker Ready
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Not Deployed Yet
                  </>
                )}
              </Badge>
              <Button type="button" variant="outline" size="sm" onClick={() => void onRefresh()} disabled={isLoading}>
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-4 pt-0">
          {!isReady ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>AWS EC2 training worker is not deployed yet</AlertTitle>
              <AlertDescription className="space-y-1">
                <p>
                  This flow is wired and ready, but launching jobs is disabled until the EC2 worker is deployed and configured on the backend.
                  The existing local / Colab ZIP import flow continues to work normally.
                </p>
                {config?.missingConfiguration?.length ? (
                  <p className="font-mono text-xs text-muted-foreground">
                    Pending env: {config.missingConfiguration.join(", ")}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Deployment blueprint: <code>meatlens-app-intelligence/ec2-training/</code>
                </p>
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                Region: <strong className="text-foreground">{config?.region}</strong>
              </span>
              <span>
                Default instance: <strong className="text-foreground">{config?.defaultInstanceType}</strong>
              </span>
            </div>
          )}

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="ec2-model-family">Model family</Label>
                <select id="ec2-model-family" value={modelFamily} onChange={(e) => setModelFamily(e.target.value)} className={selectClass} disabled={isBusy}>
                  <option value="mobilenetv3small">mobilenetv3small</option>
                  <option value="mobilenetv2">mobilenetv2</option>
                  <option value="resnet50">resnet50</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-model-variant">Variant</Label>
                <Input id="ec2-model-variant" value={modelVariant} onChange={(e) => setModelVariant(e.target.value)} placeholder="cnn_only" disabled={isBusy} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-model-version">Version</Label>
                <Input id="ec2-model-version" value={modelVersion} onChange={(e) => setModelVersion(e.target.value)} placeholder="v1.0.0" disabled={isBusy} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-dataset-name">Dataset name</Label>
                <Input id="ec2-dataset-name" value={datasetName} onChange={(e) => setDatasetName(e.target.value)} placeholder="meatlens-exported-dataset" disabled={isBusy} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="space-y-1.5 lg:col-span-2">
                <Label htmlFor="ec2-instance-type">EC2 instance type</Label>
                <select id="ec2-instance-type" value={selectedInstanceType} onChange={(e) => setInstanceType(e.target.value)} className={selectClass} disabled={isBusy}>
                  {allowedInstanceTypes.map((type) => (
                    <option key={type} value={type}>{describeInstanceType(type)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-epochs">Epochs</Label>
                <Input id="ec2-epochs" type="number" min={1} max={200} value={epochs} onChange={(e) => setEpochs(e.target.value)} disabled={isBusy} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-batch-size">Batch size</Label>
                <Input id="ec2-batch-size" type="number" min={1} max={256} value={batchSize} onChange={(e) => setBatchSize(e.target.value)} disabled={isBusy} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-learning-rate">Learning rate</Label>
                <Input id="ec2-learning-rate" type="number" step="any" min={0.000001} max={1} value={learningRate} onChange={(e) => setLearningRate(e.target.value)} disabled={isBusy} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-val-split">Val split</Label>
                <Input id="ec2-val-split" type="number" step="0.05" min={0.05} max={0.5} value={validationSplit} onChange={(e) => setValidationSplit(e.target.value)} disabled={isBusy} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="ec2-meat-filter">Meat type filter (optional)</Label>
                <select id="ec2-meat-filter" value={meatTypeFilter} onChange={(e) => setMeatTypeFilter(e.target.value)} className={selectClass} disabled={isBusy}>
                  <option value="pork">Pork (validated scope)</option>
                  <option value="">All meat types</option>
                  <option value="beef">Beef (research only)</option>
                  <option value="poultry">Poultry (research only)</option>
                  <option value="fish">Fish (research only)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec2-seed">Random seed (optional)</Label>
                <Input id="ec2-seed" type="number" min={0} value={seed} onChange={(e) => setSeed(e.target.value)} disabled={isBusy} />
              </div>
              <div className="flex items-end pb-2.5">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={hasImageOnly} onCheckedChange={(checked) => setHasImageOnly(checked === true)} disabled={isBusy} />
                  <span>Include records with images only</span>
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ec2-notes">Notes (optional)</Label>
              <Textarea id="ec2-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Experiment goal, dataset snapshot notes, or augmentation changes..." disabled={isBusy} />
            </div>

            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Colab Bridge works immediately (generates a pre-linked notebook that reports live progress back here).
                EC2 runs headlessly once deployed.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {onStartColabJob ? (
                  <Button type="button" variant="outline" disabled={isBusy} onClick={() => void handleLaunchColab()}>
                    <ExternalLink className="mr-1.5 h-4 w-4" />
                    {isCreatingColab ? "Preparing Colab..." : "Launch via Google Colab"}
                  </Button>
                ) : null}
                <Button type="submit" disabled={!isReady || isBusy}>
                  <Play className="mr-1.5 h-4 w-4" />
                  {isStarting ? "Launching..." : "Start EC2 Training"}
                </Button>
              </div>
            </div>
          </form>

          {colabSession ? (
            <div className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-semibold">Google Colab session ready</h4>
                  <p className="text-xs text-muted-foreground">
                    Because Google Colab does not offer a public headless API or allow iframe embedding, upload this generated{" "}
                    <code>.ipynb</code> (or paste the cell) into Colab and click <strong>Run all</strong>. Progress and final ONNX
                    results sync back here automatically.
                  </p>
                </div>
                {onClearColabSession ? (
                  <Button type="button" variant="ghost" size="sm" onClick={onClearColabSession}>
                    <X className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={() => downloadNotebookFile(colabSession.notebookFilename, colabSession.notebookJson)}>
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Download .ipynb
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void handleCopySnippet()}>
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  {copiedSnippet ? "Copied!" : "Copy Colab Cell"}
                </Button>
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href={colabSession.colabLaunchUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    Open Google Colab
                  </a>
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Callback token expires {formatCloudTrainingDate(colabSession.callbackTokenExpiresAt)}. Do not share or commit the downloaded notebook.
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <CloudTrainingJobsList
        jobs={jobs}
        isLoading={isLoading}
        cancellingJobId={cancellingJobId}
        onCancelJob={onCancelJob}
      />
    </div>
  );
}
