import type { Request, Response } from "express";
import { getRequestAuthContext } from "../../../../middleware/auth";
import { modelReleaseService, type ModelReleaseArtifact } from "../../infrastructure/ModelReleaseService";

function isArtifactKind(value: string): value is ModelReleaseArtifact {
  return value === "model" || value === "metadata";
}

export class ModelReleaseController {
  async list(_req: Request, res: Response): Promise<void> {
    try {
      res.json(await modelReleaseService.listReleasedModels());
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to list released models" });
    }
  }

  async release(req: Request, res: Response): Promise<void> {
    try {
      const runId = (req.body as { runId?: unknown } | undefined)?.runId;
      if (typeof runId !== "string" || !runId.trim()) {
        res.status(400).json({ error: "runId is required" });
        return;
      }
      const auth = getRequestAuthContext(req);
      res.status(201).json(await modelReleaseService.releaseTrainingRun(runId, auth.userId));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Failed to release model" });
    }
  }

  async unrelease(req: Request, res: Response): Promise<void> {
    try {
      await modelReleaseService.unreleaseModel(req.params.releaseId);
      res.status(204).end();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to remove model release";
      res.status(message.startsWith("Invalid") ? 400 : 404).json({ error: message });
    }
  }

  async download(req: Request, res: Response): Promise<void> {
    const artifactKind = req.params.artifactKind;
    if (!isArtifactKind(artifactKind)) {
      res.status(400).json({ error: "Artifact kind must be model or metadata" });
      return;
    }
    try {
      const bytes = await modelReleaseService.downloadReleasedArtifact(req.params.releaseId, artifactKind);
      res.setHeader("Cache-Control", "private, no-store");
      res.type(artifactKind === "model" ? "application/onnx" : "application/json");
      res.setHeader("Content-Length", String(bytes.byteLength));
      res.send(Buffer.from(bytes));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to download released model";
      res.status(message.startsWith("Invalid") ? 400 : 404).json({ error: message });
    }
  }
}
