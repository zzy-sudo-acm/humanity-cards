/**
 * Reusable deltaTime-based Canvas 2D Particle & Orbital Physics Engine for UR/EX reveals.
 * Refresh-rate independent (all motion integrated in seconds via dt).
 */

export interface SpotlightDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export interface CelestialBody {
  /** Chaotic initial state */
  cx: number;
  cy: number;
  cvx: number;
  cvy: number;
  /** Target Keplerian ellipse parameters */
  semiMajor: number;
  eccentricity: number;
  tiltAngle: number;
  orbitAngle: number;
  angularSpeed: number;
  /** Current rendered position & zero-allocation fixed ring-buffer trail */
  x: number;
  y: number;
  trailX: Float32Array;
  trailY: Float32Array;
  trailCap: number;
  trailHead: number;
  trailCount: number;
  size: number;
  color: string;
  isPlanet: boolean;
  alpha: number;
}

export interface SpectralRayParticle {
  wavelengthNorm: number; // 0 = deep red (680nm) ... 1 = violet (410nm)
  t: number; // 0..1 progress along refracted path / convergence
  speed: number;
  offset: number;
  size: number;
  color: string;
  alpha: number;
}

export interface SettlingMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  maxAge: number;
  rot: number;
  rotVel: number;
  shape: 'star' | 'leaf';
}

/** Physically smooth continuous visible light spectrum (680nm red -> 410nm violet) */
export function spectrumColor(t: number, alpha = 1): string {
  const clamped = Math.max(0, Math.min(1, t));
  // Curated perceptual continuous visible spectrum stops
  const stops: [number, number, number][] = [
    [228, 56, 48],   // 0.00 deep crimson-red
    [245, 134, 46],  // 0.18 warm orange
    [250, 212, 74],  // 0.34 luminous amber-gold
    [130, 224, 118], // 0.50 emerald-green
    [66, 206, 238],  // 0.68 optical cyan
    [78, 126, 246],  // 0.84 royal sapphire
    [146, 94, 242],  // 1.00 deep violet
  ];
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
}

export function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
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
  const inner = r * 0.2;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class RevealParticleEngine {
  public dust: SpotlightDust[] = [];
  public bodies: CelestialBody[] = [];
  public spectral: SpectralRayParticle[] = [];
  public motes: SettlingMote[] = [];

  public reset(): void {
    this.dust = [];
    this.bodies = [];
    this.spectral = [];
    this.motes = [];
  }

  /** Seed quiet spotlight dust motes for dark observatory room */
  public seedSpotlightDust(w: number, h: number, count = 44): void {
    this.dust = [];
    for (let i = 0; i < count; i++) {
      this.dust.push({
        x: w * (0.28 + Math.random() * 0.44),
        y: h * (0.06 + Math.random() * 0.86),
        vx: (Math.random() - 0.5) * 10,
        vy: -5 - Math.random() * 9,
        size: 0.9 + Math.random() * 1.9,
        alpha: 0.16 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /**
   * Seed celestial bodies that start in DISORDERED motion and smoothly lock into
   * Keplerian elliptical orbits (inner bodies faster than outer: ω ∝ a^(-3/2)).
   */
  public seedChaosToOrbit(w: number, h: number, count = 78): void {
    this.bodies = [];
    const baseRadius = Math.min(w, h) * 0.12;
    const maxRadius = Math.min(w, h) * 0.44;
    const ringCount = 5;

    for (let i = 0; i < count; i++) {
      const isPlanet = i < 7;
      const ringIdx = isPlanet ? i % ringCount : Math.floor(Math.random() * ringCount);
      const ringProgress = (ringIdx + 0.5 + (Math.random() - 0.5) * 0.35) / ringCount;
      const semiMajor = baseRadius + ringProgress * (maxRadius - baseRadius);
      // Kepler's 3rd Law feel: closer orbits sweep noticeably faster!
      const angularSpeed = (1.65 / Math.pow(Math.max(0.28, ringProgress + 0.25), 1.25)) * (isPlanet ? 0.9 : 0.78);
      const startX = w * (0.08 + Math.random() * 0.84);
      const startY = h * (0.1 + Math.random() * 0.8);
      const angle = Math.atan2(startY - h * 0.48, startX - w * 0.5);

      const trailCap = isPlanet ? 14 : 6;
      this.bodies.push({
        cx: startX,
        cy: startY,
        cvx: (Math.random() - 0.5) * 85,
        cvy: (Math.random() - 0.5) * 85,
        semiMajor,
        eccentricity: 0.36 + (ringIdx % 2) * 0.08,
        tiltAngle: -0.32 + (ringIdx % 3 - 1) * 0.14,
        orbitAngle: angle,
        angularSpeed,
        x: startX,
        y: startY,
        trailX: new Float32Array(trailCap),
        trailY: new Float32Array(trailCap),
        trailCap,
        trailHead: 0,
        trailCount: 0,
        size: isPlanet ? 3.2 + (i % 3) * 1.1 : 1.2 + Math.random() * 1.8,
        color: isPlanet
          ? i % 2 === 0
            ? '#ffe7a8'
            : '#a8e8ff'
          : i % 5 === 0
            ? '#c9ecff'
            : '#f5dca0',
        isPlanet,
        alpha: isPlanet ? 0.96 : 0.45 + Math.random() * 0.45,
      });
    }
  }

  /** Seed continuous spectral photon streams for prism refraction & card foil convergence */
  public seedSpectralPhotons(count = 68): void {
    this.spectral = [];
    for (let i = 0; i < count; i++) {
      const wl = i / Math.max(1, count - 1);
      this.spectral.push({
        wavelengthNorm: wl,
        t: Math.random() * 0.85,
        speed: 0.72 + Math.random() * 0.48,
        offset: (Math.random() - 0.5) * 14,
        size: 1.4 + Math.random() * 2.2,
        color: spectrumColor(wl, 0.92),
        alpha: 0.55 + Math.random() * 0.42,
      });
    }
  }

  /** Spawn a poised, museum-grade gold-leaf & prism bloom at climax (restrained count, zero clutter) */
  public spawnClimaxBloom(cx: number, cy: number): void {
    const goldPalette = ['#fff7d6', '#f2cb6e', '#d9a136', '#ffedc2'];
    for (let i = 0; i < 64; i++) {
      const ang = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.14;
      const speed = 120 + Math.random() * 340;
      const isPrism = i % 5 === 0;
      this.motes.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 24,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 25,
        size: isPrism ? 2.4 + Math.random() * 3 : 3.2 + Math.random() * 4.2,
        color: isPrism ? spectrumColor(Math.random(), 0.9) : goldPalette[i % goldPalette.length],
        age: 0,
        maxAge: 1.55 + Math.random() * 1.15,
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 4.5,
        shape: i % 3 === 0 ? 'leaf' : 'star',
      });
    }
  }

  public updateAndDrawDust(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    dt: number,
    time: number,
    globalAlpha: number
  ): void {
    if (globalAlpha <= 0.01) return;
    const cx = w * 0.5;
    ctx.save();
    for (const d of this.dust) {
      d.x += (d.vx + Math.sin(time * 0.8 + d.phase) * 4) * dt;
      d.y += d.vy * dt;
      if (d.y < h * 0.02) {
        d.y = h * 0.92;
        d.x = w * (0.28 + Math.random() * 0.44);
      }
      // Illuminated primarily inside central volumetric spotlight cone
      const coneHalfWidth = 36 + (d.y / Math.max(1, h)) * Math.min(w * 0.22, 180);
      const distFromAxis = Math.abs(d.x - cx);
      const inCone = Math.max(0, 1 - distFromAxis / coneHalfWidth);
      const twinkle = 0.65 + 0.35 * Math.sin(time * 2.2 + d.phase);
      const a = d.alpha * (0.12 + inCone * 0.88) * twinkle * globalAlpha;
      if (a <= 0.01) continue;
      ctx.fillStyle = `rgba(255, 244, 214, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Update & draw chaotic-to-orbital celestial bodies.
   * `orderFactor`: 0 = disordered drift, 1 = locked into Keplerian elliptical orbits
   * `compressFactor`: 0 = full celestial system, 1 = tightened into central light beam/focus
   */
  public updateAndDrawOrbits(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    dt: number,
    orderFactor: number,
    compressFactor: number,
    globalAlpha: number
  ): void {
    if (globalAlpha <= 0.01) return;
    const smoothOrder = orderFactor * orderFactor * (3 - 2 * orderFactor);
    const scaleRadius = 1 - compressFactor * 0.72;

    ctx.save();
    for (const b of this.bodies) {
      // Advance chaotic drift
      b.cx += b.cvx * dt;
      b.cy += b.cvy * dt;
      b.cvx *= Math.exp(-dt * 1.4);
      b.cvy *= Math.exp(-dt * 1.4);

      // Advance Keplerian angular motion
      b.orbitAngle += b.angularSpeed * (0.35 + smoothOrder * 0.95) * dt;
      const rx = b.semiMajor * scaleRadius;
      const ry = rx * (1 - b.eccentricity) * (1 - compressFactor * 0.55);
      const lx = Math.cos(b.orbitAngle) * rx;
      const ly = Math.sin(b.orbitAngle) * ry;
      const cosT = Math.cos(b.tiltAngle);
      const sinT = Math.sin(b.tiltAngle);
      const ox = cx + lx * cosT - ly * sinT;
      const oy = cy + lx * sinT + ly * cosT;

      // Smoothly interpolate chaotic drift -> exact Keplerian orbital path
      b.x = b.cx + (ox - b.cx) * smoothOrder;
      b.y = b.cy + (oy - b.cy) * smoothOrder;

      b.trailX[b.trailHead] = b.x;
      b.trailY[b.trailHead] = b.y;
      b.trailHead = (b.trailHead + 1) % b.trailCap;
      if (b.trailCount < b.trailCap) b.trailCount += 1;

      // Draw graceful orbital motion trail
      if (b.trailCount > 2) {
        const startIdx = (b.trailHead - b.trailCount + b.trailCap) % b.trailCap;
        ctx.beginPath();
        ctx.moveTo(b.trailX[startIdx], b.trailY[startIdx]);
        for (let i = 1; i < b.trailCount; i++) {
          const idx = (startIdx + i) % b.trailCap;
          ctx.lineTo(b.trailX[idx], b.trailY[idx]);
        }
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = b.alpha * (0.14 + smoothOrder * 0.34) * globalAlpha;
        ctx.lineWidth = b.isPlanet ? 1.5 : 0.85;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Draw celestial body
      ctx.globalAlpha = b.alpha * globalAlpha;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
      ctx.fill();

      if (b.isPlanet) {
        ctx.globalAlpha = b.alpha * 0.32 * globalAlpha;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Update & draw continuous spectral light streams leaving prism and curving into the UR card silhouette.
   * `convergeFactor`: 0 = fanning smoothly out of prism, 1 = weaving into card foil frame at center
   */
  public updateAndDrawSpectral(
    ctx: CanvasRenderingContext2D,
    prismExitX: number,
    prismExitY: number,
    cardCenterX: number,
    cardCenterY: number,
    cardHalfW: number,
    cardHalfH: number,
    fanLength: number,
    dt: number,
    convergeFactor: number,
    globalAlpha: number
  ): void {
    if (globalAlpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.spectral) {
      p.t += p.speed * dt;
      if (p.t > 1) p.t -= 1;

      const spreadAngle = -0.34 + p.wavelengthNorm * 0.68;
      // Straight refracted ray coordinates
      const rayDist = p.t * fanLength;
      const sx = prismExitX + Math.cos(spreadAngle) * rayDist;
      const sy = prismExitY + Math.sin(spreadAngle) * rayDist + p.offset * (0.3 + p.t);

      // Card perimeter target point (weaving spectra into UR foil frame!)
      const perimAng = p.wavelengthNorm * Math.PI * 2 + p.t * 1.8;
      const cosA = Math.cos(perimAng);
      const sinA = Math.sin(perimAng);
      const rectScale = 1 / Math.max(Math.abs(cosA) / cardHalfW, Math.abs(sinA) / cardHalfH);
      const tx = cardCenterX + cosA * rectScale * (1 - convergeFactor * 0.14);
      const ty = cardCenterY + sinA * rectScale * (1 - convergeFactor * 0.14);

      const c = convergeFactor * convergeFactor * (3 - 2 * convergeFactor);
      const x = sx + (tx - sx) * c;
      const y = sy + (ty - sy) * c;

      const tailX = x - Math.cos(spreadAngle) * (18 * (1 - c * 0.55));
      const tailY = y - Math.sin(spreadAngle) * (18 * (1 - c * 0.55));

      const edgeFade = Math.sin(p.t * Math.PI);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = p.alpha * edgeFade * globalAlpha * 0.85;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Update & draw settling gold-leaf motes in-place; returns true while motes remain active */
  public updateAndDrawMotes(ctx: CanvasRenderingContext2D, dt: number): boolean {
    if (this.motes.length === 0) return false;
    const drag = Math.exp(-dt * 2.6);
    let write = 0;

    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.age += dt;
      if (m.age >= m.maxAge) continue;
      m.vx *= drag;
      m.vy = m.vy * drag + 42 * dt; // gentle gravity settle
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += m.rotVel * dt;

      const lifeRatio = 1 - m.age / m.maxAge;
      const alpha = Math.pow(lifeRatio, 1.35) * 0.88;

      if (m.shape === 'leaf') {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.rot);
        ctx.scale(1, Math.cos(m.age * 5.2));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color;
        ctx.fillRect(-m.size * 0.55, -m.size * 0.25, m.size * 1.1, m.size * 0.5);
        ctx.restore();
      } else {
        drawFourPointStar(ctx, m.x, m.y, m.size, m.rot, m.color, alpha);
      }
      this.motes[write++] = m;
    }

    this.motes.length = write;
    return write > 0;
  }
}
