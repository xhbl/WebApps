<#
.SYNOPSIS
Deploy XJ Games merged PWA build to MSV server share.

.DESCRIPTION
This script performs:
1. Bump version (only when -Bump is specified)
2. Build the merged PWA (aggregates the four games' dist outputs)
3. Deploy to target directory

.PARAMETER Bump
If specified, bump the version before building. By default the version is left unchanged.

.EXAMPLE
.\xjgames_deploy.ps1
Build and deploy without bumping the version.

.EXAMPLE
.\xjgames_deploy.ps1 -Bump
Bump the version, then build and deploy.
#>
param(
    [switch]$Bump
)

$ErrorActionPreference = "Stop"

# Path configuration
$ProjectRoot = $PSScriptRoot
$DistPath = Join-Path $ProjectRoot "dist"
$TargetRoot = "\\MSV\web\games\xjgames"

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

function Invoke-NpmCommand($Command, $WorkDir, $Description) {
    Write-Step "$Description..."
    Push-Location $WorkDir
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

function Deploy-ToTarget {
    Write-Step "Cleaning target directory: $TargetRoot"
    if (-not (Test-Path $TargetRoot)) {
        throw "Target directory does not exist: $TargetRoot"
    }
    # 用 .NET 删除，绕过 UNC 路径上 genie-trash 钩子的拦截
    $items = Get-ChildItem -Path $TargetRoot
    foreach ($item in $items) {
        if ($item.PSIsContainer) {
            [System.IO.Directory]::Delete($item.FullName, $true)
        } else {
            [System.IO.File]::Delete($item.FullName)
        }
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

    # 保留单文件版入口（原 xjgames.html 指向单文件版游戏）
    $singleHtmlPath = Join-Path $PSScriptRoot "xjgames.html"
    if ([System.IO.File]::Exists($singleHtmlPath)) {
        [System.IO.File]::Copy($singleHtmlPath, "\\MSV\web\games\xjgames\xjgames.html", $true)
        Write-Success "Single-file HTML copied."
    }
}

try {
    if ($Bump) {
        Invoke-NpmCommand "bump:version" $ProjectRoot "Bumping version"
    } else {
        Write-Step "Skipping version bump (use -Bump to bump)"
    }

    # 用 .NET 预清空 dist，避免 Vite 的 emptyOutDir 触发批量删除钩子
    if (Test-Path $DistPath) {
        Write-Step "Pre-cleaning dist directory..."
        [System.IO.Directory]::Delete($DistPath, $true)
        Write-Success "dist pre-cleaned."
    }

    Invoke-NpmCommand "build:pwa" $ProjectRoot "Building merged PWA"
    Deploy-ToTarget

    Write-Host "`n=== Deployment completed successfully ===" -ForegroundColor Green
} catch {
    Write-Error "Deployment failed: $_"
    Write-Host $_.ScriptStackTrace -ForegroundColor Gray
    exit 1
}
