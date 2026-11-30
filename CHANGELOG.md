# Changelog

## 0.8.2 — Workspace and photo scopes

- Enable the RGB waveform and the image and face vectorscopes separately in
  **Settings → Culling**. Both are off by default. The vectorscopes include
  BT.709 colour targets and a skin-tone guide.
- Choose the RapidRAW-inspired workspace for compact camera details and a
  full-width bottom filmstrip.
- Zoom toward the upper half of a face or assign **Zoom to edge** in Keyboard
  settings to inspect the edge nearest the pointer.
- Switch shoot types directly in the toolbar. Show why starts on, and Advanced
  AI can label automatically while preserving manually assigned colours.

## 0.8.1 — RapidRAW and Ship fixes

- Launch RapidRAW with the desktop’s original graphics settings to fix blank
  previews caused by inherited Linux renderer overrides.
- Show **Move or copy files** before **Open in editing program**.
- Confirm the image count and destination before moving files from their
  original folders.

## 0.8.0 — Auto-label and Immich sync

### Added

- Ship imported Immicull albums back to Immich: synchronize color labels as
  namespaced tags and translate saved XMP crops through Immich's nondestructive
  editing API. Apply changes through the authenticated browser, preserve
  independent Immich edits, and report unsupported straightening or rotation.
- Use Advanced AI Auto-label, shoot types and Show why to review burst picks.
  See viewed and rated totals in the rundown at the end of the filmstrip.
- Show progress while sending photos to the Trash.
- Open shipped keepers in RapidRAW from Ship.

### Changed

- Use the Culltivate name across the desktop app and packages. Existing
  preferences, caches and saved reviews carry over.
- Keep source folders open during copies and improve filmstrip scrolling on
  macOS. Bundle GStreamer plugins in the Linux AppImage.
- Refine the welcome screen with bundled Space Grotesk, a version footer,
  keyboard-accessible history cards and confirmation before deleting saved
  sessions.

## 0.7.1.1 — Smooth-scrolling hotfix

Internal package version: `0.7.1+1`; release tag: `v0.7.1.1`.

### Fixed

- Consume filmstrip and scene-overview wheel input once with a non-passive
  listener, preventing blank thumbnails after reference comparison. Preserve
  fractional high-resolution input, horizontal scrolling, modifier gestures
  and scrollbar navigation.
- Reduce Linux/NVIDIA thumbnail tile corruption by defaulting to CPU tile
  painting while retaining GPU compositing. Preserve an explicit
  `WEBKIT_SKIA_ENABLE_CPU_RENDERING` override. Physical G903 testing found
  minimal residual artifacting; complete elimination is not claimed.
- Remove broken repository-status badges and inline images from the README;
  retain plain documentation, screenshot and download links.

### Validation scope

- Linux x86_64 was tested; macOS and Windows were not tested for this hotfix.

## 0.7.1 — Reference comparison

### Added

- Pin a reference photo beside the current photo with the toolbar comparison
  button or the configurable Shift+R shortcut. Browse, rate and flag the current
  photo while the reference stays pinned.
- Mirror zoom and pan across both panes, including clicks, keyboard shortcuts,
  wheel/pinch gestures, face zoom and box zoom. New candidates and replacement
  references inherit the shared view.
- Replace the reference with the current candidate, or close comparison with
  Escape to restore the previous loupe, scene or grid workspace. Comparison
  leaves source files and existing marking defaults unchanged.

### Fixed

- Keep filmstrip thumbnails mounted at the scroll position during rapid wheel,
  touchpad and scrollbar movement, including after using reference comparison.

## 0.7.0 — The Performance

### Added

- Run thorough workflow benchmarks from Settings, with local results or explicit
  submission to fixed diagnostic destinations after approval.
- See a colored timing breakdown, average Score and median Typical time, clear
  photo/sample counts, stage-specific guidance, failures and measured suggestions.
- Benchmark bundled AI on supported NVIDIA/CUDA systems using private model
  sessions; show the selected GPU and accurately label CPU fallback.
- Record optional work-session timings, export reports, and preview concise
  aggregate diagnostics before enabling reporting. Photos, filenames and EXIF
  stay on the device.
- Include app version/build, CPU, GPU, RAM, OS, AI provider and fixture version
  alongside elapsed and measured timing totals in notification summaries.
- Show fixed system and GPU specification ratings before running a benchmark.
  A versioned formula uses published component specifications and installed RAM;
  benchmark timings, app build and CPU/GPU utilization cannot change the rating.
- Bundle a public typical-speeds database with measured timing ranges, hardware,
  sample counts and provenance. Hardware ratings and measured results stay separate.

### Changed

- Group panel sizes with icons and 10-pixel steps, move Zoom into Layout, and
  give scrolling settings room around controls and the scrollbar.
- Show Good in green, Watch in amber, and Alarming/Failed in red, using the
  bundled Lospec500 palette.

### Fixed

- Disable incremental debug compilation after reproducing missing hidden LLVM
  symbol linker failures and verifying a clean non-incremental build.
- Improve portrait orientation traversal, avoid sorting recent-session history
  for a single lookup, and release discarded preview workers.
- Preserve explicit benchmark submission through temporary progress errors,
  while cancellation and revoked approval keep results local.
- Keep successful Finish Review copies recorded when a later source file or
  RAW/JPEG companion disappears, so retrying does not duplicate earlier copies.
- Count histogram tones inside the committed crop, including turned and
  mirrored photos, using the existing thumbnail without rendering the RAW.

## 0.6.1

- Rebrand the fork as Culltivate while keeping OpenCull configuration and
  settings formats compatible.
- Include upstream OpenCull improvements: portrait analysis runs about three
  times faster, and newer Panasonic RAW files can provide full-size previews.
- Add an experimental YuNet/YOLO26n face-finder choice for either AI rules
  mode in development builds. YOLO continues to use YuNet to place eyes.
- Allow supported YOLO graph operations to run on CUDA while unsupported
  operations fall back to CPU.
- Show YuNet/YOLO chunk timings, MobileCLIP grouping timings, and full-size
  preview orientation timings in Settings → AI. Recent entries stay in memory
  for the current session, up to 500.

## 0.5.1

- Fix Linux CUDA AppImages placing ONNX Runtime provider libraries outside the path used at runtime.
- Keep CPU fallback available when CUDA initialization fails.

## 0.5.0

### Review and grouping

- Review cards before importing, combine card sources, and resume saved sessions.
- Add optional local MobileCLIP visual grouping, with Loose (>0.70), Normal
  (>0.80, default) and Tight (>0.90) presets.
- Reuse cached preview JPEGs and embeddings; changing grouping strength does
  not run inference again.
- Tighten time grouping to avoid long chains of unrelated compositions.
- Add experimental motion-blur detection, filtering and optional one-star/Reject
  marking while preserving existing ratings and explicit picks.
- Cache AI results across sessions and improve face zoom, outlines and spotlight.

### Interface

- Add Wisp alongside Dark, Light and 18% grey themes, with independent home
  artwork, font and interface scale controls.
- Add compact panel visibility controls, resizable filmstrips, native-aspect
  thumbnails and experimental transitions/crop workspace options.
- Use consistent Pick/Reject badges and selectable ranking palettes.
- Add a first-launch overview, editable shortcuts and settings import/export.

### Performance and compatibility

- Automatically detect CUDA for desktop development and builds on compatible
  Linux x86_64 systems; retain CPU fallback and a CPU override.
- Include CUDA support in Linux release installers. CUDA inference requires
  compatible NVIDIA drivers, CUDA 13.x and cuDNN 9.x; macOS and Windows use CPU AI.
- Share CUDA model sessions and report inference failures, including low VRAM.
- Automatically select the stable Linux NVIDIA renderer and fix interaction
  flicker; renderer selection remains independent of AI acceleration.
- Simplify desktop commands and reuse an existing OpenCull development server.

### Installation

- Download the installer for your platform from this fork's GitHub release.
- macOS installers are not notarized; Windows installers are not code-signed.
- Install updates manually. Signed automatic updates are not configured for this fork.
