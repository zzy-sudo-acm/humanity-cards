/**
 * Zero-allocation Canvas 2D particle & geometric primitives shared across UR reveal stages.
 * Each character stage still owns its own bespoke narrative, colors, shapes, and physics.
 */

export interface ConeDustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

/**
 * In-place array compaction for per-frame particle pools.
 * Avoids allocating temporary `alive = []` arrays every animation frame.
 */
export function compactInPlace<T>(items: T[], stepAndKeep: (item: T) => boolean): boolean {
  let write = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (stepAndKeep(item)) {
      items[write++] = item;
    }
  }
  items.length = write;
  return write > 0;
}

export function seedConeDust(
  w: number,
  h: number,
  count: number,
  xMinFrac = 0.24,
  xSpanFrac = 0.52
): ConeDustParticle[] {
  const out: ConeDustParticle[] = new Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = {
      x: w * (xMinFrac + Math.random() * xSpanFrac),
      y: h * (0.04 + Math.random() * 0.9),
      vx: (Math.random() - 0.5) * 8,
      vy: -4 - Math.random() * 8,
      size: 0.8 + Math.random() * 1.8,
      alpha: 0.14 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
    };
  }
  return out;
}

export function updateAndDrawConeDust(
  ctx: CanvasRenderingContext2D,
  dust: ConeDustParticle[],
  w: number,
  h: number,
  cx: number,
  dt: number,
  elapsed: number,
  alphaScale: number,
  rgb: string,
  opts?: {
    xMinFrac?: number;
    xSpanFrac?: number;
    coneBaseHalfW?: number;
    coneMaxHalfW?: number;
    coneWidthFrac?: number;
    swayAmp?: number;
  }
): void {
  if (alphaScale <= 0.01 || dust.length === 0) return;
  const xMinFrac = opts?.xMinFrac ?? 0.24;
  const xSpanFrac = opts?.xSpanFrac ?? 0.52;
  const coneBaseHalfW = opts?.coneBaseHalfW ?? 42;
  const coneMaxHalfW = opts?.coneMaxHalfW ?? 210;
  const coneWidthFrac = opts?.coneWidthFrac ?? 0.24;
  const swayAmp = opts?.swayAmp ?? 3.5;
  const coneSpread = Math.min(w * coneWidthFrac, coneMaxHalfW);
  const invH = 1 / Math.max(1, h);

  ctx.save();
  for (let i = 0; i < dust.length; i++) {
    const d = dust[i];
    d.x += (d.vx + Math.sin(elapsed * 0.85 + d.phase) * swayAmp) * dt;
    d.y += d.vy * dt;
    if (d.y < h * 0.02) {
      d.y = h * 0.94;
      d.x = w * (xMinFrac + Math.random() * xSpanFrac);
    }
    const coneHalfW = coneBaseHalfW + d.y * invH * coneSpread;
    const inCone = Math.max(0, 1 - Math.abs(d.x - cx) / coneHalfW);
    const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + d.phase);
    const a = d.alpha * (0.12 + inCone * 0.88) * twinkle * alphaScale;
    if (a <= 0.01) continue;
    ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDiamondMote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  color: string,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, 0);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
