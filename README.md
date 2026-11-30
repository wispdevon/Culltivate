<a id="readme-top"></a>

<p align="center">
  <img src="docs/images/logo.png" alt="" width="72" height="72">
</p>

<h1 align="center">Culltivate</h1>

<p align="center">An offline desktop app for choosing the keepers from a RAW or JPEG shoot.</p>

<p align="center">
  <a href="https://github.com/wispdevon/Culltivate/releases/latest"><strong>Download the latest release</strong></a> ·
  <a href="docs/releases/0.8.2.md">Source version 0.8.2</a> ·
  <a href="#run-from-source">Run from source</a>
</p>

![Culltivate workspace showing event photos, grouped scenes, face analysis and EXIF](docs/images/screenshot.jpg)

<details>
<summary>Annotated workspace tour</summary>

![Workspace screenshot with callouts identifying the main culling controls](docs/images/screenshot-annotated.png)

</details>

Culltivate is Wisp’s fork of [OpenCull by NatePhotos](https://github.com/NatePhotos/OpenCull).
Preferences, saved reviews and caches carry over from earlier OpenCull installations.

## Review your first shoot

1. **Open a folder or memory card.** Browse camera previews in the filmstrip or grid. You can review a card before copying anything from it.
2. **Compare similar frames.** Use the arrow keys to browse. Press **Shift+R** to pin a reference, or **Space** to look more closely at a face.
3. **Mark your keepers.** Press **P** to pick a frame and **1–5** to give it stars. Save colour labels and crops alongside the photos for your editor.
4. **Ship your selection.** Choose **Copy** to keep the originals where they are. To continue editing, choose a program in the same dialog.

## What’s new in 0.8.2

- **Inspect colour and exposure.** Under **Settings → Culling**, enable **RGB waveform**, **Image and face vectorscopes**, or both. Both are off by default. The waveform shows channel levels across the preview. The vectorscopes plot colour against BT.709 targets for the whole image and detected faces.
- **Review at eye level.** Face zoom now centres on the upper half of a face. Assign **Zoom to edge** in Keyboard settings to inspect the edge nearest your pointer.
- **Set up a RapidRAW-style workspace.** The optional preset gives the bottom filmstrip the full width of the window and groups camera details into compact rows.
- **See why a frame was chosen.** Pick a shoot type directly in the toolbar. **Show why** starts on. With Advanced AI enabled, automatic labels preserve colours you set by hand and skip read-only card sessions.

[0.8.2 release notes](docs/releases/0.8.2.md) · [0.8.1 release notes](docs/releases/0.8.1.md) · [Changelog](CHANGELOG.md)

## Features

<details>
<summary>Culling and sessions</summary>

- Press **Shift+R** to pin a reference beside the current frame. Zoom and pan
  both photos together while you browse and rate candidates. See the
  [comparison guide](docs/features/REFERENCE_COMPARISON.md).
- Review folders or memory cards before choosing which photos to copy.
- Combine card sources and select individual card subfolders.
- Compare RAW/JPEG pairs in filmstrip, grid or stack views.
- Review video clips with local first-frame previews and native playback.
- Set ratings, flags, colour labels and crops; resume recent sessions.
- Reviewing a card leaves its originals untouched.

</details>

<details>
<summary>Local AI and grouping</summary>

- Compare faces for sharpness, expressions, closed eyes and gaze.
- Choose the original YuNet finder by turning **Advanced AI** off, or use the
  YOLO26n finder with **Advanced AI** on; it also uses YuNet to place eyes and
  handles turned faces.
- In development builds, **Settings → AI → Face finder · Experimental** can
  use YuNet or YOLO26n for either AI rules mode. YOLO still uses YuNet to place
  eyes.
- [Group visually similar photos with MobileCLIP](docs/features/MOBILECLIP_GROUPING.md).
- [Detect motion blur](docs/features/MOTION_BLUR.md), with optional one-star and Reject marking.
- [Reuse cached analysis](docs/features/AI_CACHE.md) across sessions.
- All analysis runs on your computer. Culltivate downloads the optional MobileCLIP model only when you request it.

</details>

<details>
<summary>Appearance and workspace</summary>

- Choose Dark, Light, 18% grey, Wisp or RapidRAW-inspired, plus your font and interface scale.
- Select the home layout and optional featured image.
- Resize panels and filmstrips, and choose which panels are visible.
- Enable experimental native-aspect filmstrips, transitions and face overlays.

</details>

<details>
<summary>Shortcuts and saved preferences</summary>

- Customize shortcuts in **Settings → Keyboard**.
- Follow the first-launch overview for common keys and the culling workflow.
- [Import or export settings](docs/features/SETTINGS_TRANSFER.md) without photos or session history.

</details>

- [Performance benchmarks](docs/features/PERFORMANCE.md) — measure local workflows or compare results in the [public speeds database](benchmarks/README.md).
- [Feature guides](docs/features/) — options and experimental limitations.
- [How it works](docs/HOW-IT-WORKS.md) — previews, analysis and measured performance.

## Ship to an editor or photo library

<details>
<summary>Open shipped keepers in RapidRAW</summary>

In **Ship**, choose **RapidRAW** under **Open in editing program** and select
a copy or move destination. Culltivate opens the first shipped RAW, or the
first shipped JPEG if there are no RAWs. RapidRAW shows the other photos in
that folder, so use an empty destination for a filmstrip of just your picks.

</details>

<details>
<summary>Sync an imported Immich album</summary>

Albums received through Immicull's local bridge include an Immich asset mapping.
For these albums, **Ship → Sync to Immich** sends the chosen photos' saved XMP
color labels and crops back. Pending sidecars are saved before Ship reads them.
RAW/JPEG pairs include both mapped assets. Immich opens in your browser to apply
changes and show per-photo results. The bridge must be running and trust your
Immich origin. Credentials stay in Immich.

Colors become `Culltivate/Red` (and the other four color names) tags. Crops use
Immich's nondestructive edits. Straightening and additional orientation changes
cannot be represented by this integration yet and are reported without changing
the Immich crop. Existing independent Immich edits are preserved. Ratings, flags,
and trash are not synced by this action. Normal folders retain the existing Ship
workflow. Turn off **Sync to Immich** to copy/move an imported album locally.

</details>

## Keyboard basics

<details>
<summary>Common keyboard shortcuts</summary>

| Key | Action |
|---|---|
| `←` / `→` | Previous / next photo |
| `↑` / `↓` | Previous / next group |
| `P` / `X` / `U` | Pick / reject / clear flag |
| `1`–`5` / `0` | Set star rating / no stars |
| `Space` | Zoom toward a face’s eyes, then back out |
| `Z` | Zoom to the centre, then back out |
| Unbound | Zoom to the photo edge nearest the pointer. Assign it in Settings → Keyboard. |
| `G` / `F` | Grid view / toggle filmstrip |
| `H` / `.` | Histogram and EXIF / face panel |
| `Caps Lock` | Toggle speed culling |
| `R` | Crop and straighten |
| `Shift+R` | Pin or close reference comparison |

<img src="docs/images/shortcuts.png" alt="Keyboard settings showing configurable culling shortcuts" width="520">

</details>

<a id="try-this-fork"></a>

## Run from source

### Requirements

- [Rust stable](https://rustup.rs)
- Node.js 22.12+, 24, or 26+ and npm 11 or newer. Node 20, 23 and 25 are
  unsupported. The repository pins Node 22.23.3 and npm 11.21.1.
- [Tauri's platform prerequisites](https://v2.tauri.app/start/prerequisites/)
- A fast JPEG library build: on macOS, install Xcode Command Line Tools and run
  `brew install jpeg-turbo pkgconf`; on Linux and Windows, install CMake and
  NASM (NASM is needed on Intel/AMD).

Clone this fork and start the desktop app:

```sh
git clone --branch dev https://github.com/wispdevon/Culltivate.git
cd Culltivate
nvm install
nvm use
npm install --global npm@11.21.1
npm ci
npm run desktop
```

If Node and npm are already installed, use any versions that meet the
requirements and skip the `nvm` commands. The first run compiles the native
app and may take several minutes. Keep the terminal open; stop the app with
Ctrl+C. Frontend edits reload automatically and Rust edits rebuild the app.

### Desktop commands

- **Run the desktop app:** `npm run desktop`
- **Preview the browser demo:** `npm run dev` — sample data only.
- **Build the app and installers:** `npm run build:desktop`

CUDA is detected automatically on supported Linux x86_64 systems. macOS and
Windows use CPU AI. Rendering and AI acceleration are independent.

<details>
<summary>CUDA and Linux rendering options</summary>

- **Force CUDA AI:** `npm run desktop -- --cuda`
- **Force CPU AI:** `npm run desktop -- --cpu`
- **NVIDIA rendering:** `npm run desktop -- --nvidia`
- **Compatibility rendering:** `npm run desktop -- --compatibility`
- **Software rendering:** `npm run desktop -- --software`
- **Build with CUDA:** `npm run build:desktop -- --cuda`
- **Build without installers:** `npm run build:desktop -- --debug --no-bundle`

CUDA requires an NVIDIA GPU and driver, CUDA 13.x runtime libraries and
compatible cuDNN 9.x. The app falls back to CPU if initialization fails.
See [CUDA setup](docs/CUDA-TRIAL.md) and [benchmarks](docs/CUDA-BENCHMARK.md).

</details>

<details>
<summary>Development server and port 1420</summary>

- The desktop command starts Vite and the native app together.
- An existing Culltivate Vite server on port 1420 is reused.
- Another app using that port produces an error before the native build starts.

</details>

## Development and checks

For explicitly requested idea bundles and their prerequisites, see
[Pulling complete ideas](docs/IDEA-BUNDLES.md).

Run these from the repository root with the requirements above installed:

```sh
npm run test:web
npm run test:rust
npm run build:web
npm run check
```

`npm run check` runs the frontend and Rust tests plus the frontend production
build. `npm run build:desktop` creates the native app and installer packages.
For a read-only native check against a folder of photos, see
[Checking it works](docs/HOW-IT-WORKS.md#checking-it-works).

Development in this fork happens directly on `dev`; `main` is the release
branch. Earlier work branch tips are preserved as
[archive tags](docs/BRANCH_ARCHIVE.md). Contributions to this fork should
target `dev`. To contribute to the original project, use
[NatePhotos/OpenCull](https://github.com/NatePhotos/OpenCull).

## License and contact

Copyright © 2026 The OpenCull authors. Culltivate is distributed under the
[GNU General Public License, version 3 or later](LICENSE), without warranty.
See [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) for dependencies,
model credits and their licenses.

Original project and maintainer: [NatePhotos](https://github.com/NatePhotos/OpenCull)
· [Instagram](https://www.instagram.com/natephotos.ny) ·
[email](mailto:natephotos.ny@gmail.com). For issues and feature requests in
this fork, use [wispdevon/Culltivate issues][issues-url].

<p align="right"><a href="#readme-top">Back to top</a></p>

[issues-url]: https://github.com/wispdevon/Culltivate/issues
