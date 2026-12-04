import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

interface Pt {
  x: number;
  y: number;
}

function fmt(n: number): string {
  return n.toFixed(1);
}

function buildStarPolygonPoints(
  cx: number,
  cy: number,
  points: number,
  rOuter: number,
  rInner: number,
  rotOffset = -Math.PI / 2
): string {
  const coords: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const ang = rotOffset + (i * Math.PI) / points;
    coords.push(`${fmt(cx + Math.cos(ang) * r)},${fmt(cy + Math.sin(ang) * r)}`);
  }
  return coords.join(' ');
}

function buildPolygonPoints(
  cx: number,
  cy: number,
  sides: number,
  radius: number,
  rotOffset = -Math.PI / 2
): string {
  const coords: string[] = [];
  for (let i = 0; i < sides; i++) {
    const ang = rotOffset + (i * Math.PI * 2) / sides;
    coords.push(`${fmt(cx + Math.cos(ang) * radius)},${fmt(cy + Math.sin(ang) * radius)}`);
  }
  return coords.join(' ');
}

function buildRegularChordStarPaths(
  cx: number,
  cy: number,
  n: number,
  step: number,
  radius: number,
  rotOffset = -Math.PI / 2
): string {
  const verts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const ang = rotOffset + (i * Math.PI * 2) / n;
    verts.push({
      x: cx + Math.cos(ang) * radius,
      y: cy + Math.sin(ang) * radius,
    });
  }
  const segs: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = verts[i];
    const b = verts[(i + step) % n];
    segs.push(`M ${fmt(a.x)} ${fmt(a.y)} L ${fmt(b.x)} ${fmt(b.y)}`);
  }
  return segs.join(' ');
}

/**
 * Generates an analytical 8-fold Rub el Hizb corner knot (two overlapping rotated squares + star jewel).
 */
function renderRubElHizbCorner(
  cx: number,
  cy: number,
  radius: number,
  strokeRef: string,
  key: string
): React.ReactNode {
  const halfSide = radius / Math.SQRT2;
  const innerHalf = halfSide * 0.66;
  const starPts = buildStarPolygonPoints(cx, cy, 8, radius * 0.56, radius * 0.25);

  return (
    <g key={key}>
      {/* Axis-aligned outer square */}
      <rect
        x={fmt(cx - halfSide)}
        y={fmt(cy - halfSide)}
        width={fmt(halfSide * 2)}
        height={fmt(halfSide * 2)}
        fill="rgba(14, 38, 86, 0.42)"
        stroke={strokeRef}
        strokeWidth="1.05"
      />
      {/* 45-degree rotated overlapping square (Rub el Hizb) */}
      <rect
        x={fmt(cx - halfSide)}
        y={fmt(cy - halfSide)}
        width={fmt(halfSide * 2)}
        height={fmt(halfSide * 2)}
        transform={`rotate(45 ${fmt(cx)} ${fmt(cy)})`}
        fill="rgba(14, 78, 62, 0.34)"
        stroke={strokeRef}
        strokeWidth="1.05"
      />
      {/* Inner dual-square gold filigree */}
      <rect
        x={fmt(cx - innerHalf)}
        y={fmt(cy - innerHalf)}
        width={fmt(innerHalf * 2)}
        height={fmt(innerHalf * 2)}
        stroke="#ffefc0"
        strokeWidth="0.55"
        strokeOpacity="0.65"
      />
      <rect
        x={fmt(cx - innerHalf)}
        y={fmt(cy - innerHalf)}
        width={fmt(innerHalf * 2)}
        height={fmt(innerHalf * 2)}
        transform={`rotate(45 ${fmt(cx)} ${fmt(cy)})`}
        stroke="#ffefc0"
        strokeWidth="0.55"
        strokeOpacity="0.65"
      />
      {/* Central 8-fold star jewel */}
      <polygon
        points={starPts}
        fill="#f7d882"
        fillOpacity="0.88"
        stroke="#fff6d6"
        strokeWidth="0.45"
      />
      <circle cx={cx} cy={cy} r="1.7" fill="#188f6c" stroke="#fff4cc" strokeWidth="0.55" />
    </g>
  );
}

/**
 * Generates radial 16-fold Shamsa petal & Girih lattice data for the latent foil & back medallion.
 */
function buildShamsaPetals(
  cx: number,
  cy: number,
  n: number,
  rBase: number,
  rMid: number,
  rTip: number,
  rotOffset = -Math.PI / 2
): { d: string; idx: number }[] {
  const halfStep = Math.PI / n;
  const petals: { d: string; idx: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = rotOffset + (i * Math.PI * 2) / n;
    const aL = a - halfStep * 0.62;
    const aR = a + halfStep * 0.62;
    const pBase = { x: cx + Math.cos(a) * rBase, y: cy + Math.sin(a) * rBase };
    const pL = { x: cx + Math.cos(aL) * rMid, y: cy + Math.sin(aL) * rMid };
    const pTip = { x: cx + Math.cos(a) * rTip, y: cy + Math.sin(a) * rTip };
    const pR = { x: cx + Math.cos(aR) * rMid, y: cy + Math.sin(aR) * rMid };
    petals.push({
      idx: i,
      d: `M ${fmt(pBase.x)} ${fmt(pBase.y)} L ${fmt(pL.x)} ${fmt(pL.y)} L ${fmt(pTip.x)} ${fmt(pTip.y)} L ${fmt(pR.x)} ${fmt(pR.y)} Z`,
    });
  }
  return petals;
}

/**
 * Flagship Masterpiece Craft — Prophet Muhammad (UR · 穆罕默德 · 信仰与文明)
 *
 * STRICTLY ANICONIC Museum Illumination Architecture:
 * Honors classical Islamic sacred art (Ottoman Tezhip, Alhambra Girih geometry, and Baghdad's
 * Bayt al-Hikma astronomical craftsmanship) without any human or living-creature depiction.
 *
 * 1. Crushed lapis-lazuli, sanctuary emerald & 24K Ottoman gold chassis (`ur-muhammad-chassis`)
 *    with 6px lapis-and-gold 3D gilded cardstock edge thickness.
 * 2. Zonal optical separation:
 *    - Central Mihrab window (`x=72..272, y=90..324`): unobstructed clarity preserving the
 *      illuminated Shamsa rosette and glowing hanging sanctuary mosque lamp in `muhammad.jpg`.
 *    - Layer 1 Permanent Plate: Four 8-fold Rub el Hizb corner star knots (two overlapping rotated
 *      squares), delicate pointed Mihrab arch gold-leaf inner molding, emerald-and-gold dotted
 *      Tezhip border pearls, lower-left engraved Brass Astrolabe & Crescent Star, and `NOOR · HIJRA 622`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Full recursive 16-fold Girih
 *      Geometric Tessellation lattice, compass-constructed star-rosette geometry, golden astrolabe
 *      meridian arcs, `SHAMSA · 16-FOLD SYMMETRY`, and `AL-JABR · BAYT AL-HIKMA`.
 *    - Back Watermark: Exquisite 16-fold Shamsa sunburst rosette inside an octagonal Rub el Hizb
 *      geometric medallion over warm cream manuscript vellum (`#f7f3e6`).
 */
export const MUHAMMAD_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'muhammad-noor-ur',
  label: '穆罕默德《智慧宫泥金》青金翡翠24K典藏工艺',
  chassisClassName: 'ur-muhammad-chassis',
  chassisShadow:
    '0 28px 60px rgba(6, 16, 44, 0.42), 0 8px 20px rgba(8, 22, 56, 0.28), 0 0 0 1px rgba(212, 162, 56, 0.78), 0 0 36px rgba(25, 69, 130, 0.34)',
  backChassisShadow:
    '0 26px 54px rgba(10, 25, 56, 0.28), 0 8px 18px rgba(10, 25, 56, 0.18), 0 0 0 1px rgba(25, 69, 130, 0.58)',
  optical: {
    diffractionStrength: 0.92,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.88,
    portraitVarnishStrength: 0.4,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#194582',
      highlight: '#ffefc0',
      shadow: '#0a1938',
    },
  },
  frontTheme: {
    badgeBg:
      'linear-gradient(135deg, rgba(10, 25, 56, 0.95) 0%, rgba(25, 69, 130, 0.9) 52%, rgba(16, 94, 74, 0.9) 100%)',
    badgeBorder: 'rgba(248, 214, 122, 0.9)',
    nameplateBorder: 'rgba(238, 198, 96, 0.7)',
  },
  backTheme: {
    paperBackground: '#f7f3e6',
    outerBorderColor: 'rgba(25, 69, 130, 0.44)',
    innerBorderColor: 'rgba(198, 148, 44, 0.56)',
    badgeGradient: 'linear-gradient(135deg, #102d61, #194582 54%, #12614d)',
    badgeBorderColor: '#0a1938',
    accentTextColor: '#194582',
    archiveStamp: 'BAYT AL-HIKMA · TEZHIP ILLUMINATION',
  },
  renderFrontPlate: ({ idSuffix }) => {
    // Tezhip dotted pearl rail coordinates along vertical & horizontal margins
    const verticalPearls = Array.from({ length: 23 }, (_, i) => 56 + i * 18);
    const horizontalPearls = Array.from({ length: 13 }, (_, i) => 64 + i * 18);

    // Precompute recursive 16-fold Girih & satellite 8-fold tessellation geometry for Layer 2 latent foil
    const shamsaCx = 172;
    const shamsaCy = 188;
    const outerGirihPetals = buildShamsaPetals(shamsaCx, shamsaCy, 16, 108, 132, 152);
    const midGirihChords = buildRegularChordStarPaths(shamsaCx, shamsaCy, 16, 5, 136);
    const innerGirihStar = buildStarPolygonPoints(shamsaCx, shamsaCy, 16, 114, 94);

    // Four symmetric satellite 8-fold Girih knots framing the corners of the tessellation lattice
    const satelliteCenters: Pt[] = [
      { x: 54, y: 112 },
      { x: 290, y: 112 },
      { x: 54, y: 248 },
      { x: 290, y: 248 },
    ];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT OTTOMAN TEZHIP GOLD FILIGREE, MIHRAB ARCH & ASTROLABE ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`m-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7d8" stopOpacity="0.96" />
              <stop offset="34%" stopColor="#e8bf59" stopOpacity="0.86" />
              <stop offset="68%" stopColor="#ffefc0" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#a8761c" stopOpacity="0.78" />
            </linearGradient>

            <linearGradient id={`m-mihrab-${idSuffix}`} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#fff9df" stopOpacity="0.95" />
              <stop offset="38%" stopColor="#ebc35e" stopOpacity="0.78" />
              <stop offset="76%" stopColor="#26a67f" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#d4a238" stopOpacity="0.34" />
            </linearGradient>

            <linearGradient id={`m-lapis-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffefc0" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#5896e8" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#25b88c" stopOpacity="0.74" />
            </linearGradient>

            <radialGradient id={`m-astrolabe-disc-${idSuffix}`} cx="42%" cy="38%" r="62%">
              <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.22" />
              <stop offset="52%" stopColor="#194582" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0a1938" stopOpacity="0.56" />
            </radialGradient>
          </defs>

          {/* Outer recessed museum shadow trench + 24K Ottoman gold double molding */}
          <rect
            x="7"
            y="7"
            width="330"
            height="492"
            rx="10"
            stroke="rgba(6, 14, 34, 0.72)"
            strokeWidth="2.6"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#m-gold-${idSuffix})`}
            strokeWidth="1.4"
          />
          <rect
            x="14.5"
            y="14.5"
            width="315"
            height="477"
            rx="6.5"
            stroke="#f5d584"
            strokeWidth="0.65"
            strokeOpacity="0.46"
          />

          {/* Fine Emerald-and-Gold Dotted Tezhip Border Pearls along all four frame channels */}
          <g>
            {verticalPearls.map((y, idx) => {
              const isEmerald = idx % 2 === 1;
              const fill = isEmerald ? '#22ad83' : '#ffebb0';
              const r = idx % 4 === 0 ? 1.35 : 0.95;
              return (
                <React.Fragment key={`vp-${y}`}>
                  <circle cx="11.5" cy={y} r={r} fill={fill} fillOpacity={isEmerald ? 0.85 : 0.88} />
                  <circle cx="332.5" cy={y} r={r} fill={fill} fillOpacity={isEmerald ? 0.85 : 0.88} />
                </React.Fragment>
              );
            })}
            {horizontalPearls.map((x, idx) => {
              const isEmerald = idx % 2 === 0;
              const fill = isEmerald ? '#22ad83' : '#ffebb0';
              const r = idx % 3 === 0 ? 1.25 : 0.9;
              return (
                <React.Fragment key={`hp-${x}`}>
                  <circle cx={x} cy="11.5" r={r} fill={fill} fillOpacity={isEmerald ? 0.84 : 0.88} />
                  <circle cx={x} cy="494.5" r={r} fill={fill} fillOpacity={isEmerald ? 0.84 : 0.88} />
                </React.Fragment>
              );
            })}

            {/* Mid-rail Tezhip lapis-emerald diamond clasps */}
            {[
              { x: 11.5, y: 253 },
              { x: 332.5, y: 253 },
              { x: 172, y: 11.5 },
              { x: 172, y: 494.5 },
            ].map((c, idx) => (
              <g key={`clasp-${idx}`}>
                <polygon
                  points={`${fmt(c.x)},${fmt(c.y - 4.4)} ${fmt(c.x + 4.4)},${fmt(c.y)} ${fmt(c.x)},${fmt(c.y + 4.4)} ${fmt(c.x - 4.4)},${fmt(c.y)}`}
                  fill="#194582"
                  stroke="#ffefc0"
                  strokeWidth="0.8"
                />
                <circle cx={c.x} cy={c.y} r="1.35" fill="#24b589" />
              </g>
            ))}
          </g>

          {/* Intricate 8-Fold Islamic Geometric Corner Star Knots (Rub el Hizb — two overlapping rotated squares) */}
          <g>
            {renderRubElHizbCorner(24, 24, 11.5, `url(#m-gold-${idSuffix})`, 'tl')}
            {renderRubElHizbCorner(320, 24, 11.5, `url(#m-gold-${idSuffix})`, 'tr')}
            {renderRubElHizbCorner(24, 482, 11.5, `url(#m-gold-${idSuffix})`, 'bl')}
            {renderRubElHizbCorner(320, 482, 11.5, `url(#m-gold-${idSuffix})`, 'br')}
          </g>

          {/* Delicate Pointed Mihrab Arch Gold-Leaf Inner Molding framing illuminated Shamsa & sanctuary lamp */}
          <g>
            {/* Outer pointed Mihrab molding (frames portrait arch harmoniously while leaving center crystal-clear) */}
            <path
              d="M 27 346 L 27 174 C 27 116, 86 70, 172 34 C 258 70, 317 116, 317 174 L 317 346"
              stroke={`url(#m-mihrab-${idSuffix})`}
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            {/* Inner twin gilded hairline & lapis-emerald accent */}
            <path
              d="M 32.5 344 L 32.5 176 C 32.5 121, 90 77, 172 41.5 C 254 77, 311.5 121, 311.5 176 L 311.5 344"
              stroke={`url(#m-lapis-gold-${idSuffix})`}
              strokeWidth="0.72"
              strokeOpacity="0.68"
              strokeDasharray="3.5 3"
            />
            {/* Subtle Tezhip finial spire & 8-pointed crown jewel above the Mihrab apex */}
            <path
              d="M 172 22 L 175.5 29 L 172 34 L 168.5 29 Z"
              fill="#ffefc0"
              fillOpacity="0.88"
              stroke="#d9a536"
              strokeWidth="0.6"
            />
            <circle cx="172" cy="19.5" r="1.4" fill="#25b88c" stroke="#fff4cc" strokeWidth="0.45" />

            {/* Delicate Rumi Arabesque Spandrel Filigree tucked symmetrically outside upper arch shoulders */}
            <g stroke="#f5d584" strokeWidth="0.72" strokeOpacity="0.58">
              {/* Left upper spandrel */}
              <path d="M 30 98 C 44 82, 62 72, 82 64" />
              <path d="M 34 114 C 46 98, 56 88, 66 84 C 54 92, 46 104, 42 118" fill="rgba(25, 69, 130, 0.25)" />
              <circle cx="52" cy="86" r="1.6" fill="#22ad83" stroke="#ffefc0" strokeWidth="0.45" />

              {/* Right upper spandrel (mirrored) */}
              <path d="M 314 98 C 300 82, 282 72, 262 64" />
              <path d="M 310 114 C 298 98, 288 88, 278 84 C 290 92, 298 104, 302 118" fill="rgba(25, 69, 130, 0.25)" />
              <circle cx="292" cy="86" r="1.6" fill="#22ad83" stroke="#ffefc0" strokeWidth="0.45" />
            </g>

            {/* Springline architectural capitals (left & right Mihrab imposts) */}
            <g stroke="#ffebb0" strokeWidth="0.8" opacity="0.72">
              <path d="M 22 174 L 35 174" />
              <circle cx="27" cy="174" r="2" fill="#194582" />
              <path d="M 309 174 L 322 174" />
              <circle cx="317" cy="174" r="2" fill="#194582" />
            </g>
          </g>

          {/* ===== LOWER-LEFT ENGRAVED BRASS ASTROLABE & CRESCENT STAR (BAYT AL-HIKMA) ===== */}
          <g transform="translate(22, 272)">
            {/* Astrolabe Suspension Ring (Halqa) & Throne (Kursi) */}
            <circle cx="33" cy="6" r="3.4" stroke={`url(#m-gold-${idSuffix})`} strokeWidth="1.05" />
            <path
              d="M 27.5 13 C 29.5 9.5, 36.5 9.5, 38.5 13 L 36.5 15.5 L 29.5 15.5 Z"
              fill="#d8a944"
              fillOpacity="0.65"
              stroke="#fff0be"
              strokeWidth="0.7"
            />

            {/* Main Brass Mater Rim & Degree Ticks */}
            <circle
              cx="33"
              cy="38"
              r="23"
              fill={`url(#m-astrolabe-disc-${idSuffix})`}
              stroke={`url(#m-gold-${idSuffix})`}
              strokeWidth="1.3"
            />
            <circle
              cx="33"
              cy="38"
              r="19.5"
              stroke="#ffefc0"
              strokeWidth="0.65"
              strokeOpacity="0.72"
            />
            {Array.from({ length: 16 }, (_, i) => {
              const ang = (i * Math.PI * 2) / 16;
              const r0 = i % 2 === 0 ? 19.5 : 20.6;
              const r1 = 22.8;
              return (
                <line
                  key={`atick-${i}`}
                  x1={fmt(33 + Math.cos(ang) * r0)}
                  y1={fmt(38 + Math.sin(ang) * r0)}
                  x2={fmt(33 + Math.cos(ang) * r1)}
                  y2={fmt(38 + Math.sin(ang) * r1)}
                  stroke="#ffe9a6"
                  strokeWidth={i % 4 === 0 ? '0.85' : '0.5'}
                  strokeOpacity="0.82"
                />
              );
            })}

            {/* Stereographic Tympan Almucantar Arcs & Equator Crosshair */}
            <line x1="13.8" y1="38" x2="52.2" y2="38" stroke="#8fc0ff" strokeWidth="0.5" strokeOpacity="0.55" />
            <line x1="33" y1="18.8" x2="33" y2="57.2" stroke="#8fc0ff" strokeWidth="0.5" strokeOpacity="0.55" />
            <path d="M 16.5 31 Q 33 43 49.5 31" stroke="#62d6b0" strokeWidth="0.55" strokeOpacity="0.64" />
            <path d="M 19.5 25 Q 33 35 46.5 25" stroke="#62d6b0" strokeWidth="0.5" strokeOpacity="0.5" />

            {/* Off-Center Ecliptic Rete Ring */}
            <circle
              cx="33"
              cy="33.5"
              r="11.5"
              stroke="#ffefc0"
              strokeWidth="0.95"
              strokeOpacity="0.88"
            />
            {/* Sighting Alidade Rule & Central Pin (Qutb) */}
            <line
              x1="15.5"
              y1="48.5"
              x2="50.5"
              y2="27.5"
              stroke="#fff4cf"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="33" cy="38" r="2.1" fill="#ffefc0" stroke="#0a1938" strokeWidth="0.6" />

            {/* Companion Luminous Crescent Moon & 8-Pointed Celestial Star */}
            <g transform="translate(64, 15)">
              <path
                d="M 8 1.5 A 9.5 9.5 0 1 0 15.2 15.8 A 7.6 7.6 0 1 1 8 1.5 Z"
                fill="#ffefc0"
                fillOpacity="0.9"
                stroke="#fff8df"
                strokeWidth="0.45"
              />
              <polygon
                points={buildStarPolygonPoints(13.5, 6.2, 8, 3.8, 1.4)}
                fill="#fff8dc"
                stroke="#e8bd54"
                strokeWidth="0.3"
              />
            </g>
          </g>

          {/* Primary Archival Inscription engraved cleanly above bottom nameplate */}
          <g>
            <polygon
              points={buildStarPolygonPoints(222, 330.5, 8, 3.6, 1.5)}
              fill="#f5d27a"
              fillOpacity="0.85"
            />
            <text
              x="320"
              y="333.5"
              fill="#ffefc0"
              fillOpacity="0.84"
              fontSize="8.6"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
              letterSpacing="1.3"
            >
              NOOR · HIJRA 622
            </text>
          </g>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Virtually invisible head-on; awakens in luminous 24K Ottoman gold, lapis-azure &
            sanctuary-emerald relief when tilted into grazing light! */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`m-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff9e2" stopOpacity="0.96" />
                <stop offset="32%" stopColor="#f4cb66" stopOpacity="0.94" />
                <stop offset="65%" stopColor="#72c4ff" stopOpacity="0.86" />
                <stop offset="86%" stopColor="#42e0ae" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#ffefc0" stopOpacity="0.95" />
              </linearGradient>

              <radialGradient id={`m-latent-center-fade-${idSuffix}`} cx="50%" cy="46%" r="54%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                <stop offset="36%" stopColor="#ffffff" stopOpacity="0.45" />
                <stop offset="64%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
              </radialGradient>

              <mask id={`m-latent-window-mask-${idSuffix}`}>
                <rect
                  x="0"
                  y="0"
                  width="344"
                  height="506"
                  fill={`url(#m-latent-center-fade-${idSuffix})`}
                />
              </mask>
            </defs>

            {/* Full Recursive 16-Fold Girih Geometric Tessellation & Compass-Constructed Star Rosette */}
            <g
              mask={`url(#m-latent-window-mask-${idSuffix})`}
              stroke={`url(#m-latent-gold-${idSuffix})`}
              opacity="0.92"
            >
              {/* Concentric compass-constructed geometric rings */}
              <circle cx={shamsaCx} cy={shamsaCy} r="154" strokeWidth="0.95" strokeDasharray="3 4" />
              <circle cx={shamsaCx} cy={shamsaCy} r="136" strokeWidth="0.75" opacity="0.82" />
              <circle cx={shamsaCx} cy={shamsaCy} r="114" strokeWidth="0.85" />
              <circle cx={shamsaCx} cy={shamsaCy} r="94" strokeWidth="0.55" strokeDasharray="2 3" opacity="0.65" />

              {/* 16-Fold Interlaced Girih Strapwork Star Chords {16/5} */}
              <path d={midGirihChords} strokeWidth="0.72" opacity="0.78" />
              <polygon points={innerGirihStar} strokeWidth="1.05" opacity="0.9" />

              {/* 16 Radiating Girih Kite / Shamsa Rosette Petals */}
              {outerGirihPetals.map((petal) => (
                <path
                  key={`gpetal-${petal.idx}`}
                  d={petal.d}
                  strokeWidth="0.85"
                  fill={
                    petal.idx % 2 === 0
                      ? 'rgba(255, 232, 160, 0.08)'
                      : 'rgba(62, 198, 162, 0.08)'
                  }
                />
              ))}

              {/* Four Satellite 8-Fold Rub el Hizb Girih Lattice Tiles linked into outer tessellation */}
              {satelliteCenters.map((sc, idx) => (
                <g key={`sat-${idx}`}>
                  <circle cx={sc.x} cy={sc.y} r="28" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.7" />
                  <polygon
                    points={buildStarPolygonPoints(sc.x, sc.y, 8, 25, 11.5)}
                    strokeWidth="0.95"
                    fill="rgba(255, 238, 184, 0.07)"
                  />
                  <polygon
                    points={buildPolygonPoints(sc.x, sc.y, 8, 17, Math.PI / 8)}
                    strokeWidth="0.65"
                    opacity="0.78"
                  />
                  {/* Girih bridge struts linking satellite knot to central Shamsa ring */}
                  <line
                    x1={fmt(sc.x)}
                    y1={fmt(sc.y)}
                    x2={fmt(shamsaCx + (sc.x < shamsaCx ? -86 : 86))}
                    y2={fmt(shamsaCy + (sc.y < shamsaCy ? -56 : 56))}
                    strokeWidth="0.6"
                    strokeDasharray="2.5 2.5"
                    opacity="0.65"
                  />
                </g>
              ))}

              {/* Golden Astrolabe Celestial Meridian & Declination Arcs across outer margins */}
              <path d="M 16 142 A 196 196 0 0 1 328 142" strokeWidth="0.7" opacity="0.7" />
              <path d="M 16 238 A 196 196 0 0 0 328 238" strokeWidth="0.7" opacity="0.7" />
              <path d="M 52 54 A 210 210 0 0 0 52 332" strokeWidth="0.65" strokeDasharray="3 4" opacity="0.66" />
              <path d="M 292 54 A 210 210 0 0 1 292 332" strokeWidth="0.65" strokeDasharray="3 4" opacity="0.66" />
            </g>

            {/* Left-Margin Bayt al-Hikma Golden Age Inscriptions (flanking below Shamsa, clear of lamp) */}
            <g
              fill={`url(#m-latent-gold-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              opacity="0.9"
            >
              <text x="22" y="218" fontSize="6.1" letterSpacing="0.7">
                AL-JABR · BAYT AL-HIKMA
              </text>
              <text
                x="22"
                y="231"
                fontSize="7.8"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.55"
              >
                Baghdad · Cordoba · Medina
              </text>
              <text x="22" y="244" fontSize="5.9" opacity="0.82" letterSpacing="0.65">
                TEZHIP · 24K LAPIS
              </text>
            </g>

            {/* Right-Margin Sacred Geometry Inscriptions (flanking below Shamsa, clear of lamp) */}
            <g
              fill={`url(#m-latent-gold-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
              opacity="0.9"
            >
              <text x="322" y="218" fontSize="6.0" letterSpacing="0.65">
                SHAMSA · 16-FOLD SYMMETRY
              </text>
              <text
                x="322"
                y="231"
                fontSize="7.8"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.55"
              >
                Girih Compass Tessellation
              </text>
              <text x="322" y="244" fontSize="5.9" opacity="0.82" letterSpacing="0.65">
                AL-ASTURLAB · HIJRA 622
              </text>
            </g>

            {/* Latent Luminous Mihrab Arch Specular Accent */}
            <path
              d="M 27 346 L 27 174 C 27 116, 86 70, 172 34 C 258 70, 317 116, 317 174 L 317 346"
              stroke={`url(#m-latent-gold-${idSuffix})`}
              strokeWidth="1.9"
              opacity="0.85"
            />
          </svg>
        </div>
      </>
    );
  },
  renderBackWatermark: ({ idSuffix }) => {
    const cx = 172;
    const cy = 244;
    const rubRadius = 112;
    const rubHalf = rubRadius / Math.SQRT2;
    const shamsaOuterStar = buildStarPolygonPoints(cx, cy, 16, 88, 60);
    const shamsaInnerStar = buildStarPolygonPoints(cx, cy, 16, 52, 30);
    const shamsaChords = buildRegularChordStarPaths(cx, cy, 16, 6, 88);
    const backPetals = buildShamsaPetals(cx, cy, 16, 58, 76, 98);
    const octagonPts = buildPolygonPoints(cx, cy, 8, 108, Math.PI / 8);

    return (
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`m-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#194582" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#c4922c" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#146b54" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Exquisite 16-Fold Shamsa Sunburst Rosette inside an Octagonal Rub el Hizb Medallion */}
        <g stroke={`url(#m-back-seal-${idSuffix})`} strokeWidth="0.9">
          {/* Outer dashed celestial compass ring & octagonal medallion frame */}
          <circle cx={cx} cy={cy} r="122" strokeDasharray="3.5 5" />
          <polygon points={octagonPts} strokeWidth="0.95" />

          {/* Octagonal Rub el Hizb (two concentric overlapping rotated squares) */}
          <rect
            x={fmt(cx - rubHalf)}
            y={fmt(cy - rubHalf)}
            width={fmt(rubHalf * 2)}
            height={fmt(rubHalf * 2)}
            strokeWidth="1.05"
          />
          <rect
            x={fmt(cx - rubHalf)}
            y={fmt(cy - rubHalf)}
            width={fmt(rubHalf * 2)}
            height={fmt(rubHalf * 2)}
            transform={`rotate(45 ${cx} ${cy})`}
            strokeWidth="1.05"
          />

          {/* 16-Fold Shamsa Sunburst Rosette Petals & Interlaced Chords */}
          {backPetals.map((petal) => (
            <path key={`bp-${petal.idx}`} d={petal.d} strokeWidth="0.72" />
          ))}
          <path d={shamsaChords} strokeWidth="0.65" opacity="0.82" />
          <polygon points={shamsaOuterStar} strokeWidth="0.95" />
          <polygon points={shamsaInnerStar} strokeWidth="0.8" />

          {/* Central 8-Fold Sunburst Core */}
          <polygon points={buildStarPolygonPoints(cx, cy, 8, 24, 10)} strokeWidth="0.85" />
          <circle cx={cx} cy={cy} r="6.5" strokeWidth="0.85" />
        </g>
      </svg>
    );
  },
};
