type Point = { x: number; y: number };
type Size = { w: number; h: number };

/** The nearest point on the displayed photo perimeter, in coordinates at Fit. */
export function nearestPhotoEdge(pointer: Point, viewport: Size, fit: Size, zoom: Point & { scale: number }): Point | null {
  if (fit.w <= 0 || fit.h <= 0 || Math.abs(pointer.x) > viewport.w / 2 || Math.abs(pointer.y) > viewport.h / 2) return null;
  const halfW = fit.w / 2;
  const halfH = fit.h / 2;
  const x = (pointer.x - zoom.x) / zoom.scale;
  const y = (pointer.y - zoom.y) / zoom.scale;
  const clampedX = Math.max(-halfW, Math.min(halfW, x));
  const clampedY = Math.max(-halfH, Math.min(halfH, y));
  // Fit coordinates are still CSS pixels and zoom scales both axes equally.
  const edges = [
    { x: -halfW, y: clampedY },
    { x: halfW, y: clampedY },
    { x: clampedX, y: -halfH },
    { x: clampedX, y: halfH },
  ];
  const distance = (edge: Point) => (edge.x - x) ** 2 + (edge.y - y) ** 2;
  return edges.reduce((closest, edge) => distance(edge) < distance(closest) ? edge : closest);
}
