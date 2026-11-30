import { expect, it } from "vitest";
import { nearestPhotoEdge } from "./edge-target";
import { shownSize } from "./framing";

const viewport = { w: 800, h: 600 };
const fit = { w: 800, h: 400 };
const centred = { scale: 1, x: 0, y: 0 };

it.each([
  [{ x: -390, y: 30 }, { x: -400, y: 30 }],
  [{ x: 390, y: -20 }, { x: 400, y: -20 }],
  [{ x: 100, y: -180 }, { x: 100, y: -200 }],
  [{ x: -100, y: 280 }, { x: -100, y: 200 }],
])("projects %j onto the closest edge and retains the along-edge position", (pointer, expected) => {
  expect(nearestPhotoEdge(pointer, viewport, fit, centred)).toEqual(expected);
});

it("uses screen distances for portrait and cropped photo dimensions", () => {
  expect(nearestPhotoEdge({ x: 30, y: 80 }, viewport, { w: 200, h: 600 }, centred)).toEqual({ x: 100, y: 80 });
  expect(nearestPhotoEdge({ x: 30, y: 80 }, viewport, fit, centred)).toEqual({ x: 30, y: 200 });
});

it("targets the rendered perimeter of a rotated crop", () => {
  const cropped = shownSize({
    fullWidth: 1600, fullHeight: 900,
    framing: { turn: 6, crop: { cx: 450, cy: 800, w: 360, h: 720, angle: 15 } },
  });
  const scale = Math.min(viewport.w / cropped.w, viewport.h / cropped.h);
  expect(nearestPhotoEdge({ x: -136, y: 95 }, viewport, { w: cropped.w * scale, h: cropped.h * scale }, centred))
    .toEqual({ x: -150, y: 95 });
});

it("accounts for pan and magnification and ignores pointers outside the pane", () => {
  expect(nearestPhotoEdge({ x: 200, y: 240 }, viewport, fit, { scale: 2, x: -300, y: -100 })).toEqual({ x: 250, y: 200 });
  expect(nearestPhotoEdge({ x: 401, y: 0 }, viewport, fit, centred)).toBeNull();
  expect(nearestPhotoEdge({ x: 0, y: 0 }, viewport, { w: 0, h: 0 }, centred)).toBeNull();
});
