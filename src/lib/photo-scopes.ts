import type { ZoomRegion } from "./face-target";
import { uprightToShown } from "./framing";
import type { Photo } from "./types";

export const SCOPE_WIDTH = 192;
export const WAVEFORM_HEIGHT = 128;
export const VECTOR_SIZE = SCOPE_WIDTH;
export const VECTOR_RADIUS = 86;
const VECTOR_CENTRE = (VECTOR_SIZE - 1) / 2;
// The ring encloses the full preview gamut, including maximally saturated
// magenta and green, whose combined chroma is greater than 0.5.
const CHROMA_RADIUS = 0.65;

export function vectorPosition(r: number, g: number, b: number) {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const cb = (b - luma) / 1.8556;
  const cr = (r - luma) / 1.5748;
  return {
    x: VECTOR_CENTRE + cb * VECTOR_RADIUS / CHROMA_RADIUS,
    y: VECTOR_CENTRE - cr * VECTOR_RADIUS / CHROMA_RADIUS,
  };
}

const VECTOR_TARGETS = [
  { label: "R", rgb: [1, 0, 0], hue: "#ff414a" },
  { label: "MG", rgb: [1, 0, 1], hue: "#ed43ff" },
  { label: "B", rgb: [0, 0, 1], hue: "#637dff" },
  { label: "CY", rgb: [0, 1, 1], hue: "#41dfff" },
  { label: "G", rgb: [0, 1, 0], hue: "#5ae87c" },
  { label: "YL", rgb: [1, 1, 0], hue: "#ffdc54" },
] as const;

const BAR_LEVEL = 191 / 255;
export const VECTOR_BARS = VECTOR_TARGETS.map((target) => ({
  ...target,
  ...vectorPosition(target.rgb[0] * BAR_LEVEL, target.rgb[1] * BAR_LEVEL, target.rgb[2] * BAR_LEVEL),
}));

type FramedPhoto = Pick<Photo, "fullWidth" | "fullHeight" | "framing">;

export function measurePhotoScopes(pixels: Uint8ClampedArray, width: number, height: number, photo: FramedPhoto, regions: readonly ZoomRegion[],
  enabled = { waveform: true, vectorscopes: true },
) {
  const waveformBins = enabled.waveform ? SCOPE_WIDTH * WAVEFORM_HEIGHT : 0;
  const vectorBins = enabled.vectorscopes ? VECTOR_SIZE * VECTOR_SIZE : 0;
  const waveform = {
    r: new Uint32Array(waveformBins),
    g: new Uint32Array(waveformBins),
    b: new Uint32Array(waveformBins),
  };
  const imageVector = new Uint32Array(vectorBins);
  const faceVector = new Uint32Array(vectorBins);
  const faces = enabled.vectorscopes ? regions : [];
  const mask = new Uint8Array(faces.length ? width * height : 0);
  let facePixels = 0;

  // The preview is upright. Mark the union of the face boxes before projecting
  // it through the same turn, mirror and crop used by the viewer.
  for (const { x, y, w, h } of faces) {
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) continue;
    const first = (fraction: number, size: number) => Math.max(0, Math.min(size, Math.ceil(fraction * size - 0.5)));
    const left = first(x, width), right = first(x + w, width);
    for (let row = first(y, height); row < first(y + h, height); row++) {
      mask.fill(1, row * width + left, row * width + right);
    }
  }

  const project = photo.fullWidth > 0 && photo.fullHeight > 0
    ? (x: number, y: number) => uprightToShown(photo, { x, y })
    : (x: number, y: number) => ({ x, y });
  const origin = project(0, 0);
  const east = project(1, 0);
  const south = project(0, 1);
  for (let row = 0; row < height; row++) {
    const y = (row + 0.5) / height;
    const left = origin.x + (south.x - origin.x) * y;
    const top = origin.y + (south.y - origin.y) * y;
    for (let col = 0; col < width; col++) {
      const x = (col + 0.5) / width;
      const shownX = left + (east.x - origin.x) * x;
      const shownY = top + (east.y - origin.y) * x;
      if (shownX < 0 || shownX > 1 || shownY < 0 || shownY > 1) continue;
      const index = row * width + col;
      const at = index * 4;
      if (pixels[at + 3] === 0) continue;
      const r = pixels[at] / 255, g = pixels[at + 1] / 255, b = pixels[at + 2] / 255;
      if (enabled.waveform) {
        const column = Math.round(shownX * (SCOPE_WIDTH - 1));
        waveform.r[Math.round((1 - r) * (WAVEFORM_HEIGHT - 1)) * SCOPE_WIDTH + column]++;
        waveform.g[Math.round((1 - g) * (WAVEFORM_HEIGHT - 1)) * SCOPE_WIDTH + column]++;
        waveform.b[Math.round((1 - b) * (WAVEFORM_HEIGHT - 1)) * SCOPE_WIDTH + column]++;
      }
      if (enabled.vectorscopes) {
        const chroma = vectorPosition(r, g, b);
        const bin = Math.round(chroma.y) * VECTOR_SIZE + Math.round(chroma.x);
        imageVector[bin]++;
        if (mask[index]) {
          faceVector[bin]++;
          facePixels++;
        }
      }
    }
  }
  return { waveform, imageVector, faceVector, facePixels };
}
