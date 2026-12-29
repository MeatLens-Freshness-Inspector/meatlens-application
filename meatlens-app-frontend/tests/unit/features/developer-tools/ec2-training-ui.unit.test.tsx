import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { DeveloperTrainingSection } from "../../../../src/features/developer-tools";
import type {
  Ec2TrainingConfigResponse,
  Ec2TrainingJobRecord,
} from "../../../../src/entities/developer-metrics";

function installDom() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: globalThis.navigator,
    HTMLElement: globalThis.HTMLElement,
    HTMLButtonElement: globalThis.HTMLButtonElement,
    HTMLInputElement: globalThis.HTMLInputElement,
    Event: globalThis.Event,
    MouseEvent: globalThis.MouseEvent,
    getComputedStyle: globalThis.getComputedStyle,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    ResizeObserver: globalThis.ResizeObserver,
  };
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  Object.defineProperty(globalThis, "window", { configurable: true, value: dom.window });
  Object.defineProperty(globalThis, "document", { configurable: true, value: dom.window.document });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
  Object.defineProperty(globalThis, "HTMLElement", { configurable: true, value: dom.window.HTMLElement });
  Object.defineProperty(globalThis, "HTMLButtonElement", { configurable: true, value: dom.window.HTMLButtonElement });
  Object.defineProperty(globalThis, "HTMLInputElement", { configurable: true, value: dom.window.HTMLInputElement });
  Object.defineProperty(globalThis, "Event", { configurable: true, value: dom.window.Event });
  Object.defineProperty(globalThis, "MouseEvent", { configurable: true, value: dom.window.MouseEvent });
  Object.defineProperty(globalThis, "getComputedStyle", {
    configurable: true,
    value: dom.window.getComputedStyle.bind(dom.window),
  });
  Object.defineProperty(globalThis, "requestAnimationFrame", {
    configurable: true,
    value: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0),
  });
  Object.defineProperty(globalThis, "cancelAnimationFrame", {
    configurable: true,
    value: (id: number) => clearTimeout(id),
  });
  Object.defineProperty(globalThis, "ResizeObserver", {
    configurable: true,
    value: class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  });

  const container = dom.window.document.createElement("div");
  dom.window.document.body.appendChild(container);
  return {
    container,
    cleanup: () => {
      Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: undefined });
      Object.defineProperty(globalThis, "window", { configurable: true, value: prev.window });
      Object.defineProperty(globalThis, "document", { configurable: true, value: prev.document });
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: prev.navigator });
      Object.defineProperty(globalThis, "HTMLElement", { configurable: true, value: prev.HTMLElement });
      Object.defineProperty(globalThis, "HTMLButtonElement", { configurable: true, value: prev.HTMLButtonElement });
      Object.defineProperty(globalThis, "HTMLInputElement", { configurable: true, value: prev.HTMLInputElement });
      Object.defineProperty(globalThis, "Event", { configurable: true, value: prev.Event });
      Object.defineProperty(globalThis, "MouseEvent", { configurable: true, value: prev.MouseEvent });
      Object.defineProperty(globalThis, "getComputedStyle", { configurable: true, value: prev.getComputedStyle });
      Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: prev.requestAnimationFrame });
      Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: prev.cancelAnimationFrame });
      Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, value: prev.ResizeObserver });
      dom.window.close();
    },
  };
}

const notDeployedConfig: Ec2TrainingConfigResponse = {
  enabled: false,
  configured: false,
  region: "ap-southeast-1",
  defaultInstanceType: "g4dn.xlarge",
  allowedInstanceTypes: ["g4dn.xlarge", "c6i.2xlarge"],
  missingConfiguration: ["EC2_TRAINING_ENABLED=true", "EC2_TRAINING_WORKER_URL"],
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
};

test("DeveloperTrainingSection keeps Import Run Results and disables EC2 launch until deployed", async () => {
  const { container, cleanup } = installDom();
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(
        <DeveloperTrainingSection
          trainingRuns={[]}
          onImport={async () => undefined}
          isImporting={false}
          isLoading={false}
          ec2Config={notDeployedConfig}
          ec2Jobs={[]}
          onStartEc2Job={async () => undefined}
          onCancelEc2Job={async () => undefined}
          onRefreshEc2={async () => undefined}
        />,
      );
    });

    const text = document.body.textContent ?? "";
    assert.match(text, /Import Run Results/);
    assert.match(text, /In-App Cloud Training \(AWS EC2 & Google Colab\)/);
    assert.match(text, /Not Deployed Yet/);
    assert.match(text, /EC2_TRAINING_ENABLED=true/);

    const launchButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.includes("Start EC2 Training"));
    assert.ok(launchButton);
    assert.equal(launchButton.disabled, true);
  } finally {
    await act(async () => {
      root.unmount();
    });
    cleanup();
  }
});

test("DeveloperTrainingSection enables Google Colab bridge even while EC2 is not deployed", async () => {
  const { container, cleanup } = installDom();
  const root = createRoot(container);
  let colabLaunched = 0;

  try {
    await act(async () => {
      root.render(
        <DeveloperTrainingSection
          trainingRuns={[]}
          onImport={async () => undefined}
          isImporting={false}
          isLoading={false}
          ec2Config={notDeployedConfig}
          ec2Jobs={[]}
          onStartEc2Job={async () => undefined}
          onStartColabJob={async () => {
            colabLaunched += 1;
          }}
          colabSession={{
            job: {
              jobId: "colab-job-1",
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
              datasetFilters: {},
              datasetRecordCount: 25,
              hyperparameters: { epochs: 20, batchSize: 32, learningRate: 0.001, validationSplit: 0.2 },
              progressPercent: 0,
              stage: "awaiting_colab_run",
              currentEpoch: 0,
              totalEpochs: 20,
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
            notebookJson: "{}",
            bootstrapSnippet: "print('ok')",
            colabLaunchUrl: "https://colab.research.google.com/#create=true",
            callbackTokenExpiresAt: "2026-12-30T00:00:00.000Z",
          }}
          onCancelEc2Job={async () => undefined}
          onRefreshEc2={async () => undefined}
        />,
      );
    });

    const text = document.body.textContent ?? "";
    assert.match(text, /Google Colab session ready/);
    assert.match(text, /Download \.ipynb/);
    assert.match(text, /Google Colab/);

    const colabButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.includes("Launch via Google Colab"));
    assert.ok(colabButton);
    assert.equal(colabButton.disabled, false);

    await act(async () => {
      colabButton.click();
    });
    assert.equal(colabLaunched, 1);
  } finally {
    await act(async () => {
      root.unmount();
    });
    cleanup();
  }
});

test("DeveloperTrainingSection shows ready EC2 worker and active job cancel button", async () => {
  const { container, cleanup } = installDom();
  const root = createRoot(container);
  let cancelledId: string | null = null;
  const activeJob: Ec2TrainingJobRecord = {
    jobId: "job-active-1",
    ownerId: "dev-1",
    runId: "mobilenetv3small-v2",
    status: "training",
    provider: "aws_ec2",
    instanceType: "g4dn.xlarge",
    modelFamily: "mobilenetv3small",
    modelVariant: "cnn_only",
    modelVersion: "v2.0.0",
    datasetName: "pork-dataset",
    datasetExportId: "exp-1",
    datasetFilters: { meatType: "pork" },
    datasetRecordCount: 120,
    hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
    progressPercent: 45,
    stage: "epoch_4_of_10",
    currentEpoch: 4,
    totalEpochs: 10,
    metrics: null,
    epochHistory: [],
    logs: [{ timestamp: "2026-12-29T00:00:00.000Z", level: "info", message: "Epoch 4 done" }],
    notes: "",
    ec2InstanceId: "i-abc123",
    workerJobId: "w-1",
    resultManifestPath: null,
    resultArtifactPaths: [],
    errorMessage: null,
    createdAt: "2026-12-29T00:00:00.000Z",
    startedAt: "2026-12-29T00:00:01.000Z",
    completedAt: null,
    updatedAt: "2026-12-29T00:00:10.000Z",
  };

  try {
    await act(async () => {
      root.render(
        <DeveloperTrainingSection
          trainingRuns={[]}
          onImport={async () => undefined}
          isImporting={false}
          isLoading={false}
          ec2Config={{ ...notDeployedConfig, enabled: true, configured: true, missingConfiguration: [] }}
          ec2Jobs={[activeJob]}
          onStartEc2Job={async () => undefined}
          onCancelEc2Job={async (jobId) => {
            cancelledId = jobId;
          }}
          onRefreshEc2={async () => undefined}
        />,
      );
    });

    const text = document.body.textContent ?? "";
    assert.match(text, /Worker Ready/);
    assert.match(text, /Epoch 4 \/ 10/);
    assert.match(text, /45%/);

    const launchButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.includes("Start EC2 Training"));
    assert.ok(launchButton);
    assert.equal(launchButton.disabled, false);

    const cancelButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.trim() === "Cancel");
    assert.ok(cancelButton);
    await act(async () => {
      cancelButton.click();
    });
    assert.equal(cancelledId, "job-active-1");

    const logsButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.includes("Logs (1)"));
    assert.ok(logsButton);
    await act(async () => {
      logsButton.click();
    });
    assert.match(document.body.textContent ?? "", /Epoch 4 done/);

    const hideLogsButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.includes("Hide Logs"));
    assert.ok(hideLogsButton);
    await act(async () => {
      hideLogsButton.click();
    });
    assert.doesNotMatch(document.body.textContent ?? "", /Epoch 4 done/);
  } finally {
    await act(async () => {
      root.unmount();
    });
    cleanup();
  }
});

test("DeveloperTrainingSection displays completed metrics, failed errors, and validates form bounds", async () => {
  const { container, cleanup } = installDom();
  const root = createRoot(container);
  let colabCalls = 0;

  const completedJob: Ec2TrainingJobRecord = {
    jobId: "job-done-1",
    ownerId: "dev-1",
    runId: "mobilenetv3small-done",
    status: "completed",
    provider: "google_colab",
    instanceType: "colab-t4",
    modelFamily: "mobilenetv3small",
    modelVariant: "cnn_only",
    modelVersion: "v3.0.0",
    datasetName: "pork-dataset",
    datasetExportId: "exp-2",
    datasetFilters: {},
    datasetRecordCount: 80,
    hyperparameters: { epochs: 10, batchSize: 16, learningRate: 0.001, validationSplit: 0.2 },
    progressPercent: 100,
    stage: "completed",
    currentEpoch: 10,
    totalEpochs: 10,
    metrics: { accuracy: 0.925, precision: 0.92, recall: 0.93, f1Score: 0.925 },
    epochHistory: [],
    logs: [],
    notes: "",
    ec2InstanceId: null,
    workerJobId: null,
    resultManifestPath: "developer/training-runs/run-1/manifest.json",
    resultArtifactPaths: [],
    errorMessage: null,
    createdAt: "2026-12-29T00:00:00.000Z",
    startedAt: "2026-12-29T00:00:01.000Z",
    completedAt: "2026-12-29T00:05:00.000Z",
    updatedAt: "2026-12-29T00:05:00.000Z",
  };

  const failedJob: Ec2TrainingJobRecord = {
    ...completedJob,
    jobId: "job-fail-1",
    runId: "mobilenetv3small-fail",
    status: "failed",
    provider: "aws_ec2",
    instanceType: "g4dn.xlarge",
    progressPercent: 25,
    stage: "failed",
    metrics: null,
    errorMessage: "CUDA out of memory",
  };

  try {
    await act(async () => {
      root.render(
        <DeveloperTrainingSection
          trainingRuns={[]}
          onImport={async () => undefined}
          isImporting={false}
          isLoading={false}
          ec2Config={notDeployedConfig}
          ec2Jobs={[completedJob, failedJob]}
          onStartEc2Job={async () => undefined}
          onStartColabJob={async () => {
            colabCalls += 1;
          }}
          onCancelEc2Job={async () => undefined}
          onRefreshEc2={async () => undefined}
        />,
      );
    });

    const text = document.body.textContent ?? "";
    assert.match(text, /92\.5%/);
    assert.match(text, /CUDA out of memory/);
    assert.match(text, /Google Colab/);
    assert.match(text, /AWS EC2/);

    const epochsInput = document.getElementById("ec2-epochs") as HTMLInputElement | null;
    assert.ok(epochsInput);
    const propsKey = Object.keys(epochsInput).find((key) => key.startsWith("__reactProps$"));
    assert.ok(propsKey, "Expected React props attached to input");
    const reactProps = (epochsInput as unknown as Record<string, { onChange?: (e: { target: { value: string } }) => void }>)[propsKey];
    await act(async () => {
      reactProps.onChange?.({ target: { value: "999" } });
    });
    assert.equal(epochsInput.value, "999");

    const colabButton = Array.from(document.querySelectorAll("button"))
      .find((btn) => btn.textContent?.includes("Launch via Google Colab"));
    assert.ok(colabButton);
    await act(async () => {
      colabButton.click();
    });

    assert.equal(colabCalls, 0);
    assert.match(document.body.textContent ?? "", /Epochs must be a whole number between 1 and 200/);
  } finally {
    await act(async () => {
      root.unmount();
    });
    cleanup();
  }
});
