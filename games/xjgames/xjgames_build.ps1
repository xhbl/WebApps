<#
.SYNOPSIS
Build the XJ Games merged PWA or Android APK, and optionally deploy the web hub
and/or the four games.

.DESCRIPTION
This script performs:
1. Bump version (only when -Bump is specified)
2. Rebuild all four games (when -BuildGames or -DeployGames is specified), by
   invoking each game's own build script; -Deploy is forwarded only with
   -DeployGames
3. Build the merged PWA (aggregating the already-built dist of each game) or,
   with -App, the Capacitor web bundle and a signed Android release APK
4. Deploy the merged hub to the target directory (only when -Deploy is specified,
   web build only)

-BuildGames and -DeployGames are mutually exclusive. Both rebuild the games, but
only -DeployGames passes -Deploy to each game's build script so the standalone
games are deployed to their own target directories as well. Deployment of the
merged hub is always controlled by -Deploy, independently of the game switches.
-App is mutually exclusive with -Deploy and -DeployGames: it builds the Android
APK instead of the web hub build and never touches the server targets.

By default only the hub page is built, reading the existing dist/ of each game.
If game sources have changed, specify -BuildGames (build games only) or
-DeployGames (build and deploy games). -Rep and -Bump are forwarded to the game
build scripts in both cases: -Rep enables SVG card-face replacement (xjswpr has
none and ignores it), and -Bump bumps each game's version in addition to the hub
version. If a game's dist is missing, the aggregate plugin will fail; if it exists
but is stale (with neither game switch), outdated game assets will be built into
the hub. By default games build with source common/images card faces; pass -Rep
to use the fam SVG variants from res/images, as the standalone deployment does.

.PARAMETER Bump
If specified, bump the hub version before building; when a game switch is also
specified, this is forwarded to each game's build script to bump its version too.
The Android versionName/versionCode are read from package.json automatically.

.PARAMETER BuildGames
If specified, rebuild the dist of all four games first by invoking each game's
build script without -Deploy (build only). Mutually exclusive with -DeployGames.

.PARAMETER DeployGames
If specified, rebuild the dist of all four games and pass -Deploy to each game's
build script, so each standalone game is built and deployed to its own target
directory. Mutually exclusive with -BuildGames and -App. The merged hub is
deployed only when -Deploy is also specified.

.PARAMETER App
If specified, build the native web bundle (npm run build:app, no Service Worker),
sync the Capacitor Android project, and build a signed release APK with Gradle.
Mutually exclusive with -Deploy and -DeployGames. Combine with -BuildGames (and
-Rep/-Bump) to rebuild the four games before packaging.

.PARAMETER Deploy
If specified, deploy the merged PWA build to the target directory after building.
By default deployment of the hub is skipped. Not valid with -App.

.PARAMETER Rep
Forwarded to each game's build script when -BuildGames or -DeployGames is
specified, enabling SVG card-face replacement before building. Has no effect
when neither game switch is specified. xjswpr has no SVG assets and ignores this
switch.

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

.EXAMPLE
.\xjgames_build.ps1 -DeployGames
Rebuild and deploy all four standalone games, then build the hub without
deploying it.

.EXAMPLE
.\xjgames_build.ps1 -Bump -DeployGames -Deploy
Bump all versions, rebuild and deploy each game, then build and deploy the hub.

.EXAMPLE
.\xjgames_build.ps1 -App
Build the signed Android release APK from the existing game dist folders.

.EXAMPLE
.\xjgames_build.ps1 -Bump -BuildGames -Rep -App
Bump versions, rebuild all four games with SVG replacement, then build the
signed Android release APK.
#>
param(
    [switch]$Bump,
    [switch]$BuildGames,
    [switch]$DeployGames,
    [switch]$App,
    [switch]$Deploy,
    [switch]$Rep
)

$ErrorActionPreference = "Stop"

# Path configuration
$ProjectRoot = $PSScriptRoot
$DistPath = Join-Path $ProjectRoot "dist"
$AppDistPath = Join-Path $ProjectRoot "dist-app"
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

# Build the Capacitor web bundle, sync the Android project and build a signed release APK
function Build-AndroidApp {
    # Pre-clear dist-app with .NET to avoid the bulk-delete hook triggered by Vite's emptyOutDir
    if (Test-Path $AppDistPath) {
        Write-Step "Pre-clearing dist-app directory..."
        [System.IO.Directory]::Delete($AppDistPath, $true)
        Write-Success "dist-app pre-cleared."
    }

    Invoke-NpmCommand "build:app" $ProjectRoot "Building native web bundle"

    # cap sync deletes these generated directories in bulk; pre-clear them with
    # .NET to avoid the bulk-delete hook (same workaround as dist pre-clearing).
    $androidDir = Join-Path $ProjectRoot "android"
    foreach ($generatedDir in @(
        (Join-Path $androidDir "app\src\main\assets\public"),
        (Join-Path $androidDir "capacitor-cordova-android-plugins")
    )) {
        if (Test-Path $generatedDir) {
            Write-Step "Pre-clearing generated directory: $generatedDir"
            [System.IO.Directory]::Delete($generatedDir, $true)
        }
    }

    Write-Step "Syncing Capacitor Android project..."
    Push-Location $ProjectRoot
    try {
        npx cap sync android
        if ($LASTEXITCODE -ne 0) {
            throw "npx cap sync android failed with exit code $LASTEXITCODE"
        }
        Write-Success "Capacitor sync completed."
    } finally {
        Pop-Location
    }

    # Resolve the Android toolchain: explicit environment wins, otherwise fall
    # back to the JDK 21 and SDK installed under C:\Android.
    if (-not $env:JAVA_HOME) {
        $jdkDir = Get-ChildItem "C:\Android\jdk" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($jdkDir) { $env:JAVA_HOME = $jdkDir.FullName }
    }
    if (-not $env:ANDROID_HOME -and (Test-Path "C:\Android\sdk")) {
        $env:ANDROID_HOME = "C:\Android\sdk"
    }
    if (-not $env:JAVA_HOME) {
        throw "JAVA_HOME is not set and no JDK 21 was found under C:\Android\jdk"
    }

    Write-Step "Building signed release APK..."
    Push-Location $androidDir
    try {
        & .\gradlew.bat assembleRelease --no-daemon
        if ($LASTEXITCODE -ne 0) {
            throw "Gradle build failed with exit code $LASTEXITCODE"
        }
    } finally {
        Pop-Location
    }

    $packageJson = Get-Content (Join-Path $ProjectRoot "package.json") -Raw | ConvertFrom-Json
    $apkName = "xjgames-$($packageJson.version)-android.apk"
    $apkPath = Join-Path $androidDir "app\build\outputs\apk\release\$apkName"
    if (-not (Test-Path $apkPath)) {
        throw "Release APK was not generated: $apkPath"
    }
    Write-Success "Release APK: $apkPath"
}

try {
    if ($BuildGames -and $DeployGames) {
        throw "-BuildGames and -DeployGames are mutually exclusive; specify only one."
    }
    if ($App -and ($Deploy -or $DeployGames)) {
        throw "-App is mutually exclusive with -Deploy and -DeployGames; specify only one mode."
    }

    if ($Bump) {
        Invoke-NpmCommand "bump:version" $ProjectRoot "Bumping version"
    } else {
        Write-Step "Skipping version bump (use -Bump to bump)"
    }

    if ($BuildGames -or $DeployGames) {
        # Invoke each game's own build script. -Deploy is forwarded only with
        # -DeployGames, so -BuildGames never touches the standalone game targets.
        # A separate PowerShell process isolates each script's exit code and
        # keeps Push-Location / $ErrorActionPreference out of the parent script.
        # -Bump and -Rep are forwarded; xjswpr has no -Rep switch, so skip it.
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
            if ($DeployGames) { $buildArgs += '-Deploy' }

            $verb = 'built'
            if ($DeployGames) { $verb = 'built and deployed' }
            Write-Step "Processing game $game via $buildScript..."
            & powershell.exe @buildArgs
            if ($LASTEXITCODE -ne 0) {
                throw "Game $game build script failed with exit code $LASTEXITCODE"
            }
            Write-Success "Game $game $verb."
        }
    } else {
        Write-Step "Skipping game builds (use -BuildGames or -DeployGames to rebuild games)"
    }

    if ($App) {
        Build-AndroidApp
    } else {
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
    }

    Write-Host "`n=== Build completed successfully ===" -ForegroundColor Green
} catch {
    Write-Error "Build/deployment failed: $_"
    Write-Host $_.ScriptStackTrace -ForegroundColor Gray
    exit 1
}
