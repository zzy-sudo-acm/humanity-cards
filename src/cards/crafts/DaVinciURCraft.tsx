import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Generate an authentic involute-styled brass bevel gear SVG path centered at (0, 0).
 */
function buildGearPath(
  teeth: number,
  outerR: number,
  rootR: number,
  toothWidthRatio = 0.44
): string {
  const step = (Math.PI * 2) / teeth;
  const halfTooth = step * toothWidthRatio * 0.5;
  const bevel = step * 0.08;
  const pts: string[] = [];

  for (let i = 0; i < teeth; i++) {
    const base = i * step;
    const a0 = base - halfTooth - bevel;
    const a1 = base - halfTooth;
    const a2 = base + halfTooth;
    const a3 = base + halfTooth + bevel;

    const p0x = (Math.cos(a0) * rootR).toFixed(2);
    const p0y = (Math.sin(a0) * rootR).toFixed(2);
    const p1x = (Math.cos(a1) * outerR).toFixed(2);
    const p1y = (Math.sin(a1) * outerR).toFixed(2);
    const p2x = (Math.cos(a2) * outerR).toFixed(2);
    const p2y = (Math.sin(a2) * outerR).toFixed(2);
    const p3x = (Math.cos(a3) * rootR).toFixed(2);
    const p3y = (Math.sin(a3) * rootR).toFixed(2);

    pts.push(`${i === 0 ? 'M' : 'L'} ${p0x} ${p0y} L ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

const MAIN_BEVEL_GEAR_PATH = buildGearPath(16, 21.5, 17.2, 0.44);
const PINION_GEAR_PATH = buildGearPath(10, 12.2, 9.2, 0.44);
const WATERMARK_GEAR_LARGE = buildGearPath(18, 42, 35.5, 0.44);
const WATERMARK_GEAR_SMALL = buildGearPath(12, 26, 21, 0.44);

/**
 * Flagship Masterpiece Craft — Leonardo da Vinci (UR · 莱昂纳多·达·芬奇 · 无限的可能)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Florentine walnut-bronze, sanguine red-chalk & Tuscan gold milled chassis (`ur-davinci-chassis`)
 *    with 6px walnut-bronze gilded edge thickness and warm oil-sfumato portrait varnish.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=100..244, y=75..265`): strictly unobstructed for Leonardo's chiaroscuro likeness.
 *    - Layer 1 Permanent Plate: Renaissance brass proportional divider corner brackets,
 *      inscribed Vitruvian circle-and-square hugging the outer frame (tangent at base, clear of face),
 *      lower-left engraved bevel gear & feathered ornithopter wing mechanism, lower-right
 *      golden-ratio spiral curve, and `φ = 1.6180339...`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Authentic horizontally mirrored
 *      left-handed Italian Renaissance script (`scale(-1, 1)`), ornithopter wing mechanical truss
 *      blueprint, anatomical proportion gridlines, Fibonacci golden spiral squares, and
 *      `CODEX LEICESTER · 1490`.
 *    - Back Watermark: Debossed Vitruvian circle-in-square + interlocking clockwork gears & golden spiral.
 */
export const DAVINCI_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'davinci-codex-ur',
  label: '达·芬奇《大西洋古抄本》佛罗伦萨红垩鎏金典藏工艺',
  chassisClassName: 'ur-davinci-chassis',
  chassisShadow:
    '0 28px 60px rgba(42, 20, 10, 0.38), 0 8px 20px rgba(42, 20, 10, 0.24), 0 0 0 1px rgba(140, 76, 44, 0.78), 0 0 34px rgba(232, 168, 88, 0.28)',
  backChassisShadow:
    '0 26px 54px rgba(44, 24, 12, 0.28), 0 8px 18px rgba(44, 24, 12, 0.16), 0 0 0 1px rgba(140, 76, 44, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.95,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.84,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#8c4c2c',
      highlight: '#f7dfa8',
      shadow: '#381a0d',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(44, 20, 11, 0.94), rgba(108, 48, 26, 0.88))',
    badgeBorder: 'rgba(247, 223, 168, 0.88)',
    nameplateBorder: 'rgba(232, 182, 104, 0.62)',
  },
  backTheme: {
    paperBackground: '#f5ecda',
    outerBorderColor: 'rgba(84, 42, 22, 0.36)',
    innerBorderColor: 'rgba(156, 82, 46, 0.44)',
    badgeGradient: 'linear-gradient(135deg, #7d3c20, #c8873d)',
    badgeBorderColor: '#4f2412',
    accentTextColor: '#8c4424',
    archiveStamp: 'CODEX ATLANTICUS · FIRENZE',
  },
  renderFrontPlate: ({ idSuffix }) => {
    const proportionTicks = [76, 104, 132, 160, 188, 216, 244, 272];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT FLORENTINE SANGUINE-BRONZE & TUSCAN GOLD FILIGREE ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`dv-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff3cf" stopOpacity="0.95" />
              <stop offset="36%" stopColor="#e6b668" stopOpacity="0.78" />
              <stop offset="68%" stopColor="#c46a44" stopOpacity="0.74" />
              <stop offset="100%" stopColor="#f7dfa8" stopOpacity="0.86" />
            </linearGradient>

            <linearGradient id={`dv-brass-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff6d8" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#daa456" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#8c4c2c" stopOpacity="0.78" />
            </linearGradient>

            <linearGradient id={`dv-sanguine-${idSuffix}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a8482c" stopOpacity="0.34" />
              <stop offset="50%" stopColor="#e89468" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#fae2ad" stopOpacity="0.86" />
            </linearGradient>

            <linearGradient id={`dv-wing-mem-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5dfb0" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#c97244" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#5e2d18" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Outer Florentine walnut-bronze milled bevel & recessed trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(26, 12, 6, 0.64)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#dv-gold-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#f2cf8c"
            strokeWidth="0.65"
            strokeOpacity="0.36"
          />

          {/* Renaissance Brass Proportional Divider Corner Brackets (4 corners) */}
          <g stroke={`url(#dv-brass-${idSuffix})`} strokeWidth="1.2" opacity="0.92">
            {/* Top-Left proportional divider clasp */}
            <path d="M 10 44 L 10 10 L 44 10" strokeWidth="1.35" />
            <path d="M 15 34 L 15 15 L 34 15" strokeWidth="0.7" opacity="0.6" />
            <path d="M 16 29 L 22 18 L 31 20" strokeWidth="0.85" />
            <circle cx="22" cy="18" r="2.2" fill="#3a1c0e" stroke="#f7dfa8" strokeWidth="0.9" />
            <circle cx="22" cy="18" r="0.8" fill="#fff4d2" stroke="none" />
            <path d="M 14 38 L 21 38 L 19 42" strokeWidth="0.7" opacity="0.65" />

            {/* Top-Right proportional divider clasp */}
            <path d="M 300 10 L 334 10 L 334 44" strokeWidth="1.35" />
            <path d="M 310 15 L 329 15 L 329 34" strokeWidth="0.7" opacity="0.6" />
            <path d="M 328 29 L 322 18 L 313 20" strokeWidth="0.85" />
            <circle cx="322" cy="18" r="2.2" fill="#3a1c0e" stroke="#f7dfa8" strokeWidth="0.9" />
            <circle cx="322" cy="18" r="0.8" fill="#fff4d2" stroke="none" />
            <path d="M 330 38 L 323 38 L 325 42" strokeWidth="0.7" opacity="0.65" />

            {/* Bottom-Left proportional divider clasp */}
            <path d="M 10 462 L 10 496 L 44 496" strokeWidth="1.35" />
            <path d="M 15 472 L 15 491 L 34 491" strokeWidth="0.7" opacity="0.6" />
            <circle cx="22" cy="484" r="2.1" fill="#3a1c0e" stroke="#f7dfa8" strokeWidth="0.85" />
            <circle cx="22" cy="484" r="0.8" fill="#fff4d2" stroke="none" />

            {/* Bottom-Right proportional divider clasp */}
            <path d="M 300 496 L 334 496 L 334 462" strokeWidth="1.35" />
            <path d="M 310 491 L 329 491 L 329 472" strokeWidth="0.7" opacity="0.6" />
            <circle cx="322" cy="484" r="2.1" fill="#3a1c0e" stroke="#f7dfa8" strokeWidth="0.85" />
            <circle cx="322" cy="484" r="0.8" fill="#fff4d2" stroke="none" />
          </g>

          {/* Subtle Vitruvian Man Inscribed Circle-and-Square Geometry hugging outer frame
              (Circle r=154 at (172,176) & bottom-tangent Vitruvian square x=36..308, y=58..330:
               strictly framing OUTSIDE portrait face center x=100..244, y=75..265!) */}
          <g opacity="0.56">
            {/* Vitruvian outer circle (navel-centered proportion ring) */}
            <circle
              cx="172"
              cy="176"
              r="154"
              stroke={`url(#dv-sanguine-${idSuffix})`}
              strokeWidth="0.9"
              strokeDasharray="4 5"
            />
            <circle
              cx="172"
              cy="176"
              r="149"
              stroke="#e5b872"
              strokeWidth="0.45"
              strokeOpacity="0.42"
            />
            {/* Bottom-tangent Vitruvian Square hugging perimeter */}
            <rect
              x="36"
              y="58"
              width="272"
              height="272"
              stroke="#e8b874"
              strokeWidth="0.72"
              strokeOpacity="0.54"
              strokeDasharray="10 4 2 4"
            />
            {/* Vitruvian corner intersection dots where circle meets square shoulders */}
            <circle cx="36" cy="58" r="1.6" fill="#f7dfa8" opacity="0.72" />
            <circle cx="308" cy="58" r="1.6" fill="#f7dfa8" opacity="0.72" />
            <circle cx="172" cy="22" r="2.1" fill="#fff0c6" opacity="0.76" />
            <circle cx="172" cy="330" r="1.7" fill="#f2c47c" opacity="0.65" />
          </g>

          {/* Calibrated Florentine Florentia braccio proportion rail ticks on left & right */}
          <g stroke="#e8be78" strokeOpacity="0.42" strokeWidth="0.75">
            {proportionTicks.map((y, idx) => (
              <React.Fragment key={y}>
                <line x1="13.5" y1={y} x2={idx % 2 === 0 ? 22 : 18} y2={y} />
                <line x1="330.5" y1={y} x2={idx % 2 === 0 ? 322 : 326} y2={y} />
              </React.Fragment>
            ))}
          </g>

          {/* ===== LOWER-LEFT ENGRAVED BEVEL GEAR & FEATHERED ORNITHOPTER WING MECHANISM ===== */}
          <g transform="translate(20, 272)">
            {/* Secondary meshing brass pinion gear */}
            <g transform="translate(19, 44)">
              <path
                d={PINION_GEAR_PATH}
                fill="rgba(72, 34, 16, 0.42)"
                stroke="#e2a85c"
                strokeWidth="0.85"
              />
              <circle cx="0" cy="0" r="5.2" stroke="#f7dfa8" strokeWidth="0.65" strokeOpacity="0.75" />
              <circle cx="0" cy="0" r="2" fill="#f5d592" />
            </g>

            {/* Primary Florentine Clockwork Bevel Gear (toothed rim + 4 walnut-brass spokes) */}
            <g transform="translate(46, 33)">
              <path
                d={MAIN_BEVEL_GEAR_PATH}
                fill="rgba(96, 48, 24, 0.34)"
                stroke={`url(#dv-brass-${idSuffix})`}
                strokeWidth="1.05"
              />
              <circle cx="0" cy="0" r="14.2" stroke="#f5d996" strokeWidth="0.7" strokeOpacity="0.78" />
              <circle cx="0" cy="0" r="11.5" stroke="#c76e42" strokeWidth="0.5" strokeDasharray="2 2" />
              {/* 4 bevel spokes */}
              <line x1="-11.5" y1="0" x2="11.5" y2="0" stroke="#e8bc72" strokeWidth="1.25" />
              <line x1="0" y1="-11.5" x2="0" y2="11.5" stroke="#e8bc72" strokeWidth="1.25" />
              <circle cx="0" cy="0" r="4.2" fill="#3a1c0e" stroke="#fff0c6" strokeWidth="1.05" />
              <circle cx="0" cy="0" r="1.5" fill="#fff6d8" />
            </g>

            {/* Articulated Feathered Ornithopter Wing Framework extending from gear hub */}
            <g transform="translate(46, 33)">
              {/* Stretched translucent linen-vellum wing membrane */}
              <path
                d="M 4 -2 Q 36 -26 76 -20 Q 108 -15 138 -30 C 124 -12 110 -3 94 2 C 82 5 70 11 58 9 C 44 7 32 13 18 8 Z"
                fill={`url(#dv-wing-mem-${idSuffix})`}
                stroke="#f2cf8c"
                strokeWidth="0.7"
                strokeOpacity="0.72"
              />
              {/* Main curved timber leading-edge wing spar & wrist knuckle */}
              <path
                d="M 2 -1 Q 36 -24 76 -18 Q 106 -14 140 -31"
                stroke={`url(#dv-brass-${idSuffix})`}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Articulated wrist joint rivet */}
              <circle cx="76" cy="-18" r="2.4" fill="#3a1c0e" stroke="#fff2c8" strokeWidth="0.9" />
              <circle cx="38" cy="-16" r="1.7" fill="#f7dfa8" />
              {/* Radiating feathered pinion ribs */}
              <path d="M 38 -16 Q 46 -2 54 9" stroke="#e8ba72" strokeWidth="0.85" />
              <path d="M 76 -18 Q 74 -3 72 8" stroke="#e8ba72" strokeWidth="0.85" />
              <path d="M 76 -18 Q 88 -6 94 2" stroke="#f0c87c" strokeWidth="0.85" />
              <path d="M 76 -18 Q 102 -11 114 -5" stroke="#f2d28c" strokeWidth="0.8" />
              <path d="M 76 -18 Q 112 -18 128 -16" stroke="#f7dfa8" strokeWidth="0.75" />
              {/* Fine mechanical rigging tendons from shoulder cam */}
              <line x1="16" y1="8" x2="76" y2="-18" stroke="#d97b4c" strokeWidth="0.55" strokeDasharray="2 2" opacity="0.78" />
              <line x1="16" y1="8" x2="106" y2="-17" stroke="#f5d792" strokeWidth="0.48" strokeDasharray="1.5 2.5" opacity="0.65" />
            </g>
          </g>

          {/* ===== LOWER-RIGHT GOLDEN RATIO SPIRAL (φ) ===== */}
          <g transform="translate(248, 256)" opacity="0.86">
            <rect
              x="0"
              y="0"
              width="72"
              height="44.5"
              stroke="#e6b66c"
              strokeWidth="0.55"
              strokeOpacity="0.34"
            />
            <line x1="44.5" y1="0" x2="44.5" y2="44.5" stroke="#e6b66c" strokeWidth="0.5" strokeOpacity="0.3" />
            <line x1="44.5" y1="27.5" x2="72" y2="27.5" stroke="#e6b66c" strokeWidth="0.5" strokeOpacity="0.3" />
            <line x1="55" y1="27.5" x2="55" y2="44.5" stroke="#e6b66c" strokeWidth="0.5" strokeOpacity="0.28" />
            <path
              d="M 0 44.5 A 44.5 44.5 0 0 1 44.5 0 A 27.5 27.5 0 0 1 72 27.5 A 17 17 0 0 1 55 44.5 A 10.5 10.5 0 0 1 44.5 34 A 6.5 6.5 0 0 1 51 27.5"
              stroke={`url(#dv-sanguine-${idSuffix})`}
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            <circle cx="51" cy="31.5" r="1.5" fill="#fff4cf" />
          </g>

          {/* Primary Golden Proportion Inscription cleanly above nameplate */}
          <text
            x="322"
            y="333"
            fill="#fae4b0"
            fillOpacity="0.82"
            fontSize="8.8"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="1.1"
          >
            φ = 1.6180339...
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in liquid Tuscan gold & sanguine relief on grazing tilt!
            Portrait center (x=100..244, y=75..265) remains strictly clean. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`dv-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff9e2" stopOpacity="0.96" />
                <stop offset="35%" stopColor="#f5cb78" stopOpacity="0.94" />
                <stop offset="68%" stopColor="#e8875b" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffefbf" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {/* Upper-Left Margin (x=20..94, y=88..162): Detailed Ornithopter Wing Mechanical Truss Blueprint */}
            <g
              transform="translate(22, 92)"
              stroke={`url(#dv-latent-${idSuffix})`}
              strokeWidth="0.78"
              opacity="0.92"
            >
              {/* Wing spar & truss diagonals */}
              <path d="M 4 42 Q 26 12 68 8" strokeWidth="1.15" />
              <path d="M 4 42 L 66 26" strokeDasharray="2 2" strokeOpacity="0.75" />
              <path d="M 18 28 L 28 46 M 34 17 L 44 42 M 50 11 L 58 34" />
              <path d="M 12 46 Q 38 40 68 28" strokeOpacity="0.8" />
              {/* Shoulder pulley wheel & lever linkage */}
              <circle cx="8" cy="44" r="6" />
              <circle cx="8" cy="44" r="2" fill="#fff5d0" stroke="none" />
              <line x1="8" y1="38" x2="34" y2="17" strokeOpacity="0.7" />
              <line x1="14" y1="44" x2="44" y2="42" strokeOpacity="0.7" />
              <text
                x="36"
                y="60"
                fill="#fae2aa"
                stroke="none"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.7"
              >
                MACCHINA VOLANTE
              </text>
            </g>

            {/* Left Mid-Lower Margin (screen x=22..96, y=176..252):
                AUTHENTIC HORIZONTALLY MIRRORED LEFT-HANDED ITALIAN RENAISSANCE SCRIPT!
                Using translate(22, 0) scale(-1, 1) with textAnchor="end" keeps glyphs strictly
                inside screen x=[22..96] while horizontally mirrored exactly as Leonardo wrote! */}
            <g
              transform="translate(22, 0) scale(-1, 1)"
              fill={`url(#dv-latent-${idSuffix})`}
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              textAnchor="end"
              opacity="0.92"
            >
              <text x="0" y="186" fontSize="8.4" letterSpacing="0.3">
                Saper vedere
              </text>
              <text x="0" y="199" fontSize="7.8" letterSpacing="0.25" opacity="0.88">
                Uccello e moto
              </text>
              <text x="0" y="212" fontSize="7.6" letterSpacing="0.25" opacity="0.86">
                Natura non rompe
              </text>
              <text x="0" y="225" fontSize="7.6" letterSpacing="0.25" opacity="0.84">
                sua legge · φ
              </text>
              <text x="0" y="241" fontSize="9.2" fontWeight="600" opacity="0.94">
                Leonardo
              </text>
            </g>

            {/* Left Anatomical Proportion Gridlines (Vitruvian 1/8 head module ticks, x=18..34) */}
            <g stroke={`url(#dv-latent-${idSuffix})`} strokeWidth="0.6" opacity="0.76">
              <line x1="20" y1="168" x2="92" y2="168" strokeDasharray="2 3" />
              <line x1="20" y1="252" x2="92" y2="252" strokeDasharray="2 3" />
              <text
                x="22"
                y="264"
                fill="#f5d590"
                stroke="none"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.6"
              >
                1/8 CAPO · 1/4 CUBITO
              </text>
            </g>

            {/* Upper-Right Margin (x=248..322, y=86..162): Golden Spiral Fibonacci Squares Blueprint */}
            <g
              transform="translate(250, 92)"
              stroke={`url(#dv-latent-${idSuffix})`}
              strokeWidth="0.75"
              opacity="0.92"
            >
              {/* 68 x 42 Golden Rectangle subdivided into Fibonacci squares */}
              <rect x="0" y="0" width="68" height="42" />
              <line x1="42" y1="0" x2="42" y2="42" />
              <line x1="42" y1="26" x2="68" y2="26" />
              <line x1="52" y1="26" x2="52" y2="42" />
              <line x1="42" y1="32" x2="52" y2="32" />
              <path
                d="M 0 42 A 42 42 0 0 1 42 0 A 26 26 0 0 1 68 26 A 16 16 0 0 1 52 42 A 10 10 0 0 1 42 32 A 6 6 0 0 1 48 26"
                strokeWidth="1.25"
              />
              {/* Anatomical & Fibonacci proportion numerals */}
              <g
                fill="#ffefc4"
                stroke="none"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
              >
                <text x="21" y="23">13</text>
                <text x="55" y="15">8</text>
                <text x="60" y="36">5</text>
                <text x="47" y="39">3</text>
                <text x="34" y="54" letterSpacing="0.7">
                  SECTIO AUREA · 1:φ
                </text>
              </g>
            </g>

            {/* Right Mid-Lower Margin (screen x=248..322, y=184..252):
                Mirrored Codex Script + CODEX LEICESTER · 1490 archival stamp */}
            <g
              transform="translate(322, 0) scale(-1, 1)"
              fill={`url(#dv-latent-${idSuffix})`}
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              textAnchor="start"
              opacity="0.9"
            >
              <text x="0" y="190" fontSize="8.2" letterSpacing="0.3">
                Moto è causa
              </text>
              <text x="0" y="203" fontSize="7.8" letterSpacing="0.25" opacity="0.86">
                d’ogni vita
              </text>
              <text x="0" y="216" fontSize="7.4" letterSpacing="0.2" opacity="0.82">
                Proportio divina
              </text>
            </g>

            <g
              fill={`url(#dv-latent-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
              opacity="0.88"
            >
              <line x1="252" y1="224" x2="322" y2="224" stroke={`url(#dv-latent-${idSuffix})`} strokeWidth="0.6" strokeDasharray="2 2.5" />
              <text x="322" y="236" fontSize="6.4" letterSpacing="0.7">
                CODEX LEICESTER · 1490
              </text>
              <text x="322" y="247" fontSize="5.8" opacity="0.8" letterSpacing="0.6">
                VITRUVIUS · FIRENZE
              </text>
            </g>

            {/* Luminous latent Vitruvian perimeter ring (r=154, safe outside portrait center) */}
            <circle
              cx="172"
              cy="176"
              r="154"
              stroke={`url(#dv-latent-${idSuffix})`}
              strokeWidth="1.45"
              opacity="0.78"
            />
          </svg>
        </div>
      </>
    );
  },
  renderBackWatermark: ({ idSuffix }) => (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`dv-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8c4c2c" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#c9893e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#5c2b16" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      {/* Debossed Vitruvian circle-in-square + interlocking clockwork gears & golden spiral */}
      <g stroke={`url(#dv-back-seal-${idSuffix})`} strokeWidth="0.95">
        {/* Vitruvian Circle centered at navel (172, 236) */}
        <circle cx="172" cy="236" r="102" />
        <circle cx="172" cy="236" r="110" strokeDasharray="4 6" strokeWidth="0.7" />
        {/* Bottom-tangent Vitruvian Square (height=172 -> top=166, bottom=338) */}
        <rect x="86" y="166" width="172" height="172" strokeWidth="0.9" />
        {/* Proportional axes & Vitruvian spread diagonals */}
        <line x1="172" y1="134" x2="172" y2="338" strokeDasharray="2.5 4" strokeWidth="0.65" />
        <line x1="70" y1="236" x2="274" y2="236" strokeDasharray="2.5 4" strokeWidth="0.65" />
        <line x1="100" y1="166" x2="244" y2="306" strokeWidth="0.6" strokeOpacity="0.7" />
        <line x1="244" y1="166" x2="100" y2="306" strokeWidth="0.6" strokeOpacity="0.7" />

        {/* Interlocking mechanical gears */}
        <g transform="translate(148, 250)">
          <path d={WATERMARK_GEAR_LARGE} strokeWidth="0.85" />
          <circle cx="0" cy="0" r="27" strokeWidth="0.65" />
          <circle cx="0" cy="0" r="7" strokeWidth="0.75" />
          <line x1="-27" y1="0" x2="27" y2="0" strokeWidth="0.65" />
          <line x1="0" y1="-27" x2="0" y2="27" strokeWidth="0.65" />
        </g>
        <g transform="translate(206, 220)">
          <path d={WATERMARK_GEAR_SMALL} strokeWidth="0.8" />
          <circle cx="0" cy="0" r="15" strokeWidth="0.6" />
          <circle cx="0" cy="0" r="4.5" strokeWidth="0.7" />
        </g>

        {/* Golden Ratio Spiral sweeping across center */}
        <path
          d="M 118 286 A 64 64 0 0 1 182 222 A 40 40 0 0 1 222 262 A 24 24 0 0 1 198 286 A 15 15 0 0 1 183 271 A 9 9 0 0 1 192 262"
          strokeWidth="1.05"
        />
      </g>
    </svg>
  ),
};
