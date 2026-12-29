#!/usr/bin/env bash
# Bootstrap script for Ubuntu / AWS Deep Learning AMI.
# Do NOT run until you are ready to deploy the EC2 training worker.
set -euo pipefail

APP_ROOT="${APP_ROOT:-/opt/meatlens}"
WORK_DIR="${WORKER_WORK_DIR:-/var/lib/meatlens-trainer/jobs}"

sudo mkdir -p "${APP_ROOT}" "${WORK_DIR}"
sudo chown -R "${USER}:${USER}" "${APP_ROOT}" "${WORK_DIR}"

python3 -m venv "${APP_ROOT}/venv"
source "${APP_ROOT}/venv/bin/activate"
pip install --upgrade pip
pip install -r "${APP_ROOT}/meatlens-app-intelligence/ec2-training/requirements.txt"

if [ ! -f "${APP_ROOT}/meatlens-app-intelligence/ec2-training/.env" ]; then
  cp "${APP_ROOT}/meatlens-app-intelligence/ec2-training/.env.example" \
     "${APP_ROOT}/meatlens-app-intelligence/ec2-training/.env"
  echo "Created .env — fill in EC2_TRAINING_SHARED_SECRET before starting the service."
fi

sudo cp "${APP_ROOT}/meatlens-app-intelligence/ec2-training/meatlens-trainer.service" \
        /etc/systemd/system/meatlens-trainer.service
sudo systemctl daemon-reload
echo "Setup complete. Edit .env, then run: sudo systemctl enable --now meatlens-trainer"
