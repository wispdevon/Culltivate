import "./home-typography.css";
import { useEffect, useRef, useState } from "react";
import { Circle, CircleCheck, FolderPlus, FolderSearch, Images, Keyboard, Settings, Trash2, X } from "lucide-react";

import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu";
import { useHomeLayout } from "@/components/HomeLayoutSettings";
import { useFeaturedImage } from "@/components/HomeLayoutSettings";
import { CardIcon } from "@/components/ingest/IngestView";
import { api, type Volume } from "@/lib/api";
import { VideoStill } from "@/components/cull/Thumb";
import { isVideo } from "@/lib/media";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Scanned } from "@/lib/types";
import { RecentSessions, ResumeLatestSession } from "./RecentSessions";

const GRADIENT = "accent-action bg-[color-mix(in_oklch,var(--opencull-accent),black_25%)]";
const HOME_ACTION = "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-0 text-sm font-medium leading-none transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function baseName(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

function parentOf(path: string): string {
  return path.replace(/[\\/][^\\/]+[\\/]?$/, "") || path;
}

async function chooseFolder() {
  const picked = await api.pickFolder("Choose a folder of photos to cull");
  if (picked) void useStore.getState().openFolder(picked);
}

/** Where the app opens: the folders worked on lately, and a way to open another. */
export function HomeView({ dropping }: { dropping: boolean }) {
  const featured = useFeaturedImage((s) => s.enabled);
  const layout = useHomeLayout((s) => s.layout);
  const recents = useStore((s) => s.recents);
  const platform = useStore((s) => s.platform);
  const version = useStore((s) => s.version);
  const openError = useStore((s) => s.openError);
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // A folder can be moved, renamed, or on a drive that is not plugged in.
  // Worth knowing before it is clicked rather than after.
  useEffect(() => {
    let stale = false;
    void api.foldersExist(recents).then((exists) => {
      if (!stale) setMissing(new Set(recents.filter((_, i) => !exists[i])));
    });
    return () => {
      stale = true;
    };
  }, [recents]);

  // A card plugged in while this screen is up is offered for ingest. Only one
  // that arrives: what was already attached when the app opened is not news.
  const selfTest = useStore((s) => s.selfTest);
  const ingestOpen = useStore((s) => s.ingestOpen);
  const [arrived, setArrived] = useState<Volume | null>(null);
  const attached = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (selfTest || ingestOpen) return;
    let stale = false;
    const look = () =>
      void api.ingestVolumes().then(
        (volumes) => {
          if (stale) return;
          const before = attached.current;
          attached.current = new Set(volumes.map((v) => v.path));
          if (!before) return;
          const fresh = volumes.find((v) => v.removable && !before.has(v.path));
          if (fresh) setArrived(fresh);
          // Pulled out again before anything was done about it.
          else setArrived((was) => (was && !attached.current!.has(was.path) ? null : was));
        },
        () => {},
      );
    look();
    const timer = setInterval(look, 2500);
    return () => {
      stale = true;
      clearInterval(timer);
    };
  }, [selfTest, ingestOpen]);

  const toggle = (path: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  const remove = (paths: string[]) => {
    useStore.getState().removeRecents(paths);
    setSelected((prev) => new Set([...prev].filter((p) => !paths.includes(p))));
  };

  const locate = async (path: string) => {
    const picked = await api.pickFolder(`Where is "${baseName(path)}" now?`, parentOf(path));
    if (picked) useStore.getState().relocateRecent(path, picked);
  };

  return (
    <div data-home-layout={layout} data-platform={platform} className="home-view relative flex size-full flex-col bg-gradient-to-br from-[var(--home-from)] to-[var(--home-to)]">
      {featured && <WelcomeArtwork path={recents.find((path) => !missing.has(path))} />}
      <div className="home-content flex min-h-0 flex-1 flex-col">
      <header data-tauri-drag-region className={cn("home-header flex shrink-0 flex-wrap items-center gap-4 px-8 py-5", platform === "macos" && "pl-[calc(78px/var(--ui-scale,1))]")}>
        <div data-tauri-drag-region className="home-heading min-w-0 flex-1">
          <h1 data-tauri-drag-region className="text-foreground" translate="no">Culltivate</h1>
          <p className="text-muted-foreground">Review and compare RAW and JPEG photos offline.</p>
        </div>
        <div className="home-controls flex max-w-full flex-wrap items-center justify-end gap-4">
        <div role="group" aria-label="Utility actions" className="home-utilities flex items-center gap-2">
        <button type="button" title="Keyboard Shortcuts" aria-label="Keyboard Shortcuts" onClick={() => useStore.getState().set("shortcutsOpen", true)} className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Keyboard className="size-[18px]" />
        </button>
        <button type="button" title="Settings" aria-label="Settings" onClick={() => useStore.getState().set("settingsOpen", true)} className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Settings className="size-[18px]" />
        </button>

        </div>
        <div role="group" aria-label="Session actions" className="home-actions flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => useStore.setState({ ingestOpen: true, ingestFrom: null })}
          className={cn("home-ingest border border-border bg-secondary text-secondary-foreground hover:bg-accent", HOME_ACTION)}
        >
          <CardIcon className="size-4 text-current" /> Ingest from Card
        </button>
        <ResumeLatestSession className={cn("home-resume", HOME_ACTION)} />
        <button
          type="button"
          onClick={() => void chooseFolder()}
          className={cn("home-open accent-action bg-[color-mix(in_oklch,var(--opencull-accent),black_25%)] text-white hover:brightness-110", HOME_ACTION)}
        >
          <FolderPlus className="size-4" /> Open Folder
        </button>
        </div>
        </div>
      </header>

      <div role="status" className="sr-only">{arrived ? `“${arrived.name}” detected` : ""}</div>
      {arrived && (
        <div className="home-notice mb-4 flex items-center gap-3 rounded-[10px] bg-[#4d80ff]/15 px-4 py-2.5">
          <CardIcon className="size-4" />
          <span className="min-w-0 flex-1 wrap-anywhere text-sm font-medium text-foreground">“{arrived.name}” detected</span>
          <button
            type="button"
            onClick={() => {
              useStore.setState({ ingestOpen: true, ingestFrom: arrived.path });
              setArrived(null);
            }}
            className="rounded-md bg-[#4d80ff] px-3 py-1.5 text-xs font-bold text-white hover:brightness-110"
          >
            Ingest
          </button>
          <button type="button" aria-label="Dismiss card notification" onClick={() => setArrived(null)} className="flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {openError && <div role="alert" className="home-notice mb-4 rounded-lg bg-destructive/15 px-4 py-2.5 text-sm break-words text-destructive">Could not open that folder. Check that it’s still available and try again. {openError}</div>}

      <main id="home-history" tabIndex={-1} className="home-recents min-h-0 flex-1 overflow-y-auto">
        {recents.length === 0 ? (
          <div className="home-empty flex flex-col items-center gap-5 pt-16 text-center">
            <Images className="size-16 text-[#5970ff]" strokeWidth={1.25} />
            <div className="text-lg font-medium text-foreground">Open a folder to start culling</div>
            <p className="max-w-sm text-sm text-[var(--ui-text-808080)]">Choose a folder of photos, or drop one anywhere on this window. RAW files open straight from the previews your camera already made.</p>
            <button type="button" onClick={() => void chooseFolder()} className={cn("mt-2 rounded-[10px] px-6 py-3 text-sm font-semibold text-white", GRADIENT)}>
              Open Folder
            </button>
          </div>
        ) : (
          <section className="home-folder-history" aria-labelledby="home-recent-folders-title">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h2 id="home-recent-folders-title" className="mr-auto text-foreground">Recent Folders ({recents.length})</h2>
              {selected.size > 0 && (
                <>
                  <button type="button" disabled={selected.size === recents.length} onClick={() => setSelected(new Set(recents))} className="home-history-utility">
                    Select All
                  </button>
                  <button type="button" onClick={() => setSelected(new Set())} className="home-history-utility">
                    Deselect All
                  </button>
                  <button
                    type="button"
                    title="Removes them from this list only — the folders and photos stay on disk"
                    onClick={() => remove([...selected])}
                    className="flex min-h-7 items-center gap-1.5 rounded-md bg-destructive/15 px-3 text-xs font-medium text-destructive hover:bg-destructive/25 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="size-3.5" /> Remove {selected.size} from List
                  </button>
                </>
              )}
            </div>
            <div className="home-history-grid">
              {recents.map((path, index) => (
                <FolderCard
                  key={path}
                  path={path}
                  missing={missing.has(path)}
                  selected={selected.has(path)}
                  selecting={selected.size > 0}
                  eagerCover={index === 0}
                  onToggle={() => toggle(path)}
                  onRemove={() => remove([path])}
                  onLocate={() => void locate(path)}
                />
              ))}
            </div>
          </section>
        )}
        <RecentSessions eagerCover={recents.length === 0} />
      </main>
      {version && (
        <footer className="home-footer shrink-0 text-right text-xs text-muted-foreground tabular-nums">
          {version === "dev" ? "Development build" : `v${version}`}
        </footer>
      )}
      </div>

      {dropping && (
        <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-2xl border-2 border-dashed border-brand bg-brand/10 text-lg font-semibold text-white">
          Drop a folder to open it
        </div>
      )}
    </div>
  );
}

/** Uses only local session previews; original artwork fills the first-run state. */
function WelcomeArtwork({ path }: { path?: string }) {
  const [visible, setVisible] = useState(() => !matchMedia("(max-width: 800px)").matches);
  const [image, setImage] = useState<Scanned | null>(null);
  const [sharp, setSharp] = useState<string | null>(null);
  const fullUrl = visible && image ? api.url("full", image) : null;
  useEffect(() => {
    const query = matchMedia("(max-width: 800px)");
    const update = () => setVisible(!query.matches);
    query.addEventListener("change", update);
    update();
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    let stale = false;
    setSharp(null);
    if (fullUrl) {
      // Decode the largest camera preview before replacing the quick thumbnail.
      // The thumb tier is capped at 1280px even when a larger size is requested.
      const next = new Image();
      next.src = fullUrl;
      void next.decode().then(() => { if (!stale) setSharp(fullUrl); }, () => {});
    }
    return () => { stale = true; };
  }, [fullUrl]);
  useEffect(() => {
    let stale = false;
    setImage(null);
    if (visible && path) void api.folderCover(path).then(
      (images) => { if (!stale) setImage(images[0] ?? null); },
      () => {},
    );
    return () => { stale = true; };
  }, [path, visible]);
  if (!visible) return null;
  return <aside className="rapidraw-artwork" aria-label="Welcome artwork">
    <img src={image ? sharp === fullUrl ? fullUrl! : api.url("thumb", image, 1280) : "/theme-landscape.svg"}
      width={1200} height={1600} fetchPriority="high" decoding="async"
      onError={() => { if (image) setImage(null); }}
      alt={image ? "A photograph from your recent folder" : "Illustrated mountain ridges at dusk"} />
    <span>{image ? "From your recent photographs" : "A little perspective"}</span>
  </aside>;
}

function FolderCard({
  path,
  missing,
  selected,
  selecting,
  eagerCover,
  onToggle,
  onRemove,
  onLocate,
}: {
  path: string;
  missing: boolean;
  selected: boolean;
  selecting: boolean;
  eagerCover: boolean;
  onToggle: () => void;
  onRemove: () => void;
  onLocate: () => void;
}) {
  const platform = useStore((s) => s.platform);
  const fileBrowser = platform === "macos" ? "Finder" : platform === "windows" ? "Explorer" : "File Manager";
  const cover = useRef<HTMLDivElement>(null);
  const [coverInRange, setCoverInRange] = useState(false);
  useEffect(() => {
    const target = cover.current;
    if (!target || missing || eagerCover || coverInRange) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setCoverInRange(true);
        observer.disconnect();
      }
    }, { root: target.closest("main"), rootMargin: "240px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [missing, eagerCover, coverInRange]);

  const name = baseName(path);
  const open = () => {
    if (selecting) onToggle();
    else if (missing) onLocate();
    else void useStore.getState().openFolder(path);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          data-selecting={selecting || undefined}
          data-selected={selected || undefined}
          className={cn(
            "home-history-card home-folder-card relative cursor-pointer overflow-hidden rounded-xl border bg-[var(--ui-surface-1f1f1f)] shadow-sm hover:bg-[var(--ui-surface-292929)]",
            selected ? "border-ring" : "border-[var(--ui-line-383838)] hover:border-ring",
          )}
        >
          <div ref={cover} className="home-history-cover">
            {!missing && (eagerCover || coverInRange) ? <Cover path={path} eager={eagerCover} /> : <Placeholder />}
          </div>
          <div className="home-history-details">
            <div className={cn("flex items-center gap-1.5 text-sm font-medium", missing ? "text-[var(--ui-text-999999)]" : "text-foreground")}>
              {missing && <FolderSearch className="size-3 shrink-0 text-[#f2b84d]" />}
              <span className="truncate">{name}</span>
            </div>
            <div className="mt-1.5 truncate text-xs text-[var(--ui-text-737373)]">{missing ? "Not where it was — click to find it" : path}</div>
          </div>
          <button
            type="button"
            aria-label={selecting ? `Toggle selection for ${name}` : missing ? `Locate ${name}` : `Open ${name}`}
            aria-pressed={selecting ? selected : undefined}
            onClick={open}
            className="absolute inset-0 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          />
          <button
            type="button"
            aria-label={`Select ${name}`}
            aria-pressed={selected}
            onClick={onToggle}
            className="home-folder-select absolute left-2.5 top-2.5 flex size-8 items-center justify-center rounded-full bg-black/50 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {selected ? <CircleCheck className="size-5 fill-[#5999ff] text-white" /> : <Circle className="size-5 text-[var(--ui-text-e6e6e6)]" />}
          </button>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        {missing && <ContextMenuItem onSelect={onLocate}>Locate…</ContextMenuItem>}
        <ContextMenuItem onSelect={onRemove}>Remove from List</ContextMenuItem>
        <ContextMenuItem disabled={missing} onSelect={() => void api.reveal(path)}>
          Reveal in {fileBrowser}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function Placeholder() {
  return (
    <div className="flex size-full items-center justify-center bg-[var(--ui-surface-262626)]">
      <Images className="size-9 text-[var(--ui-text-4d4d4d)]" />
    </div>
  );
}

/** A few of the folder's photos: one large, up to three beside it. */
function Cover({ path, eager }: { path: string; eager: boolean }) {
  const [images, setImages] = useState<Scanned[] | null>(null);

  useEffect(() => {
    let stale = false;
    void api.folderCover(path).then((found) => !stale && setImages(found), () => !stale && setImages([]));
    return () => {
      stale = true;
    };
  }, [path]);

  if (!images || images.length === 0) return <Placeholder />;
  const [first, ...rest] = images;
  const tile = (image: Scanned, width: number, height: number) => {
    const loading = eager ? "eager" : "lazy";
    const className = "min-h-0 w-full flex-1 object-cover";
    return isVideo(image.path)
      ? <VideoStill key={image.path} path={image.path} width={width} height={height} loading={loading} badge={false} className={className} />
      : <img key={image.path} src={api.url("thumb", image, width)} width={width} height={height} loading={loading} decoding="async" alt="" draggable={false} className={className} />;
  };

  return (
    <div className="flex size-full gap-0.5 bg-[var(--ui-surface-262626)]">
      <div className={cn("flex h-full", rest.length > 0 ? "w-3/5" : "w-full")}>{tile(first, 640, rest.length > 0 ? 640 : 400)}</div>
      {rest.length > 0 && <div className="flex h-full w-2/5 flex-col gap-0.5">{rest.slice(0, 3).map((image) => tile(image, 320, 160))}</div>}
    </div>
  );
}
