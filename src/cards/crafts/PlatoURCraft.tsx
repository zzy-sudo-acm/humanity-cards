import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Flagship Masterpiece Craft — Plato (UR · 柏拉图 · 洞穴之外)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Dual-tone shadow-to-sunlight alabaster-gold chassis (`ur-plato-chassis`)
 *    with 6px shadow-to-light gilded cardstock thickness.
 * 2. Layer 1 Front Plate: Dual-tone shadow-to-light architectural framing (dark lower cave threshold
 *    rising into radiant upper sky pediment), Academy lintel motif, all Five Platonic Solids
 *    (Tetrahedron, Cube, Octahedron, Icosahedron, Dodecahedron) finely engraved as geometric jewels
 *    along perimeter nodes, lower-left radiant Sun-and-Shadow Cave arch emblem, and Greek motto
 *    `ΑΓΕΩΜΕΤΡΗΤΟΣ ΜΗΔΕΙΣ ΕΙΣΙΤΩ`.
 * 3. Layer 2 Angle-Gated Latent Foil: Cross-section diagram of the Allegory of the Cave
 *    (Subterranean Fire -> Shadow Wall -> Ascending Path -> Sun of the Good), Plato's Divided Line
 *    (`ΕΙΚΑΣΙΑ · ΠΙΣΤΙΣ · ΔΙΑΝΟΙΑ · ΝΟΗΣΙΣ`), and Greek `ΠΟΛΙΤΕΙΑ · ΙΔΕΑ`.
 * 4. Back Watermark: Radiant Ideal Sun behind a tilted Dodecahedron & Academy portal.
 */
export const PLATO_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'plato-academy-ur',
  label: '柏拉图《理想国·洞穴之外》阴影与理念双色典藏工艺',
  chassisClassName: 'ur-plato-chassis',
  chassisShadow:
    '0 28px 60px rgba(24, 20, 38, 0.36), 0 8px 20px rgba(24, 20, 38, 0.22), 0 0 0 1px rgba(125, 114, 104, 0.72), 0 0 34px rgba(235, 214, 154, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(28, 26, 44, 0.26), 0 8px 18px rgba(28, 26, 44, 0.16), 0 0 0 1px rgba(125, 114, 104, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.88,
    portraitVarnishStrength: 0.42,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#7d7268',
      highlight: '#fff5d1',
      shadow: '#26202e',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(22, 20, 44, 0.92), rgba(54, 48, 88, 0.88))',
    badgeBorder: 'rgba(246, 224, 162, 0.86)',
    nameplateBorder: 'rgba(232, 214, 158, 0.64)',
  },
  backTheme: {
    paperBackground: '#f6f4ec',
    outerBorderColor: 'rgba(46, 52, 92, 0.34)',
    innerBorderColor: 'rgba(186, 154, 82, 0.48)',
    badgeGradient: 'linear-gradient(135deg, #2e3666, #656ea0)',
    badgeBorderColor: '#21274d',
    accentTextColor: '#3a4276',
    archiveStamp: 'ACADEMY OF ATHENS · POLITEIA',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: DUAL-TONE CAVE-TO-SUNLIGHT FRAME, FIVE PLATONIC SOLIDS & CAVE ARCH ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          {/* Dual-tone architectural gradient: Radiant upper sky-gold -> twilight indigo -> lower cave shadow */}
          <linearGradient id={`pl-dual-frame-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.96" />
            <stop offset="22%" stopColor="#bfe0fa" stopOpacity="0.86" />
            <stop offset="48%" stopColor="#ebd088" stopOpacity="0.72" />
            <stop offset="76%" stopColor="#726b8c" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#463a52" stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id={`pl-sky-pediment-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b8dcf7" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#fff9df" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#b8dcf7" stopOpacity="0.55" />
          </linearGradient>

          <linearGradient id={`pl-cave-threshold-${idSuffix}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#140f1c" stopOpacity="0.52" />
            <stop offset="58%" stopColor="#261e34" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#261e34" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={`pl-sun-glow-${idSuffix}`} cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#fffbe6" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#f6d884" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8ec4f0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle lower cave-shadow threshold wash rising into clear portrait air */}
        <path
          d="M 8 498 L 8 340 Q 172 308 336 340 L 336 498 Z"
          fill={`url(#pl-cave-threshold-${idSuffix})`}
        />

        {/* Outer milled shadow-to-sunlight dual-tone architectural border */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(16, 12, 24, 0.58)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#pl-dual-frame-${idSuffix})`}
          strokeWidth="1.4"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke={`url(#pl-dual-frame-${idSuffix})`}
          strokeWidth="0.65"
          strokeOpacity="0.48"
        />

        {/* Radiant Upper Sky Pediment & Athenian Academy Lintel Motif (clear of badges & face) */}
        <g stroke={`url(#pl-sky-pediment-${idSuffix})`} opacity="0.92">
          {/* Upper Academy pediment architrave spanning top header */}
          <path d="M 106 14 L 172 8.5 L 238 14" strokeWidth="1.25" />
          <line x1="112" y1="18" x2="154" y2="18" strokeWidth="0.7" opacity="0.78" />
          <line x1="190" y1="18" x2="232" y2="18" strokeWidth="0.7" opacity="0.78" />
          {/* Upper corner celestial sky brackets */}
          <path d="M 10 42 L 10 10 L 42 10" strokeWidth="1.3" />
          <path d="M 15 32 L 15 15 L 32 15" strokeWidth="0.65" opacity="0.6" />
          <path d="M 302 10 L 334 10 L 334 42" strokeWidth="1.3" />
          <path d="M 312 15 L 329 15 L 329 32" strokeWidth="0.65" opacity="0.6" />
        </g>

        {/* Lower Cave Threshold Architectural Corner Brackets (deep twilight-gold) */}
        <g stroke="#9689a8" opacity="0.78">
          <path d="M 10 464 L 10 496 L 42 496" strokeWidth="1.3" />
          <path d="M 15 474 L 15 491 L 32 491" strokeWidth="0.7" opacity="0.6" />
          <path d="M 302 496 L 334 496 L 334 464" strokeWidth="1.3" />
          <path d="M 312 491 L 329 491 L 329 474" strokeWidth="0.7" opacity="0.6" />
        </g>

        {/* Celestial Ideal Meridian Halo linking the Five Platonic Solids around perimeter */}
        <ellipse
          cx="172"
          cy="192"
          rx="150"
          ry="166"
          stroke={`url(#pl-dual-frame-${idSuffix})`}
          strokeWidth="0.65"
          strokeDasharray="3 6"
          opacity="0.34"
        />

        {/* ===== FIVE PLATONIC SOLIDS FINELY ENGRAVED AS PERIMETER GEOMETRIC JEWELS ===== */}
        {/* 1. DODECAHEDRON (Aether / Cosmos) — Academy Pediment Crown Jewel */}
        <g transform="translate(172, 26)" stroke="#fff7da" strokeWidth="0.8" opacity="0.94">
          <circle cx="0" cy="0" r="11" fill="rgba(18, 22, 42, 0.56)" stroke="#d6e9fc" strokeWidth="0.65" />
          {/* Outer decagonal hull + inner regular pentagon + spokes */}
          <polygon points="0,-8.2 4.8,-6.6 7.8,-2.5 7.8,2.5 4.8,6.6 0,8.2 -4.8,6.6 -7.8,2.5 -7.8,-2.5 -4.8,-6.6" strokeWidth="0.7" opacity="0.88" />
          <polygon points="0,-4.4 4.2,-1.4 2.6,3.6 -2.6,3.6 -4.2,-1.4" fill="rgba(255, 246, 206, 0.14)" strokeWidth="0.85" />
          <line x1="0" y1="-4.4" x2="0" y2="-8.2" strokeWidth="0.65" />
          <line x1="4.2" y1="-1.4" x2="7.8" y2="-2.5" strokeWidth="0.65" />
          <line x1="2.6" y1="3.6" x2="4.8" y2="6.6" strokeWidth="0.65" />
          <line x1="-2.6" y1="3.6" x2="-4.8" y2="6.6" strokeWidth="0.65" />
          <line x1="-4.2" y1="-1.4" x2="-7.8" y2="-2.5" strokeWidth="0.65" />
        </g>

        {/* 2. TETRAHEDRON (Fire) — Upper-Left Perimeter Node */}
        <g transform="translate(22, 146)" stroke="#fff3cd" strokeWidth="0.82" opacity="0.9">
          <circle cx="0" cy="0" r="10.2" fill="rgba(20, 22, 42, 0.62)" stroke="#c8e2fa" strokeWidth="0.6" />
          <polygon points="0,-6.8 6.2,4.4 -6.2,4.4" fill="rgba(255, 236, 178, 0.12)" />
          <line x1="0" y1="-6.8" x2="0.8" y2="1.2" />
          <line x1="6.2" y1="4.4" x2="0.8" y2="1.2" />
          <line x1="-6.2" y1="4.4" x2="0.8" y2="1.2" strokeDasharray="1.5 1.5" opacity="0.62" />
        </g>

        {/* 3. OCTAHEDRON (Air) — Upper-Right Perimeter Node */}
        <g transform="translate(322, 146)" stroke="#fff3cd" strokeWidth="0.82" opacity="0.9">
          <circle cx="0" cy="0" r="10.2" fill="rgba(20, 22, 42, 0.62)" stroke="#c8e2fa" strokeWidth="0.6" />
          <polygon points="0,-7 6.2,0 0,7 -6.2,0" fill="rgba(186, 226, 255, 0.12)" />
          <line x1="-6.2" y1="0" x2="1.2" y2="2" />
          <line x1="1.2" y1="2" x2="6.2" y2="0" />
          <line x1="0" y1="-7" x2="1.2" y2="2" />
          <line x1="0" y1="7" x2="1.2" y2="2" />
          <line x1="-6.2" y1="0" x2="-1.2" y2="-2" strokeDasharray="1.5 1.5" opacity="0.55" />
          <line x1="-1.2" y1="-2" x2="6.2" y2="0" strokeDasharray="1.5 1.5" opacity="0.55" />
        </g>

        {/* 4. CUBE / HEXAHEDRON (Earth) — Lower-Left Perimeter Node */}
        <g transform="translate(22, 236)" stroke="#f0d592" strokeWidth="0.8" opacity="0.86">
          <circle cx="0" cy="0" r="10.2" fill="rgba(24, 20, 38, 0.68)" stroke="#9b92b5" strokeWidth="0.6" />
          <polygon points="0,-6.8 6,-3.4 6,3.4 0,6.8 -6,3.4 -6,-3.4" fill="rgba(235, 208, 138, 0.1)" />
          <line x1="0" y1="0" x2="0" y2="6.8" />
          <line x1="0" y1="0" x2="6" y2="-3.4" />
          <line x1="0" y1="0" x2="-6" y2="-3.4" />
          <line x1="0" y1="-6.8" x2="0" y2="-0.5" strokeDasharray="1.4 1.4" opacity="0.45" />
        </g>

        {/* 5. ICOSAHEDRON (Water) — Lower-Right Perimeter Node */}
        <g transform="translate(322, 236)" stroke="#f0d592" strokeWidth="0.78" opacity="0.86">
          <circle cx="0" cy="0" r="10.2" fill="rgba(24, 20, 38, 0.68)" stroke="#9b92b5" strokeWidth="0.6" />
          <polygon points="0,-7 6.2,-3.5 6.2,3.5 0,7 -6.2,3.5 -6.2,-3.5" fill="rgba(168, 212, 250, 0.1)" />
          <polygon points="0,-3.2 4.2,2.4 -4.2,2.4" />
          <line x1="0" y1="-7" x2="0" y2="-3.2" />
          <line x1="6.2" y1="-3.5" x2="0" y2="-3.2" />
          <line x1="-6.2" y1="-3.5" x2="0" y2="-3.2" />
          <line x1="6.2" y1="3.5" x2="4.2" y2="2.4" />
          <line x1="-6.2" y1="3.5" x2="-4.2" y2="2.4" />
          <line x1="0" y1="7" x2="4.2" y2="2.4" />
          <line x1="0" y1="7" x2="-4.2" y2="2.4" />
        </g>

        {/* ===== LOWER-LEFT RADIANT SUN-AND-SHADOW CAVE ARCH EMBLEM ===== */}
        <g transform="translate(22, 282)">
          {/* Backing medallion */}
          <rect
            x="1"
            y="2"
            width="58"
            height="56"
            rx="6"
            fill="rgba(18, 16, 32, 0.56)"
            stroke="rgba(226, 208, 162, 0.42)"
            strokeWidth="0.75"
          />

          {/* Radiant Ideal Sun rising above Cave Arch */}
          <circle cx="30" cy="21" r="14" fill={`url(#pl-sun-glow-${idSuffix})`} />
          <circle cx="30" cy="21" r="5.5" fill="#fff8dc" fillOpacity="0.92" stroke="#f2cf78" strokeWidth="0.8" />
          {/* Fine golden rays radiating from Ideal Sun */}
          <g stroke="#fff3c8" strokeWidth="0.75" opacity="0.82">
            {[-72, -45, -18, 18, 45, 72].map((deg) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={30 + Math.cos(rad) * 8}
                  y1={21 + Math.sin(rad) * 8}
                  x2={30 + Math.cos(rad) * 14.5}
                  y2={21 + Math.sin(rad) * 14.5}
                />
              );
            })}
          </g>

          {/* Arched Cave Threshold Silhouette (Dark Shadow Cave vs Illuminated Exit) */}
          <path
            d="M 8 53 L 8 36 Q 11 26 19 25 Q 30 22 41 25 Q 49 26 52 36 L 52 53 Z"
            fill="rgba(14, 11, 22, 0.88)"
            stroke="#c8b896"
            strokeWidth="0.9"
          />
          {/* Illuminated inner tunnel arch opening */}
          <path
            d="M 19 53 L 19 39 A 11 11 0 0 1 41 39 L 41 53"
            fill="rgba(255, 240, 192, 0.14)"
            stroke="#fae6ad"
            strokeWidth="0.9"
          />
          {/* Subtle cave shadow hatch lines at base & faint ember spark */}
          <line x1="12" y1="49" x2="17" y2="49" stroke="#82769c" strokeWidth="0.65" />
          <line x1="43" y1="49" x2="48" y2="49" stroke="#82769c" strokeWidth="0.65" />
          <circle cx="30" cy="49" r="1.5" fill="#f09a4b" opacity="0.85" />
          {/* Ascending sunlit path beams */}
          <line x1="30" y1="46" x2="30" y2="30" stroke="#fff6d4" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.8" />
        </g>

        {/* Greek Academy Entrance Inscription engraved cleanly above nameplate */}
        <text
          x="322"
          y="330"
          fill="#f8e8be"
          fillOpacity="0.82"
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="0.85"
        >
          ΑΓΕΩΜΕΤΡΗΤΟΣ ΜΗΔΕΙΣ ΕΙΣΙΤΩ
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens in alabaster-gold & celestial-sky gleam when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`pl-latent-foil-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fffbe8" stopOpacity="0.98" />
              <stop offset="34%" stopColor="#a8ddff" stopOpacity="0.9" />
              <stop offset="68%" stopColor="#f2cc74" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#fff6d4" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* 1. ALLEGORY OF THE CAVE CROSS-SECTION DIAGRAM — Left Margin (Bottom Fire -> Ascent -> Top Sun) */}
          <g
            transform="translate(22, 92)"
            stroke={`url(#pl-latent-foil-${idSuffix})`}
            strokeWidth="0.82"
            opacity="0.92"
          >
            {/* Top: Sun of the Good outside the cave */}
            <circle cx="48" cy="20" r="7.5" fill="rgba(255, 248, 212, 0.25)" />
            <circle cx="48" cy="20" r="3" fill="#fffbe6" stroke="none" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
              const rad = (a * Math.PI) / 180;
              return (
                <line
                  key={a}
                  x1={48 + Math.cos(rad) * 9.5}
                  y1={20 + Math.sin(rad) * 9.5}
                  x2={48 + Math.cos(rad) * 14}
                  y2={20 + Math.sin(rad) * 14}
                  strokeWidth="0.65"
                />
              );
            })}
            <text
              x="48"
              y="4"
              fill="#fff7d8"
              stroke="none"
              fontSize="5.2"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.7"
            >
              SUN OF THE GOOD
            </text>

            {/* Cross-section rock ceiling & stepped Ascending Path climbing out of Cave */}
            <path d="M 6 66 L 28 56 L 44 42 L 66 42" strokeWidth="0.95" />
            <path d="M 6 176 L 54 176 L 54 128 L 28 104 L 46 68 L 66 56" strokeWidth="0.95" />
            {/* Ascending dotted ray of enlightenment */}
            <path d="M 38 156 L 34 114 L 48 64 L 48 34" strokeDasharray="2.5 2.5" strokeWidth="0.9" opacity="0.88" />
            <polygon points="48,32 45.5,37 50.5,37" fill="#fff7d6" stroke="none" />

            {/* Subterranean Fire & Shadow Wall inside bottom cave chamber */}
            <path d="M 14 148 L 14 174" strokeWidth="1.2" />
            <text x="16" y="143" fill="#b8ddff" stroke="none" fontSize="4.8" fontFamily="JetBrains Mono, monospace">
              SHADOWS
            </text>
            {/* Flame symbol */}
            <path
              d="M 41 172 Q 36 164 41 157 Q 46 164 41 172 Z"
              fill="rgba(255, 212, 128, 0.34)"
              strokeWidth="0.8"
            />
            <line x1="36" y1="163" x2="15" y2="155" strokeDasharray="1.8 1.8" opacity="0.65" />
            <line x1="36" y1="166" x2="15" y2="168" strokeDasharray="1.8 1.8" opacity="0.65" />
            <text x="41" y="185" fill="#f7dba0" stroke="none" fontSize="5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
              FIRE · CAVE
            </text>
          </g>

          {/* 2. PLATO'S DIVIDED LINE (ΕΙΚΑΣΙΑ · ΠΙΣΤΙΣ · ΔΙΑΝΟΙΑ · ΝΟΗΣΙΣ) — Right Margin */}
          <g
            transform="translate(246, 102)"
            stroke={`url(#pl-latent-foil-${idSuffix})`}
            strokeWidth="0.85"
            opacity="0.94"
          >
            {/* Main vertical golden-ratio Divided Line */}
            <line x1="62" y1="6" x2="62" y2="166" strokeWidth="1.25" />
            {/* Major boundary separating Intelligible (ΝΟΗΤΟΝ) above from Visible (ΟΡΑΤΟΝ) below */}
            <line x1="50" y1="104" x2="74" y2="104" strokeWidth="1.4" />
            <circle cx="62" cy="104" r="2.2" fill="#fff8de" stroke="none" />
            {/* Sub-divisions */}
            <line x1="55" y1="48" x2="69" y2="48" strokeWidth="0.9" />
            <line x1="55" y1="140" x2="69" y2="140" strokeWidth="0.9" />
            {/* Top & bottom caps */}
            <circle cx="62" cy="6" r="2" fill="#fffbe6" stroke="none" />
            <circle cx="62" cy="166" r="1.8" fill="#a8c8ec" stroke="none" />

            {/* Four Canonical Greek Tiers */}
            <g
              fill="#fff6d4"
              stroke="none"
              fontFamily="Cormorant Garamond, Georgia, serif"
              textAnchor="end"
              fontWeight="600"
            >
              <text x="51" y="30" fontSize="8.2" letterSpacing="0.8">ΝΟΗΣΙΣ</text>
              <text x="51" y="78" fontSize="8.2" letterSpacing="0.8">ΔΙΑΝΟΙΑ</text>
              <text x="51" y="124" fontSize="8" letterSpacing="0.8" fill="#d8e9ff">ΠΙΣΤΙΣ</text>
              <text x="51" y="156" fontSize="8" letterSpacing="0.8" fill="#b8d0f2">ΕΙΚΑΣΙΑ</text>
            </g>
            <g
              fill="#f3d692"
              stroke="none"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
              fontSize="4.6"
              opacity="0.82"
            >
              <text x="51" y="38">FORMS · IDEAL</text>
              <text x="51" y="86">GEOMETRY</text>
              <text x="51" y="132">SENSIBLES</text>
              <text x="51" y="164">SHADOWS</text>
            </g>
          </g>

          {/* 3. Greek Title Inscription: ΠΟΛΙΤΕΙΑ · ΙΔΕΑ */}
          <g
            fill={`url(#pl-latent-foil-${idSuffix})`}
            fontFamily="Cormorant Garamond, Georgia, serif"
            textAnchor="end"
          >
            <text x="318" y="294" fontSize="9.2" fontStyle="italic" letterSpacing="1.2" opacity="0.94">
              ΠΟΛΙΤΕΙΑ · ΙΔΕΑ
            </text>
            <text
              x="318"
              y="306"
              fontSize="6.6"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.1"
              opacity="0.82"
            >
              ACADEMY · CCCLXXXVII BCE
            </text>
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
        <linearGradient id={`pl-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#353f75" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#b8923e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#2c335e" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Radiant Ideal Sun behind a tilted Dodecahedron & Academy Portal Watermark */}
      <g stroke={`url(#pl-back-seal-${idSuffix})`} strokeWidth="0.9">
        {/* Classical Athenian Academy Portal */}
        <polygon points="172,148 240,180 104,180" strokeWidth="0.95" />
        <line x1="110" y1="184" x2="234" y2="184" strokeWidth="0.75" />
        <rect x="116" y="184" width="12" height="114" strokeWidth="0.75" />
        <rect x="216" y="184" width="12" height="114" strokeWidth="0.75" />
        <line x1="100" y1="298" x2="244" y2="298" strokeWidth="1" />

        {/* Radiant Ideal Sunbeams radiating behind center */}
        <circle cx="172" cy="238" r="78" strokeDasharray="4 6" opacity="0.75" />
        {Array.from({ length: 16 }).map((_, idx) => {
          const ang = (idx * Math.PI * 2) / 16;
          const inner = idx % 2 === 0 ? 44 : 50;
          const outer = idx % 2 === 0 ? 84 : 68;
          return (
            <line
              key={idx}
              x1={172 + Math.cos(ang) * inner}
              y1={238 + Math.sin(ang) * inner}
              x2={172 + Math.cos(ang) * outer}
              y2={238 + Math.sin(ang) * outer}
              strokeWidth={idx % 2 === 0 ? '0.8' : '0.55'}
              opacity="0.72"
            />
          );
        })}

        {/* Rotating Regular Dodecahedron centered over the Radiant Ideal Sun */}
        <g transform="translate(172, 238) rotate(-14)">
          {/* Outer decagonal silhouette */}
          <polygon
            points="0,-38 22.3,-30.7 36.1,-11.7 36.1,11.7 22.3,30.7 0,38 -22.3,30.7 -36.1,11.7 -36.1,-11.7 -22.3,-30.7"
            strokeWidth="0.95"
          />
          {/* Front regular pentagon */}
          <polygon points="0,-20 19,-6.2 11.8,16.2 -11.8,16.2 -19,-6.2" strokeWidth="1.05" />
          {/* Rear inverted pentagon (subtle dashed depth) */}
          <polygon
            points="0,20 -19,6.2 -11.8,-16.2 11.8,-16.2 19,6.2"
            strokeWidth="0.65"
            strokeDasharray="2.5 3"
            opacity="0.6"
          />
          {/* Front radial struts */}
          <line x1="0" y1="-20" x2="0" y2="-38" />
          <line x1="19" y1="-6.2" x2="36.1" y2="-11.7" />
          <line x1="11.8" y1="16.2" x2="22.3" y2="30.7" />
          <line x1="-11.8" y1="16.2" x2="-22.3" y2="30.7" />
          <line x1="-19" y1="-6.2" x2="-36.1" y2="-11.7" />
        </g>
      </g>
    </svg>
  ),
};
