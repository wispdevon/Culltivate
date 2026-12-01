# Working on Culltivate

Culltivate is Wisp's fork of OpenCull, an offline photo-culling desktop application: React/TypeScript in `src/`, Rust/Tauri in `src-tauri/src/`. Read `README.md` and `docs/HOW-IT-WORKS.md` before changing behavior.

## Branches and review

- Work directly on `dev`. Do not create feature branches or worktrees unless the user explicitly asks.
- The archived `feature/*` tags and explicitly requested `ideas/*` bundles are preserved for pulling; see `docs/IDEA-BUNDLES.md`. Do not create more automatically.
- Keep `main` as the release branch; merge or publish to it only when requested.
- Commit focused, verified changes on `dev`; do not mix unrelated formatting or dependency work.
- Inspect Git status first and preserve unrelated edits. Never reset or stash someone else's work.
- Existing work branches are archived under `archive/<date>/...` tags before their local or origin branch names are removed. Preserve distinct local and remote tips. Never delete `dev`, `main`, or upstream refs as part of cleanup.
- Do not force-push shared branches. Resolve conflicts deliberately and rerun affected checks.

## Verification

- `npm ci` installs the locked dependencies. Use the Node 24 version pinned in `.nvmrc` for development and CI.
- `npm run test:web` runs frontend tests; `npm run test:rust` runs Rust library tests; `npm test` runs both.
- `npm run build` checks TypeScript and builds the frontend. There is no lint script: do not claim one passed.
- For desktop changes, also run `npm run tauri build -- --debug --no-bundle` and relevant runtime checks. Linux requires GTK/WebKitGTK and the Tauri prerequisites; see the README and CI.
- Add focused regression tests for behavior, using existing Vitest and inline Rust test conventions. Do not weaken checks to make a branch pass.
- Documentation-only work needs diff/link review, not an application rebuild.
- PR descriptions explain the problem, resulting behavior, validation, platform limitations, and any prerequisites. Report blocked checks honestly.

## Devlogs with Luna

- This workflow is for the primary agent. Luna follows the observer profile and reports to the primary agent without delegating.
- At the start of every implementation, investigation, or release task, delegate observation to the `luna` agent defined in [`.codex/agents/luna.toml`](.codex/agents/luna.toml). If the runner only supports generic subagents, spawn one named `luna` with the same instructions. Give Luna the task, starting revision, and any relevant public-safe context. Keep one observer for related work and send it the final diff or commit range and actual verification results before wrapping up.
- Ask Luna to check the existing Devon Labs posts and draft an entry for each coherent, reader-relevant milestone. Group related changes in one story and skip duplicate coverage, routine maintenance, and documentation-only work without a reader-facing outcome. Require a working title, summary, date, proposed slug, article copy, public sources, and any verification gaps.
- Review Luna’s copy against the final diff, test results, and release records. Distinguish work in development, tagged source, shipped binaries, and tested platforms. Use only public-safe evidence and synthetic or explicitly approved images. Keep private photos, identifying metadata, credentials, and local infrastructure details out of drafts and assets.
- Put reviewed drafts in `~/Projects/devonlabs.space` using its `AGENTS.md` and `docs/devlogs.md`. Add the article to `app/devlogs/` and its metadata to `data/devlogs.ts`, then verify the index link, article route, and site checks. Keep the draft local until Wisp authorizes publication. When the site checkout is unavailable, save the finished copy under `~/.local/state/culltivate/devlogs/` as `YYYY-MM-DD-<slug>.md` and report its path.
- Wait for Luna’s final handoff before closing the task. Report the draft path and verification, or the reason Luna found no new story. If delegation is unavailable, do the evidence review and draft yourself and disclose that Luna could not run.

## Product boundaries

- Keep photos private: processing stays local; no remote font or media requests.
- Preserve original files. Card review, rejecting, and copying must never delete sources. Source deletion must be a distinct explicitly confirmed action.
- Preserve sidecar compatibility, RAW/JPEG associations, keyboard navigation, and existing normal-folder behavior.
- Settings belong behind the shared preferences interface. Retain existing defaults in upstream-facing features; personal defaults belong in local configuration.
- Support Linux without introducing macOS/Windows regressions. Test on available platforms and state what was not tested.
- Keep browser demo and native Tauri paths working. Use semantic theme tokens, accessible labels, and the existing UI component system.
