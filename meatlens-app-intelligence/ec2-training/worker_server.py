#!/usr/bin/env python3
"""HTTP worker server for MeatLens in-app training on AWS EC2.

Accepts HMAC-SHA256 signed job dispatch and cancellation requests from the
MeatLens backend and executes each training job asynchronously.

This file uses the Python standard library only.
"""

from __future__ import annotations

import hashlib
import hmac
import base64
import json
import os
import threading
import time
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from train_worker import TrainingCancelledError, run_training_job

DISPATCH_ENCRYPTION_CONTEXT = b"meatlens-ec2-worker-dispatch-encryption-v1"


def get_ec2_instance_id() -> str | None:
    """Best-effort IMDSv2 lookup when running on AWS EC2."""
    try:
        token_req = urllib.request.Request(
            "http://169.254.169.254/latest/api/token",
            method="PUT",
            headers={"X-aws-ec2-metadata-token-ttl-seconds": "60"},
        )
        with urllib.request.urlopen(token_req, timeout=1.5) as resp:
            token = resp.read().decode("utf-8").strip()
        id_req = urllib.request.Request(
            "http://169.254.169.254/latest/meta-data/instance-id",
            headers={"X-aws-ec2-metadata-token": token},
        )
        with urllib.request.urlopen(id_req, timeout=1.5) as resp:
            return resp.read().decode("utf-8").strip() or None
    except Exception:
        return None


def verify_signature(
    raw_body: bytes,
    timestamp_header: str | None,
    signature_header: str | None,
    shared_secret: str,
    max_age_seconds: int = 300,
) -> bool:
    if not timestamp_header or not signature_header or not shared_secret:
        return False
    try:
        timestamp = int(timestamp_header)
    except ValueError:
        return False
    if abs(int(time.time()) - timestamp) > max_age_seconds:
        return False

    message = f"{timestamp_header}.".encode("utf-8") + raw_body
    expected = hmac.new(shared_secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def decrypt_worker_payload(raw_body: bytes, shared_secret: str) -> dict[str, Any]:
    envelope = json.loads(raw_body.decode("utf-8"))
    if not isinstance(envelope, dict) or envelope.get("encryptionVersion") != 1:
        raise ValueError("Unsupported encrypted request format")

    iv = base64.b64decode(envelope["iv"], validate=True)
    ciphertext = base64.b64decode(envelope["ciphertext"], validate=True)
    tag = base64.b64decode(envelope["tag"], validate=True)
    if len(iv) != 12 or len(tag) != 16:
        raise ValueError("Invalid encrypted request parameters")

    key = hmac.new(
        shared_secret.encode("utf-8"),
        DISPATCH_ENCRYPTION_CONTEXT,
        hashlib.sha256,
    ).digest()
    plaintext = AESGCM(key).decrypt(iv, ciphertext + tag, None)
    payload = json.loads(plaintext.decode("utf-8"))
    if not isinstance(payload, dict):
        raise ValueError("JSON object expected")
    return payload


class JobRegistry:
    def __init__(self, max_concurrency: int, work_dir: Path, dry_run: bool) -> None:
        self._lock = threading.Lock()
        self._cancel_events: dict[str, threading.Event] = {}
        self._statuses: dict[str, str] = {}
        self._executor = ThreadPoolExecutor(max_workers=max(1, max_concurrency))
        self._work_dir = work_dir
        self._dry_run = dry_run
        self._instance_id = get_ec2_instance_id()

    @property
    def instance_id(self) -> str | None:
        return self._instance_id

    def submit(self, payload: dict[str, Any]) -> str:
        worker_job_id = str(uuid.uuid4())
        job_id = str(payload.get("jobId") or worker_job_id)
        cancel_event = threading.Event()
        with self._lock:
            self._cancel_events[worker_job_id] = cancel_event
            self._cancel_events[job_id] = cancel_event
            self._statuses[worker_job_id] = "queued"

        self._executor.submit(self._run_wrapper, worker_job_id, job_id, payload, cancel_event)
        return worker_job_id

    def cancel(self, target_id: str) -> bool:
        with self._lock:
            event = self._cancel_events.get(target_id)
            if event is None:
                return False
            event.set()
            return True

    def _run_wrapper(
        self,
        worker_job_id: str,
        job_id: str,
        payload: dict[str, Any],
        cancel_event: threading.Event,
    ) -> None:
        with self._lock:
            self._statuses[worker_job_id] = "running"
        try:
            run_training_job(
                payload=payload,
                work_dir=self._work_dir,
                cancel_event=cancel_event,
                ec2_instance_id=self._instance_id,
                worker_job_id=worker_job_id,
                dry_run=self._dry_run,
            )
            final_status = "completed"
        except TrainingCancelledError:
            final_status = "cancelled"
        except Exception:
            final_status = "failed"
        finally:
            with self._lock:
                self._statuses[worker_job_id] = final_status
                self._cancel_events.pop(worker_job_id, None)
                self._cancel_events.pop(job_id, None)


def create_handler(
    registry: JobRegistry,
    shared_secret: str,
    max_age_seconds: int,
) -> type[BaseHTTPRequestHandler]:
    class WorkerRequestHandler(BaseHTTPRequestHandler):
        def _send_json(self, status: int, body: dict[str, Any]) -> None:
            encoded = json.dumps(body).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)

        def _read_signed_json(self) -> dict[str, Any] | None:
            length = int(self.headers.get("Content-Length", "0"))
            raw_body = self.rfile.read(length) if length > 0 else b""
            if not verify_signature(
                raw_body=raw_body,
                timestamp_header=self.headers.get("X-MeatLens-Timestamp"),
                signature_header=self.headers.get("X-MeatLens-Signature"),
                shared_secret=shared_secret,
                max_age_seconds=max_age_seconds,
            ):
                self._send_json(401, {"error": "Invalid signature"})
                return None
            try:
                return decrypt_worker_payload(raw_body, shared_secret)
            except (ValueError, KeyError, TypeError, json.JSONDecodeError, InvalidTag):
                self._send_json(400, {"error": "Invalid encrypted JSON body"})
                return None

        def do_GET(self) -> None:  # noqa: N802
            if self.path == "/health":
                self._send_json(200, {"status": "ok", "ec2InstanceId": registry.instance_id})
                return
            self._send_json(404, {"error": "Not found"})

        def do_POST(self) -> None:  # noqa: N802
            if self.path == "/v1/training-jobs":
                payload = self._read_signed_json()
                if payload is None:
                    return
                required = ("jobId", "runId", "datasetDownloadUrl", "callbackUrl", "resultsUploadUrl", "callbackToken")
                missing = [field for field in required if not payload.get(field)]
                if missing:
                    self._send_json(400, {"error": f"Missing required fields: {', '.join(missing)}"})
                    return
                worker_job_id = registry.submit(payload)
                self._send_json(
                    202,
                    {
                        "workerJobId": worker_job_id,
                        "ec2InstanceId": registry.instance_id,
                    },
                )
                return

            if self.path.startswith("/v1/training-jobs/") and self.path.endswith("/cancel"):
                payload = self._read_signed_json()
                if payload is None:
                    return
                target_id = self.path.removeprefix("/v1/training-jobs/").removesuffix("/cancel").strip("/")
                found = registry.cancel(target_id) or registry.cancel(str(payload.get("jobId") or ""))
                if not found:
                    self._send_json(404, {"error": "Training job not active"})
                    return
                self._send_json(200, {"status": "cancelling", "targetId": target_id})
                return

            self._send_json(404, {"error": "Not found"})

        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            print(f"[meatlens-ec2-worker] {self.address_string()} - {format % args}", flush=True)

    return WorkerRequestHandler


def main() -> None:
    host = os.environ.get("WORKER_HOST", "0.0.0.0")
    port = int(os.environ.get("WORKER_PORT", "8090"))
    shared_secret = os.environ.get("EC2_TRAINING_SHARED_SECRET", "").strip()
    if not shared_secret:
        raise SystemExit("EC2_TRAINING_SHARED_SECRET must be set before starting worker_server.py")

    work_dir = Path(os.environ.get("WORKER_WORK_DIR", "/var/lib/meatlens-trainer/jobs"))
    work_dir.mkdir(parents=True, exist_ok=True)
    max_concurrency = int(os.environ.get("WORKER_MAX_CONCURRENCY", "1"))
    max_age_seconds = int(os.environ.get("WORKER_SIGNATURE_MAX_AGE_SECONDS", "300"))
    dry_run = os.environ.get("MEATLENS_DRY_RUN", "false").strip().lower() == "true"

    registry = JobRegistry(max_concurrency=max_concurrency, work_dir=work_dir, dry_run=dry_run)
    handler = create_handler(registry=registry, shared_secret=shared_secret, max_age_seconds=max_age_seconds)
    server = ThreadingHTTPServer((host, port), handler)
    print(f"[meatlens-ec2-worker] Listening on {host}:{port} (dry_run={dry_run})", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == "__main__":
    main()
