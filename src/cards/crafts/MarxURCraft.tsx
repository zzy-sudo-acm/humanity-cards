import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/** Generate a crisp machined cast-iron involute-style gear SVG path centered at (0, 0) */
function buildGearPath(
  teeth: number,
  outerR: number,
  rootR: number,
  phaseRad = 0
): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = phaseRad + i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.8;
    const coords: [number, number][] = [
      [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
      [Math.cos(a1) * rootR, Math.sin(a1) * rootR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * rootR, Math.sin(a4) * rootR],
    ];
    coords.forEach(([x, y], ci) => {
      const cmd = i === 0 && ci === 0 ? 'M' : 'L';
      pts.push(`${cmd} ${x.toFixed(2)} ${y.toFixed(2)}`);
    });
  }
  pts.push('Z');
  return pts.join(' ');
}

const MAIN_FOUNDRY_GEAR = buildGearPath(12, 22, 17.6, 0);
const PINION_FOUNDRY_GEAR = buildGearPath(8, 14.5, 10.9, Math.PI / 8);
const BACK_MAIN_GEAR = buildGearPath(14, 58, 49, 0);
const BACK_SUB_GEAR = buildGearPath(10, 36, 29, Math.PI / 10);

/**
 * Flagship Masterpiece Craft — Karl Marx (UR · 卡尔·马克思 · 历史的洪流)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Forged cast-steel & molten crimson-copper milled chassis (`ur-marx-chassis`)
 *    with chamfered bevel and 6px cast-steel/copper 3D cardstock edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=96..248, y=72..268`): strictly unobstructed oil-varnish sheen.
 *    - Layer 1 Permanent Plate: Industrial cast-iron architectural corner brackets with machined
 *      steel rivets, fine Vernier caliper scale markings along left/right rails, lower-left
 *      precision interlocking foundry gear & feathered writer's quill emblem (uniting industrial
 *      labor with critical philosophy), bold constructivist diagonal balance accents, and
 *      `M — C — M′ · 1867`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Ascending Dialectical Spiral
 *      Diagram (Thesis / Antithesis / Synthesis helix), economic value-circulation arcs
 *      (`C — M — C`, `M — C — M′`), `DAS KAPITAL · KRITIK DER POLITISCHEN ÖKONOMIE`, and
 *      architectural blueprint truss lines.
 *    - Back Watermark: Debossed interlocking foundry gears, rising dialectical spiral & open
 *      folio book on crisp archival newsprint ivory paper.
 */
export const MARX_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'marx-kapital-ur',
  label: '卡尔·马克思《资本论》铸铁绯铜辩证典藏工艺',
  chassisClassName: 'ur-marx-chassis',
  chassisShadow:
    '0 28px 60px rgba(14, 15, 22, 0.42), 0 8px 20px rgba(28, 14, 16, 0.28), 0 0 0 1px rgba(138, 64, 56, 0.78), 0 0 34px rgba(212, 92, 68, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(22, 20, 26, 0.28), 0 8px 18px rgba(22, 20, 26, 0.18), 0 0 0 1px rgba(108, 72, 70, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.84,
    portraitVarnishStrength: 0.42,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#5a5f6e',
      highlight: '#f2c896',
      shadow: '#1c1d24',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(22, 22, 28, 0.94), rgba(112, 32, 28, 0.88))',
    badgeBorder: 'rgba(240, 184, 134, 0.86)',
    nameplateBorder: 'rgba(218, 126, 86, 0.62)',
  },
  backTheme: {
    paperBackground: '#f5f1e8',
    outerBorderColor: 'rgba(28, 29, 36, 0.36)',
    innerBorderColor: 'rgba(156, 50, 40, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #282b36, #9c3228)',
    badgeBorderColor: '#1c1d24',
    accentTextColor: '#8c2d24',
    archiveStamp: 'LONDON · BRITISH MUSEUM READING ROOM',
  },
  renderFrontPlate: ({ idSuffix }) => {
    // Fine Vernier caliper scale indices along left & right vertical rails
    const vernierTicks = Array.from({ length: 31 }, (_, i) => i);

    // Industrial cast-iron architectural corner brackets with machined steel rivets
    const renderCastIronCorner = (transform: string, key: string) => (
      <g key={key} transform={transform}>
        {/* Stepped cast-iron structural flange */}
        <path
          d="M 10 48 L 10 10 L 48 10 L 48 17 L 17 17 L 17 48 Z"
          fill="rgba(26, 28, 36, 0.34)"
          stroke={`url(#mx-steel-${idSuffix})`}
          strokeWidth="1.25"
          strokeLinejoin="miter"
        />
        {/* Inner structural chamfer gusset */}
        <path
          d="M 17 28 L 28 17"
          stroke={`url(#mx-copper-${idSuffix})`}
          strokeWidth="1"
          opacity="0.88"
        />
        <path
          d="M 10 52 L 17 52 M 52 10 L 52 17"
          stroke="#d48462"
          strokeWidth="0.9"
          opacity="0.72"
        />
        {/* Three machined steel-copper rivet heads */}
        {[
          { x: 13.5, y: 13.5 },
          { x: 38, y: 13.5 },
          { x: 13.5, y: 38 },
        ].map((r, ri) => (
          <g key={ri}>
            <circle cx={r.x} cy={r.y} r="1.9" fill="#23252f" stroke="#e9c8a2" strokeWidth="0.7" />
            <circle cx={r.x - 0.4} cy={r.y - 0.4} r="0.6" fill="#fff4e4" />
          </g>
        ))}
      </g>
    );

    return (
      <>
        {/* ===== LAYER 1: PERMANENT CAST-STEEL, MOLTEN COPPER & CONSTRUCTIVIST PLATE ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`mx-steel-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f2eee6" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#9aa3b5" stopOpacity="0.82" />
              <stop offset="68%" stopColor="#e8b888" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#525766" stopOpacity="0.76" />
            </linearGradient>

            <linearGradient id={`mx-copper-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffe5be" stopOpacity="0.96" />
              <stop offset="42%" stopColor="#db7a52" stopOpacity="0.9" />
              <stop offset="76%" stopColor="#b8372c" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#6e201b" stopOpacity="0.82" />
            </linearGradient>

            <linearGradient id={`mx-gear-fill-${idSuffix}`} x1="15%" y1="10%" x2="88%" y2="92%">
              <stop offset="0%" stopColor="#ced6e4" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#5a5f6e" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#1e2029" stopOpacity="0.62" />
            </linearGradient>

            <linearGradient id={`mx-quill-${idSuffix}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f4cfa0" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#fff7e8" stopOpacity="0.94" />
              <stop offset="82%" stopColor="#e29a6c" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#c44234" stopOpacity="0.84" />
            </linearGradient>
          </defs>

          {/* Outer forged cast-steel double frame & recessed trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(10, 11, 16, 0.72)"
            strokeWidth="2.5"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#mx-steel-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#c9cedb"
            strokeWidth="0.65"
            strokeOpacity="0.34"
          />

          {/* Industrial cast-iron architectural corner brackets with machined rivets */}
          {renderCastIronCorner('', 'tl')}
          {renderCastIronCorner('translate(344, 0) scale(-1, 1)', 'tr')}
          {renderCastIronCorner('translate(0, 506) scale(1, -1)', 'bl')}
          {renderCastIronCorner('translate(344, 506) scale(-1, -1)', 'br')}

          {/* Top machined beam datum gauge (y=17..23, safely above portrait head) */}
          <g stroke="#d8dfe8" strokeOpacity="0.48" strokeWidth="0.75">
            <line x1="120" y1="18.5" x2="224" y2="18.5" />
            <polygon points="172,14.5 176.5,21.5 167.5,21.5" fill="#cf4537" stroke="#f4cfa0" strokeWidth="0.65" />
            <line x1="142" y1="16" x2="142" y2="21" />
            <line x1="202" y1="16" x2="202" y2="21" />
          </g>

          {/* Fine Vernier Caliper Scale Markings along left & right rails (y=90..270) */}
          <g stroke="#cdd5e3" strokeWidth="0.7">
            {vernierTicks.map((t) => {
              const y = 90 + t * 6;
              const isMajor = t % 10 === 0;
              const isMid = t % 5 === 0 && !isMajor;
              const len = isMajor ? 8.5 : isMid ? 5.5 : 3;
              return (
                <React.Fragment key={t}>
                  <line
                    x1="13.5"
                    y1={y}
                    x2={13.5 + len}
                    y2={y}
                    stroke={isMajor ? '#f0c492' : '#c6cfde'}
                    strokeOpacity={isMajor ? 0.72 : isMid ? 0.48 : 0.3}
                  />
                  <line
                    x1="330.5"
                    y1={y}
                    x2={330.5 - len}
                    y2={y}
                    stroke={isMajor ? '#f0c492' : '#c6cfde'}
                    strokeOpacity={isMajor ? 0.72 : isMid ? 0.48 : 0.3}
                  />
                  {isMajor && (
                    <text
                      x="24.5"
                      y={y + 2}
                      fill="#e5d5bf"
                      fillOpacity="0.42"
                      fontSize="5.3"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {String(t).padStart(2, '0')}
                    </text>
                  )}
                </React.Fragment>
              );
            })}
          </g>

          {/* Bold Constructivist Diagonal Balance Accents (strictly outside portrait center x=96..248, y=72..268) */}
          <g opacity="0.78">
            {/* Right-lower diagonal steel strut & crimson constructivist wedge */}
            <line
              x1="256"
              y1="304"
              x2="324"
              y2="254"
              stroke={`url(#mx-copper-${idSuffix})`}
              strokeWidth="1.2"
            />
            <line
              x1="268"
              y1="309"
              x2="324"
              y2="268"
              stroke="#ced6e6"
              strokeWidth="0.65"
              strokeOpacity="0.56"
            />
            <polygon
              points="303,283 324,268 324,291"
              fill="rgba(196, 56, 44, 0.38)"
              stroke="#f0b684"
              strokeWidth="0.75"
            />
            <circle cx="294" cy="276" r="2.2" fill="#f4d4aa" opacity="0.86" />
            {/* Left-upper crisp constructivist counterbalance hairline */}
            <line
              x1="22"
              y1="78"
              x2="86"
              y2="62"
              stroke="#d4664a"
              strokeWidth="0.85"
              strokeOpacity="0.52"
            />
          </g>

          {/* ===== LOWER-LEFT PRECISION INTERLOCKING FOUNDRY GEAR & FEATHERED WRITER'S QUILL ===== */}
          <g transform="translate(20, 266)">
            {/* Secondary interlocking 8-tooth molten-copper pinion gear */}
            <g transform="translate(60, 48)">
              <path
                d={PINION_FOUNDRY_GEAR}
                fill="rgba(168, 52, 42, 0.32)"
                stroke={`url(#mx-copper-${idSuffix})`}
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="0" r="6.8" stroke="#f3c898" strokeWidth="0.75" opacity="0.82" />
              <circle cx="0" cy="0" r="2.8" fill="#1e2028" stroke="#f5d5a8" strokeWidth="0.85" />
            </g>

            {/* Primary 12-tooth cast-steel foundry flywheel gear */}
            <g transform="translate(29, 38)">
              <path
                d={MAIN_FOUNDRY_GEAR}
                fill={`url(#mx-gear-fill-${idSuffix})`}
                stroke={`url(#mx-steel-${idSuffix})`}
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="0" r="14.2" stroke="#dce3ef" strokeWidth="0.7" opacity="0.75" />
              <circle cx="0" cy="0" r="10.8" stroke="#e4b07e" strokeWidth="0.65" opacity="0.65" />
              {/* Four machined spokes */}
              {[0, 90, 180, 270].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-4.6"
                  x2="0"
                  y2="-14.2"
                  transform={`rotate(${deg})`}
                  stroke="#e3e8f2"
                  strokeWidth="2.1"
                  strokeOpacity="0.78"
                />
              ))}
              {/* Central hexagonal hub & axle bolt */}
              <circle cx="0" cy="0" r="5" fill="#20222b" stroke="#f4cfa0" strokeWidth="1" />
              <circle cx="0" cy="0" r="1.8" fill="#ffe7c2" />
            </g>

            {/* Feathered Writer's Quill sweeping diagonally through the gears (Industry + Critique) */}
            <g transform="translate(14, 2)">
              {/* Diagonal feather vane silhouette with authentic natural barb notches */}
              <path
                d="M 46 66 C 53 56, 66 43, 82 32 C 94 24, 108 17, 118 11 C 107 11, 95 14, 84 20 L 87 24 L 77 24 C 66 30, 56 38, 48 48 L 51 51 L 43 52 C 39 58, 37 64, 37 68 Z"
                fill="rgba(244, 206, 160, 0.22)"
                stroke={`url(#mx-quill-${idSuffix})`}
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
              {/* Fine engraved feather barb lines */}
              <g stroke="#f5dec0" strokeWidth="0.55" strokeOpacity="0.68">
                <line x1="56" y1="53" x2="66" y2="41" />
                <line x1="65" y1="45" x2="77" y2="33" />
                <line x1="76" y1="36" x2="89" y2="25" />
                <line x1="88" y1="27" x2="101" y2="18" />
              </g>
              {/* Tapered quill rachis spine leading down to precision split steel-copper nib */}
              <path
                d="M 117 11.5 C 88 26, 61 46, 33 72"
                stroke="#fff4e0"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              {/* Precision fountain/quill split nib */}
              <polygon
                points="33,72 41,69 37,65"
                fill="#ffe5be"
                stroke="#c94638"
                strokeWidth="0.6"
              />
              {/* Ink droplet shimmer at nib tip */}
              <circle cx="30.5" cy="74.5" r="1.4" fill="#d94536" opacity="0.88" />
            </g>
          </g>

          {/* Primary Das Kapital Value-Circulation Formula engraved cleanly above nameplate */}
          <text
            x="322"
            y="335"
            fill="#f4dec0"
            fillOpacity="0.84"
            fontSize="8.8"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="1.2"
          >
            M — C — M′ · 1867
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in cast-silver & molten crimson-copper relief on grazing tilt!
            Portrait center (x=96..248, y=72..268) remains strictly unobstructed. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`mx-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff8ed" stopOpacity="0.96" />
                <stop offset="35%" stopColor="#d4dceb" stopOpacity="0.92" />
                <stop offset="68%" stopColor="#f4be88" stopOpacity="0.94" />
                <stop offset="100%" stopColor="#eb6b5a" stopOpacity="0.9" />
              </linearGradient>
            </defs>

            {/* Left Margin (x=24..92, y=82..262): Ascending Dialectical Spiral Diagram (Thesis / Antithesis / Synthesis) */}
            <g
              transform="translate(26, 86)"
              stroke={`url(#mx-latent-${idSuffix})`}
              strokeWidth="0.9"
              opacity="0.94"
            >
              {/* Central historical axis ascending arrow */}
              <line x1="30" y1="158" x2="30" y2="10" strokeDasharray="2.5 2.5" strokeOpacity="0.72" />
              <polyline points="26,16 30,9 34,16" strokeWidth="1.05" />

              {/* Three epoch strata horizontal ellipses */}
              <ellipse cx="30" cy="142" rx="22" ry="6.5" strokeOpacity="0.58" strokeWidth="0.7" />
              <ellipse cx="30" cy="94" rx="22" ry="6.5" strokeOpacity="0.68" strokeWidth="0.7" />
              <ellipse cx="30" cy="46" rx="22" ry="6.5" strokeOpacity="0.82" strokeWidth="0.75" />

              {/* Opposing dialectical helix strands ascending into higher synthesis */}
              <path
                d="M 10 154 C 52 136, 8 112, 50 92 C 10 72, 52 50, 30 22"
                strokeWidth="1.2"
              />
              <path
                d="M 50 154 C 8 136, 52 112, 10 92 C 50 72, 8 50, 30 22"
                strokeWidth="1.0"
                strokeDasharray="3 2"
                strokeOpacity="0.82"
              />

              {/* Nodal synthesis intersection markers */}
              <circle cx="30" cy="142" r="2.2" fill="#e6ecf5" stroke="none" />
              <circle cx="30" cy="94" r="2.4" fill="#f4b882" stroke="none" />
              <circle cx="30" cy="46" r="2.7" fill="#ff7d6b" stroke="none" />

              {/* Crisp Dialectical Labels */}
              <g
                fill={`url(#mx-latent-${idSuffix})`}
                stroke="none"
                fontFamily="JetBrains Mono, monospace"
                fontSize="5.4"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                <text x="30" y="169">THESIS</text>
                <text x="30" y="114">ANTITHESIS</text>
                <text x="30" y="34">SYNTHESIS</text>
              </g>
            </g>

            {/* Right Margin (x=248..322, y=82..256): Economic Value-Circulation Arcs & Das Kapital Archival Typography */}
            <g
              transform="translate(252, 88)"
              stroke={`url(#mx-latent-${idSuffix})`}
              strokeWidth="0.85"
              opacity="0.92"
            >
              {/* Dual circulation rings: C—M—C & M—C—M′ */}
              <circle cx="35" cy="34" r="26" strokeDasharray="3 2.5" strokeOpacity="0.78" />
              <circle cx="35" cy="34" r="18" strokeOpacity="0.9" />
              {/* Directed circulation arrowheads */}
              <polyline points="59,30 61,36 55,35" strokeWidth="0.9" />
              <polyline points="11,38 9,32 15,33" strokeWidth="0.9" />
              {/* Value expansion tangent vector (+ΔM) */}
              <line x1="35" y1="8" x2="64" y2="8" strokeWidth="0.85" />
              <polyline points="60,5.5 64.5,8 60,10.5" strokeWidth="0.85" />
              <g
                fill={`url(#mx-latent-${idSuffix})`}
                stroke="none"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
              >
                <text x="35" y="31" fontSize="6.6" fontWeight="700">M—C—M′</text>
                <text x="35" y="42" fontSize="5.6" opacity="0.86">C—M—C</text>
                <text x="53" y="4" fontSize="5.2" opacity="0.85">+ΔM</text>
              </g>
            </g>

            {/* Right-Mid Archival Das Kapital German Title Stack */}
            <g
              fill={`url(#mx-latent-${idSuffix})`}
              fontFamily="Cormorant Garamond, Georgia, serif"
              textAnchor="end"
            >
              <text x="320" y="182" fontSize="9.6" fontWeight="700" letterSpacing="1.2" opacity="0.94">
                DAS KAPITAL
              </text>
              <text x="320" y="195" fontSize="6.8" fontStyle="italic" letterSpacing="0.5" opacity="0.88">
                KRITIK DER POLITISCHEN
              </text>
              <text x="320" y="205" fontSize="6.8" fontStyle="italic" letterSpacing="0.5" opacity="0.88">
                ÖKONOMIE · BAND I
              </text>
              <text
                x="320"
                y="219"
                fontSize="6.1"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.7"
                opacity="0.82"
              >
                HISTORISCHER MATERIALISMUS
              </text>
              <text
                x="320"
                y="231"
                fontSize="5.8"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.8"
                opacity="0.78"
              >
                HAMBURG · MDCCCLXVII
              </text>
            </g>

            {/* Architectural Blueprint Bridge-Truss Perimeter Lines (strictly outside portrait center) */}
            <g stroke={`url(#mx-latent-${idSuffix})`} opacity="0.76">
              <circle cx="172" cy="176" r="154" strokeWidth="1.4" />
              {/* Top blueprint girder truss cross-bracing (y=24..34) */}
              <path
                d="M 102 25 L 242 25 M 102 31 L 242 31 M 114 25 L 126 31 L 138 25 L 150 31 L 162 25 L 174 31 L 186 25 L 198 31 L 210 25 L 222 31 L 234 25"
                strokeWidth="0.6"
                strokeOpacity="0.68"
              />
            </g>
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
        <linearGradient id={`mx-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#282b36" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#8c3028" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#9c6a38" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {/* Interlocking Foundry Gears, Rising Dialectical Spiral & Open Folio Book Watermark */}
      <g stroke={`url(#mx-back-seal-${idSuffix})`} strokeWidth="0.95">
        {/* Outer blueprint ring */}
        <circle cx="172" cy="240" r="108" strokeDasharray="4 6" strokeWidth="0.8" />

        {/* Interlocking machined gears */}
        <g transform="translate(152, 224)">
          <path d={BACK_MAIN_GEAR} strokeWidth="1" />
          <circle cx="0" cy="0" r="36" strokeWidth="0.75" />
          <circle cx="0" cy="0" r="14" strokeWidth="0.85" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <line key={deg} x1="0" y1="-14" x2="0" y2="-36" transform={`rotate(${deg})`} strokeWidth="0.8" />
          ))}
        </g>
        <g transform="translate(226, 178)">
          <path d={BACK_SUB_GEAR} strokeWidth="0.9" />
          <circle cx="0" cy="0" r="19" strokeWidth="0.7" />
          <circle cx="0" cy="0" r="7" strokeWidth="0.75" />
        </g>

        {/* Rising Dialectical Double Spiral Helix through the center */}
        <path
          d="M 134 310 C 212 284, 130 248, 210 218 C 134 188, 208 156, 172 126"
          strokeWidth="1.15"
        />
        <path
          d="M 210 310 C 132 284, 214 248, 134 218 C 210 188, 136 156, 172 126"
          strokeWidth="0.9"
          strokeDasharray="3 3"
        />
        <polyline points="165,134 172,124 179,134" strokeWidth="1.05" />

        {/* Open Archival Folio Book (Das Kapital) resting cleanly at base */}
        <g transform="translate(172, 316)">
          <path d="M 0 18 C -18 8, -42 6, -66 14 L -62 -16 C -38 -24, -16 -20, 0 -8" strokeWidth="1.05" />
          <path d="M 0 18 C 18 8, 42 6, 66 14 L 62 -16 C 38 -24, 16 -20, 0 -8" strokeWidth="1.05" />
          <line x1="0" y1="-8" x2="0" y2="18" strokeWidth="1.1" />
          {/* Engraved folio text lines */}
          <path d="M -52 -6 C -36 -11, -20 -9, -9 -2 M -52 2 C -36 -3, -20 -1, -9 6" strokeWidth="0.65" />
          <path d="M 9 -2 C 20 -9, 36 -11, 52 -6 M 9 6 C 20 -1, 36 -3, 52 2" strokeWidth="0.65" />
        </g>
      </g>
    </svg>
  ),
};
