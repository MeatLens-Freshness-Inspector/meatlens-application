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
$stack = $stackText | ConvertFrom-Json
$outputs = $stack.Stacks[0].Outputs
$instanceId = ($outputs | Where-Object OutputKey -eq "InstanceId").OutputValue
$distributionId = ($outputs | Where-Object OutputKey -eq "DistributionId").OutputValue
$workerUrl = ($outputs | Where-Object OutputKey -eq "WorkerUrl").OutputValue
if (-not $instanceId -or -not $distributionId -or -not $workerUrl) {
  throw "Stack $StackName is missing its worker outputs. Deploy the CloudFormation template first."
}

$instanceText = Invoke-Aws @("ec2", "describe-instances", "--instance-ids", $instanceId, "--region", $Region, "--output", "json")
$instance = (($instanceText | ConvertFrom-Json).Reservations[0].Instances[0])
if ($instance.State.Name -eq "stopped") {
  Invoke-Aws @("ec2", "start-instances", "--instance-ids", $instanceId, "--region", $Region) | Out-Null
} elseif ($instance.State.Name -ne "running") {
  throw "Worker is in state '$($instance.State.Name)'; wait for it to finish changing state, then retry."
}

Write-Host "Waiting for EC2 status checks..."
Invoke-Aws @("ec2", "wait", "instance-status-ok", "--instance-ids", $instanceId, "--region", $Region) | Out-Null
$instanceText = Invoke-Aws @("ec2", "describe-instances", "--instance-ids", $instanceId, "--region", $Region, "--output", "json")
$instance = (($instanceText | ConvertFrom-Json).Reservations[0].Instances[0])
$originDns = $instance.PublicDnsName
if (-not $originDns) {
  throw "EC2 did not receive a public DNS name. Check the VPC default subnet's public IPv4 setting."
}

$distributionText = Invoke-Aws @("cloudfront", "get-distribution-config", "--id", $distributionId, "--output", "json")
$distribution = $distributionText | ConvertFrom-Json
$origin = @($distribution.DistributionConfig.Origins.Items | Where-Object Id -eq "MeatLensTrainingWorker")
if ($origin.Count -ne 1) {
  throw "CloudFront distribution $distributionId is missing the MeatLensTrainingWorker origin."
}
if ($origin[0].DomainName -ne $originDns) {
  $origin[0].DomainName = $originDns
  $configPath = Join-Path ([IO.Path]::GetTempPath()) ("meatlens-cloudfront-" + [guid]::NewGuid().ToString("N") + ".json")
  try {
    $configJson = $distribution.DistributionConfig | ConvertTo-Json -Depth 100
    $utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
    [IO.File]::WriteAllText($configPath, $configJson, $utf8WithoutBom)
    $configUri = "file://" + $configPath.Replace("\", "/")
    Invoke-Aws @("cloudfront", "update-distribution", "--id", $distributionId, "--if-match", $distribution.ETag, "--distribution-config", $configUri) | Out-Null
  } finally {
    Remove-Item -LiteralPath $configPath -Force -ErrorAction SilentlyContinue
  }
  Write-Host "Refreshing the stable HTTPS endpoint for the new EC2 address..."
  Invoke-Aws @("cloudfront", "wait", "distribution-deployed", "--id", $distributionId) | Out-Null
}

Write-Host "Checking the worker health endpoint..."
$health = $null
for ($attempt = 0; $attempt -lt 18; $attempt++) {
  try {
    $health = Invoke-RestMethod -Uri "$workerUrl/health" -TimeoutSec 10
    if ($health.status -eq "ok") { break }
  } catch {
    Start-Sleep -Seconds 10
  }
}
if (-not $health -or $health.status -ne "ok") {
  throw "Worker did not return healthy at $workerUrl/health. Check the EC2 console output and /var/log/meatlens-training-bootstrap.log."
}

Write-Host "Training worker is ready: $workerUrl"
Write-Host "Stop it after the training session with: .\stop-training-worker.ps1"
