import React from "react";
import { Download, UploadCloud } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button, Input } from "@/shared/ui";
import type {
  ColabTrainingSessionResponse,
  CreateColabTrainingJobInput,
  CreateEc2TrainingJobInput,
  Ec2TrainingConfigResponse,
  Ec2TrainingJobRecord,
  ModelReleaseRecord,
  TrainingRunRecord,
} from "@/entities/developer-metrics";
import { DeveloperEc2TrainingPanel } from "./ec2-training-panel";

function formatPercent(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export function DeveloperTrainingSection({
  trainingRuns,
  onImport,
  isImporting,
  isLoading,
  ec2Config = null,
  ec2Jobs = [],
  isLoadingEc2 = false,
  isStartingEc2 = false,
  isCreatingColab = false,
  colabSession = null,
  cancellingEc2JobId = null,
  onStartEc2Job,
  onStartColabJob,
  onClearColabSession,
  onCancelEc2Job,
  onRefreshEc2,
  installedTrainingRunId = null,
  installingTrainingRunId = null,
  onInstallOffline,
  releasedModels = [],
  releasingTrainingRunId = null,
  onReleaseModel,
  onUnreleaseModel,
}: {
  trainingRuns: TrainingRunRecord[];
  onImport: (file: File) => Promise<void>;
  isImporting: boolean;
  isLoading: boolean;
  ec2Config?: Ec2TrainingConfigResponse | null;
  ec2Jobs?: Ec2TrainingJobRecord[];
  isLoadingEc2?: boolean;
  isStartingEc2?: boolean;
  isCreatingColab?: boolean;
  colabSession?: ColabTrainingSessionResponse | null;
  cancellingEc2JobId?: string | null;
  onStartEc2Job?: (input: CreateEc2TrainingJobInput) => Promise<void>;
  onStartColabJob?: (input: CreateColabTrainingJobInput) => Promise<void>;
  onClearColabSession?: () => void;
  onCancelEc2Job?: (jobId: string) => Promise<void>;
  onRefreshEc2?: () => Promise<void>;
  installedTrainingRunId?: string | null;
  installingTrainingRunId?: string | null;
  onInstallOffline?: (runId: string) => Promise<void>;
  releasedModels?: ModelReleaseRecord[];
  releasingTrainingRunId?: string | null;
  onReleaseModel?: (runId: string) => Promise<void>;
  onUnreleaseModel?: (releaseId: string) => Promise<void>;
}) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">Training</h2>
          <p className="text-sm text-muted-foreground">
            Import results from local or Colab training runs, or launch in-app training on AWS EC2.
          </p>
        </div>
        <Badge variant="outline">{trainingRuns.length} runs</Badge>
      </div>

      <Card className="border-border/70 bg-card/90">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <UploadCloud className="h-4 w-4" />
            Import Run Results
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <Input
            type="file"
            accept=".zip,application/zip"
            disabled={isImporting}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void onImport(file);
                event.target.value = "";
              }
            }}
          />
          <p className="text-sm text-muted-foreground">
            Training runs are executed locally. Upload the results ZIP after training completes.
          </p>
        </CardContent>
      </Card>

      {onStartEc2Job && onCancelEc2Job && onRefreshEc2 ? (
        <DeveloperEc2TrainingPanel
          config={ec2Config}
          jobs={ec2Jobs}
          isLoading={isLoadingEc2}
          isStarting={isStartingEc2}
          isCreatingColab={isCreatingColab}
          colabSession={colabSession}
          cancellingJobId={cancellingEc2JobId}
          onStartJob={onStartEc2Job}
          onStartColabJob={onStartColabJob}
          onClearColabSession={onClearColabSession}
          onCancelJob={onCancelEc2Job}
          onRefresh={onRefreshEc2}
        />
      ) : null}

      <div className="grid gap-3">
        {isLoading ? (
          <Card className="border-border/70 bg-card/90">
            <CardContent className="p-6 text-sm text-muted-foreground">Loading training runs...</CardContent>
          </Card>
        ) : null}

        {!isLoading && trainingRuns.length === 0 ? (
          <Card className="border-border/70 bg-card/90">
            <CardContent className="p-6 text-sm text-muted-foreground">No imported training runs yet.</CardContent>
          </Card>
        ) : null}

        {trainingRuns.map((run) => (
          <Card key={run.runId} className="border-border/70 bg-card/90">
            <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-2">
              <div>
                <CardTitle className="text-base">
                  {run.modelFamily} {run.modelVariant}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {run.datasetName} | {formatDate(run.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Badge variant="outline">{run.modelVersion}</Badge>
                {(() => {
                  const release = releasedModels.find((item) => item.runId === run.runId);
                  const canRelease = (run.artifactDescriptors ?? []).some((artifact) =>
                    artifact.path.toLowerCase().endsWith(".onnx")) &&
                    (run.artifactDescriptors ?? []).some((artifact) => {
                      const name = artifact.path.toLowerCase().split(/[\\/]/).pop() ?? "";
                      return name === "model_metadata.json" || name.endsWith("_metadata.json");
                    });
                  if (!canRelease) return null;
                  if (release && onUnreleaseModel) {
                    return (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void onUnreleaseModel(release.releaseId)}
                      >
                        Remove release
                      </Button>
                    );
                  }
                  return onReleaseModel ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={releasingTrainingRunId !== null}
                      onClick={() => void onReleaseModel(run.runId)}
                    >
                      {releasingTrainingRunId === run.runId ? "Releasing..." : "Release to inspectors and admins"}
                    </Button>
                  ) : null;
                })()}
                {onInstallOffline &&
                (run.artifactDescriptors ?? []).some((artifact) => artifact.path.toLowerCase().endsWith(".onnx")) &&
                (run.artifactDescriptors ?? []).some((artifact) => {
                  const name = artifact.path.toLowerCase().split(/[\\/]/).pop() ?? "";
                  return name === "model_metadata.json" || name.endsWith("_metadata.json");
                }) ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={installingTrainingRunId !== null}
                    onClick={() => void onInstallOffline(run.runId)}
                  >
                    <Download className="mr-1.5 h-4 w-4" />
                    {installingTrainingRunId === run.runId
                      ? "Installing..."
                      : installedTrainingRunId === run.runId
                        ? "Installed offline"
                        : "Install offline"}
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 p-4 pt-0 sm:grid-cols-2 xl:grid-cols-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Records</p>
                <p className="font-display text-xl font-semibold">{run.datasetRecordCount}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Accuracy</p>
                <p className="font-display text-xl font-semibold">{formatPercent(run.metrics.accuracy)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Precision</p>
                <p className="font-display text-xl font-semibold">{formatPercent(run.metrics.precision)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Recall</p>
                <p className="font-display text-xl font-semibold">{formatPercent(run.metrics.recall)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">F1 Score</p>
                <p className="font-display text-xl font-semibold">{formatPercent(run.metrics.f1Score)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
