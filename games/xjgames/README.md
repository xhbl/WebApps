# About xjgames

**A unified JavaScript-based classic game collection**  

![XJGAMES_UI](xjgames_ui.jpg)

---

## Introduction

XJ Games is the unified entry point for the four classic browser games in this collection: Minesweeper, FreeCell, Solitaire and Spider Solitaire. It is built as a single merged PWA, so one installation gives access to all four games from one place.

- **One Entry for Four Games**: A single hub page links to every game in the collection.
- **Merged PWA**: The hub and all four games are aggregated into one installable app with offline support.
- **Single Source of Games**: Game sources are kept in their own project directories and are never duplicated into the hub; the build aggregates their existing output.
- **Standalone Games Preserved**: Every game can still be built, deployed and played as an independent PWA or single-file page.
- **Modern Web Interface**: Classic Windows-inspired UI with a responsive layout for desktop and mobile devices.
- **Multi-language Support**: Chinese (Simplified) and English, with a language switch in the bottom status bar.

---

## Usage

### Online Play
Open the hub in your web browser and select a game card. The in-game close button returns to the hub without re-entering the game when going back.

### Installation as PWA (need to deploy using https)
1. Open the hub in Chrome or Edge browser
2. Click the "Install" button in the address bar
3. All four games will be available from the single installed app, including offline

### Single-file Version
Open `xjgames.html` for the single-file hub, which links to the single-file version of each game. It needs no build step.

### Android App
The same hub and four games can be packaged as a native Android app using Capacitor (see Development). The app bundles all games locally for offline play, uses the same language switching and About dialog, and maps the system back button to the hub navigation. The app requires Android 7.0 (API 24) or newer. App storage is separate from the browser/PWA, so saved data is not shared between them.

### Status Bar
The bottom status bar holds the language switch, the game count, and an `XHBL © 2026` link that opens an XP-style About dialog.

---

## Features

- **Four Games in One App**: Minesweeper, FreeCell, Solitaire (Klondike) and Spider Solitaire
- **Offline Ready**: The merged PWA pre-caches the hub and all game assets
- **No Duplicated Sources**: Game code lives in each game's own directory; only built output is aggregated
- **Independent Game Deployment**: Each game keeps its own build and deployment script
- **Responsive Layout**: Adapts to different screen sizes on desktop and mobile devices
- **Multi-language Support**: Chinese (Simplified) and English

---

## Development

### Build Instructions
- **Development**: `npm run dev`
- **Regular Build**: `npm run build`
- **PWA Build**: `npm run build:pwa`
- **Native Web Bundle**: `npm run build:app` (outputs to `dist-app` with Service Worker disabled)
- **Android Sync**: `npm run cap:sync`
- **Android Release APK**: `.\xjgames_build.ps1 -App` (or run Gradle in `android/`)

### Android App Build
The Capacitor project lives in `android/` (`appId` `com.xhbl.xjgames`). Building the release APK requires JDK 21 and the Android SDK (compile/target SDK 36). The release keystore and `keystore.properties` are ignored by git and must be provisioned locally under `android/` (and `android/keystore/`) before signing a release build.

Output: `android/app/build/outputs/apk/release/xjgames-<version>-android.apk` (for example `xjgames-1.0.108-android.apk`). The APK is a single universal build (no native libraries, so no ABI split is needed) and works on both armeabi-v7a and arm64-v8a devices. `versionName` follows `package.json` and `versionCode` is derived from it automatically.

### Build Script
`xjgames_build.ps1` builds the hub (web or Android) and optionally deploys it to the server share:

- **`-Bump`**: Increment the version in `package.json` and the single-file `APP_VERSION` of the hub and games
- **`-BuildGames`**: Rebuild all four games first, without deploying them
- **`-DeployGames`**: Rebuild and deploy all four standalone games to their own target directories
- **`-App`**: Build the native web bundle, sync Capacitor and build a signed release Android APK
- **`-Deploy`**: Deploy the merged hub to the server target directory (web build only)
- **`-Rep`**: Use the fam SVG card faces when rebuilding the card games

`-BuildGames` and `-DeployGames` are mutually exclusive. `-App` is mutually exclusive with `-Deploy` and `-DeployGames`. The hub is deployed only with `-Deploy`, independently of how the games are built.

---

## License
This project is licensed under [MIT License](../../LICENSE). All code in this repository are free to use, modify, and distribute under the terms of this license.

---

## Contact
**E-mail**: [Send Email](mailto:newxhbl@hotmail.com?subject=[xjgames]%20Inquiry)
