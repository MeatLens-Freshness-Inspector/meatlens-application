import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import "../../setup/env";
import {
  Ec2TrainingError,
  Ec2TrainingJobService,
  type Ec2TrainingConfigProvider,
} from "../../../src/modules/developer/infrastructure/Ec2TrainingJobService";
import type {
  Ec2TrainingJobRepository,
  StoredEc2TrainingJobRecord,
} from "../../../src/modules/developer/infrastructure/Ec2TrainingJobStore";
import type {
  Ec2TrainingDispatchPayload,
  Ec2TrainingDispatcher,
} from "../../../src/modules/developer/infrastructure/Ec2TrainingDispatcher";
import { signWorkerRequestBody } from "../../../src/modules/developer/infrastructure/Ec2TrainingDispatcher";
import type { TrainingRunRecord } from "../../../src/types/developerDashboard";

function createInMemoryRepository(): Ec2TrainingJobRepository {
  const rows = new Map<string, StoredEc2TrainingJobRecord>();
  return {
    async insert(record) {
      rows.set(record.jobId, structuredClone(record));
    },
    async listByOwner(ownerId) {
      return [...rows.values()]
        .filter((row) => row.ownerId === ownerId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .map((row) => structuredClone(row));
    },
    async findByIdAndOwner(jobId, ownerId) {
      const row = rows.get(jobId);
      return row && row.ownerId === ownerId ? structuredClone(row) : null;
    },
    async findById(jobId) {
      const row = rows.get(jobId);
      return row ? structuredClone(row) : null;
    },
    async update(jobId, patch) {
      const existing = rows.get(jobId);
      if (!existing) throw new Error("Missing row");
      const updated = { ...existing, ...patch };
      rows.set(jobId, structuredClone(updated));
      return structuredClone(updated);
    },
  };
}

function createConfig(overrides: Partial<Ec2TrainingConfigProvider> = {}): Ec2TrainingConfigProvider {
  return {
    ec2TrainingEnabled: true,
    ec2TrainingWorkerUrl: "https://ec2-worker.example.test",
    ec2TrainingSharedSecret: "test-hmac-secret-value-123456",
    ec2TrainingCallbackBaseUrl: "https://api.example.test",
    ec2TrainingRegion: "ap-southeast-1",
    ec2TrainingDefaultInstanceType: "g4dn.xlarge",
    ec2TrainingAllowedInstanceTypes: ["g4dn.xlarge", "c6i.2xlarge"],
    ec2TrainingRequestTimeoutMs: 5_000,
    ...overrides,
  };
}

test("getConfig reports not configured when EC2 training is disabled", () => {
  const service = new Ec2TrainingJobService({
    repository: createInMemoryRepository(),
    dispatcher: {
      dispatchJob: async () => ({}),
      cancelJob: async () => undefined,
    },
    config: () => createConfig({ ec2TrainingEnabled: false, ec2TrainingWorkerUrl: "", ec2TrainingSharedSecret: "" }),
    prepareDataset: async () => ({ exportId: "exp-1", recordCount: 10, downloadToken: "t".repeat(40) }),
    importTrainingRun: async () => {
      throw new Error("unused");
    },
  });

  const config = service.getConfig();
  assert.equal(config.enabled, false);
  assert.equal(config.configured, false);
  assert.deepEqual(config.missingConfiguration, [
    "EC2_TRAINING_ENABLED=true",
    "EC2_TRAINING_WORKER_URL",
    "EC2_TRAINING_SHARED_SECRET",
  ]);
  assert.equal("ec2TrainingSharedSecret" in config, false);
});

test("createAndStartJob fails with 503 when EC2 worker is not deployed yet", async () => {
  const service = new Ec2TrainingJobService({
    repository: createInMemoryRepository(),
    dispatcher: {
      dispatchJob: async () => {
        throw new Error("should not be called");
      },
      cancelJob: async () => undefined,
    },
    config: () => createConfig({ ec2TrainingEnabled: false }),
    prepareDataset: async () => {
      throw new Error("should not export dataset when disabled");
    },
    importTrainingRun: async () => {
      throw new Error("unused");
    },
  });

  await assert.rejects(
    () => service.createAndStartJob(
      "dev-1",
      {
        modelFamily: "mobilenetv3small",
        modelVariant: "cnn_only",
        modelVersion: "v1.0.0",
        datasetName: "pork-dataset",
        hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
      },
      "https://api.example.test",
    ),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 503,
  );
});

test("createAndStartJob dispatches signed payload, processes callbacks, imports results, and never leaks callbackTokenHash", async () => {
  const repository = createInMemoryRepository();
  let capturedDispatch: Ec2TrainingDispatchPayload | null = null;
  let cancelledTarget: string | null = null;
  const importedRun: TrainingRunRecord = {
    runId: "run-123",
    createdAt: "2026-12-29T00:00:00.000Z",
    modelFamily: "mobilenetv3small",
    modelVariant: "cnn_only",
    modelVersion: "v2.0.0",
    datasetName: "pork-dataset",
    datasetRecordCount: 42,
    metrics: { accuracy: 0.94, precision: 0.93, recall: 0.94, f1Score: 0.935 },
    manifestPath: "developer/training-runs/run-123/manifest.json",
    artifactPaths: ["developer/training-runs/run-123/artifacts/model.onnx"],
  };

  const dispatcher: Ec2TrainingDispatcher = {
    async dispatchJob(payload) {
      capturedDispatch = payload;
      return { workerJobId: "worker-1", ec2InstanceId: "i-0123456789abcdef0" };
    },
    async cancelJob(_jobId, workerJobId) {
      cancelledTarget = workerJobId;
    },
  };

  const service = new Ec2TrainingJobService({
    repository,
    dispatcher,
    config: () => createConfig(),
    prepareDataset: async () => ({ exportId: "exp-42", recordCount: 42, downloadToken: "d".repeat(48) }),
    importTrainingRun: async () => importedRun,
    now: () => Date.parse("2026-12-29T02:00:00.000Z"),
  });

  const job = await service.createAndStartJob(
    "dev-1",
    {
      modelFamily: "mobilenetv3small",
      modelVariant: "cnn_only",
      modelVersion: "v2.0.0",
      datasetName: "pork-dataset",
      instanceType: "g4dn.xlarge",
      datasetFilters: { meatType: "pork", hasImage: true },
      hyperparameters: { epochs: 12, batchSize: 16, learningRate: 0.001, validationSplit: 0.2, seed: 7 },
      notes: "Test run",
    },
    "https://fallback.example.test",
  );

  assert.equal(job.status, "preparing");
  assert.equal(job.ec2InstanceId, "i-0123456789abcdef0");
  assert.equal(job.workerJobId, "worker-1");
  assert.equal(job.datasetRecordCount, 42);
  assert.equal("callbackTokenHash" in job, false);
  assert.ok(capturedDispatch);
  const dispatch = capturedDispatch as Ec2TrainingDispatchPayload;
  assert.equal(dispatch.callbackUrl, `https://api.example.test/api/developer-dashboard/training-jobs/${job.jobId}/callback`);
  assert.equal(dispatch.resultsUploadUrl, `https://api.example.test/api/developer-dashboard/training-jobs/${job.jobId}/results`);

  // Verify stored token hash matches SHA-256 of dispatched token (raw token is not stored)
  const stored = await repository.findById(job.jobId);
  assert.ok(stored);
  assert.equal(
    stored.callbackTokenHash,
    createHash("sha256").update(dispatch.callbackToken).digest("hex"),
  );

  // Reject bad callback token
  await assert.rejects(
    () => service.handleWorkerCallback(job.jobId, "x".repeat(40), { status: "training" }),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 401,
  );

  // Valid callback updates progress, epoch history, and logs
  const updated = await service.handleWorkerCallback(job.jobId, dispatch.callbackToken, {
    status: "training",
    stage: "epoch_2_of_12",
    progressPercent: 30,
    currentEpoch: 2,
    epochMetric: { epoch: 2, loss: 0.42, accuracy: 0.84, valLoss: 0.48, valAccuracy: 0.82 },
    log: { level: "info", message: "Epoch 2 completed" },
  });
  assert.equal(updated.status, "training");
  assert.equal(updated.progressPercent, 30);
  assert.equal(updated.currentEpoch, 2);
  assert.equal(updated.epochHistory.length, 1);
  assert.equal(updated.logs.at(-1)?.message, "Epoch 2 completed");

  // Import results marks job completed and attaches manifest/artifact paths
  const completed = await service.importWorkerResults(job.jobId, dispatch.callbackToken, "/tmp/fake.zip");
  assert.equal(completed.job.status, "completed");
  assert.equal(completed.job.progressPercent, 100);
  assert.equal(completed.job.resultManifestPath, importedRun.manifestPath);
  assert.deepEqual(completed.job.metrics, importedRun.metrics);
  assert.equal(cancelledTarget, null);
});

test("signWorkerRequestBody produces deterministic HMAC-SHA256 hex digest", () => {
  const sig1 = signWorkerRequestBody('{"a":1}', "1700000000", "secret");
  const sig2 = signWorkerRequestBody('{"a":1}', "1700000000", "secret");
  const sigDifferent = signWorkerRequestBody('{"a":2}', "1700000000", "secret");
  assert.equal(sig1.length, 64);
  assert.equal(sig1, sig2);
  assert.notEqual(sig1, sigDifferent);
});

test("createColabSession works even when EC2 worker is disabled and produces valid ipynb JSON", async () => {
  const repository = createInMemoryRepository();
  let ec2DispatchCalled = false;
  let ec2CancelCalled = false;

  const service = new Ec2TrainingJobService({
    repository,
    dispatcher: {
      async dispatchJob() {
        ec2DispatchCalled = true;
        return {};
      },
      async cancelJob() {
        ec2CancelCalled = true;
      },
    },
    config: () => createConfig({ ec2TrainingEnabled: false, ec2TrainingWorkerUrl: "", ec2TrainingSharedSecret: "" }),
    prepareDataset: async () => ({ exportId: "exp-colab-1", recordCount: 25, downloadToken: "c".repeat(48) }),
    importTrainingRun: async () => {
      throw new Error("unused");
    },
    now: () => Date.parse("2026-12-29T03:00:00.000Z"),
  });

  const session = await service.createColabSession(
    "dev-1",
    {
      modelFamily: "mobilenetv3small",
      modelVariant: "cnn_only",
      modelVersion: "v1.1.0",
      datasetName: "pork-dataset",
      hyperparameters: { epochs: 15, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
      notes: 'Note with "quotes" and newline\nline2',
    },
    "https://api.example.test",
  );

  assert.equal(ec2DispatchCalled, false);
  assert.equal(session.job.provider, "google_colab");
  assert.equal(session.job.status, "queued");
  assert.equal(session.job.instanceType, "colab-t4");
  assert.equal("callbackTokenHash" in session.job, false);
  assert.match(session.notebookFilename, /\.ipynb$/);
  assert.equal(session.colabLaunchUrl, "https://colab.research.google.com/#create=true");

  const parsedNotebook = JSON.parse(session.notebookJson) as { nbformat: number; cells: Array<{ cell_type: string; source: string[] }> };
  assert.equal(parsedNotebook.nbformat, 4);
  assert.equal(parsedNotebook.cells.length, 3);
  assert.match(session.bootstrapSnippet, /callback/);
  assert.match(session.bootstrapSnippet, /results/);

  // Cancelling a Colab job does not call the EC2 webhook dispatcher
  const cancelled = await service.cancelJob(session.job.jobId, "dev-1");
  assert.equal(cancelled.status, "cancelled");
  assert.equal(ec2CancelCalled, false);
});

test("createAndStartJob validates identifiers, instance type, and hyperparameter bounds", async () => {
  const service = new Ec2TrainingJobService({
    repository: createInMemoryRepository(),
    dispatcher: { dispatchJob: async () => ({}), cancelJob: async () => undefined },
    config: () => createConfig(),
    prepareDataset: async () => ({ exportId: "exp-1", recordCount: 10, downloadToken: "t".repeat(40) }),
    importTrainingRun: async () => {
      throw new Error("unused");
    },
  });

  const baseInput = {
    modelFamily: "mobilenetv3small",
    modelVariant: "cnn_only",
    modelVersion: "v1.0.0",
    datasetName: "pork-dataset",
    instanceType: "g4dn.xlarge",
    hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
  };

  for (const [label, mutated] of [
    ["shell injection in modelFamily", { ...baseInput, modelFamily: "mobilenet; rm -rf /" }],
    ["disallowed instance type", { ...baseInput, instanceType: "p5.48xlarge" }],
    ["zero epochs", { ...baseInput, hyperparameters: { ...baseInput.hyperparameters, epochs: 0 } }],
    ["excessive epochs", { ...baseInput, hyperparameters: { ...baseInput.hyperparameters, epochs: 500 } }],
    ["zero batchSize", { ...baseInput, hyperparameters: { ...baseInput.hyperparameters, batchSize: 0 } }],
    ["negative learningRate", { ...baseInput, hyperparameters: { ...baseInput.hyperparameters, learningRate: -0.01 } }],
    ["invalid validationSplit", { ...baseInput, hyperparameters: { ...baseInput.hyperparameters, validationSplit: 0.9 } }],
  ] as const) {
    await assert.rejects(
      () => service.createAndStartJob("dev-1", mutated, "https://api.example.test"),
      (error: unknown) => error instanceof Ec2TrainingError && error.status === 400,
      `expected 400 for ${label}`,
    );
  }
});

test("dispatch failure marks job failed with 502 and expired/invalid callbacks are rejected", async () => {
  const repository = createInMemoryRepository();
  let currentNow = Date.parse("2026-12-29T00:00:00.000Z");

  const failingService = new Ec2TrainingJobService({
    repository,
    dispatcher: {
      dispatchJob: async () => {
        throw new Error("EC2 worker unreachable");
      },
      cancelJob: async () => undefined,
    },
    config: () => createConfig(),
    prepareDataset: async () => ({ exportId: "exp-fail", recordCount: 10, downloadToken: "f".repeat(40) }),
    importTrainingRun: async () => {
      throw new Error("unused");
    },
    now: () => currentNow,
  });

  await assert.rejects(
    () => failingService.createAndStartJob(
      "dev-1",
      {
        modelFamily: "mobilenetv3small",
        modelVariant: "cnn_only",
        modelVersion: "v1.0.0",
        datasetName: "pork-dataset",
        hyperparameters: { epochs: 5, batchSize: 8, learningRate: 0.001, validationSplit: 0.2 },
      },
      "https://api.example.test",
    ),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 502,
  );

  const jobs = await failingService.listJobs("dev-1");
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].status, "failed");
  assert.equal(jobs[0].errorMessage, "EC2 worker unreachable");

  // Cross-owner access returns 404
  await assert.rejects(
    () => failingService.getJob(jobs[0].jobId, "other-dev"),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 404,
  );

  // Verify out-of-range metric rejection + expired token + duplicate completion 409
  let dispatchedToken = "";
  const okService = new Ec2TrainingJobService({
    repository,
    dispatcher: {
      dispatchJob: async (payload) => {
        dispatchedToken = payload.callbackToken;
        return { workerJobId: "w-2" };
      },
      cancelJob: async () => undefined,
    },
    config: () => createConfig(),
    prepareDataset: async () => ({ exportId: "exp-ok", recordCount: 10, downloadToken: "g".repeat(40) }),
    importTrainingRun: async () => ({
      runId: "run-dup",
      createdAt: "2026-12-29T00:00:00.000Z",
      modelFamily: "mobilenetv3small",
      modelVariant: "cnn_only",
      modelVersion: "v1.0.0",
      datasetName: "pork-dataset",
      datasetRecordCount: 10,
      metrics: { accuracy: 0.9, precision: 0.9, recall: 0.9, f1Score: 0.9 },
      manifestPath: "developer/training-runs/run-dup/manifest.json",
      artifactPaths: [],
    }),
    now: () => currentNow,
  });

  const okJob = await okService.createAndStartJob(
    "dev-1",
    {
      modelFamily: "mobilenetv3small",
      modelVariant: "cnn_only",
      modelVersion: "v1.0.0",
      datasetName: "pork-dataset",
      hyperparameters: { epochs: 5, batchSize: 8, learningRate: 0.001, validationSplit: 0.2 },
    },
    "https://api.example.test",
  );

  await assert.rejects(
    () => okService.handleWorkerCallback(okJob.jobId, dispatchedToken, {
      metrics: { accuracy: 1.5 },
    }),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 400,
  );

  await okService.importWorkerResults(okJob.jobId, dispatchedToken, "/tmp/fake.zip");
  await assert.rejects(
    () => okService.importWorkerResults(okJob.jobId, dispatchedToken, "/tmp/fake.zip"),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 409,
  );

  // Advance past 24h TTL
  currentNow += 25 * 60 * 60 * 1000;
  await assert.rejects(
    () => okService.verifyCallbackAuthorization(okJob.jobId, dispatchedToken),
    (error: unknown) => error instanceof Ec2TrainingError && error.status === 401,
  );
});

test("Colab notebook builder escapes adversarial notes and guards small stratified splits", async () => {
  const { buildColabNotebook } = await import("../../../src/modules/developer/infrastructure/ColabNotebookBuilder");
  const built = buildColabNotebook({
    jobId: "job-sec-1",
    runId: "run-sec-1",
    modelFamily: "mobilenetv3small",
    modelVariant: "cnn_only",
    modelVersion: "v1.0.0",
    datasetName: "pork-dataset",
    datasetRecordCount: 6,
    datasetDownloadUrl: "https://api.example.test/download?token=abc",
    callbackUrl: "https://api.example.test/callback",
    resultsUploadUrl: "https://api.example.test/results",
    callbackToken: "t".repeat(40),
    hyperparameters: { epochs: 2, batchSize: 4, learningRate: 0.001, validationSplit: 0.2, seed: 42 },
    notes: '"""\nimport os; os.system("echo PWNED")\n#',
  });

  // Must be wrapped inside json.loads(...) rather than raw Python triple-quotes
  assert.match(built.bootstrapSnippet, /CONFIG = json\.loads\("/);
  assert.match(built.bootstrapSnippet, /val_count >= num_classes/);
});
