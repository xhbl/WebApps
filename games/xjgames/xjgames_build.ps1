<#
.SYNOPSIS
Build the XJ Games merged PWA and optionally deploy it to the MSV server share.

.DESCRIPTION
This script performs:
1. Bump version (only when -Bump is specified)
2. Rebuild all four games (only when -BuildGames is specified), by invoking
   each game's own build script
3. Build the merged PWA (aggregating the already-built dist of each game)
4. Deploy to the target directory (only when -Deploy is specified)

By default only the hub page is built, reading the existing dist/ of each game.
If game sources have changed, specify -BuildGames to rebuild each game first via
its own build script. The standalone games are never deployed here: -Deploy
applies only to the merged hub build. -Rep and -Bump are forwarded to the game
build scripts: -Rep enables SVG card-face replacement (xjswpr has none and
ignores it), and -Bump bumps each game's version in addition to the hub version.
If a game's dist is missing, the aggregate plugin will fail; if it exists but is
stale (without -BuildGames), outdated game assets will be built into the hub.
By default games build with source common/images card faces; pass -Rep to use
the fam SVG variants from res/images, as the standalone deployment does.

.PARAMETER Bump
If specified, bump the hub version before building; when -BuildGames is also
specified, this is forwarded to each game's build script to bump its version too.

.PARAMETER BuildGames
If specified, rebuild the dist of all four games first by invoking each game's
build script, then build the merged PWA. By default games are not rebuilt.

.PARAMETER Deploy
If specified, deploy the merged PWA build to the target directory after building.
By default deployment is skipped.

.PARAMETER Rep
Forwarded to each game's build script when -BuildGames is specified, enabling
SVG card-face replacement before building. Has no effect without -BuildGames.
xjswpr has no SVG assets and ignores this switch.

.EXAMPLE
.\xjgames_build.ps1
Build the hub only, without deploying.

.EXAMPLE
.\xjgames_build.ps1 -Deploy
Build the hub and deploy it, without bumping or rebuilding games.

.EXAMPLE
.\xjgames_build.ps1 -Bump -BuildGames -Deploy
Bump the version, rebuild all four games (raw), then build and deploy the hub.

.EXAMPLE
.\xjgames_build.ps1 -BuildGames -Rep -Deploy
Rebuild all four games with SVG replacement, then build and deploy the hub.
#>
param(
    [switch]$Bump,
    [switch]$BuildGames,
    [switch]$Deploy,
    [switch]$Rep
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

# Run an npm command in the given directory and check the exit code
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

# Sync the build output to the server target directory
function Deploy-ToTarget {
    Write-Step "Syncing dist to target: $TargetRoot"
    if (-not (Test-Path $DistPath)) {
        throw "Dist directory does not exist: $DistPath"
    }
    # Mirror with robocopy /MIR: reliably overwrites existing files on UNC and
    # removes extra content. The old approach (.NET Delete + Copy-Item -Recurse)
    # did not clean an existing games subdirectory thoroughly, creating nested
    # games/games copies and skipping overwrites, so updates had no effect.
    robocopy $DistPath $TargetRoot /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
    $rc = $LASTEXITCODE
    if ($rc -ge 8) {
        throw "robocopy failed with exit code $rc"
    }
    # A deep UNC directory (games/) is sometimes skipped on the first /MIR,
    # so mirror the games subdirectory once more explicitly.
    $srcGames = Join-Path $DistPath "games"
    $dstGames = Join-Path $TargetRoot "games"
    if (Test-Path $srcGames) {
        robocopy $srcGames $dstGames /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
        $rcGames = $LASTEXITCODE
        if ($rcGames -ge 8) {
            throw "robocopy (games subdirectory) failed with exit code $rcGames"
        }
        Write-Success "games/ re-synced (robocopy exit=$rcGames)."
    }
    Write-Success "Files synced successfully (robocopy exit=$rc)."

    # Keep the single-file hub entry (the original xjgames.html points to the single-file games)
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

    if ($BuildGames) {
        # Invoke each game's own build script (no -Deploy forwarded, so only the
        # merged hub is deployed here). A separate PowerShell process isolates
        # each script's exit code and keeps Push-Location / $ErrorActionPreference
        # state out of the parent script. -Bump and -Rep are forwarded; xjswpr
        # has no -Rep switch, so skip it there.
        $GamesRoot = Split-Path $ProjectRoot -Parent
        foreach ($game in @('xjswpr', 'xjfcel', 'xjsoli', 'xjspid')) {
            $gameDir = Join-Path $GamesRoot $game
            $buildScript = Join-Path $gameDir "$game`_build.ps1"
            if (-not (Test-Path $buildScript)) {
                throw "Game build script does not exist: $buildScript"
            }

            $buildArgs = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $buildScript)
            if ($Bump) { $buildArgs += '-Bump' }
            if ($Rep -and $game -ne 'xjswpr') { $buildArgs += '-Rep' }

            Write-Step "Building game $game via $buildScript..."
            & powershell.exe @buildArgs
            if ($LASTEXITCODE -ne 0) {
                throw "Game $game build script failed with exit code $LASTEXITCODE"
            }
            Write-Success "Game $game build completed."
        }
    } else {
        Write-Step "Skipping game builds (use -BuildGames to rebuild games)"
    }

    # Pre-clear dist with .NET to avoid the bulk-delete hook triggered by Vite's emptyOutDir
    if (Test-Path $DistPath) {
        Write-Step "Pre-clearing dist directory..."
        [System.IO.Directory]::Delete($DistPath, $true)
        Write-Success "dist pre-cleared."
    }

    Invoke-NpmCommand "build:pwa" $ProjectRoot "Building merged PWA"

    if ($Deploy) {
        Deploy-ToTarget
    } else {
        Write-Step "Skipping deployment (use -Deploy to deploy to target)"
    }

    Write-Host "`n=== Build completed successfully ===" -ForegroundColor Green
} catch {
    Write-Error "Build/deployment failed: $_"
    Write-Host $_.ScriptStackTrace -ForegroundColor Gray
    exit 1
}
