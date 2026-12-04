import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Flagship Masterpiece Craft — Euclid of Alexandria (UR · 欧几里得 · 公理与永恒)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Pentelic marble, brushed platinum-silver & compass-brass milled chassis (`ur-euclid-chassis`)
 *    with chamfered bevel and 6px platinum-sapphire-brass 3D edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=100..244, y=75..265`): strictly unobstructed oil-varnish sheen.
 *    - Layer 1 Permanent Plate: Milled geometric bevel borders, classical Greek compass-and-straightedge
 *      corner medallions, 15° drafting protractor rails, lower-left Pythagorean right-triangle square
 *      proof & brass compass dividers, subtle Golden Spiral arc, and `a² + b² = c² · Q.E.D.`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Elements Book I Prop. 47 complete
 *      windmill proof construction, 3D Platonic icosahedron wireframe, Greek `ΣΤΟΙΧΕΙΑ · ΒΙΒΛΙΟΝ Αʹ`,
 *      `Ὅπερ ἔδει δεῖξαι (Q.E.D.)`, and prime infinitude proof notation.
 *    - Back Watermark: Debossed Alexandrian compass, inscribed equilateral triangle & dodecahedron.
 */
export const EUCLID_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'euclid-elements-ur',
  label: '欧几里得《几何原本》亚历山大白金蓝金典藏工艺',
  chassisClassName: 'ur-euclid-chassis',
  chassisShadow:
    '0 28px 60px rgba(12, 22, 42, 0.36), 0 8px 20px rgba(14, 26, 48, 0.24), 0 0 0 1px rgba(76, 109, 153, 0.78), 0 0 34px rgba(148, 192, 240, 0.28)',
  backChassisShadow:
    '0 26px 54px rgba(16, 26, 46, 0.26), 0 8px 18px rgba(16, 26, 46, 0.16), 0 0 0 1px rgba(76, 109, 153, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.84,
    portraitVarnishStrength: 0.4,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#4c6d99',
      highlight: '#edf4fc',
      shadow: '#1c2d4a',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(10, 22, 46, 0.93), rgba(26, 52, 92, 0.88))',
    badgeBorder: 'rgba(198, 222, 248, 0.85)',
    nameplateBorder: 'rgba(186, 212, 240, 0.56)',
  },
  backTheme: {
    paperBackground: '#f4f5f7',
    outerBorderColor: 'rgba(28, 45, 74, 0.34)',
    innerBorderColor: 'rgba(76, 109, 153, 0.44)',
    badgeGradient: 'linear-gradient(135deg, #213a63, #4c6d99)',
    badgeBorderColor: '#1c2d4a',
    accentTextColor: '#294875',
    archiveStamp: 'ALEXANDRIA · STOICHEIA',
  },
  renderFrontPlate: ({ idSuffix }) => {
    // 15-degree drafting protractor rail marks along left & right vertical rails (x=13.5..22, x=322..330.5)
    const railDegs = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT MILLED PLATINUM-BRASS GEOMETRIC ENGRAVINGS ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`eu-plat-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5f9ff" stopOpacity="0.94" />
              <stop offset="38%" stopColor="#a7c4e6" stopOpacity="0.72" />
              <stop offset="72%" stopColor="#ebd396" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#4c6d99" stopOpacity="0.68" />
            </linearGradient>

            <linearGradient id={`eu-brass-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff5d6" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#d9b96c" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#8c6d2c" stopOpacity="0.74" />
            </linearGradient>

            <linearGradient id={`eu-sapphire-sq-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#b8d9ff" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#264778" stopOpacity="0.12" />
            </linearGradient>

            <linearGradient id={`eu-gold-sq-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff1c4" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#b8923e" stopOpacity="0.1" />
            </linearGradient>

            <linearGradient id={`eu-spiral-${idSuffix}`} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e8f3ff" stopOpacity="0.18" />
              <stop offset="45%" stopColor="#d7e8fb" stopOpacity="0.64" />
              <stop offset="82%" stopColor="#f2d994" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#fff9e6" stopOpacity="0.92" />
            </linearGradient>
          </defs>

          {/* Milled double bevel border & recessed trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(8, 16, 32, 0.62)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#eu-plat-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#cfe2f7"
            strokeWidth="0.65"
            strokeOpacity="0.38"
          />

          {/* Classical Greek geometric compass-and-straightedge corner medallions */}
          <g stroke={`url(#eu-plat-${idSuffix})`} strokeWidth="1.1" opacity="0.9">
            {/* Top-Left Medallion */}
            <path d="M 10 42 L 10 10 L 42 10" strokeWidth="1.3" />
            <path d="M 15 33 L 15 15 L 33 15" strokeWidth="0.7" opacity="0.6" />
            <circle cx="22" cy="22" r="5.5" strokeWidth="0.8" />
            <circle cx="22" cy="22" r="1.5" fill="#f5e1a8" stroke="none" />
            <line x1="22" y1="13" x2="22" y2="31" strokeWidth="0.55" opacity="0.55" />
            <line x1="13" y1="22" x2="31" y2="22" strokeWidth="0.55" opacity="0.55" />
            <path d="M 16 40 L 22 40 L 22 36 L 18 36" strokeWidth="0.75" opacity="0.65" />

            {/* Top-Right Medallion */}
            <path d="M 302 10 L 334 10 L 334 42" strokeWidth="1.3" />
            <path d="M 311 15 L 329 15 L 329 33" strokeWidth="0.7" opacity="0.6" />
            <circle cx="322" cy="22" r="5.5" strokeWidth="0.8" />
            <circle cx="322" cy="22" r="1.5" fill="#f5e1a8" stroke="none" />
            <line x1="322" y1="13" x2="322" y2="31" strokeWidth="0.55" opacity="0.55" />
            <line x1="313" y1="22" x2="331" y2="22" strokeWidth="0.55" opacity="0.55" />
            <path d="M 328 40 L 322 40 L 322 36 L 326 36" strokeWidth="0.75" opacity="0.65" />

            {/* Bottom-Left Medallion */}
            <path d="M 10 464 L 10 496 L 42 496" strokeWidth="1.3" />
            <path d="M 15 473 L 15 491 L 33 491" strokeWidth="0.7" opacity="0.6" />
            <circle cx="22" cy="484" r="5.5" strokeWidth="0.8" />
            <circle cx="22" cy="484" r="1.5" fill="#f5e1a8" stroke="none" />

            {/* Bottom-Right Medallion */}
            <path d="M 302 496 L 334 496 L 334 464" strokeWidth="1.3" />
            <path d="M 311 491 L 329 491 L 329 473" strokeWidth="0.7" opacity="0.6" />
            <circle cx="322" cy="484" r="5.5" strokeWidth="0.8" />
            <circle cx="322" cy="484" r="1.5" fill="#f5e1a8" stroke="none" />
          </g>

          {/* Outer Euclidean perimeter circle (r=154 centered at 172,176 — strictly outside portrait x=100..244, y=75..265) */}
          <circle
            cx="172"
            cy="176"
            r="154"
            stroke="#bcd7f5"
            strokeWidth="0.7"
            strokeDasharray="3 6"
            opacity="0.34"
          />
          {/* Subtle top-crown straightedge & cardinal compass ticks (y=18..48) */}
          <g stroke="#e6d39c" strokeOpacity="0.42" strokeWidth="0.75">
            <line x1="126" y1="19" x2="218" y2="19" />
            <circle cx="172" cy="19" r="2.2" fill="#edf4fc" stroke="none" opacity="0.72" />
            <line x1="149" y1="16" x2="149" y2="22" />
            <line x1="195" y1="16" x2="195" y2="22" />
          </g>

          {/* 15-degree drafting protractor ticks along left & right vertical rails */}
          <g stroke="#cde1f7" strokeWidth="0.75">
            {railDegs.map((deg, idx) => {
              const y = 92 + idx * 18;
              const isMajor = deg % 30 === 0;
              return (
                <React.Fragment key={deg}>
                  <line
                    x1="13.5"
                    y1={y}
                    x2={isMajor ? 22 : 18}
                    y2={y}
                    strokeOpacity={isMajor ? 0.56 : 0.34}
                  />
                  <line
                    x1="330.5"
                    y1={y}
                    x2={isMajor ? 322 : 326}
                    y2={y}
                    strokeOpacity={isMajor ? 0.56 : 0.34}
                  />
                  {isMajor && deg !== 90 && (
                    <text
                      x="25"
                      y={y + 2.3}
                      fill="#cfe2f7"
                      fillOpacity="0.34"
                      fontSize="5.6"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {deg}°
                    </text>
                  )}
                </React.Fragment>
              );
            })}
          </g>

          {/* Subtle Golden Spiral (φ) arc nestled cleanly in right-lower perimeter (outside portrait center) */}
          <g transform="translate(248, 258)" opacity="0.82">
            {/* Golden ratio rectangle guides (55 x 34 scaled) */}
            <rect
              x="0"
              y="0"
              width="72"
              height="44.5"
              stroke="#bfd8f5"
              strokeWidth="0.55"
              strokeOpacity="0.28"
            />
            <line x1="44.5" y1="0" x2="44.5" y2="44.5" stroke="#bfd8f5" strokeWidth="0.5" strokeOpacity="0.26" />
            <line x1="44.5" y1="27.5" x2="72" y2="27.5" stroke="#bfd8f5" strokeWidth="0.5" strokeOpacity="0.26" />
            <line x1="55" y1="27.5" x2="55" y2="44.5" stroke="#bfd8f5" strokeWidth="0.5" strokeOpacity="0.24" />
            {/* True quarter-circle Fibonacci/Golden Spiral path */}
            <path
              d="M 0 44.5 A 44.5 44.5 0 0 1 44.5 0 A 27.5 27.5 0 0 1 72 27.5 A 17 17 0 0 1 55 44.5 A 10.5 10.5 0 0 1 44.5 34 A 6.5 6.5 0 0 1 51 27.5"
              stroke={`url(#eu-spiral-${idSuffix})`}
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <circle cx="51" cy="31.5" r="1.4" fill="#fff5d4" opacity="0.88" />
          </g>

          {/* ===== LOWER-LEFT INSCRIBED PYTHAGOREAN RIGHT-TRIANGLE SQUARE PROOF & BRASS COMPASS DIVIDERS ===== */}
          <g transform="translate(22, 276)">
            {/* Right triangle (legs a=18, b=24, hypotenuse c=30; right angle at (26, 36)) */}
            {/* Square on vertical leg a (left side): (8, 18) to (26, 36) */}
            <polygon
              points="26,18 26,36 8,36 8,18"
              fill={`url(#eu-sapphire-sq-${idSuffix})`}
              stroke="#b7d7f7"
              strokeWidth="0.85"
              strokeOpacity="0.82"
            />
            {/* Square on horizontal leg b (bottom): (26, 36) to (50, 60) */}
            <polygon
              points="26,36 50,36 50,60 26,60"
              fill={`url(#eu-gold-sq-${idSuffix})`}
              stroke="#ebd28c"
              strokeWidth="0.85"
              strokeOpacity="0.82"
            />
            {/* Square on hypotenuse c from (26,18) to (50,36): outward normal (+18, -24) */}
            <polygon
              points="26,18 50,36 68,12 44,-6"
              fill={`url(#eu-sapphire-sq-${idSuffix})`}
              stroke="#edf5ff"
              strokeWidth="1"
              strokeOpacity="0.9"
            />
            {/* Euclid Book I Prop. 47 altitude division dividing hypotenuse square into a² + b² */}
            <line
              x1="26"
              y1="36"
              x2="52.9"
              y2="0.1"
              stroke="#f7e2a4"
              strokeWidth="0.7"
              strokeDasharray="2 2.2"
              opacity="0.78"
            />
            {/* Core 3-4-5 right triangle highlighted */}
            <polygon
              points="26,18 26,36 50,36"
              fill="rgba(237, 244, 252, 0.16)"
              stroke="#ffffff"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            {/* Right-angle square marker */}
            <polyline points="26,31 31,31 31,36" stroke="#ffefc0" strokeWidth="0.85" />

            {/* Articulated Alexandrian Brass Drafting Compass Dividers */}
            <g transform="translate(74, 4)">
              {/* Swept calibration arc behind compass legs */}
              <path
                d="M -6 48 A 28 28 0 0 0 32 48"
                stroke="#cfe3fa"
                strokeWidth="0.7"
                strokeDasharray="2.5 3"
                opacity="0.65"
              />
              {/* Compass top handle & precision circular hinge */}
              <line x1="13" y1="-2" x2="13" y2="5" stroke={`url(#eu-brass-${idSuffix})`} strokeWidth="2" strokeLinecap="round" />
              <circle
                cx="13"
                cy="9"
                r="4.2"
                fill="rgba(24, 42, 74, 0.85)"
                stroke={`url(#eu-brass-${idSuffix})`}
                strokeWidth="1.5"
              />
              <circle cx="13" cy="9" r="1.4" fill="#fff4cf" />
              {/* Left needle leg */}
              <path
                d="M 10.6 12.6 L 1.2 46 L -0.4 53.5 L 3.8 46.5 L 12.2 13.2 Z"
                fill={`url(#eu-brass-${idSuffix})`}
                stroke="#fff4d2"
                strokeWidth="0.45"
              />
              {/* Right drafting stylus leg */}
              <path
                d="M 15.4 12.6 L 24.8 46 L 26.4 53.5 L 22.2 46.5 L 13.8 13.2 Z"
                fill={`url(#eu-brass-${idSuffix})`}
                stroke="#fff4d2"
                strokeWidth="0.45"
              />
              {/* Brass cross-wing tension arc */}
              <path d="M 5.5 29 Q 13 33 20.5 29" stroke="#f5df9e" strokeWidth="0.9" />
              <circle cx="26.4" cy="53.5" r="1.3" fill="#ffffff" />
            </g>
          </g>

          {/* Primary Euclidean Theorem engraved cleanly above nameplate */}
          <text
            x="322"
            y="333"
            fill="#eef5ff"
            fillOpacity="0.82"
            fontSize="8.8"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="1.15"
          >
            a² + b² = c² · Q.E.D.
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in platinum-sapphire & brass relief on grazing tilt!
            Portrait zone (x=100..244, y=75..265) remains strictly clean. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`eu-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="36%" stopColor="#b9daff" stopOpacity="0.92" />
                <stop offset="68%" stopColor="#f2d68d" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#d8ebff" stopOpacity="0.94" />
              </linearGradient>
            </defs>

            {/* Top-Right Margin (x=248..326, y=82..176): Elements Book I Prop. 47 Complete Construction Diagram */}
            <g
              transform="translate(248, 86)"
              stroke={`url(#eu-latent-${idSuffix})`}
              strokeWidth="0.8"
              opacity="0.92"
            >
              {/* Right triangle ABC: A=(34,26), B=(18,46), C=(56,46) */}
              <polygon points="34,26 18,46 56,46" strokeWidth="1" />
              {/* Square on AB (left-up) */}
              <polygon points="34,26 18,46 -2,30 14,10" strokeOpacity="0.8" />
              {/* Square on AC (right-up) */}
              <polygon points="34,26 56,46 76,24 54,4" strokeOpacity="0.8" />
              {/* Square on BC (bottom) */}
              <polygon points="18,46 56,46 56,84 18,84" strokeOpacity="0.86" />
              {/* Perpendicular AL dividing hypotenuse square */}
              <line x1="34" y1="26" x2="34" y2="84" strokeDasharray="2 2" />
              {/* Auxiliary congruence lines FC & AD */}
              <line x1="14" y1="10" x2="56" y2="46" strokeDasharray="1.8 2.2" strokeOpacity="0.65" />
              <line x1="34" y1="26" x2="18" y2="84" strokeDasharray="1.8 2.2" strokeOpacity="0.65" />
              <circle cx="34" cy="26" r="1.4" fill="#fff7d8" stroke="none" />
              <text
                x="34"
                y="21"
                fill="#edf5ff"
                stroke="none"
                fontSize="6.5"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                textAnchor="middle"
              >
                A
              </text>
              <text
                x="12"
                y="51"
                fill="#edf5ff"
                stroke="none"
                fontSize="6.2"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
              >
                B
              </text>
              <text
                x="59"
                y="51"
                fill="#edf5ff"
                stroke="none"
                fontSize="6.2"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
              >
                C
              </text>
              <text
                x="37"
                y="94"
                fill="#f5df9c"
                stroke="none"
                fontSize="5.8"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                LIB. I · PROP. XLVII
              </text>
            </g>

            {/* Left Margin (x=20..94, y=92..182): Projected 3D Platonic Icosahedron Wireframe */}
            <g
              transform="translate(57, 134)"
              stroke={`url(#eu-latent-${idSuffix})`}
              strokeWidth="0.78"
              opacity="0.9"
            >
              {/* Outer hexagonal silhouette of projected icosahedron */}
              <polygon points="0,-31 27,-15.5 27,15.5 0,31 -27,15.5 -27,-15.5" />
              {/* Front central triangle */}
              <polygon points="0,-16 14,9 -14,9" strokeWidth="0.95" />
              {/* Connecting front struts */}
              <line x1="0" y1="-31" x2="0" y2="-16" />
              <line x1="27" y1="-15.5" x2="0" y2="-16" />
              <line x1="-27" y1="-15.5" x2="0" y2="-16" />
              <line x1="27" y1="-15.5" x2="14" y2="9" />
              <line x1="27" y1="15.5" x2="14" y2="9" />
              <line x1="0" y1="31" x2="14" y2="9" />
              <line x1="0" y1="31" x2="-14" y2="9" />
              <line x1="-27" y1="15.5" x2="-14" y2="9" />
              <line x1="-27" y1="-15.5" x2="-14" y2="9" />
              {/* Back-face dashed hidden triangle */}
              <polygon
                points="0,16 14,-9 -14,-9"
                strokeDasharray="2 2.2"
                strokeOpacity="0.48"
              />
              <text
                x="0"
                y="42"
                fill="#d8ebff"
                stroke="none"
                fontSize="5.6"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.7"
              >
                ICOSAHEDRON · XIII.16
              </text>
            </g>

            {/* Left Lower-Mid Margin (x=22..96, y=206..258): Infinitude of Primes Proof Notation (Book IX Prop. 20) */}
            <g
              fill={`url(#eu-latent-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              opacity="0.88"
            >
              <text x="22" y="216" fontSize="6.4" letterSpacing="0.5">
                LIB. IX · PROP. XX
              </text>
              <text x="22" y="229" fontSize="7.4" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">
                N = p₁·p₂···pₙ + 1
              </text>
              <text x="22" y="241" fontSize="6.6">
                ∃ q | N, q ∉ {'{'}pᵢ{'}'}
              </text>
              <text x="22" y="253" fontSize="6.2" opacity="0.8">
                |P| = ∞ · POST. I–V
              </text>
            </g>

            {/* Right Mid-Lower Margin (x=246..322, y=202..252): Greek Classical Elements Inscriptions */}
            <g
              fill={`url(#eu-latent-${idSuffix})`}
              fontFamily="Cormorant Garamond, Georgia, serif"
              textAnchor="end"
            >
              <text x="322" y="206" fontSize="8.8" letterSpacing="1" fontWeight="600" opacity="0.92">
                ΣΤΟΙΧΕΙΑ · ΒΙΒΛΙΟΝ Αʹ
              </text>
              <text x="322" y="220" fontSize="8.2" fontStyle="italic" letterSpacing="0.5" opacity="0.88">
                Ὅπερ ἔδει δεῖξαι (Q.E.D.)
              </text>
              <text
                x="322"
                y="233"
                fontSize="6.8"
                fontFamily="JetBrains Mono, monospace"
                opacity="0.82"
              >
                φ = (1 + √5) / 2
              </text>
              <text
                x="322"
                y="245"
                fontSize="6.5"
                fontFamily="JetBrains Mono, monospace"
                opacity="0.78"
              >
                ALEXANDRIA · c. 300 BCE
              </text>
            </g>

            {/* Outer perimeter luminous latent circle accent (r=154, safe outside portrait center) */}
            <circle
              cx="172"
              cy="176"
              r="154"
              stroke={`url(#eu-latent-${idSuffix})`}
              strokeWidth="1.5"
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
        <linearGradient id={`eu-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#264470" stopOpacity="0.16" />
          <stop offset="50%" stopColor="#5e83b5" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#a88b48" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      {/* Debossed Alexandrian compass, equilateral triangle inscribed in circle & dodecahedron watermark */}
      <g stroke={`url(#eu-back-seal-${idSuffix})`} strokeWidth="0.95">
        {/* Circumscribed circle & dashed measurement ring */}
        <circle cx="172" cy="244" r="106" strokeDasharray="4 6" />
        <circle cx="172" cy="244" r="90" />
        {/* Inscribed Equilateral Triangle (Elements Book I Prop. 1 / Book IV Prop. 2) */}
        <polygon points="172,154 250,289 94,289" strokeWidth="1" />
        {/* Projected Dodecahedron pentagonal core & radial spokes */}
        <polygon points="172,196 218,229 200,283 144,283 126,229" strokeWidth="0.85" />
        <polygon
          points="172,216 199,235 189,267 155,267 145,235"
          strokeWidth="0.7"
          strokeDasharray="2.5 2.5"
        />
        <line x1="172" y1="196" x2="172" y2="216" strokeWidth="0.7" />
        <line x1="218" y1="229" x2="199" y2="235" strokeWidth="0.7" />
        <line x1="200" y1="283" x2="189" y2="267" strokeWidth="0.7" />
        <line x1="144" y1="283" x2="155" y2="267" strokeWidth="0.7" />
        <line x1="126" y1="229" x2="145" y2="235" strokeWidth="0.7" />
        {/* Alexandrian drafting compass centered at apex */}
        <circle cx="172" cy="182" r="6" />
        <line x1="168" y1="187" x2="132" y2="306" strokeWidth="1.1" />
        <line x1="176" y1="187" x2="212" y2="306" strokeWidth="1.1" />
        <path d="M 142 266 Q 172 280 202 266" strokeWidth="0.85" />
      </g>
    </svg>
  ),
};
