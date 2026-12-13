export function quadPoint(
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * ax + 2 * u * t * cx + t * t * bx,
    y: u * u * ay + 2 * u * t * cy + t * t * by,
  };
}

export function getArcControlPoint(ax: number, ay: number, bx: number, by: number, bend: number) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.max(1, Math.hypot(dx, dy));
  return {
    cx: mx + (-dy / len) * bend,
    cy: my + (dx / len) * bend,
  };
}

export function distToQuadCurve(
  px: number,
  py: number,
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
): number {
  let minD = Infinity;
  for (let i = 0; i <= 16; i++) {
    const pt = quadPoint(ax, ay, cx, cy, bx, by, i / 16);
    const d = Math.hypot(px - pt.x, py - pt.y);
    if (d < minD) minD = d;
  }
  return minD;
}
