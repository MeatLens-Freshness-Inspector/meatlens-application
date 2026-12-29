import { rm } from "node:fs/promises";
import type { Request, Response } from "express";
import { CancelEc2TrainingJob } from "../../application/CancelEc2TrainingJob";
import { CreateColabTrainingJob } from "../../application/CreateColabTrainingJob";
import { CreateEc2TrainingJob } from "../../application/CreateEc2TrainingJob";
import { GetEc2TrainingConfig } from "../../application/GetEc2TrainingConfig";
import { GetEc2TrainingJob } from "../../application/GetEc2TrainingJob";
import { HandleEc2TrainingCallback } from "../../application/HandleEc2TrainingCallback";
import { ImportEc2TrainingJobResults } from "../../application/ImportEc2TrainingJobResults";
import { ListEc2TrainingJobs } from "../../application/ListEc2TrainingJobs";
import {
  Ec2TrainingError,
  ec2TrainingJobService,
} from "../../infrastructure/Ec2TrainingJobService";
import type {
  CreateColabTrainingJobInput,
  CreateEc2TrainingJobInput,
  TrainingJobCallbackPayload,
} from "../../../../types/developerDashboard";

const service = ec2TrainingJobService;
const getConfig = new GetEc2TrainingConfig(service);
const listJobs = new ListEc2TrainingJobs(service);
const getJob = new GetEc2TrainingJob(service);
const createJob = new CreateEc2TrainingJob(service);
const createColabJob = new CreateColabTrainingJob(service);
const cancelJob = new CancelEc2TrainingJob(service);
const handleCallback = new HandleEc2TrainingCallback(service);
const importResults = new ImportEc2TrainingJobResults(service);

function extractBearerToken(req: Request): string {
  const header = req.header("authorization") ?? "";
  if (!header.startsWith("Bearer ")) {
    throw new Ec2TrainingError(401, "Bearer worker callback token is required");
  }
  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new Ec2TrainingError(401, "Bearer worker callback token is required");
  }
  return token;
}

function resolveRequestOrigin(req: Request): string {
  const forwardedProto = req.header("x-forwarded-proto")?.split(",", 1)[0]?.trim();
  const protocol = forwardedProto || req.protocol;
  return `${protocol}://${req.get("host")}`;
}

export class Ec2TrainingController {
  private handleError(action: string, res: Response, error: unknown, fallbackMessage: string): void {
    if (error instanceof Ec2TrainingError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    console.error(`${action} error:`, error);
    res.status(500).json({ error: error instanceof Error ? error.message : fallbackMessage });
  }

  getConfig(_req: Request, res: Response): void {
    try {
      res.json(getConfig.execute());
    } catch (error) {
      this.handleError("Get EC2 training config", res, error, "Failed to load EC2 training configuration");
    }
  }

  async listJobs(req: Request, res: Response): Promise<void> {
    try {
      const ownerId = req.auth?.userId;
      if (!ownerId) {
        res.status(401).json({ error: "Authentication required" });
        return;
      }
      res.json(await listJobs.execute(ownerId));
    } catch (error) {
      this.handleError("List EC2 training jobs", res, error, "Failed to list EC2 training jobs");
    }
  }

  async getJob(req: Request, res: Response): Promise<void> {
    try {
      const ownerId = req.auth?.userId;
      if (!ownerId) {
        res.status(401).json({ error: "Authentication required" });
        return;
      }
      const jobId = typeof req.params.jobId === "string" ? req.params.jobId.trim() : "";
      if (!jobId) {
        res.status(400).json({ error: "jobId is required" });
        return;
      }
      res.json(await getJob.execute(jobId, ownerId));
    } catch (error) {
      this.handleError("Get EC2 training job", res, error, "Failed to load EC2 training job");
    }
  }

  async createJob(req: Request, res: Response): Promise<void> {
    try {
      const ownerId = req.auth?.userId;
      if (!ownerId) {
        res.status(401).json({ error: "Authentication required" });
        return;
      }
      const body = (req.body ?? {}) as CreateEc2TrainingJobInput;
      const created = await createJob.execute(ownerId, body, resolveRequestOrigin(req));
      res.status(202).json(created);
    } catch (error) {
      this.handleError("Create EC2 training job", res, error, "Failed to start EC2 training job");
    }
  }

  async createColabJob(req: Request, res: Response): Promise<void> {
    try {
      const ownerId = req.auth?.userId;
      if (!ownerId) {
        res.status(401).json({ error: "Authentication required" });
        return;
      }
      const body = (req.body ?? {}) as CreateColabTrainingJobInput;
      const session = await createColabJob.execute(ownerId, body, resolveRequestOrigin(req));
      res.status(201).json(session);
    } catch (error) {
      this.handleError("Create Google Colab training job", res, error, "Failed to prepare Google Colab training session");
    }
  }

  async cancelJob(req: Request, res: Response): Promise<void> {
    try {
      const ownerId = req.auth?.userId;
      if (!ownerId) {
        res.status(401).json({ error: "Authentication required" });
        return;
      }
      const jobId = typeof req.params.jobId === "string" ? req.params.jobId.trim() : "";
      if (!jobId) {
        res.status(400).json({ error: "jobId is required" });
        return;
      }
      res.json(await cancelJob.execute(jobId, ownerId));
    } catch (error) {
      this.handleError("Cancel EC2 training job", res, error, "Failed to cancel EC2 training job");
    }
  }

  async receiveCallback(req: Request, res: Response): Promise<void> {
    try {
      const jobId = typeof req.params.jobId === "string" ? req.params.jobId.trim() : "";
      if (!jobId) {
        res.status(400).json({ error: "jobId is required" });
        return;
      }
      const token = extractBearerToken(req);
      const payload = (req.body ?? {}) as TrainingJobCallbackPayload;
      res.json(await handleCallback.execute(jobId, token, payload));
    } catch (error) {
      this.handleError("EC2 training job callback", res, error, "Failed to process training job callback");
    }
  }

  async verifyResultsUploadAuth(req: Request, res: Response, next: () => void): Promise<void> {
    try {
      const jobId = typeof req.params.jobId === "string" ? req.params.jobId.trim() : "";
      if (!jobId) {
        res.status(400).json({ error: "jobId is required" });
        return;
      }
      const token = extractBearerToken(req);
      await service.verifyCallbackAuthorization(jobId, token);
      next();
    } catch (error) {
      this.handleError("Verify EC2 training results auth", res, error, "Unauthorized training results upload");
    }
  }

  async uploadResults(req: Request, res: Response): Promise<void> {
    const filePath = req.file?.path;
    try {
      const jobId = typeof req.params.jobId === "string" ? req.params.jobId.trim() : "";
      if (!jobId) {
        res.status(400).json({ error: "jobId is required" });
        return;
      }
      const token = extractBearerToken(req);
      if (!filePath) {
        res.status(400).json({ error: "Training results ZIP package is required" });
        return;
      }
      res.status(201).json(await importResults.execute(jobId, token, filePath));
    } catch (error) {
      this.handleError("EC2 training job results upload", res, error, "Failed to import training job results");
    } finally {
      if (filePath) {
        await rm(filePath, { force: true }).catch(() => undefined);
      }
    }
  }
}
