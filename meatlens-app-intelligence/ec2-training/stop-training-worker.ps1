param(
  [string]$Profile = "meatlens-deploy",
  [string]$Region = "ap-southeast-1",
  [string]$StackName = "meatlens-training-worker",
  [switch]$Force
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
$instanceId = ($stack.Stacks[0].Outputs | Where-Object OutputKey -eq "InstanceId").OutputValue
if (-not $instanceId) {
  throw "Stack $StackName is missing its InstanceId output."
}

$instanceText = Invoke-Aws @("ec2", "describe-instances", "--instance-ids", $instanceId, "--region", $Region, "--output", "json")
$instance = (($instanceText | ConvertFrom-Json).Reservations[0].Instances[0])
if ($instance.State.Name -eq "stopped") {
  Write-Host "Training worker is already stopped."
  exit 0
}
if ($instance.State.Name -ne "running") {
  throw "Worker is in state '$($instance.State.Name)'; wait for it to finish changing state, then retry."
}

if (-not $Force) {
  $answer = Read-Host "Stop the training worker now? Active training jobs will be interrupted [y/N]"
  if ($answer -notin @("y", "Y", "yes", "YES")) {
    Write-Host "Worker remains running."
    exit 0
  }
}

Invoke-Aws @("ec2", "stop-instances", "--instance-ids", $instanceId, "--region", $Region) | Out-Null
Write-Host "Waiting for EC2 to stop..."
Invoke-Aws @("ec2", "wait", "instance-stopped", "--instance-ids", $instanceId, "--region", $Region) | Out-Null
Write-Host "Training worker is stopped. Compute and its automatically assigned public IPv4 address are released; the encrypted EBS volume remains and is billed."
