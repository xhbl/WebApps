<#
.SYNOPSIS
Build xjswpr PWA and optionally deploy it to the MSV server share.

.DESCRIPTION
This script performs:
1. Bump version (only when -Bump is specified)
2. Build the project
3. Deploy to target (only when -Deploy is specified, including the single-file HTML)

By default the project is built only; deployment is opt-in via -Deploy.

.PARAMETER Bump
If specified, bump the version before building. By default the version is left unchanged.

.PARAMETER Deploy
If specified, deploy the build to the target directory after building. By default deployment is skipped.

.EXAMPLE
.\xjswpr_build.ps1
Build only, without deploying to the target directory.

.EXAMPLE
.\xjswpr_build.ps1 -Bump
Bump the version, then build only.

.EXAMPLE
.\xjswpr_build.ps1 -Deploy
Build and deploy to the target directory.
#>
param(
    [switch]$Bump,
    [switch]$Deploy
)

$ErrorActionPreference = "Stop"

# Path configuration
$ProjectRoot = $PSScriptRoot
$DistPath = Join-Path $ProjectRoot "dist"
$TargetRoot = "\\MSV\web\games\xjswpr"
$SingleHtml = Join-Path $ProjectRoot "xjswpr.html"

# Output functions
function Write-Step($Message) {
    Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Write-Success($Message) {
    Write-Host "+ $Message" -ForegroundColor Green
}

function Write-Error($Message) {
    Write-Host "x $Message" -ForegroundColor Red
}

function Write-Warning($Message) {
    Write-Host $Message -ForegroundColor Yellow
}

# Execute npm command
function Invoke-NpmCommand($Command, $Description) {
    Write-Step "$Description..."
    Push-Location $ProjectRoot
    try {
        Invoke-Expression "npm run $Command"
        if ($LASTEXITCODE -ne 0) {
            throw "npm $Command failed with exit code $LASTEXITCODE"
        }
        Write-Success "$Description completed successfully."
    } finally {
        Pop-Location
    }
}

# Deploy to target directory
function Deploy-ToTarget {
    Write-Step "Cleaning target directory: $TargetRoot"
    if (-not (Test-Path $TargetRoot)) {
        throw "Target directory does not exist: $TargetRoot"
    }
    $items = Get-ChildItem -Path $TargetRoot
    foreach ($item in $items) {
        Remove-Item -Path $item.FullName -Recurse -Force -Confirm:$false
    }
    Write-Success "Target directory cleaned."

    Write-Step "Copying dist contents to target..."
    if (-not (Test-Path $DistPath)) {
        throw "Dist directory does not exist: $DistPath"
    }
    $items = Get-ChildItem -Path $DistPath
    foreach ($item in $items) {
        $dest = Join-Path $TargetRoot $item.Name
        Copy-Item -Path $item.FullName -Destination $dest -Recurse -Force
    }
    Write-Success "Files copied successfully."

    if (Test-Path $SingleHtml) {
        Write-Step "Copying single-file HTML next to index.html..."
        Copy-Item -Path $SingleHtml -Destination (Join-Path $TargetRoot "xjswpr.html") -Force
        Write-Success "Single-file HTML copied."
    } else {
        Write-Warning "Single-file HTML not found, skipped: $SingleHtml"
    }
}

# Main process
try {
    if ($Bump) {
        Invoke-NpmCommand "bump:version" "Bumping version"
    } else {
        Write-Step "Skipping version bump (use -Bump to bump)"
    }
    Invoke-NpmCommand "build:pwa" "Building project"

    if ($Deploy) {
        Deploy-ToTarget
    } else {
        Write-Step "Skipping deployment (use -Deploy to deploy to target)."
    }

    Write-Host "`n=== Build/deployment completed successfully ===" -ForegroundColor Green
} catch {
    Write-Error "Deployment failed: $_"
    Write-Host "Error details:" -ForegroundColor Red
    Write-Host $_.ScriptStackTrace -ForegroundColor Gray
    exit 1
}
