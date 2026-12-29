# MeatLens AWS EC2 Training Worker (Blueprint — Not Deployed)

> **Status: Not deployed yet.** These files define the turnkey AWS EC2 worker
> that pairs with MeatLens's new **In-App Cloud Training (AWS EC2)** flow inside
> **Developer Dashboard → Training**. The existing local / Google Colab ZIP
> export & import flow continues to work unchanged.

## Architecture

```
Developer Dashboard (Training tab)
  │  POST /api/developer-dashboard/training-jobs (encrypted, requireDeveloper)
  ▼
MeatLens Backend
  │  1. Exports filtered dataset ZIP (reuses DeveloperDatasetExportStore)
  │  2. Persists job in developer_training_jobs (SHA-256 hashed callback token)
  │  3. Sends HMAC-SHA256 signed POST to EC2 worker: /v1/training-jobs
  ▼
AWS EC2 Worker (worker_server.py + train_worker.py)
  │  1. Verifies X-MeatLens-Timestamp & X-MeatLens-Signature
  │  2. Downloads dataset ZIP via short-lived token URL
  │  3. Reports progress, epoch metrics & logs → POST .../training-jobs/:jobId/callback
  │  4. Trains MobileNetV3Small / MobileNetV2 / ResNet50 & exports ONNX
  │  5. Packages output with ../training/package_training_run.py
  │  6. Uploads ZIP → POST .../training-jobs/:jobId/results
  ▼
MeatLens Backend
  └─ Imports ZIP into Training Runs & updates Developer Dashboard Overview
```

## Files

| File | Purpose |
| --- | --- |
| `worker_server.py` | Lightweight stdlib HTTP server accepting HMAC-signed dispatch/cancel requests |
| `train_worker.py` | Dataset download, training (TensorFlow/Keras + ONNX export, plus `--dry-run`), packaging, and result upload |
| `requirements.txt` | Python dependencies for the EC2 host |
| `Dockerfile` | Optional containerized worker runtime |
| `setup_ec2.sh` | Ubuntu / AWS Deep Learning AMI bootstrap script |
| `meatlens-trainer.service` | `systemd` service unit for keeping the worker alive |
| `cloudformation.yaml` | AWS CloudFormation template (EC2 instance, Security Group, IAM role) |
| `.env.example` | Worker environment template |

## Local smoke test (no AWS required)

```bash
cd meatlens-app-intelligence/ec2-training
export EC2_TRAINING_SHARED_SECRET="dev-secret-change-me"
export MEATLENS_DRY_RUN="true"
python3 worker_server.py
```

Check health:

```bash
curl http://localhost:8090/health
```

## Deployment checklist (when you are ready later)

1. Apply database migration:
   `meatlens-app-backend/supabase/migrations/20261229000000_add_developer_training_jobs.sql`
2. Deploy `cloudformation.yaml` in your chosen region (default `ap-southeast-1`)
   and put the worker behind HTTPS (ALB, Caddy, or Nginx + Let's Encrypt).
3. Restrict the EC2 Security Group ingress on port `8090` (or `443`) to your
   backend's outbound IPs.
4. Set a strong shared HMAC secret (`openssl rand -hex 32`) on both the EC2
   worker (`.env`) and MeatLens backend (`EC2_TRAINING_SHARED_SECRET`).
5. On the MeatLens backend, set:
   ```env
   EC2_TRAINING_ENABLED=true
   EC2_TRAINING_REGION=ap-southeast-1
   EC2_TRAINING_DEFAULT_INSTANCE_TYPE=g4dn.xlarge
   EC2_TRAINING_WORKER_URL=https://trainer.your-domain.com
   EC2_TRAINING_SHARED_SECRET=<same-secret-as-worker>
   EC2_TRAINING_CALLBACK_BASE_URL=https://api.your-domain.com
   ```
6. Restart the backend and verify **Developer Dashboard → Training** switches
   from **Not Deployed Yet** to **Worker Ready**.
