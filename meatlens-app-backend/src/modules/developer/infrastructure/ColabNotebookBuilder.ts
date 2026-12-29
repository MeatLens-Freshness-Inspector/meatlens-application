import type { TrainingJobHyperparameters } from "../../../types/developerDashboard";

export interface ColabNotebookConfig {
  jobId: string;
  runId: string;
  modelFamily: string;
  modelVariant: string;
  modelVersion: string;
  datasetName: string;
  datasetRecordCount: number;
  datasetDownloadUrl: string;
  callbackUrl: string;
  resultsUploadUrl: string;
  callbackToken: string;
  hyperparameters: TrainingJobHyperparameters;
  notes: string;
}

export interface BuiltColabNotebook {
  filename: string;
  notebookJson: string;
  bootstrapSnippet: string;
  colabLaunchUrl: string;
}

const COLAB_CREATE_URL = "https://colab.research.google.com/#create=true";

function toPythonJsonLiteral(value: unknown): string {
  // Pass JSON string into Python json.loads using a JSON-escaped double-quoted literal
  // so arbitrary characters/newlines/quotes in config values can never inject Python code.
  return `json.loads(${JSON.stringify(JSON.stringify(value))})`;
}

function buildPythonTrainingCode(config: ColabNotebookConfig): string {
  const payloadLiteral = toPythonJsonLiteral({
    jobId: config.jobId,
    runId: config.runId,
    modelFamily: config.modelFamily,
    modelVariant: config.modelVariant,
    modelVersion: config.modelVersion,
    datasetName: config.datasetName,
    datasetRecordCount: config.datasetRecordCount,
    datasetDownloadUrl: config.datasetDownloadUrl,
    callbackUrl: config.callbackUrl,
    resultsUploadUrl: config.resultsUploadUrl,
    callbackToken: config.callbackToken,
    hyperparameters: config.hyperparameters,
    notes: config.notes,
  });

  return [
    "import csv, json, mimetypes, shutil, urllib.request, uuid, zipfile",
    "from datetime import datetime, timezone",
    "from pathlib import Path",
    "",
    `CONFIG = ${payloadLiteral}`,
    'LABELS = ["fresh", "not fresh", "spoiled"]',
    "LABEL_TO_INDEX = {label: i for i, label in enumerate(LABELS)}",
    'WORK_DIR = Path("/content/meatlens_run")',
    "EXTRACT_DIR = WORK_DIR / 'dataset'",
    "OUTPUT_DIR = WORK_DIR / 'output'",
    "shutil.rmtree(WORK_DIR, ignore_errors=True)",
    "EXTRACT_DIR.mkdir(parents=True, exist_ok=True)",
    "OUTPUT_DIR.mkdir(parents=True, exist_ok=True)",
    "",
    "def send_callback(body):",
    "    req = urllib.request.Request(",
    '        CONFIG["callbackUrl"],',
    '        data=json.dumps(body).encode("utf-8"),',
    '        method="POST",',
    '        headers={"Content-Type": "application/json", "Authorization": f"Bearer {CONFIG[\'callbackToken\']}"},',
    "    )",
    "    try:",
    "        with urllib.request.urlopen(req, timeout=30):",
    "            pass",
    "    except Exception as exc:",
    '        print(f"[MeatLens callback warning] {exc}")',
    "",
    "def upload_results(zip_path):",
    '    boundary = f"----MeatLensColab{uuid.uuid4().hex}"',
    '    content_type = mimetypes.guess_type(zip_path.name)[0] or "application/zip"',
    "    file_bytes = zip_path.read_bytes()",
    "    body = b''.join([",
    '        f"--{boundary}\\r\\n".encode("utf-8"),',
    '        f\'Content-Disposition: form-data; name="package"; filename="{zip_path.name}"\\r\\n\'.encode("utf-8"),',
    '        f"Content-Type: {content_type}\\r\\n\\r\\n".encode("utf-8"),',
    "        file_bytes,",
    '        f"\\r\\n--{boundary}--\\r\\n".encode("utf-8"),',
    "    ])",
    "    req = urllib.request.Request(",
    '        CONFIG["resultsUploadUrl"],',
    "        data=body,",
    '        method="POST",',
    "        headers={",
    '            "Content-Type": f"multipart/form-data; boundary={boundary}",',
    '            "Content-Length": str(len(body)),',
    '            "Authorization": f"Bearer {CONFIG[\'callbackToken\']}",',
    "        },",
    "    )",
    "    with urllib.request.urlopen(req, timeout=180) as resp:",
    '        print(f"Uploaded results to MeatLens (HTTP {resp.status}). Check Developer Dashboard -> Training!")',
    "",
    "try:",
    "    send_callback({",
    '        "status": "downloading_dataset",',
    '        "stage": "colab_downloading_dataset",',
    '        "progressPercent": 5,',
    '        "log": {"level": "info", "message": "Google Colab runtime connected. Downloading dataset..."},',
    "    })",
    '    dataset_zip = WORK_DIR / "dataset.zip"',
    '    with urllib.request.urlopen(CONFIG["datasetDownloadUrl"], timeout=180) as resp, dataset_zip.open("wb") as out:',
    "        shutil.copyfileobj(resp, out)",
    '    with zipfile.ZipFile(dataset_zip, "r") as archive:',
    "        archive.extractall(EXTRACT_DIR)",
    "",
    "    import numpy as np",
    "    import tensorflow as tf",
    "    import tf2onnx",
    "    from PIL import Image",
    "    from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score",
    "    from sklearn.model_selection import train_test_split",
    "",
    '    xs, ys = [], []',
    '    csv_path = EXTRACT_DIR / "inspections.csv"',
    '    images_dir = EXTRACT_DIR / "images"',
    '    with csv_path.open("r", encoding="utf-8", newline="") as handle:',
    "        for row in csv.DictReader(handle):",
    '            label_raw = (row.get("manual classification") or "").strip().lower()',
    '            image_file = (row.get("image file") or "").strip()',
    "            if label_raw not in LABEL_TO_INDEX or not image_file:",
    "                continue",
    "            image_path = images_dir / image_file",
    "            if not image_path.is_file():",
    "                continue",
    "            with Image.open(image_path) as img:",
    '                xs.append(np.asarray(img.convert("RGB").resize((224, 224)), dtype=np.float32) / 255.0)',
    "                ys.append(LABEL_TO_INDEX[label_raw])",
    "",
    "    if len(xs) < 6:",
    '        raise RuntimeError(f"Need at least 6 labeled image samples to train (found {len(xs)})")',
    "",
    "    send_callback({",
    '        "datasetRecordCount": len(xs),',
    '        "progressPercent": 15,',
    '        "log": {"level": "info", "message": f"Loaded {len(xs)} labeled images in Colab."},',
    "    })",
    "",
    "    x_data = np.stack(xs)",
    "    y_data = np.asarray(ys, dtype=np.int32)",
    '    hp = CONFIG["hyperparameters"]',
    '    epochs = int(hp["epochs"])',
    '    batch_size = int(hp["batchSize"])',
    '    learning_rate = float(hp["learningRate"])',
    '    val_split = float(hp["validationSplit"])',
    '    seed = int(hp.get("seed", 42))',
    "    val_count = int(round(len(ys) * val_split))",
    "    num_classes = len(set(ys))",
    "    stratify = y_data if num_classes > 1 and min(ys.count(c) for c in set(ys)) >= 2 and val_count >= num_classes and (len(ys) - val_count) >= num_classes else None",
    "    x_train, x_val, y_train, y_val = train_test_split(x_data, y_data, test_size=val_split, random_state=seed, stratify=stratify)",
    "",
    '    family = CONFIG["modelFamily"].lower().replace("-", "").replace("_", "")',
    '    if "mobilenetv2" in family:',
    '        base = tf.keras.applications.MobileNetV2(include_top=False, weights="imagenet", input_shape=(224, 224, 3))',
    '    elif "resnet50" in family:',
    '        base = tf.keras.applications.ResNet50(include_top=False, weights="imagenet", input_shape=(224, 224, 3))',
    "    else:",
    '        base = tf.keras.applications.MobileNetV3Small(include_top=False, weights="imagenet", input_shape=(224, 224, 3))',
    "",
    "    base.trainable = False",
    "    model = tf.keras.Sequential([",
    "        base,",
    "        tf.keras.layers.GlobalAveragePooling2D(),",
    "        tf.keras.layers.Dropout(0.2),",
    "        tf.keras.layers.Dense(len(LABELS), activation='softmax'),",
    "    ])",
    "    model.compile(",
    "        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),",
    '        loss="sparse_categorical_crossentropy",',
    '        metrics=["accuracy"],',
    "    )",
    "",
    "    class MeatLensCallback(tf.keras.callbacks.Callback):",
    "        def on_epoch_end(self, epoch, logs=None):",
    "            logs = logs or {}",
    "            current = epoch + 1",
    "            send_callback({",
    '                "status": "training",',
    '                "stage": f"colab_epoch_{current}_of_{epochs}",',
    '                "progressPercent": 15 + int((current / max(1, epochs)) * 65),',
    '                "currentEpoch": current,',
    '                "totalEpochs": epochs,',
    '                "epochMetric": {',
    '                    "epoch": current,',
    '                    "loss": float(logs.get("loss", 0.0)),',
    '                    "accuracy": float(logs.get("accuracy", 0.0)),',
    '                    "valLoss": float(logs.get("val_loss", 0.0)),',
    '                    "valAccuracy": float(logs.get("val_accuracy", 0.0)),',
    "                },",
    '                "log": {"level": "info", "message": f"[Colab] Epoch {current}/{epochs} acc={float(logs.get(\'accuracy\', 0.0)):.4f} val_acc={float(logs.get(\'val_accuracy\', 0.0)):.4f}"},',
    "            })",
    "",
    "    model.fit(x_train, y_train, validation_data=(x_val, y_val), epochs=epochs, batch_size=batch_size, callbacks=[MeatLensCallback()], verbose=1)",
    "",
    '    send_callback({"status": "evaluating", "stage": "colab_evaluating", "progressPercent": 85})',
    "    preds = np.argmax(model.predict(x_val, verbose=0), axis=1)",
    "    metrics = {",
    '        "accuracy": float(accuracy_score(y_val, preds)),',
    '        "precision": float(precision_score(y_val, preds, average="macro", zero_division=0)),',
    '        "recall": float(recall_score(y_val, preds, average="macro", zero_division=0)),',
    '        "f1Score": float(f1_score(y_val, preds, average="macro", zero_division=0)),',
    "    }",
    "",
    '    send_callback({"status": "packaging", "stage": "colab_packaging_onnx", "progressPercent": 90, "metrics": metrics})',
    '    onnx_path = OUTPUT_DIR / "model.onnx"',
    '    spec = (tf.TensorSpec((None, 224, 224, 3), tf.float32, name="input"),)',
    "    tf2onnx.convert.from_keras(model, input_signature=spec, output_path=str(onnx_path))",
    "",
    "    manifest = {",
    '        "runId": CONFIG["runId"],',
    '        "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),',
    '        "modelFamily": CONFIG["modelFamily"],',
    '        "modelVariant": CONFIG["modelVariant"],',
    '        "modelVersion": CONFIG["modelVersion"],',
    '        "datasetName": CONFIG["datasetName"],',
    '        "datasetRecordCount": len(xs),',
    '        "metrics": metrics,',
    '        "notes": CONFIG["notes"] or "Trained via MeatLens Google Colab Bridge",',
    '        "artifactDescriptors": [{"path": "model.onnx", "label": "Trained ONNX model (Google Colab)"}],',
    "    }",
    '    output_zip = OUTPUT_DIR / f"training-run-{CONFIG[\'runId\']}.zip"',
    '    with zipfile.ZipFile(output_zip, "w", compression=zipfile.ZIP_DEFLATED) as archive:',
    '        archive.writestr("manifest.json", json.dumps(manifest, indent=2))',
    '        archive.write(onnx_path, arcname="model.onnx")',
    "",
    '    send_callback({"status": "uploading_results", "stage": "colab_uploading_results", "progressPercent": 95})',
    "    upload_results(output_zip)",
    "except Exception as exc:",
    '    send_callback({"status": "failed", "stage": "colab_failed", "errorMessage": str(exc), "log": {"level": "error", "message": f"[Colab] Failed: {exc}"}})',
    "    raise",
  ].join("\n");
}

function toNotebookSource(text: string): string[] {
  const lines = text.split("\n");
  return lines.map((line, index) => (index < lines.length - 1 ? `${line}\n` : line));
}

export function buildColabNotebook(config: ColabNotebookConfig): BuiltColabNotebook {
  const safeSlug = config.runId.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 64) || "meatlens-run";
  const filename = `meatlens-colab-${safeSlug}.ipynb`;
  const trainingCode = buildPythonTrainingCode(config);
  const installLine = "!pip -q install tf2onnx onnx scikit-learn pillow";
  const bootstrapSnippet = `${installLine}\n\n${trainingCode}`;

  const notebook = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      accelerator: "GPU",
      colab: {
        name: filename,
        provenance: [],
        gpuType: "T4",
      },
      kernelspec: {
        display_name: "Python 3",
        name: "python3",
      },
      language_info: {
        name: "python",
      },
    },
    cells: [
      {
        cell_type: "markdown",
        metadata: {},
        source: toNotebookSource([
          `# MeatLens Cloud Training — \`${config.runId}\``,
          "",
          "This notebook is pre-linked to your **MeatLens Developer Dashboard** job.",
          "",
          "- **Model:** " + `${config.modelFamily} ${config.modelVariant} (${config.modelVersion})`,
          "- **Dataset:** " + `${config.datasetName} (${config.datasetRecordCount} records)`,
          "- **Hyperparameters:** " + `epochs=${config.hyperparameters.epochs}, batchSize=${config.hyperparameters.batchSize}, lr=${config.hyperparameters.learningRate}, valSplit=${config.hyperparameters.validationSplit}`,
          "",
          "### Instructions",
          "1. In Google Colab, select **Runtime → Change runtime type → T4 GPU** (recommended).",
          "2. Click **Runtime → Run all**.",
          "3. Return to **Developer Dashboard → Training** to watch live epoch progress and auto-imported results.",
          "",
          "> **Security note:** This notebook contains a short-lived, single-job callback token. Do not share or commit the downloaded file.",
        ].join("\n")),
      },
      {
        cell_type: "code",
        metadata: {},
        execution_count: null,
        outputs: [],
        source: toNotebookSource(installLine),
      },
      {
        cell_type: "code",
        metadata: {},
        execution_count: null,
        outputs: [],
        source: toNotebookSource(trainingCode),
      },
    ],
  };

  return {
    filename,
    notebookJson: JSON.stringify(notebook, null, 2),
    bootstrapSnippet,
    colabLaunchUrl: COLAB_CREATE_URL,
  };
}
