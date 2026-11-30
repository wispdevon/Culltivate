import { useEffect, useMemo, useRef, useState } from "react";

import { api } from "@/lib/api";
import { isVideo } from "@/lib/media";
import { measurePhotoScopes, SCOPE_HEIGHT, SCOPE_WIDTH, VECTOR_RADIUS } from "@/lib/photo-scopes";
import { useStore } from "@/lib/store";
import type { Photo } from "@/lib/types";

const NO_FACES = [] as const;
const SAMPLE_EDGE = 256;

export function PhotoScopes({ photo }: { photo: Photo }) {
  const faces = useStore((s) => s.aiEnabled ? s.ai[photo.index]?.faces : undefined);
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
    ? measurePhotoScopes(image.data, image.width, image.height, { fullWidth, fullHeight, framing }, faces ?? NO_FACES)
    : null, [image, fullWidth, fullHeight, framing, faces]);
  const unavailable = video ? "Photos only" : current ? "Preview unavailable" : "Loading preview…";

  return (
    <section aria-label="Photo scopes" className="grid gap-2 @[12rem]:grid-cols-2">
      <Scope title="Luma waveform" bins={data?.waveform} status={data ? undefined : unavailable} />
      <Scope title="Face vectorscope" bins={data?.vectorscope} vector
        status={data ? data.facePixels ? undefined : "No faces in view" : unavailable} />
    </section>
  );
}

function Scope({ title, bins, status, vector = false }: { title: string; bins?: Uint32Array; status?: string; vector?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, SCOPE_WIDTH, SCOPE_HEIGHT);
    ctx.strokeStyle = "#4b5566";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (vector) {
      const x = SCOPE_WIDTH / 2, y = SCOPE_HEIGHT / 2;
      ctx.arc(x, y, VECTOR_RADIUS, 0, Math.PI * 2);
      ctx.moveTo(x - VECTOR_RADIUS, y); ctx.lineTo(x + VECTOR_RADIUS, y);
      ctx.moveTo(x, y - VECTOR_RADIUS); ctx.lineTo(x, y + VECTOR_RADIUS);
    } else {
      for (const part of [0.125, 0.375, 0.625, 0.875]) {
        const y = part * SCOPE_HEIGHT + 0.5;
        ctx.moveTo(0, y); ctx.lineTo(SCOPE_WIDTH, y);
      }
    }
    ctx.stroke();
    if (!bins || status) return;
    ctx.fillStyle = vector ? "#e5baff" : "#80f2db";
    const peak = bins.reduce((max, value) => Math.max(max, value), 1);
    bins.forEach((count, index) => {
      if (count === 0) return;
      ctx.globalAlpha = 0.3 + 0.7 * Math.sqrt(count / peak);
      ctx.fillRect(index % SCOPE_WIDTH, Math.floor(index / SCOPE_WIDTH), 1, 1);
    });
    ctx.globalAlpha = 1;
  }, [bins, status, vector]);

  return (
    <figure className="min-w-0 space-y-1">
      <figcaption className="text-xs font-medium text-foreground">{title}</figcaption>
      <div className="relative overflow-hidden rounded-md bg-[#14191f]">
        <canvas ref={canvas} width={SCOPE_WIDTH} height={SCOPE_HEIGHT} className="block h-auto w-full"
          role={status ? undefined : "img"} aria-hidden={status ? true : undefined}
          aria-label={status ? undefined : vector ? "Preview chroma distribution in detected face regions" : "Preview brightness by horizontal image position"} />
        {status && <span className="absolute inset-0 grid place-items-center bg-[#14191f]/85 p-1 text-center text-[11px] text-[#dde4f0]">{status}</span>}
      </div>
    </figure>
  );
}
