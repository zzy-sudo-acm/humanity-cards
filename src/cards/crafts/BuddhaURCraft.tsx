import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Compute SVG path for a single heart-shaped Bodhi tree leaf (Ficus religiosa)
 * with its signature long curved acuminate drip-tip.
 */
function bodhiLeafOutlinePath(scale = 1): string {
  const s = scale;
  return [
    `M 0 ${(-15 * s).toFixed(2)}`,
    `C ${(9 * s).toFixed(2)} ${(-19 * s).toFixed(2)}, ${(17 * s).toFixed(2)} ${(-8 * s).toFixed(2)}, ${(12 * s).toFixed(2)} ${(4 * s).toFixed(2)}`,
    `C ${(8 * s).toFixed(2)} ${(13 * s).toFixed(2)}, ${(2.5 * s).toFixed(2)} ${(18 * s).toFixed(2)}, 0 ${(28 * s).toFixed(2)}`,
    `C ${(-2.5 * s).toFixed(2)} ${(18 * s).toFixed(2)}, ${(-8 * s).toFixed(2)} ${(13 * s).toFixed(2)}, ${(-12 * s).toFixed(2)} ${(4 * s).toFixed(2)}`,
    `C ${(-17 * s).toFixed(2)} ${(-8 * s).toFixed(2)}, ${(-9 * s).toFixed(2)} ${(-19 * s).toFixed(2)}, 0 ${(-15 * s).toFixed(2)} Z`,
  ].join(' ');
}

/**
 * Compute SVG path for a single curved sacred lotus petal pointing upward from origin (0, 0).
 */
function lotusPetalPath(length: number, halfWidth: number): string {
  return [
    'M 0 0',
    `C ${(halfWidth * 0.92).toFixed(2)} ${(-length * 0.28).toFixed(2)}, ${(halfWidth * 0.78).toFixed(2)} ${(-length * 0.74).toFixed(2)}, 0 ${(-length).toFixed(2)}`,
    `C ${(-halfWidth * 0.78).toFixed(2)} ${(-length * 0.74).toFixed(2)}, ${(-halfWidth * 0.92).toFixed(2)} ${(-length * 0.28).toFixed(2)}, 0 0 Z`,
  ].join(' ');
}

/**
 * Flagship Masterpiece Craft — Gautama Buddha (UR · 释迦牟尼 · 菩提觉悟)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Gilded Gandhara sandstone & Dunhuang saffron-gold milled chassis (`ur-buddha-chassis`)
 *    with chamfered bevel and 6px saffron-gold-umber 3D edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=96..248, y=72..268`): strictly clear museum oil/sculpture sheen.
 *    - Layer 1 Permanent Plate: Carved Gandhara lotus-petal corner medallions, fine Dunhuang
 *      cloud-scroll inner rails, delicate heart-shaped Bodhi leaves framing upper corners,
 *      lower-left finely engraved 8-spoked Dharmachakra resting upon a blooming lotus pedestal,
 *      and `缘起性空 · 八正道`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Full sacred concentric Lotus
 *      Mandala (masked cleanly around the face), delicate Bodhi leaf venation network, Eightfold
 *      symmetry geometric rays, and subtle classical script `BODHI · DHARMACHAKRA · 觉悟`.
 *    - Back Watermark: Eight-spoked Dharmachakra wheel over a layered sacred Lotus blossom
 *      on warm Dunhuang sutra-vellum (`#f7f0df`).
 */
export const BUDDHA_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'buddha-bodhi-ur',
  label: '释迦牟尼《菩提觉悟》犍陀罗砂岩与敦煌泥金典藏工艺',
  chassisClassName: 'ur-buddha-chassis',
  chassisShadow:
    '0 28px 60px rgba(32, 19, 6, 0.36), 0 8px 20px rgba(28, 16, 5, 0.24), 0 0 0 1px rgba(168, 106, 34, 0.78), 0 0 34px rgba(242, 198, 106, 0.28)',
  backChassisShadow:
    '0 26px 54px rgba(36, 22, 8, 0.26), 0 8px 18px rgba(36, 22, 8, 0.16), 0 0 0 1px rgba(168, 106, 34, 0.62)',
  optical: {
    diffractionStrength: 0.88,
    specularStrength: 0.94,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.82,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#a86a22',
      highlight: '#fae3a2',
      shadow: '#4d2b0c',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(26, 15, 7, 0.93), rgba(74, 42, 14, 0.88))',
    badgeBorder: 'rgba(246, 206, 122, 0.86)',
    nameplateBorder: 'rgba(232, 182, 92, 0.58)',
  },
  backTheme: {
    paperBackground: '#f7f0df',
    outerBorderColor: 'rgba(77, 43, 12, 0.34)',
    innerBorderColor: 'rgba(168, 106, 34, 0.48)',
    badgeGradient: 'linear-gradient(135deg, #8c4f14, #d49434)',
    badgeBorderColor: '#5c310a',
    accentTextColor: '#8c4f14',
    archiveStamp: 'BODH GAYA · DHARMACHAKRA ARCHIVE',
  },
  renderFrontPlate: ({ idSuffix }) => {
    const eightSpokes = Array.from({ length: 8 }, (_, i) => i * 45);
    const sixteenPetals = Array.from({ length: 16 }, (_, i) => i * 22.5);
    const cloudScrollY = [176, 204, 232, 260];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT GANDHARA & DUNHUANG SAFFRON-GOLD ENGRAVINGS ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`b-saffron-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff6d8" stopOpacity="0.94" />
              <stop offset="38%" stopColor="#e8b658" stopOpacity="0.78" />
              <stop offset="72%" stopColor="#fae09e" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#9c5c19" stopOpacity="0.68" />
            </linearGradient>

            <linearGradient id={`b-sandstone-${idSuffix}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a86a22" stopOpacity="0.34" />
              <stop offset="48%" stopColor="#fae6b4" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#fff7e2" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id={`b-leaf-fill-${idSuffix}`} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#ffefc2" stopOpacity="0.24" />
              <stop offset="55%" stopColor="#d48c32" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#6e3c10" stopOpacity="0.06" />
            </linearGradient>

            <linearGradient id={`b-lotus-fill-${idSuffix}`} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#fff8e4" stopOpacity="0.32" />
              <stop offset="65%" stopColor="#e6ad4c" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#8c4e14" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* Milled double bevel border & recessed temple-umber trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(18, 10, 4, 0.62)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#b-saffron-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#f5d284"
            strokeWidth="0.65"
            strokeOpacity="0.38"
          />

          {/* Carved Gandhara Lotus-Petal Corner Medallions (4 corners) */}
          {(
            [
              { x: 10, y: 10, rot: 0 },
              { x: 334, y: 10, rot: 90 },
              { x: 334, y: 496, rot: 180 },
              { x: 10, y: 496, rot: 270 },
            ] as const
          ).map((c) => (
            <g
              key={`${c.x}-${c.y}`}
              transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`}
              stroke={`url(#b-saffron-${idSuffix})`}
              opacity="0.9"
            >
              {/* Outer chamfered bracket */}
              <path d="M 0 38 L 0 0 L 38 0" strokeWidth="1.3" />
              <path d="M 5 29 L 5 5 L 29 5" strokeWidth="0.7" opacity="0.58" />
              {/* Carved radiating Gandhara lotus petals nestled in corner */}
              <g transform="translate(8, 8)">
                <path
                  d="M 0 0 C 8 2, 14 7, 16 16 C 7 14, 2 8, 0 0 Z"
                  fill={`url(#b-lotus-fill-${idSuffix})`}
                  strokeWidth="0.8"
                />
                <path
                  d="M 0 0 C 10 -1, 18 1, 22 7 C 14 9, 6 6, 0 0 Z"
                  fill="none"
                  strokeWidth="0.65"
                  opacity="0.74"
                />
                <path
                  d="M 0 0 C -1 10, 1 18, 7 22 C 9 14, 6 6, 0 0 Z"
                  fill="none"
                  strokeWidth="0.65"
                  opacity="0.74"
                />
                <circle cx="4.8" cy="4.8" r="1.6" fill="#fff3ca" stroke="none" />
              </g>
            </g>
          ))}

          {/* Fine Dunhuang Cloud-Scroll Inner Border Motifs (top crown & side rails) */}
          <g stroke="#f4d082" strokeWidth="0.72" strokeOpacity="0.48" strokeLinecap="round">
            {/* Top-center delicate Dunhuang auspicious cloud scroll */}
            <path d="M 132 19 C 142 15, 152 15, 158 20 C 162 23, 167 22, 172 18 C 177 22, 182 23, 186 20 C 192 15, 202 15, 212 19" />
            <path d="M 148 22 C 154 25, 163 25, 172 22 C 181 25, 190 25, 196 22" strokeOpacity="0.34" />
            <circle cx="172" cy="18" r="1.7" fill="#fff2c8" stroke="none" opacity="0.82" />

            {/* Left & right vertical rail cloud-scroll flourishes */}
            {cloudScrollY.map((y) => (
              <React.Fragment key={y}>
                <path d={`M 13.5 ${y - 8} C 19 ${y - 6}, 21 ${y - 1}, 17.5 ${y + 2} C 15.5 ${y + 3.5}, 18 ${y + 6.5}, 13.5 ${y + 8}`} />
                <path d={`M 330.5 ${y - 8} C 325 ${y - 6}, 323 ${y - 1}, 326.5 ${y + 2} C 328.5 ${y + 3.5}, 326 ${y + 6.5}, 330.5 ${y + 8}`} />
              </React.Fragment>
            ))}
          </g>

          {/* Subtle Gandhara halo aura contour framing portrait cleanly (outside face & nimbus) */}
          <circle
            cx="172"
            cy="168"
            r="150"
            stroke="#efd086"
            strokeWidth="0.65"
            strokeDasharray="2.8 6.2"
            opacity="0.32"
          />

          {/* ===== DELICATE HEART-SHAPED BODHI TREE LEAVES (菩提叶) FRAMING UPPER CORNERS ===== */}
          {/* Upper-left Bodhi branch & twin leaves (tucked cleanly in x=18..86, y=76..162) */}
          <g stroke={`url(#b-sandstone-${idSuffix})`} opacity="0.86">
            {/* Graceful curving twig */}
            <path d="M 13 84 Q 36 86, 56 102 Q 66 110, 74 118" strokeWidth="0.9" strokeLinecap="round" />
            {/* Primary upper-left heart-shaped Bodhi leaf */}
            <g transform="translate(46, 118) rotate(-24)">
              <path
                d={bodhiLeafOutlinePath(0.95)}
                fill={`url(#b-leaf-fill-${idSuffix})`}
                strokeWidth="0.95"
              />
              {/* Central midrib & delicate veins */}
              <path d="M 0 -13 Q 0.4 4, 0 25" strokeWidth="0.65" opacity="0.85" />
              <path d="M 0 -7 Q 6 -4, 10 -1" strokeWidth="0.45" opacity="0.6" />
              <path d="M 0 -7 Q -6 -4, -10 -1" strokeWidth="0.45" opacity="0.6" />
              <path d="M 0 0 Q 6 3, 9 7" strokeWidth="0.45" opacity="0.58" />
              <path d="M 0 0 Q -6 3, -9 7" strokeWidth="0.45" opacity="0.58" />
              <path d="M 0 7 Q 4 10, 6 13" strokeWidth="0.4" opacity="0.52" />
              <path d="M 0 7 Q -4 10, -6 13" strokeWidth="0.4" opacity="0.52" />
            </g>
            {/* Smaller companion Bodhi leaf */}
            <g transform="translate(27, 146) rotate(14)">
              <path
                d={bodhiLeafOutlinePath(0.62)}
                fill={`url(#b-leaf-fill-${idSuffix})`}
                strokeWidth="0.8"
              />
              <path d="M 0 -8 L 0 16" strokeWidth="0.5" opacity="0.76" />
              <path d="M 0 -3 Q 4 -1, 6 1.5" strokeWidth="0.38" opacity="0.55" />
              <path d="M 0 -3 Q -4 -1, -6 1.5" strokeWidth="0.38" opacity="0.55" />
            </g>
          </g>

          {/* Upper-right Bodhi branch & twin leaves (mirrored cleanly in x=258..326, y=76..162) */}
          <g stroke={`url(#b-sandstone-${idSuffix})`} opacity="0.86">
            <path d="M 331 84 Q 308 86, 288 102 Q 278 110, 270 118" strokeWidth="0.9" strokeLinecap="round" />
            <g transform="translate(298, 118) rotate(24)">
              <path
                d={bodhiLeafOutlinePath(0.95)}
                fill={`url(#b-leaf-fill-${idSuffix})`}
                strokeWidth="0.95"
              />
              <path d="M 0 -13 Q -0.4 4, 0 25" strokeWidth="0.65" opacity="0.85" />
              <path d="M 0 -7 Q 6 -4, 10 -1" strokeWidth="0.45" opacity="0.6" />
              <path d="M 0 -7 Q -6 -4, -10 -1" strokeWidth="0.45" opacity="0.6" />
              <path d="M 0 0 Q 6 3, 9 7" strokeWidth="0.45" opacity="0.58" />
              <path d="M 0 0 Q -6 3, -9 7" strokeWidth="0.45" opacity="0.58" />
              <path d="M 0 7 Q 4 10, 6 13" strokeWidth="0.4" opacity="0.52" />
              <path d="M 0 7 Q -4 10, -6 13" strokeWidth="0.4" opacity="0.52" />
            </g>
            <g transform="translate(317, 146) rotate(-14)">
              <path
                d={bodhiLeafOutlinePath(0.62)}
                fill={`url(#b-leaf-fill-${idSuffix})`}
                strokeWidth="0.8"
              />
              <path d="M 0 -8 L 0 16" strokeWidth="0.5" opacity="0.76" />
              <path d="M 0 -3 Q 4 -1, 6 1.5" strokeWidth="0.38" opacity="0.55" />
              <path d="M 0 -3 Q -4 -1, -6 1.5" strokeWidth="0.38" opacity="0.55" />
            </g>
          </g>

          {/* ===== LOWER-LEFT ENGRAVED 8-SPOKED DHARMACHAKRA ON BLOOMING LOTUS PEDESTAL ===== */}
          <g transform="translate(20, 272)">
            {/* Calm mirror-water hairline ripples beneath pedestal */}
            <path
              d="M 4 64 Q 38 68, 72 64"
              stroke="#fae09e"
              strokeWidth="0.6"
              strokeOpacity="0.42"
            />
            <path
              d="M 13 68 Q 38 71, 63 68"
              stroke="#fae09e"
              strokeWidth="0.5"
              strokeOpacity="0.28"
            />

            {/* Blooming Gandhara Lotus Pedestal supporting the Dharma Wheel */}
            <g transform="translate(38, 60)" stroke={`url(#b-saffron-${idSuffix})`}>
              {/* Outer spreading petals */}
              <path
                d="M -27 -2 C -21 -10, -11 -11, -5 -3 C -12 2, -21 2, -27 -2 Z"
                fill={`url(#b-lotus-fill-${idSuffix})`}
                strokeWidth="0.75"
              />
              <path
                d="M 27 -2 C 21 -10, 11 -11, 5 -3 C 12 2, 21 2, 27 -2 Z"
                fill={`url(#b-lotus-fill-${idSuffix})`}
                strokeWidth="0.75"
              />
              {/* Mid cradling petals */}
              <path
                d="M -17 0 C -15 -11, -7 -14, -1 -4 C -6 1, -13 2, -17 0 Z"
                fill={`url(#b-lotus-fill-${idSuffix})`}
                strokeWidth="0.82"
              />
              <path
                d="M 17 0 C 15 -11, 7 -14, 1 -4 C 6 1, 13 2, 17 0 Z"
                fill={`url(#b-lotus-fill-${idSuffix})`}
                strokeWidth="0.82"
              />
              {/* Central upright lotus heart petal */}
              <path
                d="M 0 -13 C 6 -8, 6 -1, 0 2 C -6 -1, -6 -8, 0 -13 Z"
                fill={`url(#b-lotus-fill-${idSuffix})`}
                strokeWidth="0.9"
              />
              {/* Pedestal pearl base bar */}
              <line x1="-22" y1="2.5" x2="22" y2="2.5" strokeWidth="0.85" opacity="0.8" />
            </g>

            {/* Finely Engraved 8-Spoked Dharmachakra (八辐法轮) */}
            <g transform="translate(38, 28)" stroke={`url(#b-saffron-${idSuffix})`}>
              {/* Outer & inner milled wheel rims */}
              <circle cx="0" cy="0" r="20.5" strokeWidth="1.25" />
              <circle cx="0" cy="0" r="16.8" strokeWidth="0.75" opacity="0.82" />
              {/* Eight noble spokes & outer lotus-bud rim finials */}
              {eightSpokes.map((deg) => (
                <g key={deg} transform={`rotate(${deg})`}>
                  <path
                    d="M -1.1 -5.2 L -0.55 -16.6 L 0.55 -16.6 L 1.1 -5.2 Z"
                    fill="rgba(255, 240, 196, 0.28)"
                    strokeWidth="0.65"
                  />
                  {/* Small collared finial on rim */}
                  <circle cx="0" cy="-23.2" r="1.45" fill="#fff4cf" stroke="none" opacity="0.9" />
                  <line x1="0" y1="-20.5" x2="0" y2="-21.8" strokeWidth="0.8" />
                </g>
              ))}
              {/* Central nave hub */}
              <circle
                cx="0"
                cy="0"
                r="5.2"
                fill="rgba(34, 20, 8, 0.72)"
                strokeWidth="1.05"
              />
              <circle cx="0" cy="0" r="2.2" fill="#fff3c6" stroke="none" opacity="0.92" />
            </g>
          </g>

          {/* Primary Classical Dharma Inscription cleanly above nameplate */}
          <text
            x="322"
            y="332"
            fill="#faebc0"
            fillOpacity="0.84"
            fontSize="9.2"
            fontFamily='"Noto Serif SC", "Songti SC", Georgia, serif'
            textAnchor="end"
            letterSpacing="2.2"
          >
            缘起性空 · 八正道
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in Dunhuang saffron-pearl gold when tilted into grazing light!
            Portrait face zone remains strictly protected via smooth radial cutout mask. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`b-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fffaf0" stopOpacity="0.96" />
                <stop offset="35%" stopColor="#fad684" stopOpacity="0.92" />
                <stop offset="68%" stopColor="#f2b254" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#fff3d2" stopOpacity="0.95" />
              </linearGradient>

              {/* Soft radial face-zone protection mask so mandala & rays wrap cleanly around sculpture */}
              <radialGradient id={`b-face-clear-grad-${idSuffix}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#000000" />
                <stop offset="64%" stopColor="#000000" />
                <stop offset="100%" stopColor="#ffffff" />
              </radialGradient>
              <mask id={`b-face-clear-${idSuffix}`}>
                <rect x="0" y="0" width="344" height="506" fill="#ffffff" />
                <ellipse
                  cx="172"
                  cy="172"
                  rx="84"
                  ry="98"
                  fill={`url(#b-face-clear-grad-${idSuffix})`}
                />
              </mask>
            </defs>

            {/* Full Sacred Concentric Lotus Mandala & Eightfold Geometric Rays (face zone strictly clear) */}
            <g mask={`url(#b-face-clear-${idSuffix})`}>
              <g
                transform="translate(172, 172)"
                stroke={`url(#b-latent-gold-${idSuffix})`}
                opacity="0.9"
              >
                {/* Outer sacred mandala rings */}
                <circle cx="0" cy="0" r="154" strokeWidth="1.25" />
                <circle cx="0" cy="0" r="144" strokeWidth="0.7" strokeDasharray="3 4" opacity="0.8" />
                <circle cx="0" cy="0" r="118" strokeWidth="0.85" opacity="0.78" />
                <circle cx="0" cy="0" r="98" strokeWidth="0.65" strokeDasharray="2 3" opacity="0.65" />

                {/* 16-petal concentric Lotus Mandala ring */}
                {sixteenPetals.map((deg) => (
                  <g key={`m-petal-${deg}`} transform={`rotate(${deg})`}>
                    <g transform="translate(0, -106)">
                      <path
                        d={lotusPetalPath(38, 12.5)}
                        strokeWidth="0.8"
                        fill="rgba(255, 240, 198, 0.08)"
                      />
                      <line x1="0" y1="-4" x2="0" y2="-32" strokeWidth="0.45" opacity="0.65" />
                    </g>
                  </g>
                ))}

                {/* Eightfold Symmetry Geometric Rays (Noble Eightfold Path) */}
                {eightSpokes.map((deg) => (
                  <g key={`ray-${deg}`} transform={`rotate(${deg})`}>
                    <line x1="0" y1="-92" x2="0" y2="-168" strokeWidth="1.05" opacity="0.9" />
                    <line x1="-5" y1="-102" x2="-9" y2="-156" strokeWidth="0.45" opacity="0.58" />
                    <line x1="5" y1="-102" x2="9" y2="-156" strokeWidth="0.45" opacity="0.58" />
                    <circle cx="0" cy="-154" r="2.2" fill="#fff7dc" stroke="none" />
                  </g>
                ))}
              </g>

              {/* Delicate Bodhi Leaf Venation Network weaving across upper & lower margins */}
              <g stroke={`url(#b-latent-gold-${idSuffix})`} strokeWidth="0.65" opacity="0.76">
                {/* Left Bodhi leaf ghost venation */}
                <g transform="translate(52, 224) rotate(-18)">
                  <path d={bodhiLeafOutlinePath(1.2)} strokeWidth="0.75" />
                  <path d="M 0 -17 L 0 32" strokeWidth="0.65" />
                  <path d="M 0 -10 Q 9 -6, 13 -1" />
                  <path d="M 0 -10 Q -9 -6, -13 -1" />
                  <path d="M 0 -2 Q 9 2, 12 8" />
                  <path d="M 0 -2 Q -9 2, -12 8" />
                  <path d="M 0 7 Q 6 11, 8 16" />
                  <path d="M 0 7 Q -6 11, -8 16" />
                </g>

                {/* Right Bodhi leaf ghost venation */}
                <g transform="translate(292, 224) rotate(18)">
                  <path d={bodhiLeafOutlinePath(1.2)} strokeWidth="0.75" />
                  <path d="M 0 -17 L 0 32" strokeWidth="0.65" />
                  <path d="M 0 -10 Q 9 -6, 13 -1" />
                  <path d="M 0 -10 Q -9 -6, -13 -1" />
                  <path d="M 0 -2 Q 9 2, 12 8" />
                  <path d="M 0 -2 Q -9 2, -12 8" />
                  <path d="M 0 7 Q 6 11, 8 16" />
                  <path d="M 0 7 Q -6 11, -8 16" />
                </g>
              </g>
            </g>

            {/* Subtle Classical Inscriptions in outer margins (strictly outside portrait face & wheel) */}
            <g
              fill={`url(#b-latent-gold-${idSuffix})`}
              fontFamily="JetBrains Mono, monospace"
              opacity="0.9"
            >
              <text x="23" y="186" fontSize="6.2" letterSpacing="0.8">
                BODHI · 菩提
              </text>
              <text
                x="23"
                y="198"
                fontSize="6.8"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.6"
                opacity="0.84"
              >
                PRATĪTYA · 缘起
              </text>
              <text x="321" y="186" fontSize="6.2" textAnchor="end" letterSpacing="0.8">
                DHARMA · 中道
              </text>
              <text
                x="321"
                y="198"
                fontSize="6.8"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                textAnchor="end"
                letterSpacing="0.6"
                opacity="0.84"
              >
                KARUṆĀ · 慈悲
              </text>
              <text x="321" y="294" fontSize="6.6" textAnchor="end" letterSpacing="1.05">
                BODHI · DHARMACHAKRA · 觉悟
              </text>
              <text x="321" y="307" fontSize="6.2" textAnchor="end" letterSpacing="0.9" opacity="0.8">
                BODH GAYA · c. 528 BCE
              </text>
            </g>
          </svg>
        </div>
      </>
    );
  },
  renderBackWatermark: ({ idSuffix }) => {
    const eightSpokes = Array.from({ length: 8 }, (_, i) => i * 45);
    const sixteenPetals = Array.from({ length: 16 }, (_, i) => i * 22.5);

    return (
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`b-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8c4f14" stopOpacity="0.16" />
            <stop offset="50%" stopColor="#c4832c" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#5c310a" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Eight-spoked Dharmachakra wheel over a layered sacred Lotus blossom watermark */}
        <g transform="translate(172, 244)" stroke={`url(#b-back-seal-${idSuffix})`}>
          {/* Outer serene meditation circle */}
          <circle cx="0" cy="0" r="112" strokeWidth="0.8" strokeDasharray="3.5 5.5" />

          {/* Outer 16-petal sacred Lotus blossom */}
          {sixteenPetals.map((deg) => (
            <g key={`bo-${deg}`} transform={`rotate(${deg}) translate(0, -48)`}>
              <path d={lotusPetalPath(56, 17)} strokeWidth="0.78" />
            </g>
          ))}

          {/* Inner staggered 8-petal Lotus blossom */}
          {eightSpokes.map((deg) => (
            <g key={`bi-${deg}`} transform={`rotate(${deg + 22.5}) translate(0, -34)`}>
              <path d={lotusPetalPath(42, 14.5)} strokeWidth="0.85" />
            </g>
          ))}

          {/* Centered Eight-Spoked Dharmachakra Wheel */}
          <circle cx="0" cy="0" r="54" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="45" strokeWidth="0.85" />
          {eightSpokes.map((deg) => (
            <g key={`bw-${deg}`} transform={`rotate(${deg})`}>
              <path d="M -2.2 -13 L -1.2 -45 L 1.2 -45 L 2.2 -13 Z" strokeWidth="0.8" />
              <circle cx="0" cy="-59" r="2.2" strokeWidth="0.75" />
              <line x1="0" y1="-54" x2="0" y2="-56.8" strokeWidth="0.8" />
            </g>
          ))}
          <circle cx="0" cy="0" r="13" strokeWidth="1.05" />
          <circle cx="0" cy="0" r="5.5" strokeWidth="0.8" />
        </g>
      </svg>
    );
  },
};
