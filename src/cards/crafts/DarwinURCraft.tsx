import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Generate a mathematically accurate logarithmic Fibonacci Ammonite fossil shell path
 * and curved internal chamber septa for Victorian copperplate engraving.
 */
function buildAmmoniteEngraving(
  cx: number,
  cy: number,
  maxRadius: number
): { spiralPath: string; septaPaths: string[] } {
  const b = 0.215; // Golden-ratio logarithmic growth constant (~e^(b*2π) ≈ 3.86 per full whorl)
  const totalTurns = 2.65;
  const maxTheta = totalTurns * Math.PI * 2;
  const a = maxRadius / Math.exp(b * maxTheta);
  const steps = 128;

  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * maxTheta;
    const r = a * Math.exp(b * theta);
    const x = cx + Math.cos(theta - Math.PI * 0.65) * r;
    const y = cy + Math.sin(theta - Math.PI * 0.65) * r;
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  // Curved chamber septa radiating between consecutive whorls
  const septaPaths: string[] = [];
  const septaStart = Math.PI * 1.45;
  const septaCount = 24;
  for (let i = 0; i < septaCount; i++) {
    const theta = septaStart + ((maxTheta - septaStart) * i) / (septaCount - 1);
    const rOuter = a * Math.exp(b * theta);
    const rInner = a * Math.exp(b * Math.max(0, theta - Math.PI * 2));
    const ang = theta - Math.PI * 0.65;
    const x1 = cx + Math.cos(ang) * rInner;
    const y1 = cy + Math.sin(ang) * rInner;
    const x2 = cx + Math.cos(ang) * rOuter;
    const y2 = cy + Math.sin(ang) * rOuter;
    // Slight sinusoidal curvature mimicking natural ammonite sutures
    const rMid = (rInner + rOuter) * 0.54;
    const midAng = ang + 0.14;
    const xm = cx + Math.cos(midAng) * rMid;
    const ym = cy + Math.sin(midAng) * rMid;
    septaPaths.push(
      `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${xm.toFixed(2)} ${ym.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`
    );
  }

  return { spiralPath: pts.join(' '), septaPaths };
}

const AMMONITE_ENGRAVING = buildAmmoniteEngraving(48, 309, 23.5);

/**
 * Four historically distinct Galápagos finch head & beak profile silhouettes
 * (Voyage of the Beagle, 1845: Large Ground, Medium Ground, Small Tree, Warbler Finch)
 * arranged in a soft botanical arch along the lower front plate.
 */
const GALAPAGOS_FINCH_PROFILES: Array<{
  id: string;
  x: number;
  y: number;
  rot: number;
  headPath: string;
  beakPath: string;
  eyeX: number;
  eyeY: number;
  roman: string;
}> = [
  {
    // I. Geospiza magnirostris — Massive deep nut-crushing beak
    id: 'magnirostris',
    x: 108,
    y: 318,
    rot: -7,
    headPath: 'M -10 6 C -11 -1 -7 -7 0 -7 C 4 -7 7 -5 9 -2 L 8 5 C 3 7 -4 8 -10 6 Z',
    beakPath: 'M 7 -4.2 C 13.5 -3.6 18.2 -0.2 19.8 2.4 C 15.8 4.8 11.4 5.4 7.5 4.4 Z',
    eyeX: 2.2,
    eyeY: -2.0,
    roman: 'I',
  },
  {
    // II. Geospiza fortis — Medium conical seed-cracking beak
    id: 'fortis',
    x: 155,
    y: 309,
    rot: -2.5,
    headPath: 'M -9.5 6 C -10.5 -1 -6.5 -6.5 0 -6.5 C 4 -6.5 7 -4.5 8.6 -1.8 L 7.6 4.8 C 2.5 6.8 -4 7.4 -9.5 6 Z',
    beakPath: 'M 7.2 -2.8 C 12.6 -2.2 16.4 0.3 18.2 2.2 C 14.5 3.8 10.6 4.1 7.2 3.2 Z',
    eyeX: 2.2,
    eyeY: -1.8,
    roman: 'II',
  },
  {
    // III. Camarhynchus parvulus — Compact curved insect-grasping beak
    id: 'parvulus',
    x: 202,
    y: 308,
    rot: 2.5,
    headPath: 'M -9.2 5.8 C -10 -1 -6.2 -6.2 0 -6.2 C 3.8 -6.2 6.8 -4.4 8.2 -1.8 L 7.4 4.5 C 2.4 6.5 -3.8 7 -9.2 5.8 Z',
    beakPath: 'M 7.2 -2.2 C 11.6 -2.6 15.2 -0.6 16.4 2.1 C 13.6 2.3 10.4 2.6 7.2 2.2 Z',
    eyeX: 2.1,
    eyeY: -1.7,
    roman: 'III',
  },
  {
    // IV. Certhidea olivacea — Slender needle-like warbler probing beak
    id: 'olivacea',
    x: 249,
    y: 315,
    rot: 7,
    headPath: 'M -9 5.5 C -9.6 -0.8 -6 -5.8 0 -5.8 C 3.6 -5.8 6.4 -4.2 7.8 -1.8 L 7.2 4.2 C 2.2 6 -3.6 6.6 -9 5.5 Z',
    beakPath: 'M 7.2 -1.4 C 12.8 -1.3 17.6 -0.4 20.6 0.8 C 17.2 1.8 12.2 2.0 7.2 1.6 Z',
    eyeX: 2.0,
    eyeY: -1.5,
    roman: 'IV',
  },
];

/**
 * Reusable Victorian copperplate fern frond corner sprig (top-left orientation,
 * mirrored cleanly into all four card corners).
 */
const CornerFernFlourish: React.FC<{ transform?: string }> = ({ transform }) => (
  <g transform={transform}>
    {/* Stepped naturalist brass corner bracket & fine pin rivet */}
    <path d="M 10 42 L 10 10 L 42 10" stroke="#ede0a8" strokeWidth="1.25" opacity="0.92" />
    <path d="M 15 32 L 15 15 L 32 15" stroke="#b9d6ad" strokeWidth="0.7" opacity="0.58" />
    <circle cx="19" cy="19" r="1.35" fill="#f7ecc0" stroke="none" />

    {/* Delicate Victorian copperplate fiddlehead fern frond curving softly along corner */}
    <g stroke="#e6d698" strokeLinecap="round" opacity="0.82">
      {/* Main arching fern rachis */}
      <path d="M 19 46 C 18 33 23 23 35 19 C 40 17.4 45 17.2 48.5 18.8" strokeWidth="0.85" />
      {/* Tiny spiral fiddlehead scroll at tip */}
      <path
        d="M 48.5 18.8 C 50.8 19.8 50.6 22.4 48.4 22.6 C 46.8 22.7 46.2 21.4 47.2 20.5"
        strokeWidth="0.7"
      />
      {/* Paired pinnae leaflets along inner & outer rachis */}
      <path d="M 19.5 40 Q 25 38 26.5 34.5" strokeWidth="0.65" />
      <path d="M 19.5 40 Q 15.8 36 16.4 32.5" strokeWidth="0.6" />
      <path d="M 21.6 33 Q 27.6 31.8 30 28.4" strokeWidth="0.65" />
      <path d="M 21.6 33 Q 18.4 28.2 20.2 25" strokeWidth="0.6" />
      <path d="M 26.2 26.2 Q 32.2 26.4 35.4 23.6" strokeWidth="0.65" />
      <path d="M 26.2 26.2 Q 25.4 21 28.6 18.6" strokeWidth="0.6" />
      <path d="M 33.4 21.0 Q 38.6 22.6 42.2 20.6" strokeWidth="0.6" />
      <path d="M 33.4 21.0 Q 35.2 16.8 39.2 16.0" strokeWidth="0.58" />
    </g>
  </g>
);

/**
 * Flagship Masterpiece Craft — Charles Robert Darwin (UR · 查尔斯·达尔文 · 生命的演化)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Sculpted Victorian verdigris-bronze & antique botanical brass chassis (`ur-darwin-chassis`)
 *    with 6px extruded verdigris-gilded 3D cardstock side walls.
 * 2. Zonal optical separation:
 *    - Portrait zone: clean oil-varnish sheen preserving Darwin's monochrome brow & beard.
 *    - Permanent front copperplate engravings: Victorian fern corner flourishes, maritime
 *      nautical latitude rails, Fibonacci logarithmic Ammonite fossil (lower-left), four
 *      Galápagos finch beak profiles arching gracefully above the nameplate, and
 *      `I THINK · TREE OF LIFE`.
 *    - Angle-gated LATENT FOIL (`ur-latent-foil-layer`): Faithful artistic recreation of
 *      Darwin's 1837 Notebook B `"I think"` phylogenetic Tree of Life (`1, A, B, C, D`),
 *      HMS Beagle Admiralty compass rose, `ON THE ORIGIN OF SPECIES · MDCCCLIX`, and
 *      botanical leaf venation — hidden head-on, awakening in liquid brass & emerald gleam
 *      when tilted into grazing museum light.
 */
export const DARWIN_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'darwin-origin-ur',
  label: '达尔文《物种起源》博物铜绿蚀刻典藏工艺',
  chassisClassName: 'ur-darwin-chassis',
  chassisShadow:
    '0 28px 60px rgba(14, 30, 22, 0.36), 0 8px 20px rgba(14, 30, 22, 0.24), 0 0 0 1px rgba(68, 114, 88, 0.72), 0 0 32px rgba(204, 186, 108, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(22, 34, 24, 0.26), 0 8px 18px rgba(22, 34, 24, 0.16), 0 0 0 1px rgba(68, 114, 88, 0.62)',
  optical: {
    diffractionStrength: 0.88,
    specularStrength: 0.94,
    metalRimStrength: 0.98,
    diamondSparkleStrength: 0.82,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#3d6954',
      highlight: '#ede0a8',
      shadow: '#172b22',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(14, 34, 26, 0.92), rgba(44, 78, 58, 0.88))',
    badgeBorder: 'rgba(228, 210, 142, 0.86)',
    nameplateBorder: 'rgba(214, 192, 118, 0.56)',
  },
  backTheme: {
    paperBackground: '#f4f2e6',
    outerBorderColor: 'rgba(42, 64, 48, 0.34)',
    innerBorderColor: 'rgba(148, 134, 68, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #2d5944, #6c8e64)',
    badgeBorderColor: '#1f4232',
    accentTextColor: '#486643',
    archiveStamp: 'DOWN HOUSE · HMS BEAGLE 1831',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT VICTORIAN COPPERPLATE NATURALIST ENGRAVINGS ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`d-brass-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8efc8" stopOpacity="0.92" />
            <stop offset="38%" stopColor="#c8b366" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#94bfa0" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#6c8c69" stopOpacity="0.66" />
          </linearGradient>

          <radialGradient id={`d-ammonite-nacre-${idSuffix}`} cx="42%" cy="38%" r="64%">
            <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.46" />
            <stop offset="48%" stopColor="#c9b468" stopOpacity="0.24" />
            <stop offset="82%" stopColor="#4f8065" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#172b22" stopOpacity="0.04" />
          </radialGradient>

          <linearGradient id={`d-arch-${idSuffix}`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#8db898" stopOpacity="0.12" />
            <stop offset="28%" stopColor="#ede0a8" stopOpacity="0.62" />
            <stop offset="72%" stopColor="#ede0a8" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#8db898" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {/* Outer milled verdigris-brass inlay frame + debossed shadow trench */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(10, 22, 16, 0.62)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#d-brass-${idSuffix})`}
          strokeWidth="1.35"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#dcd098"
          strokeWidth="0.65"
          strokeOpacity="0.34"
        />

        {/* Four Victorian copperplate naturalist corner flourishes with fern fronds */}
        <CornerFernFlourish />
        <CornerFernFlourish transform="translate(344, 0) scale(-1, 1)" />
        <CornerFernFlourish transform="translate(0, 506) scale(1, -1)" />
        <CornerFernFlourish transform="translate(344, 506) scale(-1, -1)" />

        {/* Subtle maritime nautical latitude ticks along left & right rails (HMS Beagle log) */}
        <g stroke="#e2d397" strokeOpacity="0.38" strokeWidth="0.72">
          {[118, 130, 142, 154, 166, 178, 190, 202, 214, 226, 238, 250, 262, 274, 286].map(
            (y, idx) => {
              const isEquator = y === 202;
              const isMajor = idx % 3 === 0 || isEquator;
              const len = isEquator ? 9 : isMajor ? 6.5 : 3.2;
              return (
                <React.Fragment key={y}>
                  <line x1="13.5" y1={y} x2={13.5 + len} y2={y} strokeWidth={isEquator ? 1.05 : 0.72} />
                  <line x1="330.5" y1={y} x2={330.5 - len} y2={y} strokeWidth={isEquator ? 1.05 : 0.72} />
                </React.Fragment>
              );
            }
          )}
          {/* Equatorial Galápagos latitude pin ticks on outer rail margin */}
          <text
            x="25"
            y="204.5"
            fill="#e6d69b"
            fillOpacity="0.46"
            stroke="none"
            fontSize="5.8"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="0.4"
          >
            0°S
          </text>
          <text
            x="319"
            y="204.5"
            fill="#e6d69b"
            fillOpacity="0.46"
            stroke="none"
            fontSize="5.8"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="0.4"
          >
            90°W
          </text>
        </g>

        {/* Restrained outer perimeter herbarium halo arcs (strictly clear of Darwin's face & beard!) */}
        <path
          d="M 28 242 A 148 148 0 0 1 68 88"
          stroke="#d9ca8a"
          strokeWidth="0.65"
          strokeDasharray="2.5 5.5"
          opacity="0.36"
        />
        <path
          d="M 276 88 A 148 148 0 0 1 316 242"
          stroke="#9cc7a6"
          strokeWidth="0.65"
          strokeDasharray="2.5 5.5"
          opacity="0.36"
        />

        {/* ===== ENGRAVED AMMONITE FIBONACCI SPIRAL FOSSIL (LOWER-LEFT) ===== */}
        <g aria-hidden="true">
          {/* Subtle nacreous mineral backing circle */}
          <circle cx="48" cy="309" r="24.5" fill={`url(#d-ammonite-nacre-${idSuffix})`} />
          <circle
            cx="48"
            cy="309"
            r="26.5"
            stroke="#c9bc82"
            strokeWidth="0.55"
            strokeDasharray="2 4"
            opacity="0.42"
          />

          {/* Curved internal chamber septa */}
          <g stroke="#e6d496" strokeWidth="0.6" strokeOpacity="0.58">
            {AMMONITE_ENGRAVING.septaPaths.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </g>

          {/* Primary Fibonacci logarithmic spiral shell ridge */}
          <path
            d={AMMONITE_ENGRAVING.spiralPath}
            stroke="#f5e7b2"
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.92"
          />
          {/* Protoconch fossil nucleus pearl */}
          <circle cx="48" cy="309" r="1.7" fill="#fff6d4" opacity="0.9" />
        </g>

        {/* ===== FOUR ENGRAVED GALÁPAGOS FINCH BEAK SILHOUETTES (LOWER ARCH) ===== */}
        <g aria-hidden="true">
          {/* Soft botanical copperplate arch carrying the 4 adaptive radiation specimens */}
          <path
            d="M 88 327 Q 178 299 282 325"
            stroke={`url(#d-arch-${idSuffix})`}
            strokeWidth="0.8"
          />
          <path
            d="M 94 331 Q 178 305 276 329"
            stroke="#98c4a4"
            strokeWidth="0.45"
            strokeDasharray="2 4"
            opacity="0.45"
          />

          {GALAPAGOS_FINCH_PROFILES.map((finch) => (
            <g
              key={finch.id}
              transform={`translate(${finch.x}, ${finch.y}) rotate(${finch.rot})`}
            >
              {/* Soft specimen halo behind silhouette */}
              <circle cx="4" cy="0" r="12.5" fill="rgba(16, 36, 26, 0.36)" />
              {/* Finch head contour */}
              <path
                d={finch.headPath}
                fill="rgba(236, 222, 162, 0.22)"
                stroke="#f0e1a6"
                strokeWidth="0.95"
                strokeLinejoin="round"
              />
              {/* Adaptive radiation beak profile (highlighted in bright antique brass) */}
              <path
                d={finch.beakPath}
                fill="rgba(248, 234, 178, 0.56)"
                stroke="#fff2be"
                strokeWidth="0.95"
                strokeLinejoin="round"
              />
              {/* Crisp natural-history copperplate eye pinpoint */}
              <circle cx={finch.eyeX} cy={finch.eyeY} r="0.95" fill="#fff8dc" />
              {/* Specimen index plate numeral */}
              <text
                x="2"
                y="14.5"
                fill="#dfd096"
                fillOpacity="0.62"
                fontSize="5.4"
                fontFamily="Cormorant Garamond, Georgia, serif"
                textAnchor="middle"
                letterSpacing="0.6"
              >
                {finch.roman}
              </text>
            </g>
          ))}
        </g>

        {/* Primary Naturalist Inscription engraved cleanly above nameplate */}
        <text
          x="322"
          y="341"
          fill="#f2e4ad"
          fillOpacity="0.78"
          fontSize="8.3"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="1.15"
        >
          I THINK · TREE OF LIFE
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens smoothly in liquid botanical-gold & verdigris sheen when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`d-latent-foil-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff9dc" stopOpacity="0.96" />
              <stop offset="36%" stopColor="#e8d284" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#94e6ba" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#f5e6aa" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* ===== DARWIN'S 1837 NOTEBOOK B "I THINK" TREE OF LIFE DIAGRAM (UPPER-RIGHT MARGIN) ===== */}
          <g
            transform="translate(226, 80)"
            stroke={`url(#d-latent-foil-${idSuffix})`}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.94"
          >
            {/* Handwritten-style "I think" header */}
            <text
              x="32"
              y="12"
              fill="#fff6d2"
              stroke="none"
              fontSize="11.5"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              letterSpacing="0.5"
            >
              I think
            </text>

            {/* Branching clade radiation vector guides (subtle dashed phylogenetic arcs) */}
            <path
              d="M 42 114 L 12 36 M 42 114 L 46 26 M 42 114 L 84 44 M 42 114 L 88 94"
              strokeWidth="0.45"
              strokeDasharray="2 3"
              opacity="0.42"
            />

            {/* Root stem from Node 1 */}
            <path d="M 42 116 L 42 92" strokeWidth="1.25" />
            <circle cx="42" cy="116" r="2.2" fill="#fff6d0" stroke="none" />
            <text
              x="42"
              y="128"
              fill="#fff3c4"
              stroke="none"
              fontSize="8.5"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="600"
              textAnchor="middle"
            >
              1
            </text>

            {/* Clade A (left-upper branching cluster with extant species crossbars) */}
            <path d="M 42 92 L 24 72 L 12 52" strokeWidth="1.05" />
            <path d="M 24 72 L 26 50 L 18 36" strokeWidth="0.95" />
            <path d="M 26 50 L 33 38" strokeWidth="0.85" />
            <path d="M 12 52 L 5 41" strokeWidth="0.85" />
            {/* Extinct uncrossed dead-end twig */}
            <path d="M 24 72 L 10 68" strokeWidth="0.7" opacity="0.62" />
            {/* Darwin's signature terminal crossbar ticks marking extant living species */}
            <line x1="2.5" y1="42.5" x2="7.5" y2="39.5" strokeWidth="1.15" />
            <line x1="15.5" y1="37.5" x2="20.5" y2="34.5" strokeWidth="1.15" />
            <line x1="30.5" y1="37.5" x2="35.5" y2="38.5" strokeWidth="1.15" />
            <text
              x="6"
              y="32"
              fill="#a8f0c8"
              stroke="none"
              fontSize="9"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="700"
            >
              A
            </text>

            {/* Clade B (central-upper crown clade) */}
            <path d="M 42 92 L 46 66 L 44 38" strokeWidth="1.05" />
            <path d="M 46 66 L 56 44 L 54 30" strokeWidth="0.9" />
            <path d="M 56 44 L 64 34" strokeWidth="0.85" />
            {/* Extinct intermediate side twig */}
            <path d="M 46 66 L 37 56" strokeWidth="0.68" opacity="0.58" />
            <line x1="41.5" y1="38" x2="46.5" y2="38" strokeWidth="1.15" />
            <line x1="51.5" y1="30" x2="56.5" y2="30" strokeWidth="1.15" />
            <line x1="61.8" y1="32.5" x2="66.2" y2="35.5" strokeWidth="1.15" />
            <text
              x="53"
              y="22"
              fill="#fff4c4"
              stroke="none"
              fontSize="9"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="700"
            >
              B
            </text>

            {/* Clades C & D (rightward branching crown & lower lateral clade) */}
            <path d="M 42 92 L 62 76 L 76 58 L 86 48" strokeWidth="1.05" />
            <path d="M 76 58 L 76 44" strokeWidth="0.88" />
            <path d="M 62 76 L 78 82 L 90 76" strokeWidth="0.95" />
            <path d="M 78 82 L 88 94" strokeWidth="0.9" />
            {/* Extinct dead-end twig between C and D */}
            <path d="M 62 76 L 68 68" strokeWidth="0.68" opacity="0.58" />
            <line x1="73.5" y1="44" x2="78.5" y2="44" strokeWidth="1.15" />
            <line x1="84" y1="46" x2="88" y2="50" strokeWidth="1.15" />
            <line x1="89" y1="73.5" x2="91" y2="78.5" strokeWidth="1.15" />
            <line x1="86" y1="92.5" x2="90" y2="95.5" strokeWidth="1.15" />
            <text
              x="89"
              y="44"
              fill="#a8f0c8"
              stroke="none"
              fontSize="9"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="700"
            >
              C
            </text>
            <text
              x="91"
              y="105"
              fill="#fff4c4"
              stroke="none"
              fontSize="9"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="700"
            >
              D
            </text>

            <text
              x="46"
              y="141"
              fill="#e6d698"
              stroke="none"
              fontSize="5.8"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.9"
            >
              NOTEBOOK B · 1837
            </text>
          </g>

          {/* ===== HMS BEAGLE ADMIRALTY COMPASS ROSE (LEFT DARK MARGIN) ===== */}
          <g
            transform="translate(49, 148)"
            stroke={`url(#d-latent-foil-${idSuffix})`}
            strokeWidth="0.8"
            opacity="0.9"
          >
            <circle cx="0" cy="0" r="22" strokeDasharray="2 2.5" opacity="0.72" />
            <circle cx="0" cy="0" r="15.5" opacity="0.82" />
            <circle cx="0" cy="0" r="3.2" fill="#fff6d4" stroke="none" />
            {/* 4 cardinal compass needles */}
            <polygon
              points="0,-24 3.5,-4 24,0 3.5,4 0,24 -3.5,4 -24,0 -3.5,-4"
              fill="rgba(246, 232, 168, 0.24)"
            />
            {/* 4 intercardinal compass needles */}
            <polygon
              points="0,-16 2.2,-2.2 16,0 2.2,2.2 0,16 -2.2,2.2 -16,0 -2.2,-2.2"
              transform="rotate(45)"
              fill="rgba(148, 230, 186, 0.24)"
            />
            <text
              x="0"
              y="-26.5"
              fill="#fff6d4"
              stroke="none"
              fontSize="6.5"
              fontFamily="Cinzel, Georgia, serif"
              textAnchor="middle"
            >
              N
            </text>
            <text
              x="0"
              y="32.5"
              fill="#e8d698"
              stroke="none"
              fontSize="6"
              fontFamily="Cinzel, Georgia, serif"
              textAnchor="middle"
            >
              S
            </text>
            <text
              x="28"
              y="2.2"
              fill="#e8d698"
              stroke="none"
              fontSize="5.8"
              fontFamily="Cinzel, Georgia, serif"
              textAnchor="middle"
            >
              E
            </text>
            <text
              x="-28"
              y="2.2"
              fill="#e8d698"
              stroke="none"
              fontSize="5.8"
              fontFamily="Cinzel, Georgia, serif"
              textAnchor="middle"
            >
              W
            </text>
            <text
              x="0"
              y="44"
              fill="#f0e2a8"
              stroke="none"
              fontSize="6.2"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.9"
            >
              HMS BEAGLE
            </text>
            <text
              x="0"
              y="53"
              fill="#a8e8c4"
              stroke="none"
              fontSize="5.6"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.7"
            >
              1831 — 1836
            </text>
          </g>

          {/* ===== RIGHT-MARGIN PUBLICATION INSCRIPTION ===== */}
          <g
            fill={`url(#d-latent-foil-${idSuffix})`}
            textAnchor="end"
          >
            <text
              x="320"
              y="246"
              fontSize="7.4"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.7"
              opacity="0.9"
            >
              ON THE ORIGIN OF SPECIES · MDCCCLIX
            </text>
            <text
              x="320"
              y="259"
              fontSize="8.6"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              letterSpacing="0.6"
              opacity="0.84"
            >
              By Means of Natural Selection
            </text>
            <text
              x="320"
              y="272"
              fontSize="6.5"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.9"
              opacity="0.78"
            >
              GALÁPAGOS · DOWN HOUSE
            </text>
          </g>

          {/* ===== DELICATE BOTANICAL LEAF VENATION ALONG OUTER MARGINS (CLEAR OF PORTRAIT) ===== */}
          <g stroke={`url(#d-latent-foil-${idSuffix})`} strokeLinecap="round" opacity="0.78">
            {/* Left botanical leaf blade & fine lateral veins */}
            <path d="M 24 268 C 18 242 22 218 35 204 C 42 222 40 248 24 268 Z" strokeWidth="0.85" />
            <path d="M 24 268 C 26 244 29 224 35 204" strokeWidth="0.75" />
            <path d="M 26 254 L 33 246 M 28 241 L 36 232 M 30 228 L 36 220" strokeWidth="0.55" />
            <path d="M 26 250 L 21 242 M 28 237 L 22 228 M 31 224 L 26 216" strokeWidth="0.55" />

            {/* Right botanical leaf sprig below inscription */}
            <path d="M 320 292 C 304 286 296 294 292 310 C 306 308 316 302 320 292 Z" strokeWidth="0.85" />
            <path d="M 292 310 C 303 303 312 298 320 292" strokeWidth="0.7" />
            <path d="M 301 304 L 303 295 M 309 299 L 311 292 M 304 303 L 312 304" strokeWidth="0.52" />
          </g>
        </svg>
      </div>
    </>
  ),
  renderBackWatermark: ({ idSuffix }) => (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`d-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3d6954" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#8c803b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2a4d3c" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Pressed-herbarium circular naturalist seal + Tree of Life & paired fern fronds */}
      <g stroke={`url(#d-back-seal-${idSuffix})`} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="172" cy="246" r="106" strokeWidth="0.95" strokeDasharray="4 6" />
        <circle cx="172" cy="246" r="92" strokeWidth="0.65" />

        {/* Central phylogenetic Tree of Life emblem */}
        <path d="M 172 308 L 172 254" strokeWidth="1.5" />
        <path d="M 172 254 C 154 242 138 228 126 204" strokeWidth="1.1" />
        <path d="M 148 236 C 146 218 150 202 158 188" strokeWidth="0.9" />
        <path d="M 172 254 C 172 232 174 206 172 178" strokeWidth="1.15" />
        <path d="M 172 214 C 164 204 162 194 164 184" strokeWidth="0.8" />
        <path d="M 172 254 C 190 242 206 226 218 202" strokeWidth="1.1" />
        <path d="M 196 234 C 198 216 194 200 186 188" strokeWidth="0.9" />
        <circle cx="172" cy="308" r="3" fill="rgba(72, 102, 67, 0.16)" />

        {/* Symmetrical pressed botanical fern fronds hugging the seal */}
        <path d="M 110 296 C 92 266 92 224 114 190" strokeWidth="1.05" />
        <path d="M 103 276 L 91 268 M 100 258 L 87 252 M 99 240 L 87 236 M 102 222 L 91 218 M 108 205 L 99 201" strokeWidth="0.75" />
        <path d="M 103 276 L 114 270 M 100 258 L 112 253 M 99 240 L 111 237 M 102 222 L 113 221" strokeWidth="0.7" />

        <path d="M 234 296 C 252 266 252 224 230 190" strokeWidth="1.05" />
        <path d="M 241 276 L 253 268 M 244 258 L 257 252 M 245 240 L 257 236 M 242 222 L 253 218 M 236 205 L 245 201" strokeWidth="0.75" />
        <path d="M 241 276 L 230 270 M 244 258 L 232 253 M 245 240 L 233 237 M 242 222 L 231 221" strokeWidth="0.7" />
      </g>
    </svg>
  ),
};
