import { useEffect, useMemo, useRef, useState } from "react";

import { api } from "@/lib/api";
import { isVideo } from "@/lib/media";
import { measurePhotoScopes, SCOPE_WIDTH, VECTOR_BARS, VECTOR_RADIUS, VECTOR_SIZE, WAVEFORM_HEIGHT } from "@/lib/photo-scopes";
import { useStore } from "@/lib/store";
import type { Photo } from "@/lib/types";

const NO_FACES = [] as const;
const SAMPLE_EDGE = 768;
const WAVEFORM_LEVELS = [100, 75, 50, 25, 0] as const;
const RGB = { r: "#ff5269", g: "#64ed78", b: "#6199ff" } as const;
const SCOPE_LABELS = {
  waveform: { title: "RGB waveform", description: "Red, green and blue preview levels from 0 to 100 percent by horizontal image position" },
  imageVector: { title: "Image vectorscope", description: "Image chroma with 75 percent colour targets and an approximate skin-tone guide" },
  faceVector: { title: "Face vectorscope", description: "Detected face chroma with 75 percent colour targets and an approximate skin-tone guide" },
} as const;
type ScopeKind = keyof typeof SCOPE_LABELS;

export function PhotoScopes({ photo, waveform, vectorscopes }: { photo: Photo; waveform: boolean; vectorscopes: boolean }) {
  const faces = useStore((s) => vectorscopes && s.aiEnabled ? s.ai[photo.index]?.faces : undefined);
  const video = isVideo(photo.path);
  const { display, version } = photo;
  const [sample, setSample] = useState<{ display: string; version: string; image: ImageData | null } | null>(null);

  useEffect(() => {
    if (video) return;
    let live = true;
    const timer = window.setTimeout(() => {
      void api.scopePreview({ display, version }).then(async (blob) => {
        if (!live) return;
        const url = URL.createObjectURL(blob);
        const image = new Image();
        image.src = url;
        try {
          await image.decode();
        } finally {
          URL.revokeObjectURL(url);
        }
        if (!live) return;
        const scale = Math.min(1, SAMPLE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("No canvas context");
        // Averaging pixels during downsampling can conceal short clipping peaks.
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        setSample({ display, version, image: ctx.getImageData(0, 0, canvas.width, canvas.height) });
      }).catch(() => { if (live) setSample({ display, version, image: null }); });
    }, 120);
    return () => { live = false; window.clearTimeout(timer); };
  }, [display, version, video]);

  const current = sample?.display === display && sample.version === version;
  const image = current ? sample.image : null;
  const { fullWidth, fullHeight, framing } = photo;
  const data = useMemo(() => image
    ? measurePhotoScopes(image.data, image.width, image.height, { fullWidth, fullHeight, framing }, faces ?? NO_FACES, { waveform, vectorscopes })
    : null, [image, fullWidth, fullHeight, framing, faces, waveform, vectorscopes]);
  const unavailable = video ? "Photos only" : current ? "Preview unavailable" : "Loading preview…";

  return (
    <section aria-label="Photo scopes" className="grid gap-2 @[12rem]:grid-cols-2">
      {waveform && <Scope kind="waveform" data={data} status={data ? undefined : unavailable} />}
      {vectorscopes && <>
        <Scope kind="imageVector" data={data} status={data ? undefined : unavailable} />
        <Scope kind="faceVector" data={data}
          status={data ? data.facePixels ? undefined : "No faces in view" : unavailable} />
      </>}
    </section>
  );
}

function drawVectorGrid(ctx: CanvasRenderingContext2D) {
  const centre = (VECTOR_SIZE - 1) / 2;
  ctx.strokeStyle = "#536071";
  ctx.beginPath();
  for (const distance of [1 / 3, 2 / 3]) {
    ctx.moveTo(centre + VECTOR_RADIUS * distance, centre);
    ctx.arc(centre, centre, VECTOR_RADIUS * distance, 0, Math.PI * 2);
  }
  ctx.moveTo(centre - VECTOR_RADIUS, centre); ctx.lineTo(centre + VECTOR_RADIUS, centre);
  ctx.moveTo(centre, centre - VECTOR_RADIUS); ctx.lineTo(centre, centre + VECTOR_RADIUS);
  ctx.stroke();

  const turn = 2 * Math.PI;
  const hues = VECTOR_BARS.map(({ x, y, hue }) => ({
    hue, angle: (Math.atan2(y - centre, x - centre) + turn) % turn,
  })).sort((a, b) => a.angle - b.angle);
  ctx.beginPath();
  ctx.arc(centre, centre, VECTOR_RADIUS, 0, turn);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#8995a5";
  if (typeof ctx.createConicGradient === "function") {
    const rim = ctx.createConicGradient(hues[0].angle, centre, centre);
    for (const { hue, angle } of hues) rim.addColorStop((angle - hues[0].angle) / turn, hue);
    rim.addColorStop(1, hues[0].hue);
    ctx.strokeStyle = rim;
  }
  ctx.stroke();
  ctx.lineWidth = 1;

  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#b7c4d6";
  for (const { x, y, label } of VECTOR_BARS) {
    const distance = Math.hypot(x - centre, y - centre);
    ctx.strokeRect(x - 3.5, y - 3.5, 7, 7);
    ctx.fillStyle = "#dde4f0";
    ctx.fillText(label, x + (x - centre) * 13 / distance, y + (y - centre) * 13 / distance);
  }

  // The conventional +I direction is a visual guide, not a target for every face.
  const skinAngle = 123 * Math.PI / 180;
  const x = Math.cos(skinAngle), y = -Math.sin(skinAngle);
  ctx.beginPath();
  ctx.strokeStyle = "#efd0ad";
  ctx.setLineDash([4, 3]);
  ctx.moveTo(centre, centre);
  ctx.lineTo(centre + x * VECTOR_RADIUS * 0.9, centre + y * VECTOR_RADIUS * 0.9);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#efd0ad";
  ctx.fillText("I", centre + x * VECTOR_RADIUS * 1.06, centre + y * VECTOR_RADIUS * 1.06);
}

function Scope({ kind, data, status }: { kind: ScopeKind; data: ReturnType<typeof measurePhotoScopes> | null; status?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const vector = kind !== "waveform";
  const height = vector ? VECTOR_SIZE : WAVEFORM_HEIGHT;
  const { title, description } = SCOPE_LABELS[kind];
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, SCOPE_WIDTH, height);
    ctx.strokeStyle = "#4b5566";
    ctx.lineWidth = 1;
    if (vector) {
      drawVectorGrid(ctx);
    } else {
      ctx.beginPath();
      for (const level of WAVEFORM_LEVELS) {
        const y = Math.round((1 - level / 100) * (height - 1)) + 0.5;
        ctx.moveTo(0, y); ctx.lineTo(SCOPE_WIDTH, y);
      }
      ctx.stroke();
    }
    if (!data || status) return;
    const binPeak = (bins: Uint32Array) => bins.reduce((max, value) => Math.max(max, value), 1);
    const draw = (bins: Uint32Array, colour: string, peak: number) => {
      ctx.fillStyle = colour;
      const scale = Math.log1p(peak);
      bins.forEach((count, index) => {
        if (count === 0) return;
        ctx.globalAlpha = 0.12 + 0.88 * Math.log1p(count) / scale;
        ctx.fillRect(index % SCOPE_WIDTH, Math.floor(index / SCOPE_WIDTH), 1, 1);
      });
    };
    if (kind === "waveform") {
      const peak = Math.max(binPeak(data.waveform.r), binPeak(data.waveform.g), binPeak(data.waveform.b));
      ctx.globalCompositeOperation = "lighter";
      for (const channel of ["r", "g", "b"] as const) draw(data.waveform[channel], RGB[channel], peak);
      ctx.globalCompositeOperation = "source-over";
    } else {
      draw(data[kind], "#e5baff", binPeak(data[kind]));
    }
    ctx.globalAlpha = 1;
  }, [data, height, kind, status, vector]);

  return (
    <figure className={vector ? "min-w-0 space-y-1" : "min-w-0 space-y-1 @[12rem]:col-span-2"}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs font-medium text-foreground">
        {title}
        {!vector && <span aria-hidden="true" className="flex gap-1.5">
          <span className="text-red-600 dark:text-red-300">R</span>
          <span className="text-green-700 dark:text-green-300">G</span>
          <span className="text-blue-700 dark:text-blue-300">B</span>
        </span>}
      </figcaption>
      <div className="flex overflow-hidden rounded-md bg-[#14191f]">
        {!vector && <div aria-hidden="true" className="flex w-7 shrink-0 flex-col justify-between py-0.5 pr-1 text-right text-[9px] leading-none tabular-nums text-[#c1ccdb]">
          {WAVEFORM_LEVELS.map((level) => <span key={level}>{level}</span>)}
        </div>}
        <div className="relative min-w-0 flex-1">
          <canvas ref={canvas} width={SCOPE_WIDTH} height={height}
            className={vector ? "block h-auto w-full" : "block aspect-[16/7] h-auto w-full"}
            role={status ? undefined : "img"} aria-hidden={status ? true : undefined}
            aria-label={status ? undefined : description} />
          {status && <span className={vector
            ? "absolute inset-x-0 bottom-0 bg-[#14191f]/90 p-1 text-center text-[10px] text-[#dde4f0]"
            : "absolute inset-0 grid place-items-center bg-[#14191f]/85 p-1 text-center text-[11px] text-[#dde4f0]"}>{status}</span>}
        </div>
      </div>
    </figure>
  );
}
