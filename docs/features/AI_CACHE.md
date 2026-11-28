# Persistent AI analysis

Analysis is stored in JSON journals under the native application cache directory's `faces` folder. On Linux this is normally `$XDG_CACHE_HOME/org.opencull.desktop/faces` (or `~/.cache/org.opencull.desktop/faces`). macOS and Windows keep their native Tauri cache location. Preferences remain in the configuration directory.

The cache checks each source preview's path and file version, and keeps Basic and Advanced AI separate. Model/rule versions select the appropriate cache. A changed photo or a different rule set can require analysis again; reopening unchanged photos does not.

Results are indexed by source directories as well as the session root, so card, subfolder and multi-card sessions can share analysis of the same files. Legacy JSON snapshots and parent-root caches are still read. Scan checkpoints append completed records, and an interrupted write leaves earlier complete lines readable. Culltivate compacts journals with many duplicate entries using atomic replacement. Save failures appear in the application log. Older Culltivate builds can read the legacy snapshots and rerun analysis for results stored only in the journals.

The toolbar distinguishes **Checking AI cache**, **Loading cached AI**, and **AI scanning**. Its status tooltip gives cache-hit and pending counts; the log records the same counts without photo paths. When every photo is cached, the backend restores results without starting inference workers. Reading EXIF or preparing previews can still happen separately.
