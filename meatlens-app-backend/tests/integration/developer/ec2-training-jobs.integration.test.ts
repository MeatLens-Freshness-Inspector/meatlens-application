import assert from "node:assert/strict";
import test from "node:test";
import "../../setup/env";
import { startTestServer } from "../../support/appFactory";
import { getEncryptedTestClient } from "../../support/requestFactory";
import { Ec2TrainingError } from "../../../src/modules/developer/infrastructure/Ec2TrainingJobService";
import { isTransportPlaintextEndpoint } from "../../../src/middleware/transport";

test("EC2 training job routes enforce developer role and expose config while disabled", async () => {
  const { authService } = await import("../../../src/modules/auth/infrastructure/SupabaseAuthFactory");
  const { profileService } = await import("../../../src/modules/users/infrastructure/ProfileService");
  const { ec2TrainingJobService } = await import("../../../src/modules/developer/infrastructure/Ec2TrainingJobService");

  const originalGetUser = authService.getUserByAccessToken.bind(authService);
  const originalGetRoles = profileService.getUserRoles.bind(profileService);
  const originalGetConfig = ec2TrainingJobService.getConfig.bind(ec2TrainingJobService);
  const originalCreate = ec2TrainingJobService.createAndStartJob.bind(ec2TrainingJobService);

  authService.getUserByAccessToken = async (token: string) => ({
    id: token === "dev-token" ? "dev-1" : "admin-1",
    email: `${token}@example.com`,
  });
  profileService.getUserRoles = async (userId: string) => [
    { id: `r-${userId}`, user_id: userId, role: userId === "dev-1" ? "developer" : "admin" },
  ];
  ec2TrainingJobService.getConfig = () => ({
    enabled: false,
    configured: false,
    region: "ap-southeast-1",
    defaultInstanceType: "g4dn.xlarge",
    allowedInstanceTypes: ["g4dn.xlarge"],
    missingConfiguration: ["EC2_TRAINING_ENABLED=true"],
    limits: {
      minEpochs: 1,
      maxEpochs: 200,
      minBatchSize: 1,
      maxBatchSize: 256,
      minLearningRate: 0.000001,
      maxLearningRate: 1,
      minValidationSplit: 0.05,
      maxValidationSplit: 0.5,
    },
  });
  ec2TrainingJobService.createAndStartJob = async () => {
    throw new Ec2TrainingError(503, "AWS EC2 training worker is not deployed yet");
  };

  const { baseUrl, close } = await startTestServer();
  const client = await getEncryptedTestClient(baseUrl);

  try {
    const denied = await client.request("/api/developer-dashboard/training-jobs/config", {
      headers: { Authorization: "Bearer admin-token" },
    });
    assert.equal(denied.status, 403);

    const configRes = await client.request("/api/developer-dashboard/training-jobs/config", {
      headers: { Authorization: "Bearer dev-token" },
    });
    assert.equal(configRes.status, 200);
    const configBody = await configRes.json();
    assert.equal(configBody.enabled, false);
    assert.equal(configBody.configured, false);

    const createRes = await client.request("/api/developer-dashboard/training-jobs", {
      method: "POST",
      headers: {
        Authorization: "Bearer dev-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        modelFamily: "mobilenetv3small",
        modelVariant: "cnn_only",
        modelVersion: "v1.0.0",
        datasetName: "pork-dataset",
        hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
      }),
    });
    assert.equal(createRes.status, 503);
  } finally {
    authService.getUserByAccessToken = originalGetUser;
    profileService.getUserRoles = originalGetRoles;
    ec2TrainingJobService.getConfig = originalGetConfig;
    ec2TrainingJobService.createAndStartJob = originalCreate;
    await close();
  }
});

test("POST /training-jobs/colab enforces developer access and unauthenticated /results fails with 401 before upload", async () => {
  const { authService } = await import("../../../src/modules/auth/infrastructure/SupabaseAuthFactory");
  const { profileService } = await import("../../../src/modules/users/infrastructure/ProfileService");
  const { ec2TrainingJobService } = await import("../../../src/modules/developer/infrastructure/Ec2TrainingJobService");

  const originalGetUser = authService.getUserByAccessToken.bind(authService);
  const originalGetRoles = profileService.getUserRoles.bind(profileService);
  const originalCreateColab = ec2TrainingJobService.createColabSession.bind(ec2TrainingJobService);
  const originalVerifyAuth = ec2TrainingJobService.verifyCallbackAuthorization.bind(ec2TrainingJobService);

  authService.getUserByAccessToken = async (token: string) => ({
    id: token === "dev-token" ? "dev-1" : "inspector-1",
    email: `${token}@example.com`,
  });
  profileService.getUserRoles = async (userId: string) => [
    { id: `r-${userId}`, user_id: userId, role: userId === "dev-1" ? "developer" : "inspector" },
  ];
  ec2TrainingJobService.createColabSession = async () => ({
    job: {
      jobId: "colab-1",
      ownerId: "dev-1",
      runId: "mobilenetv3small-colab-v1",
      status: "queued",
      provider: "google_colab",
      instanceType: "colab-t4",
      modelFamily: "mobilenetv3small",
      modelVariant: "cnn_only",
      modelVersion: "v1.0.0",
      datasetName: "pork-dataset",
      datasetExportId: "exp-1",
      datasetFilters: { limit: 10000, offset: 0 },
      datasetRecordCount: 15,
      hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
      progressPercent: 0,
      stage: "awaiting_colab_run",
      currentEpoch: 0,
      totalEpochs: 10,
      metrics: null,
      epochHistory: [],
      logs: [],
      notes: "",
      ec2InstanceId: null,
      workerJobId: null,
      resultManifestPath: null,
      resultArtifactPaths: [],
      errorMessage: null,
      createdAt: "2026-12-29T00:00:00.000Z",
      startedAt: null,
      completedAt: null,
      updatedAt: "2026-12-29T00:00:00.000Z",
    },
    notebookFilename: "meatlens-colab-test.ipynb",
    notebookJson: '{"nbformat":4}',
    bootstrapSnippet: "print('ready')",
    colabLaunchUrl: "https://colab.research.google.com/#create=true",
    callbackTokenExpiresAt: "2026-12-30T00:00:00.000Z",
  });
  ec2TrainingJobService.verifyCallbackAuthorization = async () => {
    throw new Ec2TrainingError(401, "Invalid worker callback token");
  };

  const { baseUrl, close } = await startTestServer();
  const client = await getEncryptedTestClient(baseUrl);

  try {
    const denied = await client.request("/api/developer-dashboard/training-jobs/colab", {
      method: "POST",
      headers: { Authorization: "Bearer inspector-token", "Content-Type": "application/json" },
      body: JSON.stringify({
        modelFamily: "mobilenetv3small",
        modelVariant: "cnn_only",
        modelVersion: "v1.0.0",
        datasetName: "pork-dataset",
        hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
      }),
    });
    assert.equal(denied.status, 403);

    const allowed = await client.request("/api/developer-dashboard/training-jobs/colab", {
      method: "POST",
      headers: { Authorization: "Bearer dev-token", "Content-Type": "application/json" },
      body: JSON.stringify({
        modelFamily: "mobilenetv3small",
        modelVariant: "cnn_only",
        modelVersion: "v1.0.0",
        datasetName: "pork-dataset",
        hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
      }),
    });
    assert.equal(allowed.status, 201);
    const body = await allowed.json();
    assert.equal(body.job.provider, "google_colab");
    assert.match(body.notebookFilename, /\.ipynb$/);

    // Direct plaintext upload with invalid 40-char bearer token must be rejected 401 before multer writes to disk
    const badUpload = await fetch(`${baseUrl}/api/developer-dashboard/training-jobs/colab-1/results`, {
      method: "POST",
      headers: { Authorization: `Bearer ${"z".repeat(40)}` },
    });
    assert.equal(badUpload.status, 401);
  } finally {
    authService.getUserByAccessToken = originalGetUser;
    profileService.getUserRoles = originalGetRoles;
    ec2TrainingJobService.createColabSession = originalCreateColab;
    ec2TrainingJobService.verifyCallbackAuthorization = originalVerifyAuth;
    await close();
  }
});

test("transport allows bearer-authenticated EC2 worker callback and results routes in plaintext only", () => {
  const bearer = `Bearer ${"a".repeat(40)}`;
  assert.equal(
    isTransportPlaintextEndpoint({
      method: "POST",
      path: "/api/developer-dashboard/training-jobs/job-123/callback",
      query: {},
      header: (name: string) => (name.toLowerCase() === "authorization" ? bearer : undefined),
    } as any),
    true,
  );
  assert.equal(
    isTransportPlaintextEndpoint({
      method: "POST",
      path: "/api/developer-dashboard/training-jobs/job-123/results",
      query: {},
      header: (name: string) => (name.toLowerCase() === "authorization" ? bearer : undefined),
    } as any),
    true,
  );
  assert.equal(
    isTransportPlaintextEndpoint({
      method: "POST",
      path: "/api/developer-dashboard/training-jobs/job-123/callback",
      query: {},
      header: () => undefined,
    } as any),
    false,
  );
  assert.equal(
    isTransportPlaintextEndpoint({
      method: "POST",
      path: "/api/developer-dashboard/training-jobs",
      query: {},
      header: (name: string) => (name.toLowerCase() === "authorization" ? bearer : undefined),
    } as any),
    false,
  );
});
