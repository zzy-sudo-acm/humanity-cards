import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Authentic 5-bit ITA2 (Baudot / Bletchley teleprinter) paper-tape hole rows
 * engraved along the left and right vertical inner rails:
 * - Left rail encodes "T U R I N G · 3 6" in classic 5-channel punched code.
 * - Right rail encodes "H U T 8 · E N I G" paired cryptographic parity channels.
 * Each tuple has 5 bits [ch1, ch2, ch3, ch4, ch5] with a miniature feed sprocket
 * hole placed authentically between channels 2 and 3.
 */
const LEFT_TAPE_ROWS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0, 0, 0, 0, 1], // T
  [1, 1, 1, 0, 0], // U
  [0, 1, 0, 1, 0], // R
  [0, 1, 1, 0, 0], // I
  [0, 0, 1, 1, 0], // N
  [0, 1, 0, 1, 1], // G
  [0, 0, 1, 0, 0], // SP
  [1, 0, 0, 0, 0], // 3
  [1, 0, 1, 0, 1], // 6
  [1, 1, 0, 1, 0], // U-shift
  [0, 1, 1, 1, 0], // C
  [1, 0, 0, 1, 1], // B
  [0, 1, 0, 0, 1], // L
];

const RIGHT_TAPE_ROWS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0, 0, 1, 0, 1], // H
  [1, 1, 1, 0, 0], // U
  [0, 0, 0, 0, 1], // T
  [0, 1, 1, 0, 0], // 8
  [0, 0, 1, 0, 0], // SP
  [1, 0, 0, 0, 0], // E
  [0, 0, 1, 1, 0], // N
  [0, 1, 1, 0, 0], // I
  [0, 1, 0, 1, 1], // G
  [0, 0, 1, 1, 1], // M
  [1, 1, 0, 0, 0], // A
  [1, 0, 1, 0, 1], // Y
  [1, 0, 0, 0, 1], // Z
];

/** Precomputed 26 knurled outer teeth & radial degree ticks for the Bletchley Bombe cipher rotor dial */
const ROTOR_NOTCH_ANGLES = Array.from({ length: 26 }, (_, i) => (i * 360) / 26);

/**
 * Reusable machined brass-and-platinum Bletchley instrument corner bracket
 * (top-left orientation, mirrored cleanly into all four card corners).
 */
const PrecisionInstrumentCorner: React.FC<{ transform?: string; platGradId: string; brassGradId: string }> = ({
  transform,
  platGradId,
  brassGradId,
}) => (
  <g transform={transform}>
    {/* Outer stepped platinum-steel machined bracket */}
    <path d="M 10 44 L 10 10 L 44 10" stroke={`url(#${platGradId})`} strokeWidth="1.45" />
    {/* Inner chamfered phosphor guide bevel */}
    <path d="M 14.5 34 L 14.5 14.5 L 34 14.5" stroke="#b6f5e6" strokeWidth="0.72" opacity="0.62" />
    {/* Machined corner lug plate */}
    <path
      d="M 14.5 14.5 L 25.5 14.5 L 28.5 17.5 L 28.5 24 L 24 28.5 L 17.5 28.5 L 14.5 25.5 Z"
      fill="rgba(11, 28, 36, 0.52)"
      stroke={`url(#${brassGradId})`}
      strokeWidth="0.7"
      opacity="0.86"
    />
    {/* Slotted GPO / Bletchley instrument brass screw rivet */}
    <circle cx="21" cy="21" r="2.7" fill="rgba(22, 48, 58, 0.85)" stroke={`url(#${brassGradId})`} strokeWidth="0.9" />
    <line x1="19.2" y1="19.2" x2="22.8" y2="22.8" stroke="#f8e8b4" strokeWidth="0.7" />
    {/* Precision Vernier registration tick */}
    <line x1="36" y1="10" x2="36" y2="14.5" stroke="#c9faf0" strokeWidth="0.7" opacity="0.6" />
    <line x1="10" y1="36" x2="14.5" y2="36" stroke="#c9faf0" strokeWidth="0.7" opacity="0.6" />
  </g>
);

/**
 * Flagship Masterpiece Craft — Alan Mathison Turing (UR · 艾伦·图灵 · 机器的思想)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Brushed Bletchley platinum-steel & phosphor-teal milled chassis (`ur-turing-chassis`)
 *    with 6px extruded platinum-teal 3D cardstock side walls.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=98..246, y=54..258`): strictly clean monochrome oil-varnish sheen,
 *      preserving Alan Turing's iconic studio gaze without interference.
 *    - Layer 1 Permanent Plate: Authentic 5-hole punched paper-tape sprocket perforations along
 *      both vertical inner rails, machined brass-and-platinum precision corners, lower-left finely
 *      engraved Bletchley Bombe / Enigma cipher rotor dial & Turing Read/Write Tape Head pointing
 *      to active cell `[ 1 ]`, subtle state-machine arcs (`q₀ → q₁`), and `M = (Q, Σ, δ, q₀)`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Complete Universal Turing Machine
 *      state-transition graph (`q₀, q₁, q₂, q_HALT` with `0→1, R` edge labels), Enigma Steckerbrett
 *      plugboard wiring matrix, `ON COMPUTABLE NUMBERS · 1936`, `CAN MACHINES THINK? · 1950`, and a
 *      delicate Turing Morphogenesis reaction-diffusion organic spot-and-stripe wave pattern!
 *    - Back Watermark: Debossed Universal Turing Machine state diagram + triple Bombe cipher rotors.
 */
export const TURING_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'turing-machine-ur',
  label: '图灵《论可计算数》布莱切利铂钢穿孔纸带典藏工艺',
  chassisClassName: 'ur-turing-chassis',
  chassisShadow:
    '0 28px 60px rgba(7, 22, 30, 0.38), 0 8px 20px rgba(9, 28, 36, 0.26), 0 0 0 1px rgba(44, 94, 110, 0.78), 0 0 34px rgba(142, 240, 218, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(10, 26, 34, 0.28), 0 8px 18px rgba(10, 26, 34, 0.16), 0 0 0 1px rgba(44, 94, 110, 0.64)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.86,
    portraitVarnishStrength: 0.42,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#2c5e6e',
      highlight: '#c9faf0',
      shadow: '#0b1c24',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(6, 22, 30, 0.94), rgba(20, 58, 70, 0.88))',
    badgeBorder: 'rgba(178, 246, 232, 0.84)',
    nameplateBorder: 'rgba(164, 238, 222, 0.56)',
  },
  backTheme: {
    paperBackground: '#f1f5f4',
    outerBorderColor: 'rgba(18, 46, 56, 0.34)',
    innerBorderColor: 'rgba(44, 94, 110, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #163b47, #367882)',
    badgeBorderColor: '#0e2832',
    accentTextColor: '#1f5460',
    archiveStamp: 'BLETCHLEY HUT 8 · CAMBRIDGE 1936',
  },
  renderFrontPlate: ({ idSuffix }) => {
    const platId = `tu-plat-${idSuffix}`;
    const brassId = `tu-brass-${idSuffix}`;
    const beamId = `tu-beam-${idSuffix}`;
    const rotorCoreId = `tu-rotor-${idSuffix}`;
    const latentId = `tu-latent-${idSuffix}`;
    const morphoId = `tu-morpho-${idSuffix}`;

    return (
      <>
        {/* ===== LAYER 1: PERMANENT BLETCHLEY PLATINUM-STEEL, BRASS ROTOR & PAPER-TAPE ENGRAVINGS ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={platId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f2fffc" stopOpacity="0.94" />
              <stop offset="36%" stopColor="#94e6d4" stopOpacity="0.78" />
              <stop offset="68%" stopColor="#e8d08e" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#427a8a" stopOpacity="0.7" />
            </linearGradient>

            <linearGradient id={brassId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff4d0" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#d8b058" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#85621f" stopOpacity="0.78" />
            </linearGradient>

            <linearGradient id={beamId} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#ffe599" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#7cf5dc" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#7cf5dc" stopOpacity="0.06" />
            </linearGradient>

            <radialGradient id={rotorCoreId} cx="42%" cy="38%" r="64%">
              <stop offset="0%" stopColor="#fff3c8" stopOpacity="0.34" />
              <stop offset="46%" stopColor="#a4843d" stopOpacity="0.2" />
              <stop offset="78%" stopColor="#265462" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#091820" stopOpacity="0.52" />
            </radialGradient>
          </defs>

          {/* Outer milled platinum-steel inlay frame & debossed trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(5, 14, 20, 0.68)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#${platId})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#b6f4e6"
            strokeWidth="0.65"
            strokeOpacity="0.36"
          />

          {/* Four machined brass-and-platinum precision instrument corners */}
          <PrecisionInstrumentCorner platGradId={platId} brassGradId={brassId} />
          <PrecisionInstrumentCorner
            transform="translate(344, 0) scale(-1, 1)"
            platGradId={platId}
            brassGradId={brassId}
          />
          <PrecisionInstrumentCorner
            transform="translate(0, 506) scale(1, -1)"
            platGradId={platId}
            brassGradId={brassId}
          />
          <PrecisionInstrumentCorner
            transform="translate(344, 506) scale(-1, -1)"
            platGradId={platId}
            brassGradId={brassId}
          />

          {/* Top-crown binary calibration scale (clear of portrait top edge, y=19) */}
          <g stroke="#b6f2e4" strokeOpacity="0.42" strokeWidth="0.7">
            <line x1="124" y1="19" x2="220" y2="19" />
            {[134, 148, 162, 172, 182, 196, 210].map((x) => (
              <line key={x} x1={x} y1={x === 172 ? 15.5 : 17} x2={x} y2={x === 172 ? 22.5 : 21} />
            ))}
            <circle cx="172" cy="19" r="1.8" fill="#f7e6b2" stroke="none" opacity="0.84" />
          </g>

          {/* ===== AUTHENTIC 5-HOLE PUNCHED PAPER-TAPE SPROCKET RAILS (LEFT & RIGHT INNER RAILS) ===== */}
          <g aria-hidden="true">
            {/* Subtle engraved left & right paper-tape track borders (x=15..32 and x=312..329) */}
            <rect
              x="15.2"
              y="98"
              width="17.2"
              height="168"
              rx="1.5"
              fill="rgba(10, 28, 36, 0.24)"
              stroke="#a8eee0"
              strokeWidth="0.5"
              strokeOpacity="0.34"
            />
            <rect
              x="311.6"
              y="98"
              width="17.2"
              height="168"
              rx="1.5"
              fill="rgba(10, 28, 36, 0.24)"
              stroke="#a8eee0"
              strokeWidth="0.5"
              strokeOpacity="0.34"
            />
            {/* Fine center sprocket channel dashed guides */}
            <line
              x1="22.8"
              y1="101"
              x2="22.8"
              y2="263"
              stroke="#e8cf8a"
              strokeWidth="0.4"
              strokeDasharray="1.5 3.5"
              opacity="0.38"
            />
            <line
              x1="321.2"
              y1="101"
              x2="321.2"
              y2="263"
              stroke="#e8cf8a"
              strokeWidth="0.4"
              strokeDasharray="1.5 3.5"
              opacity="0.38"
            />

            {/* Left rail 5-hole ITA2 punched code rows + smaller offset sprocket feed hole */}
            {LEFT_TAPE_ROWS.map((bits, rowIdx) => {
              const y = 107 + rowIdx * 12.6;
              // Authentic 5-hole channel spacing: [ch1, ch2] [sprocket] [ch3, ch4, ch5]
              const channelXs = [17.5, 20.4, 25.1, 27.9, 30.6];
              return (
                <g key={`lt-${rowIdx}`}>
                  {/* Smaller feed sprocket hole between ch2 and ch3 */}
                  <circle
                    cx="22.8"
                    cy={y}
                    r="0.72"
                    fill="#ebd18d"
                    fillOpacity="0.55"
                  />
                  {bits.map((bit, chIdx) =>
                    bit === 1 ? (
                      <circle
                        key={chIdx}
                        cx={channelXs[chIdx]}
                        cy={y}
                        r="1.05"
                        fill="rgba(8, 22, 28, 0.72)"
                        stroke="#b6f6e8"
                        strokeWidth="0.58"
                        strokeOpacity="0.82"
                      />
                    ) : (
                      <circle
                        key={chIdx}
                        cx={channelXs[chIdx]}
                        cy={y}
                        r="0.42"
                        fill="#8ecfc2"
                        fillOpacity="0.22"
                      />
                    )
                  )}
                </g>
              );
            })}

            {/* Right rail 5-hole ITA2 punched code rows + smaller offset sprocket feed hole */}
            {RIGHT_TAPE_ROWS.map((bits, rowIdx) => {
              const y = 107 + rowIdx * 12.6;
              const channelXs = [313.4, 316.1, 318.9, 323.6, 326.5];
              return (
                <g key={`rt-${rowIdx}`}>
                  {/* Smaller feed sprocket hole between ch3 and ch4 (mirrored symmetry) */}
                  <circle
                    cx="321.2"
                    cy={y}
                    r="0.72"
                    fill="#ebd18d"
                    fillOpacity="0.55"
                  />
                  {bits.map((bit, chIdx) =>
                    bit === 1 ? (
                      <circle
                        key={chIdx}
                        cx={channelXs[chIdx]}
                        cy={y}
                        r="1.05"
                        fill="rgba(8, 22, 28, 0.72)"
                        stroke="#b6f6e8"
                        strokeWidth="0.58"
                        strokeOpacity="0.82"
                      />
                    ) : (
                      <circle
                        key={chIdx}
                        cx={channelXs[chIdx]}
                        cy={y}
                        r="0.42"
                        fill="#8ecfc2"
                        fillOpacity="0.22"
                      />
                    )
                  )}
                </g>
              );
            })}
          </g>

          {/* ===== SUBTLE STATE-MACHINE PERIMETER ARCS (q₀ → q₁, STRICTLY CLEAR OF PORTRAIT FACE) ===== */}
          <g aria-hidden="true">
            {/* Soft outer calibration framing arcs along left/right portrait perimeter */}
            <path
              d="M 42 246 A 144 144 0 0 1 78 88"
              stroke="#9ae6d6"
              strokeWidth="0.65"
              strokeDasharray="2.5 5.5"
              opacity="0.34"
            />
            <path
              d="M 266 88 A 144 144 0 0 1 302 246"
              stroke="#e6cf8e"
              strokeWidth="0.65"
              strokeDasharray="2.5 5.5"
              opacity="0.34"
            />

            {/* Fine directed state-transition arc below jacket shoulders: q₀ → q₁ */}
            <path
              d="M 186 300 Q 238 282 288 296"
              stroke={`url(#${platId})`}
              strokeWidth="0.88"
              opacity="0.78"
            />
            {/* Arrowhead arriving at q₁ */}
            <polyline
              points="283,292.4 288.2,296 282.6,298.6"
              stroke="#d6fcf3"
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.86"
            />
            {/* Return dashed arc beneath */}
            <path
              d="M 288 308 Q 238 320 189 310"
              stroke="#8ad8c8"
              strokeWidth="0.58"
              strokeDasharray="2.2 3.2"
              opacity="0.52"
            />

            {/* State Node q₀ (linked near Read/Write Head) */}
            <g transform="translate(178, 304)">
              <circle cx="0" cy="0" r="8.2" fill="rgba(7, 22, 30, 0.72)" stroke="#b8f5e8" strokeWidth="0.95" />
              <text
                x="0"
                y="2.7"
                fill="#ecfffb"
                fontSize="7.4"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                textAnchor="middle"
              >
                q₀
              </text>
            </g>

            {/* State Node q₁ (right-lower perimeter node, double-ringed precision marker) */}
            <g transform="translate(298, 301)">
              <circle cx="0" cy="0" r="9.4" fill="rgba(7, 22, 30, 0.72)" stroke={`url(#${brassId})`} strokeWidth="0.95" />
              <circle cx="0" cy="0" r="6.8" stroke="#a6f2e2" strokeWidth="0.55" opacity="0.72" />
              <text
                x="0"
                y="2.6"
                fill="#fff3cc"
                fontSize="7.4"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                textAnchor="middle"
              >
                q₁
              </text>
            </g>

            {/* Transition rule label cleanly arching over q₀ → q₁ */}
            <text
              x="238"
              y="285"
              fill="#ccf9ef"
              fillOpacity="0.72"
              fontSize="6.4"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.5"
            >
              0→1, R
            </text>
          </g>

          {/* ===== LOWER-LEFT ENGRAVED BOMBE / ENIGMA CIPHER ROTOR DIAL & TURING READ/WRITE HEAD ===== */}
          <g transform="translate(20, 276)">
            {/* --- 1. Bletchley Bombe / Enigma Brass Cipher Rotor Dial (cx=32, cy=34) --- */}
            <g transform="translate(32, 34)">
              {/* Recessed rotor shadow well */}
              <circle cx="0" cy="0" r="24.5" fill={`url(#${rotorCoreId})`} />
              {/* Outer 26-tooth knurled brass thumbwheel rim */}
              <g stroke={`url(#${brassId})`} strokeWidth="0.95" strokeLinecap="round" opacity="0.88">
                {ROTOR_NOTCH_ANGLES.map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const x1 = Math.cos(rad) * 21.8;
                  const y1 = Math.sin(rad) * 21.8;
                  const x2 = Math.cos(rad) * 24.4;
                  const y2 = Math.sin(rad) * 24.4;
                  return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} />;
                })}
              </g>
              {/* Concentric machined platinum & brass rotor rings */}
              <circle cx="0" cy="0" r="21.4" stroke={`url(#${brassId})`} strokeWidth="1.2" />
              <circle cx="0" cy="0" r="15.2" stroke="#aef2e4" strokeWidth="0.75" opacity="0.76" />
              <circle cx="0" cy="0" r="8.6" stroke={`url(#${brassId})`} strokeWidth="0.85" opacity="0.86" />
              <circle cx="0" cy="0" r="2.6" fill="#f7e3a4" opacity="0.92" />

              {/* Three Enigma commutator contact spokes & copper pin nodes */}
              {[0, 120, 240].map((deg) => {
                const rad = ((deg - 30) * Math.PI) / 180;
                return (
                  <g key={deg}>
                    <line
                      x1={Math.cos(rad) * 3.2}
                      y1={Math.sin(rad) * 3.2}
                      x2={Math.cos(rad) * 14.4}
                      y2={Math.sin(rad) * 14.4}
                      stroke="#e8cf8c"
                      strokeWidth="0.75"
                      opacity="0.72"
                    />
                    <circle
                      cx={Math.cos(rad) * 11.6}
                      cy={Math.sin(rad) * 11.6}
                      r="1.45"
                      fill="#b8f7e8"
                      opacity="0.86"
                    />
                  </g>
                );
              })}

              {/* Engraved cardinal Enigma alphabet index letters on dial ring */}
              <text x="0" y="-16.6" fill="#fff3cc" fontSize="4.6" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                A
              </text>
              <text x="17.8" y="1.6" fill="#c8f8ee" fontSize="4.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                G
              </text>
              <text x="0" y="19.6" fill="#c8f8ee" fontSize="4.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                N
              </text>
              <text x="-17.8" y="1.6" fill="#c8f8ee" fontSize="4.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                T
              </text>

              {/* Top red-gold cryptographic alignment notch window */}
              <polygon points="0,-26.6 -2.4,-22.4 2.4,-22.4" fill="#ffe69e" opacity="0.94" />
            </g>

            {/* --- 2. Turing Read/Write Tape Head & Active Cell [ 1 ] (x=66..148) --- */}
            <g transform="translate(66, 8)">
              {/* Brass-and-platinum Turing Read/Write Head assembly poised directly above center cell */}
              <g transform="translate(40, 0)">
                {/* Overhead guide bar */}
                <line x1="-22" y1="3" x2="22" y2="3" stroke="#96e4d4" strokeWidth="0.6" opacity="0.52" />
                {/* Sculpted brass optical housing */}
                <path
                  d="M -9 3 L 9 3 L 11 11 L 5 16.5 L 0 21.5 L -5 16.5 L -11 11 Z"
                  fill="rgba(16, 40, 48, 0.88)"
                  stroke={`url(#${brassId})`}
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
                {/* Recessed glowing crystal lens window inside head */}
                <rect
                  x="-4.5"
                  y="6.2"
                  width="9"
                  height="4.6"
                  rx="1.2"
                  fill="rgba(148, 252, 228, 0.32)"
                  stroke="#d4fcf2"
                  strokeWidth="0.55"
                />
                <circle cx="0" cy="8.5" r="1.2" fill="#fff6d4" />
                {/* Optical amber-cyan read/write light cone touching cell [ 1 ] */}
                <polygon points="-3,20.5 3,20.5 8.5,31 -8.5,31" fill={`url(#${beamId})`} />
              </g>

              {/* Horizontal perforated paper tape segment beneath the head */}
              <g transform="translate(0, 24)">
                {/* Tapered paper-tape backing strip */}
                <rect
                  x="0"
                  y="0"
                  width="80"
                  height="26"
                  rx="2.2"
                  fill="rgba(10, 26, 34, 0.72)"
                  stroke="#9ce8d8"
                  strokeWidth="0.8"
                  strokeOpacity="0.72"
                />
                {/* Miniature top & bottom tape sprocket dots */}
                {[6, 16, 26, 36, 44, 54, 64, 74].map((sx) => (
                  <React.Fragment key={sx}>
                    <circle cx={sx} cy="2.8" r="0.65" fill="#e8cf8a" opacity="0.52" />
                    <circle cx={sx} cy="23.2" r="0.65" fill="#e8cf8a" opacity="0.52" />
                  </React.Fragment>
                ))}
                {/* Five crisp tape cells: [ 0 ] [ 1 ] [[ 1 ]] [ 0 ] [ ␣ ] */}
                {[
                  { x: 0, sym: '0', active: false },
                  { x: 16, sym: '1', active: false },
                  { x: 32, sym: '1', active: true },
                  { x: 48, sym: '0', active: false },
                  { x: 64, sym: '␣', active: false },
                ].map((cell) => (
                  <g key={cell.x}>
                    <rect
                      x={cell.x + 1}
                      y="5.5"
                      width="14"
                      height="15"
                      rx="1.2"
                      fill={cell.active ? 'rgba(138, 250, 224, 0.24)' : 'rgba(20, 48, 58, 0.34)'}
                      stroke={cell.active ? '#fff2be' : '#8edcd0'}
                      strokeWidth={cell.active ? '1.1' : '0.52'}
                      strokeOpacity={cell.active ? '0.96' : '0.46'}
                    />
                    <text
                      x={cell.x + 8}
                      y="16.1"
                      fill={cell.active ? '#ffffff' : '#b8eee2'}
                      fillOpacity={cell.active ? '0.98' : '0.68'}
                      fontSize={cell.active ? '9.2' : '8.2'}
                      fontWeight={cell.active ? '700' : '500'}
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {cell.sym}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          </g>

          {/* Primary Turing Machine 5-tuple formal definition engraved cleanly above nameplate */}
          <text
            x="322"
            y="335"
            fill="#d4faf0"
            fillOpacity="0.86"
            fontSize="8.8"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="1.05"
          >
            M = (Q, Σ, δ, q₀)
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in liquid platinum, phosphor-emerald & Bletchley brass on tilt!
            Portrait face (x=98..246, y=54..258) remains strictly unobstructed. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={latentId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="34%" stopColor="#94f5df" stopOpacity="0.92" />
                <stop offset="68%" stopColor="#f5de96" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#9ed8ff" stopOpacity="0.94" />
              </linearGradient>

              <linearGradient id={morphoId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a6fae8" stopOpacity="0.88" />
                <stop offset="52%" stopColor="#82d2f8" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#f2da92" stopOpacity="0.84" />
              </linearGradient>
            </defs>

            {/* ===== 1. TOP-RIGHT MARGIN (x=250..326, y=80..186): COMPLETE UNIVERSAL TURING MACHINE STATE GRAPH ===== */}
            <g
              transform="translate(248, 82) scale(0.94)"
              stroke={`url(#${latentId})`}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.94"
            >
              {/* Directed state-transition edges */}
              {/* q₀ -> q₁ */}
              <path d="M 19 20 Q 38 7 57 18" strokeWidth="0.88" />
              <polyline points="53,13.5 57.5,18.2 51.8,19.4" strokeWidth="0.8" />
              {/* q₁ self-loop */}
              <path d="M 65 13 C 73 1 82 6 75 18" strokeWidth="0.76" />
              <polyline points="78.5,15.5 74.8,18.5 73.2,14" strokeWidth="0.72" />
              {/* q₁ -> q₂ */}
              <path d="M 62 32 Q 52 46 31 53" strokeWidth="0.88" />
              <polyline points="35.8,54.6 30.6,53.2 33.8,49.4" strokeWidth="0.78" />
              {/* q₂ -> q₀ feedback arc */}
              <path d="M 16 49 Q 4 38 11 29" strokeWidth="0.72" strokeDasharray="2 2" opacity="0.78" />
              {/* q₂ -> q_HALT */}
              <path d="M 32 62 Q 46 66 54 74" strokeWidth="0.92" />
              <polyline points="49.2,73.5 54.4,74.4 53.2,69.5" strokeWidth="0.8" />

              {/* State Nodes: q₀, q₁, q₂, q_HALT */}
              <circle cx="14" cy="24" r="7.5" fill="rgba(8, 28, 36, 0.55)" strokeWidth="0.95" />
              <circle cx="64" cy="24" r="7.5" fill="rgba(8, 28, 36, 0.55)" strokeWidth="0.95" />
              <circle cx="24" cy="58" r="7.5" fill="rgba(8, 28, 36, 0.55)" strokeWidth="0.95" />
              {/* Halting accepting state double circle */}
              <circle cx="62" cy="80" r="9.4" fill="rgba(8, 28, 36, 0.62)" strokeWidth="1" />
              <circle cx="62" cy="80" r="6.8" strokeWidth="0.65" />

              {/* State node labels */}
              <g fill="#f2fffc" stroke="none" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic" textAnchor="middle">
                <text x="14" y="26.6" fontSize="7.4">q₀</text>
                <text x="64" y="26.6" fontSize="7.4">q₁</text>
                <text x="24" y="60.6" fontSize="7.4">q₂</text>
                <text x="62" y="82.2" fontSize="5.8" fontFamily="JetBrains Mono, monospace" fontStyle="normal" fill="#fff0bc">
                  HALT
                </text>
              </g>

              {/* Edge transition labels (0→1, R / 1→1, R / ␣→0, L) */}
              <g fill="#baf9eb" stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="5.5">
                <text x="38" y="8.5" textAnchor="middle">0→1, R</text>
                <text x="72" y="3.5" textAnchor="middle">1→1, R</text>
                <text x="54" y="47.5" textAnchor="middle">␣→0, L</text>
                <text x="33" y="75.5" textAnchor="middle">1→1, H</text>
              </g>

              <text
                x="41"
                y="101"
                fill="#f5e19e"
                stroke="none"
                fontSize="5.6"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.85"
              >
                UNIVERSAL MACHINE · U
              </text>
            </g>

            {/* ===== 2. LEFT UPPER MARGIN (x=22..96, y=88..190): ENIGMA STECKERBRETT PLUGBOARD WIRING MATRIX ===== */}
            <g
              transform="translate(26, 92)"
              stroke={`url(#${latentId})`}
              strokeLinecap="round"
              opacity="0.92"
            >
              <rect
                x="0"
                y="0"
                width="64"
                height="74"
                rx="3.5"
                strokeWidth="0.72"
                strokeOpacity="0.62"
                fill="rgba(7, 22, 30, 0.34)"
              />
              <text
                x="32"
                y="9.5"
                fill="#f5e1a0"
                stroke="none"
                fontSize="5.3"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                STECKERBRETT
              </text>

              {/* 3x4 brass plugboard socket matrix */}
              {[
                ['Q', 'W', 'E', 'R'],
                ['A', 'S', 'D', 'F'],
                ['Z', 'X', 'C', 'V'],
              ].map((row, rIdx) =>
                row.map((letter, cIdx) => {
                  const sx = 11 + cIdx * 14;
                  const sy = 23 + rIdx * 20;
                  return (
                    <g key={letter}>
                      <text
                        x={sx}
                        y={sy - 4.2}
                        fill="#ccf9ef"
                        stroke="none"
                        fontSize="4.8"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                      >
                        {letter}
                      </text>
                      {/* Dual-pin Enigma socket pair */}
                      <circle cx={sx} cy={sy} r="1.75" strokeWidth="0.72" />
                      <circle cx={sx} cy={sy + 4.4} r="1.35" strokeWidth="0.6" opacity="0.7" />
                    </g>
                  );
                })
              )}

              {/* Cross-patched curved cryptographic plugboard cables */}
              <path d="M 11 23 C 18 36, 36 32, 39 43" stroke="#ffebb0" strokeWidth="0.95" opacity="0.88" />
              <path d="M 25 23 C 34 38, 48 48, 53 63" stroke="#96f7e2" strokeWidth="0.95" opacity="0.88" />
              <path d="M 53 23 C 42 40, 22 44, 11 63" stroke="#9cd6ff" strokeWidth="0.88" opacity="0.84" />
              <path d="M 25 43 C 30 53, 34 56, 39 63" stroke="#f5df98" strokeWidth="0.82" opacity="0.78" />

              <text
                x="32"
                y="84"
                fill="#aef2e4"
                stroke="none"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                ENIGMA · HUT 8
              </text>
            </g>

            {/* ===== 3. LEFT LOWER-MID MARGIN (x=22..96, y=194..268): TURING MORPHOGENESIS REACTION-DIFFUSION PATTERN ===== */}
            <g
              transform="translate(24, 198)"
              stroke={`url(#${morphoId})`}
              strokeLinecap="round"
              opacity="0.9"
            >
              {/* Delicate organic reaction-diffusion stripe & cellular spot contours (1952 paper) */}
              <path
                d="M 4 10 C 14 2, 24 16, 36 8 C 46 2, 56 14, 66 7"
                strokeWidth="1.05"
              />
              <path
                d="M 2 22 C 13 13, 21 27, 34 20 C 45 14, 54 26, 68 18"
                strokeWidth="0.92"
              />
              <path
                d="M 5 35 C 16 28, 24 40, 38 32 C 48 26, 57 38, 66 31"
                strokeWidth="0.95"
              />
              <path
                d="M 3 47 C 15 41, 25 52, 37 44 C 47 38, 56 49, 67 43"
                strokeWidth="0.85"
              />
              {/* Organic Turing activator-inhibitor cellular spot nuclei */}
              <ellipse cx="14" cy="14" rx="3.4" ry="2.1" transform="rotate(-18 14 14)" fill="rgba(148, 246, 224, 0.24)" strokeWidth="0.7" />
              <ellipse cx="44" cy="13" rx="3.8" ry="2.2" transform="rotate(14 44 13)" fill="rgba(154, 214, 255, 0.24)" strokeWidth="0.7" />
              <ellipse cx="27" cy="27" rx="3.5" ry="2.0" transform="rotate(-12 27 27)" fill="rgba(246, 224, 152, 0.24)" strokeWidth="0.7" />
              <ellipse cx="56" cy="25" rx="3.2" ry="2.0" transform="rotate(20 56 25)" fill="rgba(148, 246, 224, 0.24)" strokeWidth="0.7" />
              <ellipse cx="16" cy="40" rx="3.6" ry="2.1" transform="rotate(10 16 40)" fill="rgba(154, 214, 255, 0.22)" strokeWidth="0.7" />
              <ellipse cx="46" cy="39" rx="3.4" ry="2.0" transform="rotate(-15 46 39)" fill="rgba(246, 224, 152, 0.22)" strokeWidth="0.7" />

              <text
                x="35"
                y="59"
                fill="#c2f8ec"
                stroke="none"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.75"
              >
                MORPHOGENESIS · 1952
              </text>
              <text
                x="35"
                y="68"
                fill="#f0dc9e"
                stroke="none"
                fontSize="5.6"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                textAnchor="middle"
              >
                ∂u/∂t = D∇²u + f(u,v)
              </text>
            </g>

            {/* ===== 4. RIGHT LOWER-SHOULDER MARGIN (x=216..322, y=224..274): LANDMARK PAPER INSCRIPTIONS ===== */}
            <g fill={`url(#${latentId})`} textAnchor="end">
              <text
                x="320"
                y="224"
                fontSize="6.1"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.55"
                opacity="0.82"
              >
                KING&apos;S COLLEGE · CAMBRIDGE
              </text>
              <text
                x="320"
                y="237"
                fontSize="6.4"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.5"
                opacity="0.88"
              >
                δ(q₀, 0) → (q₁, 1, R)
              </text>
              <text
                x="320"
                y="251"
                fontSize="6.6"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.5"
                opacity="0.95"
              >
                ON COMPUTABLE NUMBERS · 1936
              </text>
              <text
                x="320"
                y="265"
                fontSize="8.0"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.4"
                opacity="0.93"
              >
                CAN MACHINES THINK? · 1950
              </text>
            </g>

            {/* Subtle companion Morphogenesis ripple wave hugging right-lower perimeter below inscriptions */}
            <g
              transform="translate(248, 270)"
              stroke={`url(#${morphoId})`}
              strokeLinecap="round"
              opacity="0.76"
            >
              <path d="M 6 6 C 18 0, 28 11, 42 5 C 54 0, 62 10, 72 4" strokeWidth="0.85" />
              <path d="M 4 15 C 16 10, 29 20, 44 14 C 55 9, 64 18, 72 13" strokeWidth="0.75" />
              <circle cx="24" cy="10" r="2.1" fill="rgba(148, 246, 224, 0.25)" strokeWidth="0.65" />
              <circle cx="54" cy="9.5" r="2.1" fill="rgba(246, 224, 152, 0.25)" strokeWidth="0.65" />
            </g>

            {/* Luminous latent outer calibration ring accent (clear of portrait center) */}
            <circle
              cx="172"
              cy="176"
              r="153"
              stroke={`url(#${latentId})`}
              strokeWidth="1.25"
              strokeDasharray="6 8"
              opacity="0.64"
            />
          </svg>
        </div>
      </>
    );
  },
  renderBackWatermark: ({ idSuffix }) => {
    const backSealId = `tu-back-seal-${idSuffix}`;
    return (
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={backSealId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1b4d5c" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#3c828c" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#8c6e2c" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {/* Debossed Universal Turing Machine state diagram + triple Bletchley Bombe cipher rotor gears */}
        <g stroke={`url(#${backSealId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer dashed archive measurement ring */}
          <circle cx="172" cy="244" r="108" strokeWidth="0.9" strokeDasharray="4 6" />
          <circle cx="172" cy="244" r="94" strokeWidth="0.65" />

          {/* Triple interlocking Bombe Cipher Rotor Gears arranged in triangular Bletchley triad */}
          {[
            { cx: 172, cy: 204, r: 28 },
            { cx: 136, cy: 266, r: 28 },
            { cx: 208, cy: 266, r: 28 },
          ].map((rotor, rIdx) => (
            <g key={rIdx} transform={`translate(${rotor.cx}, ${rotor.cy})`}>
              <circle cx="0" cy="0" r={rotor.r} strokeWidth="0.95" />
              <circle cx="0" cy="0" r={rotor.r - 7} strokeWidth="0.65" strokeDasharray="3 3" />
              <circle cx="0" cy="0" r="8" strokeWidth="0.85" />
              <circle cx="0" cy="0" r="2.2" fill="rgba(44, 94, 110, 0.2)" />
              {/* 12 precision rotor gear teeth */}
              {Array.from({ length: 12 }, (_, tIdx) => {
                const ang = (tIdx * Math.PI * 2) / 12;
                return (
                  <line
                    key={tIdx}
                    x1={Math.cos(ang) * (rotor.r - 1)}
                    y1={Math.sin(ang) * (rotor.r - 1)}
                    x2={Math.cos(ang) * (rotor.r + 4.5)}
                    y2={Math.sin(ang) * (rotor.r + 4.5)}
                    strokeWidth="1.2"
                  />
                );
              })}
            </g>
          ))}

          {/* Universal Turing Machine 4-state diamond overlay (q₀ -> q₁ -> q₂ -> q_HALT) */}
          <path d="M 102 244 Q 134 186 172 162" strokeWidth="0.9" />
          <path d="M 172 162 Q 212 186 242 244" strokeWidth="0.9" />
          <path d="M 242 244 Q 210 302 172 324" strokeWidth="0.9" />
          <path d="M 172 324 Q 134 302 102 244" strokeWidth="0.85" strokeDasharray="3 3" />

          {/* Four ringed UTM state nodes at cardinal points */}
          <circle cx="102" cy="244" r="9.5" fill="rgba(241, 245, 244, 0.55)" strokeWidth="1" />
          <circle cx="172" cy="162" r="9.5" fill="rgba(241, 245, 244, 0.55)" strokeWidth="1" />
          <circle cx="242" cy="244" r="9.5" fill="rgba(241, 245, 244, 0.55)" strokeWidth="1" />
          {/* Halting state double ring */}
          <circle cx="172" cy="324" r="11" fill="rgba(241, 245, 244, 0.55)" strokeWidth="1" />
          <circle cx="172" cy="324" r="7.6" strokeWidth="0.7" />

          {/* Subtle horizontal tape bar bisecting center */}
          <rect x="116" y="236" width="112" height="16" rx="2" strokeWidth="0.7" strokeOpacity="0.65" />
          {[138, 160, 184, 206].map((x) => (
            <line key={x} x1={x} y1="236" x2={x} y2="252" strokeWidth="0.55" strokeOpacity="0.55" />
          ))}
        </g>
      </svg>
    );
  },
};
