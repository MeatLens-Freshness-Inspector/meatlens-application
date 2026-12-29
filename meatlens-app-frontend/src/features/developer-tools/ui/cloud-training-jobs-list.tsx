import React, { useState } from "react";
import { Square, Terminal } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Progress } from "@/shared/ui/progress";
import type {
  Ec2TrainingJobRecord,
  Ec2TrainingJobStatus,
} from "@/entities/developer-metrics";

const ACTIVE_STATUSES = new Set<Ec2TrainingJobStatus>([
  "queued",
  "preparing",
  "downloading_dataset",
  "training",
  "evaluating",
  "packaging",
  "uploading_results",
]);

function formatPercent(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

export function formatCloudTrainingDate(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function getStatusLabel(status: Ec2TrainingJobStatus): string {
  switch (status) {
    case "queued":
      return "Queued";
    case "preparing":
      return "Preparing EC2";
    case "downloading_dataset":
      return "Downloading dataset";
    case "training":
      return "Training";
    case "evaluating":
      return "Evaluating";
    case "packaging":
      return "Packaging artifacts";
    case "uploading_results":
      return "Uploading results";
    case "completed":
      return "Completed";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

function getStatusBadgeVariant(
  status: Ec2TrainingJobStatus,
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "completed") return "default";
  if (status === "failed") return "destructive";
  if (status === "cancelled") return "outline";
  return "secondary";
}

export function CloudTrainingJobsList({
  jobs,
  isLoading,
  cancellingJobId,
  onCancelJob,
}: {
  jobs: Ec2TrainingJobRecord[];
  isLoading: boolean;
  cancellingJobId: string | null;
  onCancelJob: (jobId: string) => Promise<void>;
}) {
  const [expandedLogJobId, setExpandedLogJobId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-semibold">Cloud Training Jobs</h3>
        <Badge variant="outline">{jobs.length} jobs</Badge>
      </div>

      {isLoading && jobs.length === 0 ? (
        <Card className="border-border/70 bg-card/90">
          <CardContent className="p-4 text-sm text-muted-foreground">Loading EC2 training jobs...</CardContent>
        </Card>
      ) : null}

      {!isLoading && jobs.length === 0 ? (
        <Card className="border-border/70 bg-card/90">
          <CardContent className="p-4 text-sm text-muted-foreground">
            No EC2 training jobs queued yet.
          </CardContent>
        </Card>
      ) : null}

      {jobs.map((job) => {
        const isActive = ACTIVE_STATUSES.has(job.status);
        const isLogsOpen = expandedLogJobId === job.jobId;
        return (
          <Card key={job.jobId} className="border-border/70 bg-card/90">
            <CardHeader className="p-4 pb-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                    <span>
                      {job.modelFamily} {job.modelVariant}
                    </span>
                    <Badge variant="outline">{job.modelVersion}</Badge>
                    <Badge variant="secondary">
                      {job.provider === "google_colab" ? "Google Colab" : "AWS EC2"}
                    </Badge>
                    <Badge variant={getStatusBadgeVariant(job.status)}>{getStatusLabel(job.status)}</Badge>
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {job.datasetName} · {job.instanceType}
                    {job.ec2InstanceId ? ` (${job.ec2InstanceId})` : ""}
                    {" · "}
                    {formatCloudTrainingDate(job.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setExpandedLogJobId(isLogsOpen ? null : job.jobId)}
                  >
                    <Terminal className="mr-1.5 h-3.5 w-3.5" />
                    {isLogsOpen ? "Hide Logs" : `Logs (${job.logs.length})`}
                  </Button>
                  {isActive ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={cancellingJobId === job.jobId}
                      onClick={() => void onCancelJob(job.jobId)}
                    >
                      <Square className="mr-1.5 h-3.5 w-3.5" />
                      {cancellingJobId === job.jobId ? "Cancelling..." : "Cancel"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 p-4 pt-0">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Stage: <strong className="text-foreground">{job.stage}</strong>
                    {job.totalEpochs > 0 ? ` · Epoch ${job.currentEpoch} / ${job.totalEpochs}` : ""}
                  </span>
                  <span>{job.progressPercent}%</span>
                </div>
                <Progress value={job.progressPercent} />
              </div>

              {job.errorMessage ? (
                <p className="text-xs text-destructive">{job.errorMessage}</p>
              ) : null}

              {job.metrics ? (
                <div className="grid gap-2 sm:grid-cols-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">Accuracy</p>
                    <p className="font-display text-lg font-semibold">{formatPercent(job.metrics.accuracy)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">Precision</p>
                    <p className="font-display text-lg font-semibold">{formatPercent(job.metrics.precision)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">Recall</p>
                    <p className="font-display text-lg font-semibold">{formatPercent(job.metrics.recall)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">F1 Score</p>
                    <p className="font-display text-lg font-semibold">{formatPercent(job.metrics.f1Score)}</p>
                  </div>
                </div>
              ) : null}

              {isLogsOpen ? (
                <div className="max-h-56 overflow-y-auto rounded-md border border-border/60 bg-muted/40 p-3 font-mono text-xs">
                  {job.logs.length === 0 ? (
                    <p className="text-muted-foreground">No logs recorded yet.</p>
                  ) : (
                    job.logs.map((entry, index) => (
                      <div
                        key={`${job.jobId}-log-${index}`}
                        className={
                          entry.level === "error"
                            ? "text-destructive"
                            : entry.level === "warn"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-foreground"
                        }
                      >
                        <span className="text-muted-foreground">[{formatCloudTrainingDate(entry.timestamp)}]</span>{" "}
                        {entry.message}
                      </div>
                    ))
                  )}
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
