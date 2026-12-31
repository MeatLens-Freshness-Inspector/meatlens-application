#!/usr/bin/env python3
"""MeatLens AWS EC2 training pipeline runner.

Downloads the exported dataset ZIP from the MeatLens backend, trains the
requested CNN backbone (MobileNetV3Small, MobileNetV2, or ResNet50) into an
ONNX model, packages results with ../training/package_training_run.py, and
uploads the resulting ZIP back to MeatLens.
"""

from __future__ import annotations

import csv
import json
import mimetypes
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import uuid
import zipfile
from pathlib import Path
from typing import Any

LABELS = ["fresh", "not fresh", "spoiled"]
LABEL_TO_INDEX = {label: index for index, label in enumerate(LABELS)}
PACKAGER_SCRIPT = Path(__file__).resolve().parent.parent / "training" / "package_training_run.py"


class TrainingCancelledError(RuntimeError):
    """Raised when the MeatLens backend cancels an active training job."""


def _post_json(url: str, token: str, payload: dict[str, Any], timeout: int = 30) -> None:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout):
            return
    except urllib.error.HTTPError as exc:
        print(f"[train-worker] Callback HTTP {exc.code}: {exc.read().decode('utf-8', 'ignore')[:200]}", flush=True)
    except Exception as exc:
        print(f"[train-worker] Callback warning: {exc}", flush=True)


def _upload_multipart_zip(url: str, token: str, zip_path: Path, timeout: int = 120) -> None:
    boundary = f"----MeatLensBoundary{uuid.uuid4().hex}"
    content_type = mimetypes.guess_type(zip_path.name)[0] or "application/zip"
    file_bytes = zip_path.read_bytes()

    body = b"".join(
        [
            f"--{boundary}\r\n".encode("utf-8"),
            f'Content-Disposition: form-data; name="package"; filename="{zip_path.name}"\r\n'.encode("utf-8"),
            f"Content-Type: {content_type}\r\n\r\n".encode("utf-8"),
            file_bytes,
            f"\r\n--{boundary}--\r\n".encode("utf-8"),
        ]
    )
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Content-Length": str(len(body)),
            "Authorization": f"Bearer {token}",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        if resp.status >= 300:
            raise RuntimeError(f"Results upload failed with HTTP {resp.status}")


def _check_cancelled(cancel_event: threading.Event) -> None:
    if cancel_event.is_set():
        raise TrainingCancelledError("Training job was cancelled by developer")


def _download_dataset(download_url: str, dest_zip: Path, extract_dir: Path) -> int:
    with urllib.request.urlopen(download_url, timeout=180) as resp, dest_zip.open("wb") as out:
        shutil.copyfileobj(resp, out)
    with zipfile.ZipFile(dest_zip, "r") as archive:
        archive.extractall(extract_dir)
    csv_path = extract_dir / "inspections.csv"
    if not csv_path.is_file():
        return 0
    with csv_path.open("r", encoding="utf-8", newline="") as handle:
        return sum(1 for _ in csv.DictReader(handle))


def _train_real_model(
    extract_dir: Path,
    model_family: str,
    hyperparameters: dict[str, Any],
    output_dir: Path,
    callback: Any,
    cancel_event: threading.Event,
) -> tuple[Path, dict[str, float], int]:
    """Train with TensorFlow/Keras and export ONNX via tf2onnx."""
    import numpy as np
    import tensorflow as tf
    import tf2onnx
    from PIL import Image
    from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
    from sklearn.model_selection import train_test_split

    csv_path = extract_dir / "inspections.csv"
    images_dir = extract_dir / "images"
    if not csv_path.is_file():
        raise RuntimeError("Dataset archive is missing inspections.csv")

    xs: list[Any] = []
    ys: list[int] = []
    with csv_path.open("r", encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            label_raw = (row.get("manual classification") or "").strip().lower()
            image_file = (row.get("image file") or "").strip()
            if label_raw not in LABEL_TO_INDEX or not image_file:
                continue
            image_path = images_dir / image_file
            if not image_path.is_file():
                continue
            with Image.open(image_path) as img:
                xs.append(np.asarray(img.convert("RGB").resize((224, 224)), dtype=np.float32) / 255.0)
                ys.append(LABEL_TO_INDEX[label_raw])

    if len(xs) < 6:
        raise RuntimeError(f"Not enough labeled image samples to train (found {len(xs)})")

    x_data = np.stack(xs)
    y_data = np.asarray(ys, dtype=np.int32)
    seed = int(hyperparameters.get("seed", 42))
    val_split = float(hyperparameters.get("validationSplit", 0.2))
    epochs = int(hyperparameters.get("epochs", 20))
    batch_size = int(hyperparameters.get("batchSize", 32))
    learning_rate = float(hyperparameters.get("learningRate", 0.001))

    val_count = int(round(len(ys) * val_split))
    num_classes = len(set(ys))
    stratify = (
        y_data
        if num_classes > 1
        and min(ys.count(c) for c in set(ys)) >= 2
        and val_count >= num_classes
        and (len(ys) - val_count) >= num_classes
        else None
    )
    x_train, x_val, y_train, y_val = train_test_split(
        x_data,
        y_data,
        test_size=val_split,
        random_state=seed,
        stratify=stratify,
    )

    normalized = model_family.lower().replace("-", "").replace("_", "")
    if "mobilenetv2" in normalized:
        base = tf.keras.applications.MobileNetV2(include_top=False, weights="imagenet", input_shape=(224, 224, 3))
    elif "resnet50" in normalized:
        base = tf.keras.applications.ResNet50(include_top=False, weights="imagenet", input_shape=(224, 224, 3))
    else:
        base = tf.keras.applications.MobileNetV3Small(include_top=False, weights="imagenet", input_shape=(224, 224, 3))

    base.trainable = False
    model = tf.keras.Sequential(
        [
            base,
            tf.keras.layers.GlobalAveragePooling2D(),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(len(LABELS), activation="softmax"),
        ]
    )
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    class ProgressCallback(tf.keras.callbacks.Callback):
        def on_epoch_end(self, epoch: int, logs: dict[str, Any] | None = None) -> None:
            _check_cancelled(cancel_event)
            current = epoch + 1
            logs = logs or {}
            progress = 15 + int((current / max(1, epochs)) * 65)
            callback(
                {
                    "status": "training",
                    "stage": f"epoch_{current}_of_{epochs}",
                    "progressPercent": progress,
                    "currentEpoch": current,
                    "totalEpochs": epochs,
                    "epochMetric": {
                        "epoch": current,
                        "loss": float(logs.get("loss", 0.0)),
                        "accuracy": float(logs.get("accuracy", 0.0)),
                        "valLoss": float(logs.get("val_loss", 0.0)),
                        "valAccuracy": float(logs.get("val_accuracy", 0.0)),
                    },
                    "log": {
                        "level": "info",
                        "message": f"Epoch {current}/{epochs} - acc={float(logs.get('accuracy', 0.0)):.4f} val_acc={float(logs.get('val_accuracy', 0.0)):.4f}",
                    },
                }
            )

    model.fit(
        x_train,
        y_train,
        validation_data=(x_val, y_val),
        epochs=epochs,
        batch_size=batch_size,
        callbacks=[ProgressCallback()],
        verbose=0,
    )

    callback({"status": "evaluating", "stage": "evaluating_validation_set", "progressPercent": 85})
    probs = model.predict(x_val, verbose=0)
    preds = np.argmax(probs, axis=1)
    metrics = {
        "accuracy": float(accuracy_score(y_val, preds)),
        "precision": float(precision_score(y_val, preds, average="macro", zero_division=0)),
        "recall": float(recall_score(y_val, preds, average="macro", zero_division=0)),
        "f1Score": float(f1_score(y_val, preds, average="macro", zero_division=0)),
    }

    onnx_path = output_dir / "model.onnx"
    spec = (tf.TensorSpec((None, 224, 224, 3), tf.float32, name="input"),)
    tf2onnx.convert.from_keras(model, input_signature=spec, output_path=str(onnx_path))
    return onnx_path, metrics, len(xs)


def _train_dry_run(
    output_dir: Path,
    epochs: int,
    callback: Any,
    cancel_event: threading.Event,
) -> tuple[Path, dict[str, float]]:
    """Lightweight dry-run simulator for smoke testing without a GPU."""
    for current in range(1, min(epochs, 5) + 1):
        _check_cancelled(cancel_event)
        time.sleep(0.2)
        ratio = current / min(epochs, 5)
        callback(
            {
                "status": "training",
                "stage": f"dry_run_epoch_{current}",
                "progressPercent": 20 + int(ratio * 60),
                "currentEpoch": current,
                "totalEpochs": epochs,
                "epochMetric": {
                    "epoch": current,
                    "loss": round(0.9 - ratio * 0.5, 4),
                    "accuracy": round(0.55 + ratio * 0.35, 4),
                    "valLoss": round(0.95 - ratio * 0.45, 4),
                    "valAccuracy": round(0.52 + ratio * 0.34, 4),
                },
                "log": {"level": "info", "message": f"[dry-run] Simulated epoch {current}/{epochs}"},
            }
        )

    placeholder = output_dir / "model.onnx"
    placeholder.write_bytes(b"MEATLENS-DRY-RUN-ONNX-PLACEHOLDER")
    return placeholder, {"accuracy": 0.86, "precision": 0.85, "recall": 0.86, "f1Score": 0.855}


def _package_run(
    payload: dict[str, Any],
    artifact_path: Path,
    metrics: dict[str, float],
    record_count: int,
    output_zip: Path,
) -> None:
    metadata_path = artifact_path.parent / "model_metadata.json"
    metadata_path.write_text(
        json.dumps(
            {
                "backbone": str(payload["modelFamily"]),
                "preprocess_function_name": "unit_range",
                "input_size": 224,
                "image_crop_mode": "stretch",
                "label_order": LABELS,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    cmd = [
        sys.executable,
        str(PACKAGER_SCRIPT),
        "--run-id", str(payload["runId"]),
        "--model-family", str(payload["modelFamily"]),
        "--model-variant", str(payload["modelVariant"]),
        "--model-version", str(payload["modelVersion"]),
        "--dataset-name", str(payload["datasetName"]),
        "--record-count", str(record_count),
        "--accuracy", f"{metrics['accuracy']:.6f}",
        "--precision", f"{metrics['precision']:.6f}",
        "--recall", f"{metrics['recall']:.6f}",
        "--f1-score", f"{metrics['f1Score']:.6f}",
        "--notes", str(payload.get("notes") or "Trained via MeatLens AWS EC2 worker"),
        "--artifact", f"{artifact_path}:Trained ONNX model",
        "--artifact", f"{metadata_path}:Model preprocessing metadata",
        "--output", str(output_zip),
    ]
    subprocess.run(cmd, check=True)


def run_training_job(
    payload: dict[str, Any],
    work_dir: Path,
    cancel_event: threading.Event,
    ec2_instance_id: str | None,
    worker_job_id: str,
    dry_run: bool = False,
) -> None:
    job_id = str(payload["jobId"])
    callback_url = str(payload["callbackUrl"])
    results_upload_url = str(payload["resultsUploadUrl"])
    token = str(payload["callbackToken"])
    hyperparameters = payload.get("hyperparameters") or {}
    epochs = int(hyperparameters.get("epochs", 20))

    job_dir = work_dir / job_id
    extract_dir = job_dir / "dataset"
    output_dir = job_dir / "output"
    extract_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)

    def callback(body: dict[str, Any]) -> None:
        _post_json(callback_url, token, body)

    try:
        callback(
            {
                "status": "downloading_dataset",
                "stage": "downloading_dataset",
                "progressPercent": 5,
                "ec2InstanceId": ec2_instance_id,
                "workerJobId": worker_job_id,
                "log": {"level": "info", "message": "Downloading dataset ZIP from MeatLens backend..."},
            }
        )
        _check_cancelled(cancel_event)

        dataset_zip = job_dir / "dataset.zip"
        record_count = int(payload.get("datasetRecordCount") or 0)
        if dry_run:
            callback({"log": {"level": "warn", "message": "MEATLENS_DRY_RUN=true — skipping real dataset download."}})
        else:
            record_count = _download_dataset(str(payload["datasetDownloadUrl"]), dataset_zip, extract_dir)
            callback(
                {
                    "datasetRecordCount": record_count,
                    "progressPercent": 15,
                    "log": {"level": "info", "message": f"Extracted dataset with {record_count} records."},
                }
            )

        _check_cancelled(cancel_event)
        if dry_run:
            artifact_path, metrics = _train_dry_run(output_dir, epochs, callback, cancel_event)
        else:
            artifact_path, metrics, record_count = _train_real_model(
                extract_dir=extract_dir,
                model_family=str(payload["modelFamily"]),
                hyperparameters=hyperparameters,
                output_dir=output_dir,
                callback=callback,
                cancel_event=cancel_event,
            )

        _check_cancelled(cancel_event)
        callback(
            {
                "status": "packaging",
                "stage": "packaging_artifacts",
                "progressPercent": 90,
                "metrics": metrics,
                "log": {"level": "info", "message": "Packaging ONNX model and manifest..."},
            }
        )
        output_zip = output_dir / f"training-run-{payload['runId']}.zip"
        _package_run(payload, artifact_path, metrics, record_count, output_zip)

        _check_cancelled(cancel_event)
        callback(
            {
                "status": "uploading_results",
                "stage": "uploading_results",
                "progressPercent": 95,
                "log": {"level": "info", "message": "Uploading packaged training run back to MeatLens..."},
            }
        )
        _upload_multipart_zip(results_upload_url, token, output_zip)
    except TrainingCancelledError:
        callback(
            {
                "status": "cancelled",
                "stage": "cancelled",
                "log": {"level": "warn", "message": "Training stopped after cancellation request."},
            }
        )
        raise
    except Exception as exc:
        callback(
            {
                "status": "failed",
                "stage": "failed",
                "errorMessage": str(exc),
                "log": {"level": "error", "message": f"Training failed: {exc}"},
            }
        )
        raise
    finally:
        shutil.rmtree(job_dir, ignore_errors=True)
