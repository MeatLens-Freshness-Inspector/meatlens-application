param(
  [string]$Profile = "meatlens-deploy",
  [string]$Region = "ap-southeast-1",
  [string]$StackName = "meatlens-training-worker"
)

$ErrorActionPreference = "Stop"
$template = Join-Path $PSScriptRoot "cloudformation.yaml"
if (-not (Test-Path -LiteralPath $template)) {
  throw "CloudFormation template not found: $template"
}

$arguments = @(
  "--profile", $Profile,
  "cloudformation", "deploy",
  "--stack-name", $StackName,
  "--template-file", $template,
  "--capabilities", "CAPABILITY_IAM",
  "--region", $Region,
  "--no-fail-on-empty-changeset"
)
& aws @arguments
if ($LASTEXITCODE -ne 0) {
  throw "CloudFormation deployment failed."
}

Write-Host "CloudFormation is complete. The worker is bootstrapping and will start once."
Write-Host "After setup completes, run .\stop-training-worker.ps1 to leave it off between sessions."
