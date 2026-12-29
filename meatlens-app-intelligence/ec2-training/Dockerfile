FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    WORKER_HOST=0.0.0.0 \
    WORKER_PORT=8090 \
    WORKER_WORK_DIR=/data/jobs

WORKDIR /app

COPY meatlens-app-intelligence/training/package_training_run.py /app/training/package_training_run.py
COPY meatlens-app-intelligence/ec2-training/requirements.txt /app/ec2-training/requirements.txt

RUN pip install --no-cache-dir -r /app/ec2-training/requirements.txt

COPY meatlens-app-intelligence/ec2-training/worker_server.py /app/ec2-training/worker_server.py
COPY meatlens-app-intelligence/ec2-training/train_worker.py /app/ec2-training/train_worker.py

RUN mkdir -p /data/jobs

WORKDIR /app/ec2-training
EXPOSE 8090

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8090/health', timeout=3)"

CMD ["python3", "worker_server.py"]
