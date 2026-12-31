# MeatLens in-app training worker

This directory contains the CPU worker used by Developer Dashboard training.
The worker is an on-demand EC2 instance in ap-southeast-1. CloudFormation
starts it for initial setup; stop it after setup and between demonstrations.

## Deploy once

From this directory, run:

    .\deploy-training-worker.ps1

This creates an m7i-flex.large Ubuntu 22.04 instance (2 vCPU, 8 GiB RAM),
encrypted 100 GiB gp3 storage,
a narrowly scoped EC2 role, a Secrets Manager HMAC key, and a CloudFront HTTPS
endpoint. No SSH key or inbound SSH rule is used. CloudFront is allowed to
reach worker port 8090; signed dispatch bodies are also encrypted with
AES-GCM.

Wait for the bootstrap to install Python dependencies and start the worker.
Then run:

    .\start-training-worker.ps1

This command checks the HTTPS health endpoint. Run the same command whenever
you need a demonstration; it starts EC2 and updates CloudFront if EC2 received
a different public DNS name.

If first-boot setup fails, run .\bootstrap-training-worker.ps1 once, then run
the start command above. After new worker code is pushed to GitHub, start the
worker and run the bootstrap script to update its checkout and restart the
service. The script uses Systems Manager and reads the HMAC secret directly
from Secrets Manager without printing it.

After the training job has completed, run:

    .\stop-training-worker.ps1

The stop script asks before stopping so a running job is not interrupted by
mistake. Stopping releases EC2 compute and its automatically assigned public
IPv4 address. The EBS volume and Secrets Manager secret remain and continue to
incur storage charges.

## Finish connecting the existing backend

AWS hosts the worker only. The app backend remains on Render, and in-app
training also needs the database migration and backend configuration:

1. Apply meatlens-app-backend/supabase/migrations/20261229000000_add_developer_training_jobs.sql
   to the app's Supabase project.
2. In the Render backend service, set EC2_TRAINING_ENABLED=true,
   EC2_TRAINING_REGION=ap-southeast-1,
   EC2_TRAINING_DEFAULT_INSTANCE_TYPE=m7i-flex.large,
   EC2_TRAINING_ALLOWED_INSTANCE_TYPES=m7i-flex.large,
   EC2_TRAINING_WORKER_URL to the CloudFormation WorkerUrl, and
   EC2_TRAINING_SHARED_SECRET to the shared_secret value in the stack's
   Secrets Manager secret.
3. Set EC2_TRAINING_CALLBACK_BASE_URL=https://meatlens-backend.onrender.com
   and deploy the updated backend, including Ec2TrainingDispatcher.ts.

The worker and backend must use the same secret. The backend dispatcher
encrypts each signed dispatch body; older backend code sends plaintext and is
not compatible with this worker. The EC2 worker can be stopped during the
period when the app is not being demonstrated, but it must be running before
submitting an in-app job.

## Cost behavior

The m7i-flex.large compute charge applies only while EC2 is running. The encrypted
100 GiB volume remains billable while the instance is stopped, along with the
small Secrets Manager and CloudFront usage charges.
