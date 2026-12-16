<p align="center"><img src="icons/icon.svg" width="88" height="88" alt="ResinScale logo"></p>

<h1 align="center">ResinScale</h1>

<p align="center"><b>Resin print weight calculator.</b> Drop in an STL and see how many grams your resin print will weigh once the supports are cut off.<br>
Runs entirely on your device: web app, installable PWA and Android APK.</p>

<p align="center">
<a href="https://YOUR-GITHUB-USERNAME.github.io/resinscale/"><b>Open the app</b></a> ·
<a href="https://YOUR-GITHUB-USERNAME.github.io/resinscale/resinscale.apk"><b>Download APK</b></a> ·
<a href="#calibrate-for-your-own-resin">Calibrate</a> ·
<a href="LICENSE">MIT licence</a>
</p>

**Live app:** https://YOUR-GITHUB-USERNAME.github.io/resinscale/

**Android APK:** https://YOUR-GITHUB-USERNAME.github.io/resinscale/resinscale.apk

![ResinScale showing three parts and their total weight](docs/screenshot.png)

## Features

- **Drag and drop several STLs at once.** Binary and ASCII STL both work.
- **Instant grams.** Each part shows its model volume (mL) and predicted weight (g).
- **Total weight** when more than one part is loaded.
- **Size and sanity checks.** Each part shows its dimensions and triangle count, with a warning when the units look wrong (e.g. exported in inches).
- **Export to CSV** for quotes, spreadsheets or casting orders.
- **Remembers your resin factor** between visits.
- **Works offline.** A service worker caches the app after your first visit.
- **Installable.** Add it to your home screen or desktop as an app (PWA).
- **Android app.** A native APK with the calculator bundled in, so it works offline from the first launch.
- **Files never leave your device.** Everything is calculated in your browser. Nothing is uploaded.

## Get the app

| Platform | How |
|---|---|
| Any browser | Open the [live app](https://YOUR-GITHUB-USERNAME.github.io/resinscale/). |
| Android (APK) | Download [resinscale.apk](https://YOUR-GITHUB-USERNAME.github.io/resinscale/resinscale.apk), open it, allow your browser to install unknown apps if asked, then tap **Install**. Requires Android 7 or later. |
| iPhone / iPad | In Safari, tap Share → **Add to Home Screen**. |
| Android (web app) | In Chrome, open the ⋮ menu → **Install app**. |
| Windows / Mac | In Chrome or Edge, click the install icon in the address bar. |

## How it works

1. **Volume.** The app adds up the signed volume of the tetrahedron that each triangle forms with the origin:

   ```
   V = | Σ v0 · (v1 × v2) | / 6
   ```

   For a closed (watertight) mesh this gives the enclosed volume. STL units are taken as millimetres, so mm³ ÷ 1000 = mL.

2. **Weight.**

   ```
   grams = volume (mL) × resin factor (g/mL)
   ```

   Supports and raft are not counted, because they are cut off.

### Where the default factor of 1.010 g/mL comes from

It was calibrated from a real print:

| | |
|---|---|
| Printer | Formlabs Form 4B |
| Resin | True Cast V1 |
| Layer height | 0.025 mm |
| Part | BN12 |
| Model volume | 1.346 mL (PreForm showed 1.35 mL) |
| Weight after support cutting | 1.36 g |
| Factor | 1.36 ÷ 1.346 ≈ **1.010 g/mL** |

## Calibrate for your own resin

1. Print a part.
2. Cut off the supports, then wash and cure the part as usual.
3. Weigh it on a 0.01 g scale.
4. Divide its weight in grams by its model volume in mL (shown in the app).
5. Open **How it's calculated** and enter the result as the **Resin factor**.

Averaging several prints gives a more accurate factor.

## Limitations

- These are **estimates**. For exact figures, weigh the finished part.
- STL units are assumed to be **millimetres**. A model exported in inches or metres will give wrong results.
- The mesh should be **closed (watertight)**. Holes or flipped faces will distort the volume.
- **Hollowed parts**, trapped resin, and **leftover support nubs** all change the real weight.

## Run locally

The page loads an ES module, so serve it over HTTP. Opening `index.html` straight from disk (`file://`) won't work.

```bash
npx serve .
```

Run the tests (Node 20 or later):

```bash
node --test
```

The tests build a 10 × 10 × 10 mm cube in memory, as binary and as ASCII STL, and check that it comes out at 1.000 mL and 1.01 g. They also check that the 1,346.24 mm³ calibration part comes out at 1.346 mL and 1.36 g.

### Build the Android APK

Requires JDK 17+ and the Android SDK (`ANDROID_HOME` set).

```bash
cd android && ./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. The build copies `index.html`, `src/` and `icons/` from the repo root into the app, so the web app and the APK always share the same code. The app shows them in a WebView served from a local https origin. Nothing is loaded from the internet except the Inter font, and the system font is used when offline.

## Project layout

```
index.html            the app
src/volume.js         STL volume function (shared by the page and the tests)
sw.js                 service worker (offline cache)
manifest.webmanifest  PWA manifest
icons/                app icons
tests/                node:test tests
android/              Android app (WebView wrapper around the web app)
scripts/              one-off helpers (APK signing setup)
.github/workflows/    GitHub Pages deployment
```

## Deployment

Every push to `main` runs the tests, builds the APK, and deploys the site with the APK to GitHub Pages. The workflow is in `.github/workflows/pages.yml`. In the repo, go to **Settings → Pages → Source** and select **GitHub Actions**.

**APK signing:** Android only installs an update if it is signed with the same key as the installed app. Run this once on your own computer to create a permanent key and save it as repository secrets:

```bash
./scripts/setup-android-signing.sh
```

Back up the `.jks` file and its password. Until the secrets are set, CI signs the APK with a throwaway debug key.

When you change `index.html`, `src/volume.js` or the icons, bump `VERSION` in `sw.js` so returning visitors get the new files.

## Contributing

Issues and pull requests are welcome. Calibration factors for other resins are especially useful: please include the printer, resin, layer height, model volume and measured weight. Keep the app dependency-free and run `node --test` before you open a PR.

## Licence

[MIT](LICENSE)
