#!/usr/bin/env python3
"""Package local or Colab training outputs into a MeatLens-importable ZIP.

Uses the Python standard library only so future developers can plug training
results straight into Developer Dashboard -> Training -> Import Run Results.
"""

from __future__ import annotations

import argparse
import json
import zipfile
from datetime import datetime, timezone
from pathlib import Path


def parse_unit_metric(raw: str) -> float:
    value = float(raw)
    if not (0.0 <= value <= 1.0):
        raise argparse.ArgumentTypeError(f"Metric must be between 0 and 1 (got {value})")
    return value


def parse_artifact(raw: str) -> tuple[Path, str]:
    if ":" in raw:
        file_part, label = raw.split(":", 1)
    else:
        file_part, label = raw, Path(raw).name

    artifact_path = Path(file_part).expanduser()
    if not artifact_path.is_file():
        raise argparse.ArgumentTypeError(f"Artifact file not found: {artifact_path}")
    return artifact_path, label.strip() or artifact_path.name


def build_manifest(args: argparse.Namespace, artifacts: list[tuple[Path, str]]) -> dict:
    created_at = args.created_at or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    return {
        "runId": args.run_id,
        "createdAt": created_at,
        "modelFamily": args.model_family,
        "modelVariant": args.model_variant,
        "modelVersion": args.model_version,
        "datasetName": args.dataset_name,
        "datasetRecordCount": args.record_count,
        "metrics": {
            "accuracy": args.accuracy,
            "precision": args.precision,
            "recall": args.recall,
            "f1Score": args.f1_score,
        },
        "notes": args.notes,
        "artifactDescriptors": [
            {"path": artifact_path.name, "label": label}
            for artifact_path, label in artifacts
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build a training-run ZIP compatible with MeatLens Developer Dashboard import.",
    )
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--model-family", required=True)
    parser.add_argument("--model-variant", required=True)
    parser.add_argument("--model-version", required=True)
    parser.add_argument("--dataset-name", required=True)
    parser.add_argument("--record-count", required=True, type=int)
    parser.add_argument("--accuracy", required=True, type=parse_unit_metric)
    parser.add_argument("--precision", required=True, type=parse_unit_metric)
    parser.add_argument("--recall", required=True, type=parse_unit_metric)
    parser.add_argument("--f1-score", required=True, type=parse_unit_metric)
    parser.add_argument("--created-at", default=None, help="ISO-8601 timestamp (defaults to UTC now).")
    parser.add_argument("--notes", default="")
    parser.add_argument(
        "--artifact",
        action="append",
        default=[],
        type=parse_artifact,
        help="Path (or path:label) to a model artifact to include in the archive.",
    )
    parser.add_argument("--output", required=True, help="Output ZIP file path.")
    args = parser.parse_args()

    if args.record_count < 0:
        raise SystemExit("--record-count must be a non-negative integer")

    artifacts: list[tuple[Path, str]] = args.artifact
    manifest = build_manifest(args, artifacts)
    output_path = Path(args.output).expanduser()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2))
        for artifact_path, _ in artifacts:
            archive.write(artifact_path, arcname=artifact_path.name)

    print(f"Created MeatLens training-run package: {output_path}")


if __name__ == "__main__":
    main()
