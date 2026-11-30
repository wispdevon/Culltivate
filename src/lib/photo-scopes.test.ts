import { expect, it } from "vitest";
import { PLAIN } from "./framing";
import { measurePhotoScopes } from "./photo-scopes";

const pixels = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 128, 128, 128, 255]);
const photo = { fullWidth: 2, fullHeight: 2, framing: PLAIN };
const area = { x: 0, y: 0, w: 0.5, h: 0.5 };
const total = (values: Uint32Array) => values.reduce((sum, value) => sum + value, 0);

it("counts the visible frame in the waveform and face pixels once in the vectorscope", () => {
  const measured = measurePhotoScopes(pixels, 2, 2, photo, [area, area]);
  expect(total(measured.waveform)).toBe(4);
  expect(total(measured.vectorscope)).toBe(1);
  expect(total(measurePhotoScopes(pixels, 2, 2, photo, []).vectorscope)).toBe(0);
});

it("excludes a cropped-out face and places a mirrored pixel in the other waveform column", () => {
  const cropped = { ...photo, framing: { turn: 1, crop: { cx: 1.5, cy: 1, w: 1, h: 2, angle: 0 } } };
  const mirrored = { ...photo, framing: { turn: 2, crop: null } };
  const withoutFace = measurePhotoScopes(pixels, 2, 2, cropped, [area]);
  expect(total(withoutFace.waveform)).toBe(2);
  expect(total(withoutFace.vectorscope)).toBe(0);
  expect(measurePhotoScopes(pixels, 2, 2, photo, []).waveform).not.toEqual(measurePhotoScopes(pixels, 2, 2, mirrored, []).waveform);
});
