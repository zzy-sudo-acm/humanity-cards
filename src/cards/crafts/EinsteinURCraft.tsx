import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Flagship Masterpiece Craft — Albert Einstein (UR · 爱因斯坦 · 时空的重构)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Relativistic obsidian-titanium & mercury-cyan brushed chassis (`ur-einstein-chassis`)
 *    with chamfered bevel and 6px mercury-titanium 3D edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=100..244, y=75..265`): strictly protected oil-varnish sheen.
 *    - Layer 1 Permanent Plate: Milled obsidian-titanium borders, warped relativistic spacetime
 *      metric grid hugging outer margins (masked off portrait center), lower-left glowing
 *      Einstein Ring gravitational lens & curved starlight ray arcs, plus engraved field equation
 *      `Gμν + Λgμν = (8πG/c⁴) Tμν` & `E = mc²`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Minkowski spacetime light-cone
 *      diagram (`ds² = −c²dt² + dx²`), curved geodesic worldlines, Schwarzschild radius
 *      `r_s = 2GM/c²`, Lorentz factor `γ = 1/√(1−v²/c²)`, and `ANNUS MIRABILIS · 1905`.
 *    - Back Watermark: Debossed 3D curved spacetime gravitational funnel wireframe + Einstein Ring.
 */
export const EINSTEIN_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'einstein-relativity-ur',
  label: '爱因斯坦《广义相对论》水银钛金时空透镜典藏工艺',
  chassisClassName: 'ur-einstein-chassis',
  chassisShadow:
    '0 28px 60px rgba(8, 12, 26, 0.42), 0 8px 20px rgba(10, 16, 32, 0.28), 0 0 0 1px rgba(96, 134, 182, 0.78), 0 0 36px rgba(146, 206, 255, 0.26)',
  backChassisShadow:
    '0 26px 54px rgba(12, 18, 34, 0.28), 0 8px 18px rgba(12, 18, 34, 0.18), 0 0 0 1px rgba(74, 95, 130, 0.62)',
  optical: {
    diffractionStrength: 0.94,
    specularStrength: 0.98,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.9,
    portraitVarnishStrength: 0.4,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#4a5f82',
      highlight: '#d8eeff',
      shadow: '#161e2e',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(10, 14, 28, 0.94), rgba(28, 42, 72, 0.88))',
    badgeBorder: 'rgba(180, 224, 255, 0.86)',
    nameplateBorder: 'rgba(156, 212, 252, 0.56)',
  },
  backTheme: {
    paperBackground: '#f3f4f6',
    outerBorderColor: 'rgba(22, 30, 46, 0.34)',
    innerBorderColor: 'rgba(74, 95, 130, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #1d2942, #4a5f82)',
    badgeBorderColor: '#161e2e',
    accentTextColor: '#253b63',
    archiveStamp: 'BERN 1905 · PRUSSIAN ACADEMY 1915',
  },
  renderFrontPlate: ({ idSuffix }) => {
    // Generate outer-margin warped relativistic spacetime metric curves (Gaussian deflection around center)
    const cx = 172;
    const cy = 172;
    const warpPoint = (x: number, y: number): { x: number; y: number } => {
      const dx = x - cx;
      const dy = y - cy;
      const r2 = dx * dx + dy * dy;
      const pull = 28 * Math.exp(-r2 / 14500);
      const r = Math.hypot(dx, dy) || 1;
      // Subtle gravitational metric bend pulling lines smoothly inward around the central mass well
      return {
        x: x - (dx / r) * pull * 0.45,
        y: y + pull * 0.52,
      };
    };

    const buildHorizontalGeodesic = (baseY: number): string => {
      const pts: string[] = [];
      for (let i = 0; i <= 24; i++) {
        const x = 14 + (316 * i) / 24;
        const p = warpPoint(x, baseY);
        pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const buildVerticalGeodesic = (baseX: number): string => {
      const pts: string[] = [];
      for (let i = 0; i <= 28; i++) {
        const y = 14 + (334 * i) / 28;
        const p = warpPoint(baseX, y);
        pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const horizontalYs = [32, 56, 84, 118, 156, 198, 240, 276, 308];
    const verticalXs = [32, 58, 86, 258, 286, 312];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT MERCURY-TITANIUM SPACETIME METRIC & EINSTEIN RING ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`ein-merc-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#eff8ff" stopOpacity="0.94" />
              <stop offset="34%" stopColor="#8cbce6" stopOpacity="0.72" />
              <stop offset="68%" stopColor="#ffe8b0" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#3c547a" stopOpacity="0.68" />
            </linearGradient>

            <linearGradient id={`ein-ring-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="30%" stopColor="#9ce0ff" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#ffe4a3" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#7fb8ff" stopOpacity="0.92" />
            </linearGradient>

            <radialGradient id={`ein-core-${idSuffix}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#040710" stopOpacity="0.96" />
              <stop offset="56%" stopColor="#0b1326" stopOpacity="0.9" />
              <stop offset="82%" stopColor="#72b9f0" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#ffe3a2" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`ein-portrait-cutout-${idSuffix}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#000000" />
              <stop offset="76%" stopColor="#000000" />
              <stop offset="93%" stopColor="#777777" />
              <stop offset="100%" stopColor="#ffffff" />
            </radialGradient>

            {/* Strict face-protection mask: keeps x=100..244, y=75..265 cleanly unobstructed with soft feather */}
            <mask id={`ein-grid-mask-${idSuffix}`}>
              <rect x="0" y="0" width="344" height="506" fill="#ffffff" />
              <ellipse
                cx="172"
                cy="170"
                rx="104"
                ry="126"
                fill={`url(#ein-portrait-cutout-${idSuffix})`}
              />
            </mask>
          </defs>

          {/* Milled mercury-titanium outer bevel & recessed trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(6, 10, 22, 0.68)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#ein-merc-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#b6dcfa"
            strokeWidth="0.65"
            strokeOpacity="0.34"
          />

          {/* Precision optical interferometer corner brackets */}
          <g stroke={`url(#ein-merc-${idSuffix})`} strokeWidth="1.2" opacity="0.92">
            {/* Top-Left */}
            <path d="M 10 40 L 10 10 L 40 10" />
            <path d="M 15 30 L 15 15 L 30 15" strokeWidth="0.65" opacity="0.58" />
            <circle cx="20" cy="20" r="1.6" fill="#d8eeff" stroke="none" />
            <circle cx="20" cy="20" r="4.5" strokeWidth="0.55" opacity="0.5" />

            {/* Top-Right */}
            <path d="M 304 10 L 334 10 L 334 40" />
            <path d="M 314 15 L 329 15 L 329 30" strokeWidth="0.65" opacity="0.58" />
            <circle cx="324" cy="20" r="1.6" fill="#d8eeff" stroke="none" />
            <circle cx="324" cy="20" r="4.5" strokeWidth="0.55" opacity="0.5" />

            {/* Bottom-Left */}
            <path d="M 10 466 L 10 496 L 40 496" />
            <path d="M 15 476 L 15 491 L 30 491" strokeWidth="0.65" opacity="0.58" />
            <circle cx="20" cy="486" r="1.6" fill="#ffe6ab" stroke="none" />

            {/* Bottom-Right */}
            <path d="M 304 496 L 334 496 L 334 466" />
            <path d="M 314 491 L 329 491 L 329 476" strokeWidth="0.65" opacity="0.58" />
            <circle cx="324" cy="486" r="1.6" fill="#ffe6ab" stroke="none" />
          </g>

          {/* Warped Relativistic Spacetime Metric Grid hugging the outer margins (portrait zone strictly masked clear!) */}
          <g mask={`url(#ein-grid-mask-${idSuffix})`} opacity="0.44">
            {horizontalYs.map((y) => (
              <path
                key={`hg-${y}`}
                d={buildHorizontalGeodesic(y)}
                stroke="#9bc8f0"
                strokeWidth="0.65"
                strokeOpacity="0.62"
              />
            ))}
            {verticalXs.map((x) => (
              <path
                key={`vg-${x}`}
                d={buildVerticalGeodesic(x)}
                stroke="#9bc8f0"
                strokeWidth="0.65"
                strokeOpacity="0.58"
              />
            ))}
          </g>

          {/* Relativistic vernier coordinate ticks along left & right rails */}
          <g stroke="#b8dcfa" strokeOpacity="0.38" strokeWidth="0.75">
            {[114, 138, 162, 186, 210, 234, 258].map((y, idx) => (
              <React.Fragment key={y}>
                <line x1="13.5" y1={y} x2={idx % 2 === 0 ? 20.5 : 17} y2={y} />
                <line x1="330.5" y1={y} x2={idx % 2 === 0 ? 323.5 : 327} y2={y} />
              </React.Fragment>
            ))}
          </g>

          {/* ===== LOWER-LEFT GLOWING EINSTEIN RING GRAVITATIONAL LENS & CURVED STARLIGHT RAY ARCS ===== */}
          <g transform="translate(64, 310)">
            {/* Curved background starlight rays deflecting symmetrically around the gravitational lens */}
            <path
              d="M -46 -19 Q -8 -22 14 -13 T 76 -4"
              stroke="#cde9ff"
              strokeWidth="0.95"
              strokeOpacity="0.68"
              strokeLinecap="round"
            />
            <path
              d="M -46 -11 Q -12 -14 10 -22 T 64 -24"
              stroke="#ffe7b0"
              strokeWidth="0.75"
              strokeDasharray="2.5 3"
              strokeOpacity="0.56"
            />
            <path
              d="M -46 19 Q -8 22 14 13 T 76 4"
              stroke="#cde9ff"
              strokeWidth="0.95"
              strokeOpacity="0.68"
              strokeLinecap="round"
            />
            <path
              d="M -46 11 Q -12 14 10 22 T 64 24"
              stroke="#ffe7b0"
              strokeWidth="0.75"
              strokeDasharray="2.5 3"
              strokeOpacity="0.56"
            />

            {/* Soft gravitational lensing halo */}
            <circle cx="0" cy="0" r="28" fill={`url(#ein-core-${idSuffix})`} />

            {/* Event-horizon dark central mass */}
            <circle cx="0" cy="0" r="10.5" fill="#070c18" stroke="#89c4f2" strokeWidth="0.65" strokeOpacity="0.55" />

            {/* Primary Double-Arc Einstein Ring with subtle chromatic offset */}
            <circle
              cx="0"
              cy="0"
              r="18.5"
              stroke={`url(#ein-ring-${idSuffix})`}
              strokeWidth="1.75"
              opacity="0.94"
            />
            <circle
              cx="0"
              cy="0"
              r="21.5"
              stroke="#9cdbff"
              strokeWidth="0.65"
              strokeDasharray="16 8 10 12"
              opacity="0.62"
            />
            {/* Opposing gravitational-lens photon cusps */}
            <path
              d="M -14.5 -11.5 A 18.5 18.5 0 0 1 11.5 -14.5"
              stroke="#ffffff"
              strokeWidth="2.3"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M 14.5 11.5 A 18.5 18.5 0 0 1 -11.5 14.5"
              stroke="#ffe8ad"
              strokeWidth="2.1"
              strokeLinecap="round"
              opacity="0.86"
            />
            <circle cx="-13" cy="-13" r="1.8" fill="#ffffff" />
            <circle cx="13" cy="13" r="1.6" fill="#ffefc2" />
          </g>

          {/* Engraved General Relativity Field Equation & Mass-Energy Equivalence above nameplate */}
          <text
            x="322"
            y="320"
            fill="#d4ebff"
            fillOpacity="0.78"
            fontSize="7.4"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="0.55"
          >
            Gμν + Λgμν = (8πG/c⁴) Tμν
          </text>
          <text
            x="322"
            y="336"
            fill="#fff0c6"
            fillOpacity="0.88"
            fontSize="10.2"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
            fontWeight="600"
            textAnchor="end"
            letterSpacing="1.2"
          >
            E = mc²
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in mercury-cyan & starlight-gold relief on grazing tilt!
            Portrait zone (x=100..244, y=75..265) remains strictly clean. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`ein-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="34%" stopColor="#9cdbff" stopOpacity="0.92" />
                <stop offset="68%" stopColor="#ffe5a3" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#b8dcff" stopOpacity="0.94" />
              </linearGradient>
            </defs>

            {/* Left Margin (x=18..96, y=94..216): Minkowski Spacetime Light-Cone Diagram */}
            <g
              transform="translate(56, 148)"
              stroke={`url(#ein-latent-${idSuffix})`}
              strokeWidth="0.82"
              opacity="0.92"
            >
              {/* Vertical time axis (ct) & horizontal space axis (x) */}
              <line x1="0" y1="-44" x2="0" y2="44" strokeDasharray="2.5 2.5" strokeOpacity="0.7" />
              <line x1="-34" y1="0" x2="34" y2="0" strokeOpacity="0.65" />
              {/* 45° Null light-cone boundaries */}
              <line x1="-28" y1="-28" x2="28" y2="28" strokeWidth="1" />
              <line x1="28" y1="-28" x2="-28" y2="28" strokeWidth="1" />
              {/* Upper Future Light Cone & Lower Past Light Cone ellipses */}
              <ellipse cx="0" cy="-28" rx="28" ry="7.2" strokeWidth="0.95" />
              <ellipse cx="0" cy="28" rx="28" ry="7.2" strokeWidth="0.95" />
              {/* Curved timelike observer worldline passing through present event */}
              <path
                d="M -6 36 C -11 18, 9 -14, 5 -35"
                stroke="#ffebb0"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              <circle cx="0" cy="0" r="2.2" fill="#ffffff" stroke="none" />
              <text
                x="5"
                y="-40"
                fill="#dff1ff"
                stroke="none"
                fontSize="6.5"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
              >
                ct
              </text>
              <text
                x="28"
                y="-4"
                fill="#dff1ff"
                stroke="none"
                fontSize="6.2"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
              >
                x
              </text>
              <text
                x="0"
                y="50"
                fill="#e2f2ff"
                stroke="none"
                fontSize="5.8"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.4"
              >
                ds² = −c²dt² + dx²
              </text>
            </g>

            {/* Left Lower-Mid Margin (x=20..96, y=220..258): Time Dilation & Light Speed Constant */}
            <g
              fill={`url(#ein-latent-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              opacity="0.86"
            >
              <text x="22" y="228" fontSize="6.4" letterSpacing="0.5">
                Δt′ = γ · Δt
              </text>
              <text x="22" y="241" fontSize="6.1" opacity="0.84">
                c = 2.998×10⁸ m/s
              </text>
              <text x="22" y="254" fontSize="6.1" opacity="0.78">
                NULL GEODESIC
              </text>
            </g>

            {/* Right Margin (x=246..324, y=92..182): Curved Geodesic Worldlines & Schwarzschild Horizon */}
            <g
              transform="translate(286, 134)"
              stroke={`url(#ein-latent-${idSuffix})`}
              strokeWidth="0.8"
              opacity="0.92"
            >
              <circle cx="0" cy="0" r="9" strokeDasharray="2 2" />
              <circle cx="0" cy="0" r="3" fill="#ffeab2" stroke="none" />
              {/* Bending photon geodesic worldlines */}
              <path d="M -34 -24 Q -2 -18 34 -26" />
              <path d="M -34 -12 Q -4 -16 34 -10" strokeWidth="1" />
              <path d="M -34 12 Q -4 16 34 10" strokeWidth="1" />
              <path d="M -34 24 Q -2 18 34 26" />
              <text
                x="0"
                y="40"
                fill="#ffeab2"
                stroke="none"
                fontSize="6.2"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.5"
              >
                r_s = 2GM / c²
              </text>
            </g>

            {/* Right Mid-Lower Margin (x=246..322, y=198..256): Lorentz Factor & Annus Mirabilis */}
            <g
              fill={`url(#ein-latent-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
            >
              <text x="322" y="204" fontSize="6.7" letterSpacing="0.4" opacity="0.92">
                γ = 1 / √(1 − v²/c²)
              </text>
              <text
                x="322"
                y="219"
                fontSize="7.4"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.8"
                opacity="0.9"
              >
                ANNUS MIRABILIS · 1905
              </text>
              <text x="322" y="233" fontSize="6.4" letterSpacing="0.6" opacity="0.82">
                PRUSSIAN ACADEMY · 1915
              </text>
              <text x="322" y="246" fontSize="6.4" letterSpacing="0.5" opacity="0.78">
                Rμν − ½Rgμν = 8πG/c⁴ Tμν
              </text>
            </g>

            {/* Subtle top-margin curved geodesic accent (y=24..64, completely above portrait face) */}
            <path
              d="M 48 44 Q 172 64 296 44"
              stroke={`url(#ein-latent-${idSuffix})`}
              strokeWidth="1.15"
              strokeDasharray="4 4"
              opacity="0.72"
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
        <linearGradient id={`ein-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e2f4f" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#4f74a6" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#85a6cc" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      {/* Debossed 3D curved spacetime gravitational funnel wireframe + concentric Einstein Ring watermark */}
      <g stroke={`url(#ein-back-seal-${idSuffix})`} strokeWidth="0.9">
        {/* Funnel latitude depth ellipses descending smoothly into throat */}
        <ellipse cx="172" cy="196" rx="116" ry="34" />
        <ellipse cx="172" cy="214" rx="90" ry="26" />
        <ellipse cx="172" cy="236" rx="62" ry="18" />
        <ellipse cx="172" cy="264" rx="36" ry="11" />
        <ellipse cx="172" cy="296" rx="18" ry="6" />
        {/* Curved hyperbolic gravitational throat meridian lines */}
        <path d="M 56 196 C 98 214, 138 242, 154 296" />
        <path d="M 288 196 C 246 214, 206 242, 190 296" />
        <path d="M 92 172 C 122 204, 148 240, 160 295" />
        <path d="M 252 172 C 222 204, 196 240, 184 295" />
        <path d="M 134 164 C 150 206, 162 246, 167 296" />
        <path d="M 210 164 C 194 206, 182 246, 177 296" />
        {/* Concentric Einstein Ring horizon aura */}
        <circle cx="172" cy="236" r="108" strokeDasharray="4 6" strokeWidth="0.85" />
        <circle cx="172" cy="236" r="76" strokeWidth="0.7" opacity="0.75" />
      </g>
    </svg>
  ),
};
