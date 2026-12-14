<#
.SYNOPSIS
Deploy xjswpr PWA build to MSV server share.

.DESCRIPTION
This script performs:
1. Bump version (only when -Bump is specified)
2. Build the project
3. Deploy to target (including the single-file HTML)

.PARAMETER Bump
If specified, bump the version before building. By default the version is left unchanged.

.EXAMPLE
.\xjswpr_deploy.ps1
Build and deploy without bumping the version.

.EXAMPLE
.\xjswpr_deploy.ps1 -Bump
Bump the version, then build and deploy.
#>
param(
    [switch]$Bump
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
    Deploy-ToTarget

    Write-Host "`n=== Deployment completed successfully ===" -ForegroundColor Green
} catch {
    Write-Error "Deployment failed: $_"
    Write-Host "Error details:" -ForegroundColor Red
    Write-Host $_.ScriptStackTrace -ForegroundColor Gray
    exit 1
}
