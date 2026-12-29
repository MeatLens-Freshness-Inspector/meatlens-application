import { createHmac } from "node:crypto";
import type { TrainingJobHyperparameters } from "../../../types/developerDashboard";

export interface Ec2TrainingDispatchPayload {
  jobId: string;
  runId: string;
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  datasetRecordCount: number;
  datasetDownloadUrl: string;
  instanceType: string;
  region: string;
  hyperparameters: TrainingJobHyperparameters;
  notes: string;
  callbackUrl: string;
  resultsUploadUrl: string;
  callbackToken: string;
}

export interface Ec2TrainingDispatchResult {
  workerJobId?: string;
  ec2InstanceId?: string;
}

export interface Ec2TrainingDispatcher {
  dispatchJob(payload: Ec2TrainingDispatchPayload): Promise<Ec2TrainingDispatchResult>;
  cancelJob(jobId: string, workerJobId: string | null): Promise<void>;
}

export interface HttpEc2TrainingDispatcherOptions {
  workerUrl: string;
  sharedSecret: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

export function signWorkerRequestBody(
  body: string,
  timestamp: string,
  sharedSecret: string,
): string {
  return createHmac("sha256", sharedSecret)
    .update(`${timestamp}.${body}`)
    .digest("hex");
}

export class HttpEc2TrainingDispatcher implements Ec2TrainingDispatcher {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: HttpEc2TrainingDispatcherOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async sendSignedPost(pathSuffix: string, bodyObject: Record<string, unknown>): Promise<Response> {
    const body = JSON.stringify(bodyObject);
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = signWorkerRequestBody(body, timestamp, this.options.sharedSecret);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.options.timeoutMs);

    try {
      return await this.fetchImpl(`${this.options.workerUrl}${pathSuffix}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-MeatLens-Timestamp": timestamp,
          "X-MeatLens-Signature": signature,
        },
        body,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async dispatchJob(payload: Ec2TrainingDispatchPayload): Promise<Ec2TrainingDispatchResult> {
    const response = await this.sendSignedPost("/v1/training-jobs", payload as unknown as Record<string, unknown>);
    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `EC2 training worker rejected job (${response.status})${errorText ? `: ${errorText.slice(0, 200)}` : ""}`,
      );
    }

    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      workerJobId: typeof body.workerJobId === "string" ? body.workerJobId : undefined,
      ec2InstanceId: typeof body.ec2InstanceId === "string" ? body.ec2InstanceId : undefined,
    };
  }

  async cancelJob(jobId: string, workerJobId: string | null): Promise<void> {
    const targetId = workerJobId ?? jobId;
    const response = await this.sendSignedPost(
      `/v1/training-jobs/${encodeURIComponent(targetId)}/cancel`,
      { jobId, workerJobId },
    );
    if (!response.ok && response.status !== 404) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `EC2 training worker failed to cancel job (${response.status})${errorText ? `: ${errorText.slice(0, 200)}` : ""}`,
      );
    }
  }
}
