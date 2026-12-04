import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Compute an elongated pointed Gothic lancet petal path originating at (0, -innerR)
 * and terminating at a graceful pointed arch tip at (0, -outerR).
 */
function gothicRosePetalPath(innerR: number, outerR: number, halfAngleRad: number): string {
  const midR = innerR + (outerR - innerR) * 0.62;
  const sinA = Math.sin(halfAngleRad);
  const cosA = Math.cos(halfAngleRad);
  const xIn = (innerR * sinA * 0.72).toFixed(2);
  const yIn = (-innerR * cosA).toFixed(2);
  const xMid = (midR * sinA * 0.94).toFixed(2);
  const yMid = (-midR * cosA).toFixed(2);
  const xCtrl = (outerR * sinA * 0.42).toFixed(2);
  const yCtrl = (-outerR * 0.92).toFixed(2);

  return [
    `M ${xIn} ${yIn}`,
    `L ${xMid} ${yMid}`,
    `Q ${xCtrl} ${yCtrl}, 0 ${(-outerR).toFixed(2)}`,
    `Q ${(-Number(xCtrl)).toFixed(2)} ${yCtrl}, ${(-Number(xMid)).toFixed(2)} ${yMid}`,
    `L ${(-Number(xIn)).toFixed(2)} ${yIn}`,
    'Z',
  ].join(' ');
}

/** Compute SVG path for a single delicate lance-shaped olive leaf pointing upward */
function oliveLeafPath(len = 13, halfW = 3.2): string {
  return [
    'M 0 0',
    `Q ${halfW.toFixed(2)} ${(-len * 0.42).toFixed(2)}, 0 ${(-len).toFixed(2)}`,
    `Q ${(-halfW).toFixed(2)} ${(-len * 0.42).toFixed(2)}, 0 0 Z`,
  ].join(' ');
}

/**
 * Flagship Masterpiece Craft — Jesus of Nazareth (UR · 耶稣 · 永恒之光)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Illuminated Gothic gold-leaf & cathedral sapphire milled chassis (`ur-jesus-chassis`)
 *    with chamfered bevel and 6px gold-leaf & sanctuary-umber 3D edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=96..248, y=64..274`): strictly pure Rembrandt oil-varnish sheen.
 *    - Layer 1 Permanent Plate: Graceful pointed Gothic lancet arch upper tracery, subtle leaded
 *      stained-glass quatrefoil corner medallions, delicate silver-gold olive branches framing
 *      lower flanks, lower-left miniature Stained-Glass Rose Window in translucent ruby/sapphire/
 *      amber glass facets, and engraved `Α · LUX MUNDI · Ω`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Complete radial Cathedral Rose
 *      Window geometric tracery, Alpha (`Α`) and Omega (`Ω`) illuminated manuscript medallions,
 *      and radiant subtle sunbeam rays emanating outward from behind the upper arch (keeping
 *      face zone pure via smooth radial cutout mask).
 *    - Back Watermark: Twelve-petal Gothic Rose Window & subtle olive-branch crest on luminous
 *      medieval illuminated manuscript vellum (`#f8f4e8`).
 */
export const JESUS_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'jesus-lux-ur',
  label: '耶稣《永恒之光》哥特玫瑰花窗与泥金手抄本典藏工艺',
  chassisClassName: 'ur-jesus-chassis',
  chassisShadow:
    '0 28px 60px rgba(20, 14, 24, 0.36), 0 8px 20px rgba(24, 16, 12, 0.24), 0 0 0 1px rgba(158, 120, 40, 0.78), 0 0 34px rgba(248, 224, 152, 0.28)',
  backChassisShadow:
    '0 26px 54px rgba(26, 20, 16, 0.26), 0 8px 18px rgba(26, 20, 16, 0.16), 0 0 0 1px rgba(158, 120, 40, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.84,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#9e7828',
      highlight: '#fff7de',
      shadow: '#3d2a0f',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(19, 17, 30, 0.93), rgba(42, 46, 78, 0.88))',
    badgeBorder: 'rgba(252, 232, 168, 0.88)',
    nameplateBorder: 'rgba(236, 204, 124, 0.58)',
  },
  backTheme: {
    paperBackground: '#f8f4e8',
    outerBorderColor: 'rgba(158, 120, 40, 0.4)',
    innerBorderColor: 'rgba(45, 74, 117, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #253d66, #9e7828)',
    badgeBorderColor: '#3d2a0f',
    accentTextColor: '#2b4775',
    archiveStamp: 'LUX MUNDI · ILLUMINATED CODEX',
  },
  renderFrontPlate: ({ idSuffix }) => {
    const twelveAngles = Array.from({ length: 12 }, (_, i) => i * 30);
    const twentyFourRays = Array.from({ length: 24 }, (_, i) => i * 15);
    const roseFacetFills = [
      `url(#j-sapphire-${idSuffix})`,
      `url(#j-amber-${idSuffix})`,
      `url(#j-ruby-${idSuffix})`,
    ];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT GOTHIC LANCET ARCH, QUATREFOILS, OLIVE BRANCHES & ROSE WINDOW ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`j-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff9e8" stopOpacity="0.95" />
              <stop offset="38%" stopColor="#e5be64" stopOpacity="0.82" />
              <stop offset="72%" stopColor="#fff2c8" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#8a651e" stopOpacity="0.68" />
            </linearGradient>

            <linearGradient id={`j-olive-${idSuffix}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a89056" stopOpacity="0.46" />
              <stop offset="48%" stopColor="#efe4c4" stopOpacity="0.84" />
              <stop offset="100%" stopColor="#fff9e6" stopOpacity="0.92" />
            </linearGradient>

            {/* Translucent Chartres Stained-Glass Facet Fills */}
            <radialGradient id={`j-sapphire-${idSuffix}`} cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#6ea8f0" stopOpacity="0.56" />
              <stop offset="100%" stopColor="#1b3d75" stopOpacity="0.42" />
            </radialGradient>

            <radialGradient id={`j-ruby-${idSuffix}`} cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#e05868" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#7a1524" stopOpacity="0.42" />
            </radialGradient>

            <radialGradient id={`j-amber-${idSuffix}`} cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#ffecad" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#b8761c" stopOpacity="0.4" />
            </radialGradient>
          </defs>

          {/* Milled double bevel border & recessed sanctuary trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(16, 12, 18, 0.64)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#j-gold-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#f7dfa0"
            strokeWidth="0.65"
            strokeOpacity="0.36"
          />

          {/* Graceful Pointed Gothic Lancet Arch Upper Tracery & Slender Colonnette Shafts */}
          <g stroke={`url(#j-gold-${idSuffix})`} opacity="0.86">
            {/* Outer pointed Gothic lancet arch framing the upper sanctuary */}
            <path
              d="M 19 322 L 19 138 Q 19 42, 172 16 Q 325 42, 325 138 L 325 322"
              strokeWidth="1.2"
            />
            {/* Inner recessed lancet arch molding */}
            <path
              d="M 24.5 316 L 24.5 140 Q 24.5 49, 172 23 Q 319.5 49, 319.5 140 L 319.5 316"
              strokeWidth="0.68"
              opacity="0.62"
            />
            {/* Delicate Gothic crocket apex finial */}
            <path d="M 172 11 L 172 25" strokeWidth="1" />
            <path d="M 166.5 17.5 Q 172 14, 177.5 17.5" strokeWidth="0.8" />
            <circle cx="172" cy="17" r="1.7" fill="#fff7de" stroke="none" />

            {/* Subtle Gothic spandrel trefoil tracery nestled outside upper arch */}
            <g opacity="0.52" strokeWidth="0.65">
              <circle cx="48" cy="40" r="6" />
              <circle cx="296" cy="40" r="6" />
              <path d="M 35 66 Q 48 56, 62 56" />
              <path d="M 309 66 Q 296 56, 282 56" />
            </g>
          </g>

          {/* Subtle Leaded Stained-Glass Quatrefoil Corner Medallions (4 corners) */}
          {(
            [
              { x: 21, y: 21 },
              { x: 323, y: 21 },
              { x: 21, y: 485 },
              { x: 323, y: 485 },
            ] as const
          ).map((pt, idx) => (
            <g key={`${pt.x}-${pt.y}`} transform={`translate(${pt.x}, ${pt.y})`} opacity="0.9">
              {/* Four-lobed stained-glass quatrefoil */}
              <circle
                cx="0"
                cy="-4.6"
                r="3.8"
                fill={idx % 2 === 0 ? `url(#j-sapphire-${idSuffix})` : `url(#j-amber-${idSuffix})`}
                stroke="#f8dfa0"
                strokeWidth="0.65"
              />
              <circle
                cx="0"
                cy="4.6"
                r="3.8"
                fill={idx % 2 === 0 ? `url(#j-sapphire-${idSuffix})` : `url(#j-amber-${idSuffix})`}
                stroke="#f8dfa0"
                strokeWidth="0.65"
              />
              <circle
                cx="-4.6"
                cy="0"
                r="3.8"
                fill={idx % 2 === 0 ? `url(#j-amber-${idSuffix})` : `url(#j-sapphire-${idSuffix})`}
                stroke="#f8dfa0"
                strokeWidth="0.65"
              />
              <circle
                cx="4.6"
                cy="0"
                r="3.8"
                fill={idx % 2 === 0 ? `url(#j-amber-${idSuffix})` : `url(#j-sapphire-${idSuffix})`}
                stroke="#f8dfa0"
                strokeWidth="0.65"
              />
              <circle cx="0" cy="0" r="2.2" fill="#fff7dc" stroke="#9e7828" strokeWidth="0.55" />
            </g>
          ))}

          {/* ===== DELICATE SILVER-GOLD OLIVE BRANCHES FRAMING LOWER FLANKS ===== */}
          {/* Left-flank curving olive sprig above miniature Rose Window */}
          <g transform="translate(22, 266)" stroke={`url(#j-olive-${idSuffix})`} opacity="0.86">
            <path d="M 4 0 Q 2 -28, 12 -58" strokeWidth="0.9" strokeLinecap="round" />
            <g transform="translate(4, -12) rotate(38)">
              <path d={oliveLeafPath(12, 3)} fill="rgba(255, 246, 220, 0.2)" strokeWidth="0.72" />
            </g>
            <g transform="translate(3, -18) rotate(-36)">
              <path d={oliveLeafPath(11, 2.8)} fill="rgba(255, 246, 220, 0.18)" strokeWidth="0.72" />
            </g>
            <g transform="translate(5, -29) rotate(42)">
              <path d={oliveLeafPath(12.5, 3.1)} fill="rgba(255, 246, 220, 0.22)" strokeWidth="0.72" />
            </g>
            <g transform="translate(6, -37) rotate(-32)">
              <path d={oliveLeafPath(11.5, 2.8)} fill="rgba(255, 246, 220, 0.18)" strokeWidth="0.72" />
            </g>
            <g transform="translate(9, -48) rotate(32)">
              <path d={oliveLeafPath(11, 2.7)} fill="rgba(255, 246, 220, 0.22)" strokeWidth="0.72" />
            </g>
            <g transform="translate(12, -57) rotate(12)">
              <path d={oliveLeafPath(10, 2.5)} fill="rgba(255, 246, 220, 0.24)" strokeWidth="0.72" />
            </g>
            {/* Pearl olive fruits */}
            <circle cx="9" cy="-22" r="1.5" fill="#fff6d8" stroke="none" opacity="0.86" />
            <circle cx="11" cy="-42" r="1.4" fill="#fff6d8" stroke="none" opacity="0.82" />
          </g>

          {/* Right-flank sweeping olive branch cradling lower-right border cleanly */}
          <g transform="translate(322, 314)" stroke={`url(#j-olive-${idSuffix})`} opacity="0.86">
            <path d="M -6 0 Q -2 -34, -14 -72" strokeWidth="0.92" strokeLinecap="round" />
            <g transform="translate(-5, -14) rotate(-42)">
              <path d={oliveLeafPath(13, 3.2)} fill="rgba(255, 246, 220, 0.2)" strokeWidth="0.72" />
            </g>
            <g transform="translate(-4, -22) rotate(36)">
              <path d={oliveLeafPath(11.5, 2.8)} fill="rgba(255, 246, 220, 0.18)" strokeWidth="0.72" />
            </g>
            <g transform="translate(-6, -35) rotate(-44)">
              <path d={oliveLeafPath(13, 3.2)} fill="rgba(255, 246, 220, 0.22)" strokeWidth="0.72" />
            </g>
            <g transform="translate(-7, -44) rotate(32)">
              <path d={oliveLeafPath(11.5, 2.8)} fill="rgba(255, 246, 220, 0.18)" strokeWidth="0.72" />
            </g>
            <g transform="translate(-10, -56) rotate(-36)">
              <path d={oliveLeafPath(12, 2.9)} fill="rgba(255, 246, 220, 0.22)" strokeWidth="0.72" />
            </g>
            <g transform="translate(-14, -71) rotate(-14)">
              <path d={oliveLeafPath(10.5, 2.6)} fill="rgba(255, 246, 220, 0.24)" strokeWidth="0.72" />
            </g>
            <circle cx="-10" cy="-28" r="1.55" fill="#fff6d8" stroke="none" opacity="0.86" />
            <circle cx="-13" cy="-50" r="1.45" fill="#fff6d8" stroke="none" opacity="0.82" />
          </g>

          {/* ===== LOWER-LEFT MINIATURE STAINED-GLASS ROSE WINDOW (RUBY / SAPPHIRE / AMBER) ===== */}
          <g transform="translate(56, 305)">
            {/* Subtle backlit cathedral sanctuary aura */}
            <circle cx="0" cy="0" r="27" fill="rgba(255, 234, 174, 0.08)" />

            {/* Outer leaded stone ring */}
            <circle cx="0" cy="0" r="25" stroke={`url(#j-gold-${idSuffix})`} strokeWidth="1.25" />
            <circle cx="0" cy="0" r="21.5" stroke="#f7dfa0" strokeWidth="0.65" opacity="0.72" />

            {/* 12 translucent stained-glass lancet petals in Chartres sapphire, amber-gold & ruby garnet */}
            {twelveAngles.map((deg, idx) => (
              <g key={`rw-${deg}`} transform={`rotate(${deg})`}>
                <path
                  d={gothicRosePetalPath(6.4, 21.2, Math.PI / 12)}
                  fill={roseFacetFills[idx % 3]}
                  stroke="#ffe6a8"
                  strokeWidth="0.68"
                />
                {/* Outer trefoil oculus glass jewel */}
                <circle
                  cx="0"
                  cy="-23.2"
                  r="1.35"
                  fill={idx % 2 === 0 ? '#9cc6ff' : '#ffebb0'}
                  fillOpacity="0.82"
                />
              </g>
            ))}

            {/* Illuminated alabaster-gold core medallion */}
            <circle
              cx="0"
              cy="0"
              r="6.2"
              fill={`url(#j-amber-${idSuffix})`}
              stroke="#fff4d0"
              strokeWidth="0.95"
            />
            <circle cx="0" cy="0" r="2.2" fill="#fffdf2" />
          </g>

          {/* Primary Illuminated Inscription cleanly above nameplate */}
          <text
            x="322"
            y="332"
            fill="#fff2cc"
            fillOpacity="0.86"
            fontSize="8.8"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontWeight="600"
            textAnchor="end"
            letterSpacing="2"
          >
            Α · LUX MUNDI · Ω
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in cathedral gold-leaf & sapphire luminescence on grazing tilt!
            Central portrait face zone strictly protected via radial cutout mask. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`j-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fffdf4" stopOpacity="0.96" />
                <stop offset="36%" stopColor="#fae096" stopOpacity="0.92" />
                <stop offset="68%" stopColor="#b2d4fa" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#fff4d0" stopOpacity="0.95" />
              </linearGradient>

              {/* Smooth centered radial protection mask keeping the portrait face completely pure */}
              <radialGradient id={`j-face-clear-grad-${idSuffix}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#000000" />
                <stop offset="64%" stopColor="#000000" />
                <stop offset="100%" stopColor="#ffffff" />
              </radialGradient>
              <mask id={`j-face-clear-${idSuffix}`}>
                <rect x="0" y="0" width="344" height="506" fill="#ffffff" />
                <ellipse
                  cx="172"
                  cy="170"
                  rx="82"
                  ry="98"
                  fill={`url(#j-face-clear-grad-${idSuffix})`}
                />
              </mask>
            </defs>

            {/* Complete Radial Cathedral Rose Window Tracery & Outward Sunbeam Rays (face zone strictly clear) */}
            <g mask={`url(#j-face-clear-${idSuffix})`}>
              <g
                transform="translate(172, 168)"
                stroke={`url(#j-latent-gold-${idSuffix})`}
                opacity="0.9"
              >
                {/* Concentric Cathedral Rose Window stone tracery rings */}
                <circle cx="0" cy="0" r="154" strokeWidth="1.25" />
                <circle cx="0" cy="0" r="142" strokeWidth="0.75" opacity="0.82" />
                <circle cx="0" cy="0" r="118" strokeWidth="0.9" opacity="0.78" />
                <circle cx="0" cy="0" r="96" strokeWidth="0.65" strokeDasharray="3 4" opacity="0.64" />

                {/* 12 Radial Cathedral Mullions & Pointed Rose Petals */}
                {twelveAngles.map((deg) => (
                  <g key={`lat-rw-${deg}`} transform={`rotate(${deg})`}>
                    <line x1="0" y1="-92" x2="0" y2="-154" strokeWidth="0.88" />
                    <path
                      d={gothicRosePetalPath(96, 140, Math.PI / 13)}
                      strokeWidth="0.72"
                      fill="rgba(255, 246, 214, 0.06)"
                    />
                    {/* Outer Gothic oculus rose roundel */}
                    <circle cx="0" cy="-148" r="3.6" strokeWidth="0.65" />
                  </g>
                ))}

                {/* Radiant Subtle Sunbeam Rays emanating outward from behind upper arch */}
                {twentyFourRays.map((deg, idx) => {
                  const isMajor = idx % 2 === 0;
                  return (
                    <line
                      key={`sun-${deg}`}
                      x1="0"
                      y1={isMajor ? -90 : -106}
                      x2="0"
                      y2={isMajor ? -168 : -156}
                      transform={`rotate(${deg})`}
                      strokeWidth={isMajor ? '0.95' : '0.45'}
                      opacity={isMajor ? '0.78' : '0.48'}
                    />
                  );
                })}
              </g>
            </g>

            {/* Alpha (Α) Illuminated Manuscript Medallion — Left Margin (strictly outside portrait face) */}
            <g transform="translate(46, 174)">
              <circle
                cx="0"
                cy="0"
                r="17"
                stroke={`url(#j-latent-gold-${idSuffix})`}
                strokeWidth="1.05"
                fill="rgba(24, 34, 62, 0.28)"
              />
              <circle
                cx="0"
                cy="0"
                r="13.5"
                stroke={`url(#j-latent-gold-${idSuffix})`}
                strokeWidth="0.55"
                strokeDasharray="2 2.2"
              />
              <text
                x="0"
                y="5.5"
                fill={`url(#j-latent-gold-${idSuffix})`}
                fontSize="16"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontWeight="700"
                textAnchor="middle"
              >
                Α
              </text>
              <text
                x="0"
                y="26.5"
                fill="#fff0c6"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.8"
                opacity="0.82"
              >
                PRINCIPIUM
              </text>
            </g>

            {/* Omega (Ω) Illuminated Manuscript Medallion — Right Margin (strictly outside portrait face) */}
            <g transform="translate(298, 174)">
              <circle
                cx="0"
                cy="0"
                r="17"
                stroke={`url(#j-latent-gold-${idSuffix})`}
                strokeWidth="1.05"
                fill="rgba(24, 34, 62, 0.28)"
              />
              <circle
                cx="0"
                cy="0"
                r="13.5"
                stroke={`url(#j-latent-gold-${idSuffix})`}
                strokeWidth="0.55"
                strokeDasharray="2 2.2"
              />
              <text
                x="0"
                y="5.5"
                fill={`url(#j-latent-gold-${idSuffix})`}
                fontSize="15.5"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontWeight="700"
                textAnchor="middle"
              >
                Ω
              </text>
              <text
                x="0"
                y="26.5"
                fill="#fff0c6"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.8"
                opacity="0.82"
              >
                AETERNITAS
              </text>
            </g>

            {/* Subtle Illuminated Manuscript Marginalia above nameplate */}
            <g
              fill={`url(#j-latent-gold-${idSuffix})`}
              textAnchor="end"
              opacity="0.88"
            >
              <text
                x="321"
                y="294"
                fontSize="7.4"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.9"
              >
                LUX IN TENEBRIS LUCET
              </text>
              <text
                x="321"
                y="306"
                fontSize="5.9"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.85"
                opacity="0.78"
              >
                SERMON ON THE MOUNT · A.D.
              </text>
            </g>
          </svg>
        </div>
      </>
    );
  },
  renderBackWatermark: ({ idSuffix }) => {
    const twelveAngles = Array.from({ length: 12 }, (_, i) => i * 30);

    return (
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`j-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#26416e" stopOpacity="0.16" />
            <stop offset="50%" stopColor="#9e7828" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#5c4218" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Twelve-petal Gothic Rose Window & subtle olive-branch crest watermark */}
        <g transform="translate(172, 240)" stroke={`url(#j-back-seal-${idSuffix})`}>
          {/* Outer cathedral rose stone moldings */}
          <circle cx="0" cy="0" r="106" strokeWidth="0.9" strokeDasharray="4 5" />
          <circle cx="0" cy="0" r="92" strokeWidth="1.15" />
          <circle cx="0" cy="0" r="52" strokeWidth="0.85" />
          <circle cx="0" cy="0" r="18" strokeWidth="0.95" />

          {/* 12-petal Gothic Rose Window radial lancets & outer oculi */}
          {twelveAngles.map((deg) => (
            <g key={`jb-${deg}`} transform={`rotate(${deg})`}>
              <line x1="0" y1="-18" x2="0" y2="-92" strokeWidth="0.75" />
              <path d={gothicRosePetalPath(18, 52, Math.PI / 13)} strokeWidth="0.78" />
              <path d={gothicRosePetalPath(52, 86, Math.PI / 12.5)} strokeWidth="0.82" />
              <circle cx="0" cy="-99" r="3.4" strokeWidth="0.7" />
            </g>
          ))}

          {/* Subtle central cruciform jewel inside Rose Window heart */}
          <line x1="-11" y1="0" x2="11" y2="0" strokeWidth="0.9" />
          <line x1="0" y1="-11" x2="0" y2="11" strokeWidth="0.9" />

          {/* Twin subtle silver-gold olive-branch crest cradling the lower arc */}
          <g transform="translate(0, 108)" strokeWidth="0.85">
            {/* Left olive sprig */}
            <path d="M 0 12 Q -38 8, -74 -14" strokeLinecap="round" />
            <g transform="translate(-20, 7) rotate(-65)">
              <path d={oliveLeafPath(14, 3.4)} />
            </g>
            <g transform="translate(-40, 2) rotate(-52)">
              <path d={oliveLeafPath(14, 3.4)} />
            </g>
            <g transform="translate(-58, -5) rotate(-42)">
              <path d={oliveLeafPath(13, 3.1)} />
            </g>
            <g transform="translate(-32, 9) rotate(-118)">
              <path d={oliveLeafPath(12, 3)} />
            </g>
            <g transform="translate(-52, 2) rotate(-108)">
              <path d={oliveLeafPath(12, 3)} />
            </g>

            {/* Right olive sprig */}
            <path d="M 0 12 Q 38 8, 74 -14" strokeLinecap="round" />
            <g transform="translate(20, 7) rotate(65)">
              <path d={oliveLeafPath(14, 3.4)} />
            </g>
            <g transform="translate(40, 2) rotate(52)">
              <path d={oliveLeafPath(14, 3.4)} />
            </g>
            <g transform="translate(58, -5) rotate(42)">
              <path d={oliveLeafPath(13, 3.1)} />
            </g>
            <g transform="translate(32, 9) rotate(118)">
              <path d={oliveLeafPath(12, 3)} />
            </g>
            <g transform="translate(52, 2) rotate(108)">
              <path d={oliveLeafPath(12, 3)} />
            </g>
          </g>
        </g>
      </svg>
    );
  },
};
