param(
  [string]$Profile = "meatlens-deploy",
  [string]$Region = "ap-southeast-1",
  [string]$StackName = "meatlens-training-worker"
)

$ErrorActionPreference = "Stop"

function Invoke-Aws {
  param([string[]]$Arguments)
  $result = & aws --profile $Profile @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "AWS CLI failed: aws --profile $Profile $($Arguments -join ' ')"
  }
  return ($result -join [Environment]::NewLine)
}

$stackText = Invoke-Aws @("cloudformation", "describe-stacks", "--stack-name", $StackName, "--region", $Region, "--output", "json")
$outputs = ($stackText | ConvertFrom-Json).Stacks[0].Outputs
$instanceId = ($outputs | Where-Object OutputKey -eq "InstanceId").OutputValue
$secretArn = ($outputs | Where-Object OutputKey -eq "WorkerSecretArn").OutputValue
if (-not $instanceId -or -not $secretArn) {
  throw "Stack $StackName is missing its worker instance or secret output."
}

$remoteRoot = "/opt/meatlens/meatlens-app-intelligence/ec2-training"
$secretCommand = 'aws --region ' + $Region + ' secretsmanager get-secret-value --secret-id ' + $secretArn +
  ' --query SecretString --output text | python3 -c ''import json,sys; print("EC2_TRAINING_SHARED_SECRET=" + json.load(sys.stdin)["shared_secret"])'' > ' +
  $remoteRoot + '/.env.secret'
$commands = @(
  "set -e",
  "install -d -o ubuntu -g ubuntu /opt/meatlens",
  "if [ ! -d /opt/meatlens/.git ]; then runuser -u ubuntu -- git clone --depth 1 --branch master https://github.com/meatlens-freshness-inspector/meatlens-application.git /opt/meatlens; fi",
  "runuser -u ubuntu -- bash -lc 'cd /opt/meatlens && git fetch --depth 1 origin master && git reset --hard origin/master'",
  "runuser -u ubuntu -- bash -lc 'cd /opt/meatlens && bash meatlens-app-intelligence/ec2-training/setup_ec2.sh'",
  "printf '%s\n' 'WORKER_HOST=0.0.0.0' 'WORKER_PORT=8090' 'WORKER_WORK_DIR=/var/lib/meatlens-trainer/jobs' 'WORKER_MAX_CONCURRENCY=1' 'WORKER_SIGNATURE_MAX_AGE_SECONDS=300' 'MEATLENS_DRY_RUN=false' > $remoteRoot/.env",
  $secretCommand,
  "cat $remoteRoot/.env.secret >> $remoteRoot/.env",
  "rm -f $remoteRoot/.env.secret",
  "chown ubuntu:ubuntu $remoteRoot/.env",
  "chmod 600 $remoteRoot/.env",
  "systemctl enable --now meatlens-trainer.service"
)

$parametersJson = @{ commands = $commands } | ConvertTo-Json -Depth 4
$parametersPath = Join-Path ([IO.Path]::GetTempPath()) ("meatlens-bootstrap-" + [guid]::NewGuid().ToString("N") + ".json")
try {
  $utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
  [IO.File]::WriteAllText($parametersPath, $parametersJson, $utf8WithoutBom)
  $parametersUri = "file://" + $parametersPath.Replace("\", "/")
  $commandId = Invoke-Aws @("ssm", "send-command", "--region", $Region, "--instance-ids", $instanceId, "--document-name", "AWS-RunShellScript", "--parameters", $parametersUri, "--timeout-seconds", "1800", "--query", "Command.CommandId", "--output", "text")
} finally {
  Remove-Item -LiteralPath $parametersPath -Force -ErrorAction SilentlyContinue
}

Write-Host "Installing the worker service through Systems Manager..."
for ($attempt = 0; $attempt -lt 120; $attempt++) {
  Start-Sleep -Seconds 10
  try {
    $invocationStatus = Invoke-Aws @("ssm", "get-command-invocation", "--region", $Region, "--command-id", $commandId, "--instance-id", $instanceId, "--query", "Status", "--output", "text")
  } catch {
    continue
  }
  if ($invocationStatus -in @("Success", "Failed", "Cancelled", "TimedOut")) {
    if ($invocationStatus -ne "Success") {
      throw "Worker bootstrap finished with status $invocationStatus. Review its output in Systems Manager Run Command."
    }
    Write-Host "Worker bootstrap completed."
    exit 0
  }
}

throw "Worker bootstrap is still running. Check SSM Run Command for instance $instanceId."
