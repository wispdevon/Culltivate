import { uprightToShown } from "./framing";
import type { AiFace, Photo } from "./types";

type FramedPhoto = Pick<Photo, "fullWidth" | "fullHeight" | "framing">;
export type ZoomRegion = Pick<AiFace, "x" | "y" | "w" | "h">;
type Point = { x: number; y: number };

/** Generic subjects retain the vertical offset that leaves room below them. */
export function pointZoomTarget(point: Point, scale: number, subjectFrameHeight = 0) {
  return { scale, x: -point.x * scale, y: -point.y * scale - subjectFrameHeight * 0.22 };
}

const inFrame = ({ x, y }: Point) => x >= 0 && x <= 1 && y >= 0 && y <= 1;

/** Clip the transformed polygon to the visible photo before picking an aim within it. */
function visibleCentre(corners: Point[] | null): Point | null {
  if (!corners) return null;
  let points = corners;
  for (const axis of ["x", "y"] as const) {
    for (const boundary of [0, 1]) {
      const inside = (p: Point) => boundary === 0 ? p[axis] >= 0 : p[axis] <= 1;
      const input = points;
      points = [];
      input.forEach((to, i) => {
        const from = input[(i + input.length - 1) % input.length];
        if (inside(to) !== inside(from)) {
          const t = (boundary - from[axis]) / (to[axis] - from[axis]);
          points.push({ x: from.x + t * (to.x - from.x), y: from.y + t * (to.y - from.y), [axis]: boundary });
        }
        if (inside(to)) points.push(to);
      });
    }
  }
  if (!points.length) return null;
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

export function regionZoomPoint(region: ZoomRegion, photo: FramedPhoto, kind: "face" | "subject"): Point | null {
  const upper = { ...region, h: region.h / 2 };
  const aim = kind === "face" ? upper : region;
  const centre = uprightToShown(photo, { x: aim.x + aim.w / 2, y: aim.y + aim.h / 2 });
  if (kind === "subject") {
    // As before, a subject clicked in the panel can lie outside the crop.
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    return Number.isFinite(centre.x) && Number.isFinite(centre.y) ? { x: clamp(centre.x), y: clamp(centre.y) } : null;
  }
  const eyes = faceOutline(upper, photo);
  if (eyes && inFrame(centre)) return centre;
  return visibleCentre(eyes) ?? visibleCentre(faceOutline(region, photo));
}

/** Preserve all four corners through crop rotation and mirroring. */
export function faceOutline(face: ZoomRegion, photo: FramedPhoto) {
  if (photo.fullWidth <= 0 || photo.fullHeight <= 0 || ![face.x, face.y, face.w, face.h].every(Number.isFinite) || face.w <= 0 || face.h <= 0) return null;
  const corners = [
    { x: face.x, y: face.y }, { x: face.x + face.w, y: face.y },
    { x: face.x + face.w, y: face.y + face.h }, { x: face.x, y: face.y + face.h },
  ].map((at) => uprightToShown(photo, at));
  if (corners.some((at) => !Number.isFinite(at.x) || !Number.isFinite(at.y))) return null;
  if (Math.max(...corners.map((p) => p.x)) <= 0 || Math.min(...corners.map((p) => p.x)) >= 1 || Math.max(...corners.map((p) => p.y)) <= 0 || Math.min(...corners.map((p) => p.y)) >= 1) return null;
  return corners;
}

/** The existing per-face numeric score is sharpness, not the whole-photo AI mark. */
export function highestScoringFace(faces: readonly AiFace[], photo: FramedPhoto): AiFace | null {
  if (photo.fullWidth <= 0 || photo.fullHeight <= 0) return null;
  const visible = faces.filter((face) => {
    if (![face.x, face.y, face.w, face.h, face.sharpness].every((v) => typeof v === "number" && Number.isFinite(v)) || face.w <= 0 || face.h <= 0) return false;
    return regionZoomPoint(face, photo, "face") !== null;
  });
  const subjects = visible.filter((face) => face.subject);
  return (subjects.length ? subjects : visible).reduce<AiFace | null>((best, face) => !best || face.sharpness! > best.sharpness! ? face : best, null);
}

/** First visible main subject, including faces without a sharpness score. */
export function firstVisibleFace(faces: readonly AiFace[], photo: FramedPhoto): AiFace | null {
  const visible = faces.filter(face => regionZoomPoint(face, photo, "face") !== null);
  return visible.find(face => face.subject) ?? visible[0] ?? null;
}
