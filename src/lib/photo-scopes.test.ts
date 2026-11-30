import { expect, it } from "vitest";
import { PLAIN } from "./framing";
import { measurePhotoScopes, SCOPE_WIDTH, VECTOR_RADIUS, VECTOR_SIZE, vectorPosition, VECTOR_BARS, WAVEFORM_HEIGHT } from "./photo-scopes";

const pixels = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 128, 128, 128, 255]);
const photo = { fullWidth: 2, fullHeight: 2, framing: PLAIN };
const area = { x: 0, y: 0, w: 0.5, h: 0.5 };
const total = (values: Uint32Array) => values.reduce((sum, value) => sum + value, 0);

it("measures only the scopes requested", () => {
  const waveform = measurePhotoScopes(pixels, 2, 2, photo, [area], { waveform: true, vectorscopes: false });
  expect(total(waveform.waveform.r)).toBe(4);
  expect(waveform.imageVector).toHaveLength(0);
  expect(waveform.faceVector).toHaveLength(0);
  const vectors = measurePhotoScopes(pixels, 2, 2, photo, [area], { waveform: false, vectorscopes: true });
  expect(vectors.waveform.r).toHaveLength(0);
  expect(total(vectors.imageVector)).toBe(4);
  expect(total(vectors.faceVector)).toBe(1);
});

it("counts the visible frame in all three waveform channels and bins face pixels once", () => {
  const measured = measurePhotoScopes(pixels, 2, 2, photo, [area, area]);
  expect(Object.values(measured.waveform).map(total)).toEqual([4, 4, 4]);
  expect(total(measured.imageVector)).toBe(4);
  expect(total(measured.faceVector)).toBe(1);
  const noFaces = measurePhotoScopes(pixels, 2, 2, photo, []);
  expect(total(noFaces.faceVector)).toBe(0);
  expect(noFaces.imageVector).toEqual(measured.imageVector);
});

it("plots red, green and blue at their own levels rather than at luma", () => {
  const redPixel = new Uint8ClampedArray([255, 0, 0, 255]);
  const { waveform } = measurePhotoScopes(redPixel, 1, 1, photo, []);
  const column = Math.round((SCOPE_WIDTH - 1) / 2);
  const bottom = (WAVEFORM_HEIGHT - 1) * SCOPE_WIDTH + column;
  expect(waveform.r[column]).toBe(1);
  expect(waveform.g[bottom]).toBe(1);
  expect(waveform.b[bottom]).toBe(1);
});

it("places reference bars and their sampled pixels in the same vectorscope bins", () => {
  expect(VECTOR_BARS.map((target) => target.label)).toEqual(["R", "MG", "B", "CY", "G", "YL"]);
  const centre = (VECTOR_SIZE - 1) / 2;
  expect(vectorPosition(0.5, 0.5, 0.5)).toEqual({ x: centre, y: centre });
  for (const { rgb, x, y } of VECTOR_BARS) {
    const bar = new Uint8ClampedArray([...rgb.map((channel) => channel * 191), 255]);
    const bin = Math.round(y) * VECTOR_SIZE + Math.round(x);
    const result = measurePhotoScopes(bar, 1, 1, photo, [{ x: 0, y: 0, w: 1, h: 1 }]);
    expect(result.imageVector[bin]).toBe(1);
    expect(result.faceVector[bin]).toBe(1);
    const saturated = vectorPosition(rgb[0], rgb[1], rgb[2]);
    expect(Math.hypot(saturated.x - centre, saturated.y - centre)).toBeLessThan(VECTOR_RADIUS);
  }
});

it("excludes a cropped-out face and places a mirrored pixel in the other waveform column", () => {
  const cropped = { ...photo, framing: { turn: 1, crop: { cx: 1.5, cy: 1, w: 1, h: 2, angle: 0 } } };
  const mirrored = { ...photo, framing: { turn: 2, crop: null } };
  const withoutFace = measurePhotoScopes(pixels, 2, 2, cropped, [area]);
  expect(Object.values(withoutFace.waveform).map(total)).toEqual([2, 2, 2]);
  expect(total(withoutFace.imageVector)).toBe(2);
  expect(total(withoutFace.faceVector)).toBe(0);
  const original = measurePhotoScopes(pixels, 2, 2, photo, []);
  const flipped = measurePhotoScopes(pixels, 2, 2, mirrored, []);
  expect(original.waveform.r).not.toEqual(flipped.waveform.r);
  expect(original.imageVector).toEqual(flipped.imageVector);
});
