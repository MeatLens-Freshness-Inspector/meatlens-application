import { Router } from "express";
import { DeveloperDashboardController } from "./controllers/DeveloperDashboardController";
import { Ec2TrainingController } from "./controllers/Ec2TrainingController";
import { developerPackageUpload } from "../../../middleware/developerPackageUpload";
import { requireDeveloper } from "../../../middleware/auth";
import { requireAdmin } from "../../../middleware/auth";
import { InspectionResultDisputeController } from "../../inspections/presentation/controllers/InspectionResultDisputeController";

const router = Router();
const controller = new DeveloperDashboardController();
const ec2TrainingController = new Ec2TrainingController();
const disputeController = new InspectionResultDisputeController();

router.get("/overview", requireDeveloper, (req, res) => controller.getOverview(req, res));
router.get("/datasets", requireDeveloper, (req, res) => controller.getDatasets(req, res));
router.get("/disputes/history", requireAdmin, (req, res) => void disputeController.listAllForReview(req, res));
router.get("/disputes", requireAdmin, (req, res) => void disputeController.listPendingForReview(req, res));
router.post("/disputes/:disputeId/apply-developer-label", requireDeveloper, (req, res) =>
  void disputeController.applyToDeveloperDataset(req, res),
);
router.post("/disputes/:disputeId/review", requireAdmin, (req, res) =>
  void disputeController.review(req, res),
);
router.post("/datasets/export", requireDeveloper, (req, res) => controller.exportDatasets(req, res));
router.post("/datasets/export/start", requireDeveloper, (req, res) => controller.startDatasetExport(req, res));
router.get("/datasets/export/:exportId/progress", requireDeveloper, (req, res) => controller.getDatasetExportProgress(req, res));
router.get("/datasets/export/:exportId/download", requireDeveloper, (req, res) => controller.downloadDatasetExport(req, res));
router.get("/datasets/exports", requireDeveloper, (req, res) => controller.listDatasetExports(req, res));
router.post("/datasets/exports/:exportId/download-url", requireDeveloper, (req, res) => controller.createDatasetExportDownloadUrl(req, res));
router.get("/datasets/exports/:exportId/download", (req, res) => void controller.downloadStoredDatasetExport(req, res));
router.patch("/datasets/:inspectionId/manual-classification", requireDeveloper, (req, res) =>
  controller.updateDatasetManualClassification(req, res),
);
router.get("/training-runs", requireDeveloper, (req, res) => controller.listTrainingRuns(req, res));
router.get("/training-runs/:runId/artifact", requireDeveloper, (req, res) =>
  void controller.downloadTrainingRunArtifact(req, res),
);
router.post(
  "/training-runs/import",
  requireDeveloper,
  (req, res) => controller.importTrainingRun(req, res),
);

router.get("/training-jobs/config", requireDeveloper, (req, res) => ec2TrainingController.getConfig(req, res));
router.get("/training-jobs", requireDeveloper, (req, res) => void ec2TrainingController.listJobs(req, res));
router.post("/training-jobs", requireDeveloper, (req, res) => void ec2TrainingController.createJob(req, res));
router.post("/training-jobs/colab", requireDeveloper, (req, res) => void ec2TrainingController.createColabJob(req, res));
router.get("/training-jobs/:jobId", requireDeveloper, (req, res) => void ec2TrainingController.getJob(req, res));
router.post("/training-jobs/:jobId/cancel", requireDeveloper, (req, res) => void ec2TrainingController.cancelJob(req, res));
router.post("/training-jobs/:jobId/callback", (req, res) => void ec2TrainingController.receiveCallback(req, res));
router.post(
  "/training-jobs/:jobId/results",
  (req, res, next) => void ec2TrainingController.verifyResultsUploadAuth(req, res, next),
  developerPackageUpload.single("package"),
  (req, res) => void ec2TrainingController.uploadResults(req, res),
);

export default router;
