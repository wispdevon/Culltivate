import { useEffect, useRef, useState, type ReactNode } from "react";
import { Aperture, Calendar, Camera, Clock, FileText, Folder, HardDrive, Image as ImageIcon, Info, Ratio, Sun, Target, Timer, Wand2, X } from "lucide-react";

import { api } from "@/lib/api";
import { useTheme } from "@/components/ThemeSettings";
import * as fmt from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Histogram as HistogramData, Photo } from "@/lib/types";
import { HistogramGuard } from "./Histogram";
import { PhotoScopes } from "./PhotoScopes";
import { ThumbImage } from "./Thumb";

/** The panel down the left: a histogram, then what the camera recorded. */
export function ExifPanel() {
  const rapidraw = useTheme((s) => s.theme === "rapidraw");
  const showHistogram = useStore((s) => s.showHistogram);
  const photo = useStore((s) => (s.current >= 0 ? s.photos[s.current] : undefined));

  return (
    <div className="metadata-panel flex h-full min-h-0 w-full flex-col bg-panel">
      <div className="metadata-header flex items-center gap-2 bg-toolbar px-3.5 py-3">
        {!rapidraw && <Info className="size-3.5 fill-brand text-toolbar" />}
        <h2 className="metadata-title flex-1 text-[13px] font-bold text-foreground">{rapidraw ? "Metadata" : "EXIF Data"}</h2>
        <button type="button" aria-label="Close Panel" title="Close Panel" onClick={() => useStore.getState().set("showExif", false)} className="metadata-close rounded-full bg-foreground/[0.08] p-1 text-[var(--ui-text-808080)] hover:text-foreground">
          <X aria-hidden="true" className="size-2.5" strokeWidth={3} />
        </button>
      </div>
      {showHistogram && <div className="border-y border-[var(--ui-line-2e2e2e)]"><Histogram photo={photo} /></div>}
      {photo ? <Details photo={photo} rapidraw={rapidraw} /> : <Empty />}
    </div>
  );
}

function Empty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-xs text-[var(--ui-text-666666)]">
      <ImageIcon className="size-7 text-[var(--ui-text-4d4d4d)]" />
      No image selected
    </div>
  );
}

function Details({ photo, rapidraw }: { photo: Photo; rapidraw: boolean }) {
  const e = photo.exif;
  const showWaveform = useStore((s) => s.showWaveform);
  const showVectorscopes = useStore((s) => s.showVectorscopes);
  const why = useStore((s) => (s.showWhy && s.aiAdvanced ? s.judged[photo.index]?.why : undefined));
  const comp = fmt.exposureComp(e?.exposureComp);
  const taken = fmt.cameraDate(e?.date);
  const extension = /\.([^.]+)$/.exec(photo.name)?.[1]?.toUpperCase();
  const format = photo.display !== photo.path ? [extension, "JPEG"].filter(Boolean).join(" + ") : extension;
  const dimensions = e?.width && e?.height ? `${e.width} × ${e.height} (${fmt.megapixels(e.width, e.height)} MP)` : null;

  return (
    <div className="metadata-details @container flex-1 space-y-4 overflow-y-auto p-3.5 select-text">
      {(showWaveform || showVectorscopes) && <PhotoScopes photo={photo} waveform={showWaveform} vectorscopes={showVectorscopes} />}
      {rapidraw && (
        <Section title="File details">
          <div className="metadata-file-card">
            <div className="metadata-file-art" aria-hidden="true">
              <ThumbImage key={photo.display} photo={photo} size={320} className="size-full object-cover" />
            </div>
            <div className="metadata-file-content">
              <div className="metadata-file-name">
                <strong>{photo.name}</strong>
                {format && <span className="metadata-format">{format}</span>}
              </div>
              <div className="metadata-file-facts">
                {dimensions && <div>{dimensions}</div>}
                <div>{taken ? `${taken.day} · ${taken.time}` : "Capture date unavailable"}</div>
                <div>{fmt.fileSize(photo.size)}</div>
                {photo.subpath && <div>{photo.subpath}</div>}
              </div>
            </div>
          </div>
        </Section>
      )}
      {why ? (
        <>
          <Section title="Why">
            <Row icon={<Wand2 />} title="OpenCull AI" value={why} />
          </Section>
          <Rule />
        </>
      ) : null}
      <Section title="Exposure">
        <div className="metadata-exposure grid grid-cols-1 gap-2 @[13rem]:grid-cols-2">
          <Badge title="Shutter" value={fmt.shutter(e?.shutter)} icon={<Timer />} />
          <Badge title="Aperture" value={fmt.aperture(e?.aperture)} icon={<Aperture />} />
          <Badge title="ISO" value={e?.iso ? `ISO ${e.iso}` : null} icon={<Sun />} />
          <Badge title="Focal Length" value={fmt.focal(e?.focalLength)} icon={<Target />} />
        </div>
        {comp && comp !== "0 EV" && <div className="metadata-comp pt-0.5 font-mono text-[11px] text-[var(--ui-text-cccccc)]">± Exposure Comp: {comp}</div>}
      </Section>
      <Rule />
      <Section title="Equipment">
        <Row icon={<Camera />} title="Camera" value={fmt.camera(e) ?? "Unknown Camera"} />
        <Row icon={<Aperture />} title="Lens" value={e?.lens ?? "Unknown Lens"} />
      </Section>
      {!rapidraw && (
        <>
          <Rule />
          <Section title="Date & Time">
            {taken ? (
              <>
                <Row icon={<Calendar />} title="Date" value={taken.day} />
                <Row icon={<Clock />} title="Time" value={taken.time} />
              </>
            ) : (
              <Row icon={<Calendar />} title="Date Taken" value="Not available" />
            )}
          </Section>
          <Rule />
          <Section title="File Details">
            <Row icon={<FileText />} title="Filename" value={photo.name} />
            {photo.subpath && <Row icon={<Folder />} title="Subfolder" value={photo.subpath} />}
            {dimensions && <Row icon={<Ratio />} title="Dimensions" value={dimensions} />}
            <Row icon={<HardDrive />} title="File Size" value={fmt.fileSize(photo.size)} />
            <Row icon={<FileText />} title="Format" value={format ?? "Unknown"} />
          </Section>
        </>
      )}
    </div>
  );
}

const Rule = () => <div className="metadata-rule h-px bg-[var(--ui-surface-262626)]" />;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="metadata-section space-y-2.5">
      <h3 className="metadata-heading text-[10px] font-bold uppercase text-[var(--ui-text-737373)]">{title}</h3>
      {children}
    </div>
  );
}

function Badge({ title, value, icon }: { title: string; value: string | null; icon: ReactNode }) {
  return (
    <div className="metadata-badge rounded-md border border-foreground/[0.08] bg-foreground/[0.04] px-2.5 py-2">
      <div className="metadata-label flex items-center gap-1 text-[9px] font-medium uppercase text-[var(--ui-text-737373)] [&_svg]:size-2.5 [&_svg]:text-[var(--ui-text-808080)]">
        {icon}
        {title}
      </div>
      <div className="metadata-value mt-1 truncate font-mono text-[13px] font-bold text-foreground">{value ?? "—"}</div>
    </div>
  );
}

function Row({ icon, title, value }: { icon: ReactNode; title: string; value: string }) {
  return (
    <div className="metadata-row flex items-start gap-2">
      <span className="metadata-icon mt-0.5 flex w-3.5 justify-center [&_svg]:size-[11px] [&_svg]:text-brand">{icon}</span>
      <div className="min-w-0">
        <div className="metadata-label text-[10px] font-medium text-[var(--ui-text-737373)]">{title}</div>
        <div className="metadata-value break-words font-mono text-[11px] text-[var(--ui-text-d9d9d9)]">{value}</div>
      </div>
    </div>
  );
}

function Histogram({ photo }: { photo: Photo | undefined }) {
  return (
    <HistogramGuard photo={photo}>
      <StillHistogram photo={photo} />
    </HistogramGuard>
  );
}

const H = 96;

/**
 * How the photo's tones are spread, dark to light.
 *
 * Waits a moment after the photo changes before asking. Holding an arrow key
 * passes through dozens of photos a second, and a histogram for each would be
 * work done for pictures nobody stopped to look at.
 */
function StillHistogram({ photo }: { photo: Photo | undefined }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<HistogramData | null>(null);
  const [width, setWidth] = useState(0);
  // Whether the histogram sits on a light background, as in the light theme:
  // there the bars are drawn dark, or white ones would vanish into it.
  const [light, setLight] = useState(false);
  const rgb = useStore((s) => s.rgbHistogram);
  const path = photo?.display;
  const version = photo?.version;
  const framing = photo?.framing;
  const frameKey = framing ? JSON.stringify(framing) : "";
  const fullWidth = photo?.fullWidth ?? 0;
  const fullHeight = photo?.fullHeight ?? 0;

  useEffect(() => {
    if (!path || version === undefined) return setData(null);
    let stale = false;
    const view = photo ? { framing: photo.framing, fullWidth, fullHeight } : undefined;
    const timer = setTimeout(() => {
      api.histogram(path, version, view).then((h) => !stale && setData(h), () => !stale && setData(null));
    }, 120);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [path, version, frameKey, fullWidth, fullHeight]);

  // The canvas is sized to the panel. Dragging the panel changes that, and
  // the drawing has to follow or it stays the width the panel opened at.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => setWidth((w) => (el.clientWidth === w ? w : el.clientWidth));
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, []);

  // Read from the background actually drawn, and again whenever the theme changes.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const read = () => {
      const [r, g, b] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? ["0", "0", "0"]).map(Number);
      setLight(0.2126 * r + 0.7152 * g + 0.0722 * b > 128);
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributes: true });
    watch.observe(document.body, { attributes: true });
    const scheme = matchMedia("(prefers-color-scheme: light)");
    scheme.addEventListener("change", read);
    return () => {
      watch.disconnect();
      scheme.removeEventListener("change", read);
    };
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || width === 0) return;
    const dpr = window.devicePixelRatio;
    const w = width;
    el.width = w * dpr;
    el.height = H * dpr;
    const ctx = el.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, H);
    if (!data) return;

    // Scaled to the tallest bin short of the very ends: a blown sky or a
    // black border piles up in the last bin and would flatten everything
    // else into a line along the bottom.
    const inner = (v: number[]) => Math.max(...v.slice(2, 254));
    const peak = rgb ? Math.max(1, inner(data.r), inner(data.g), inner(data.b), inner(data.luma)) : Math.max(1, inner(data.luma));
    const draw = (values: number[], fill: string) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      values.forEach((v, i) => ctx.lineTo((i / 255) * w, H - Math.min(1, v / peak) * (H - 4)));
      ctx.lineTo(w, H);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    if (!rgb) {
      draw(data.luma, light ? "rgba(40, 40, 46, .72)" : "rgba(255, 255, 255, .78)");
      return;
    }
    // Where they overlap the three mix to grey: added together on a dark
    // background, multiplied on a light one.
    ctx.globalCompositeOperation = light ? "multiply" : "lighter";
    draw(data.r, light ? "rgba(225, 60, 60, .55)" : "rgba(235, 70, 70, .62)");
    draw(data.g, light ? "rgba(50, 170, 70, .55)" : "rgba(70, 200, 90, .62)");
    draw(data.b, light ? "rgba(50, 100, 230, .55)" : "rgba(70, 120, 245, .62)");
    ctx.globalCompositeOperation = "source-over";
    draw(data.luma, light ? "rgba(0, 0, 0, .14)" : "rgba(255, 255, 255, .16)");
  }, [data, rgb, width, light]);

  return <canvas ref={canvas} className="block w-full bg-[var(--ui-surface-101014)]" style={{ height: H }} />;
}
