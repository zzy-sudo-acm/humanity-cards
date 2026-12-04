import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Authentic Mongolian Ulzii (盘长 / 无尽结 Endless Knot) Geometric Corner Ornament
 * Mirrored symmetrically across all 4 corners of the front card plate.
 */
const ULZII_ENDLESS_KNOT_CORNER = (
  <>
    {/* Outer sculpted nomadic sterling-gold L-bracket */}
    <path d="M 10 48 L 10 10 L 48 10" strokeWidth="1.4" />
    {/* Interlocking diagonal Ulzii endless-knot geometric diamond lattice */}
    <path
      d="M 15.5 23 L 23 15.5 L 30.5 23 L 23 30.5 Z"
      strokeWidth="0.95"
      fill="rgba(72, 114, 166, 0.18)"
    />
    <path d="M 19.2 19.2 L 26.8 26.8 M 26.8 19.2 L 19.2 26.8" strokeWidth="0.85" />
    {/* Woven outer knot loops extending along top & left rails */}
    <path
      d="M 27 15.5 L 34.5 15.5 L 38 19 L 34.5 22.5 L 30.5 22.5"
      strokeWidth="0.88"
      opacity="0.88"
    />
    <path
      d="M 15.5 27 L 15.5 34.5 L 19 38 L 22.5 34.5 L 22.5 30.5"
      strokeWidth="0.88"
      opacity="0.88"
    />
    {/* Crisp nomad knot apex rivet */}
    <circle cx="23" cy="23" r="1.4" fill="#f7eed2" stroke="none" />
    <circle cx="43.5" cy="15.5" r="1.1" fill="#cfe4fc" stroke="none" opacity="0.85" />
    <circle cx="15.5" cy="43.5" r="1.1" fill="#cfe4fc" stroke="none" opacity="0.85" />
  </>
);

/**
 * Subtle Nomadic Silver-Filigree Rail (Mongolian Ever Ugalz 羊角云纹) along outer side margins.
 */
const NOMADIC_FILIGREE_RAIL = (
  <>
    <line x1="15" y1="102" x2="15" y2="288" strokeWidth="0.8" opacity="0.72" />
    <line x1="18.8" y1="112" x2="18.8" y2="278" strokeWidth="0.5" strokeDasharray="3 5" opacity="0.52" />
    {[118, 156, 195, 234, 272].map((y) => (
      <g key={y} transform={`translate(15, ${y})`}>
        {/* Symmetric Mongolian horn-cloud filigree scroll */}
        <path d="M 0 -7 Q 6 -7 6 -2.5 Q 6 0 2.5 0 Q 6 0 6 2.5 Q 6 7 0 7" strokeWidth="0.78" />
        <polygon points="8.5,0 10.8,-2.2 13,0 10.8,2.2" fill="rgba(220, 236, 255, 0.42)" strokeWidth="0.55" />
      </g>
    ))}
  </>
);

/**
 * Flagship Masterpiece Craft — Genghis Khan (UR · 成吉思汗 · 苍穹之下)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Weathered steppe sterling-bronze & Eternal-Sky Tengri lapis chassis (`ur-genghiskhan-chassis`)
 *    with 6px lapis-sterling-gold cardstock edge thickness.
 * 2. Layer 1 Front Plate (Portrait center 100% clean):
 *    - Authentic Mongolian Ulzii (盘长/无尽结) endless-knot geometric corner ornaments
 *    - Subtle nomadic silver-filigree side rails
 *    - Lower-left finely engraved crossed Mongol composite recurve bow, Nine-Yak-Tail Sulde (苏勒德)
 *      spear finial & Soyombo-inspired sun-moon-flame emblem
 *    - Engraved inscription: `TENGRI · PAX MONGOLICA`
 * 3. Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`):
 *    - Sweeping Eurasian continent topographic contour & Silk Road Yam (驿站) relay meridian arcs
 *    - Engraved golden Paiza (蒙古黄金牌符) imperial passport tablet
 *    - Galloping steppe cavalry frieze silhouettes & `长生天之下 · 1206`
 * 4. Back Watermark: Golden Paiza medallion, endless-knot geometric emblem & Eurasian compass rose.
 */
export const GENGHISKHAN_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'genghiskhan-steppe-ur',
  label: '成吉思汗《长生天·欧亚牌符》苍穹银青铜典藏工艺',
  chassisClassName: 'ur-genghiskhan-chassis',
  chassisShadow:
    '0 28px 60px rgba(14, 26, 46, 0.40), 0 8px 20px rgba(14, 26, 46, 0.26), 0 0 0 1px rgba(74, 110, 152, 0.72), 0 0 34px rgba(114, 168, 224, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(18, 30, 48, 0.26), 0 8px 18px rgba(18, 30, 48, 0.16), 0 0 0 1px rgba(74, 110, 152, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.84,
    portraitVarnishStrength: 0.42,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#3d5c82',
      highlight: '#f2e4bc',
      shadow: '#111d30',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(16, 33, 62, 0.94), rgba(44, 78, 124, 0.88))',
    badgeBorder: 'rgba(238, 218, 158, 0.9)',
    nameplateBorder: 'rgba(218, 196, 138, 0.68)',
  },
  backTheme: {
    paperBackground: '#f4f2ea',
    outerBorderColor: 'rgba(28, 48, 78, 0.32)',
    innerBorderColor: 'rgba(72, 108, 150, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #1d3963, #4a76a8)',
    badgeBorderColor: '#193257',
    accentTextColor: '#254a7a',
    archiveStamp: 'ONON RIVER · 1206 KURULTAI · PAIZA',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT ULZII ENDLESS KNOTS, SILVER FILIGREE & SULDE-BOW EMBLEM ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`gk-sterling-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8fbff" stopOpacity="0.94" />
            <stop offset="35%" stopColor="#8eb8e8" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#f2de9e" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#5a80ad" stopOpacity="0.72" />
          </linearGradient>

          <linearGradient id={`gk-rail-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e8f2ff" stopOpacity="0.82" />
            <stop offset="50%" stopColor="#c9b478" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#d8e9ff" stopOpacity="0.78" />
          </linearGradient>

          <linearGradient id={`gk-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8df" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#e2c26e" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#87b2e0" stopOpacity="0.78" />
          </linearGradient>
        </defs>

        {/* Outer deep Eternal-Sky shadow trench & weathered sterling-bronze inlay frame */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(10, 18, 32, 0.64)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#gk-sterling-${idSuffix})`}
          strokeWidth="1.4"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#b8d6f6"
          strokeWidth="0.6"
          strokeOpacity="0.34"
        />

        {/* Authentic Mongolian Ulzii (无尽结) Endless-Knot Geometric Corner Ornaments (4 corners) */}
        <g stroke="#f0dfb0" opacity="0.92">
          <g>{ULZII_ENDLESS_KNOT_CORNER}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{ULZII_ENDLESS_KNOT_CORNER}</g>
          <g transform="translate(0, 506) scale(1, -1)">{ULZII_ENDLESS_KNOT_CORNER}</g>
          <g transform="translate(344, 506) scale(-1, -1)">{ULZII_ENDLESS_KNOT_CORNER}</g>
        </g>

        {/* Subtle Nomadic Silver-Filigree Side Rails along Left & Right Inner Margins */}
        <g stroke={`url(#gk-rail-${idSuffix})`} opacity="0.76">
          <g>{NOMADIC_FILIGREE_RAIL}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{NOMADIC_FILIGREE_RAIL}</g>
        </g>

        {/* Subtle Eternal Blue Sky (Tengri) Celestial Horizon Arc framing upper portrait cleanly */}
        <path
          d="M 32 252 A 144 144 0 0 1 312 252"
          stroke="#a8cef5"
          strokeWidth="0.65"
          strokeDasharray="3 6"
          opacity="0.32"
        />

        {/* ===== LOWER-LEFT ENGRAVED MONGOL RECURVE BOW, SULDE BANNER FINIAL & SOYOMBO EMBLEM ===== */}
        <g transform="translate(20, 276)">
          {/* Deep Tengri-indigo nomadic emblem shield */}
          <rect
            x="1"
            y="1"
            width="66"
            height="62"
            rx="7"
            fill="rgba(12, 24, 46, 0.54)"
            stroke="rgba(218, 196, 138, 0.44)"
            strokeWidth="0.85"
          />
          <rect
            x="4.5"
            y="4.5"
            width="59"
            height="55"
            rx="4.5"
            stroke="rgba(156, 198, 242, 0.34)"
            strokeWidth="0.55"
          />

          {/* Soyombo-inspired Sun-Moon-Flame Celestial Emblem at top apex of medallion */}
          <g transform="translate(34, 15.5)">
            {/* Three-tongued eternal flame */}
            <path
              d="M 0 -9.5 Q 2.2 -6.5 1 -4.4 Q 3.2 -5.8 3.6 -3.5 Q 1.6 -1.5 0 -1.5 Q -1.6 -1.5 -3.6 -3.5 Q -3.2 -5.8 -1 -4.4 Q -2.2 -6.5 0 -9.5 Z"
              fill="rgba(252, 224, 146, 0.42)"
              stroke="#fff0be"
              strokeWidth="0.7"
            />
            {/* Radiant sun disc */}
            <circle cx="0" cy="1.8" r="2.6" fill="#fae29c" stroke="none" />
            {/* Upward lunar crescent cradling sun */}
            <path
              d="M -5.8 2.8 A 6.2 5.4 0 0 0 5.8 2.8 A 5.2 3.8 0 0 1 -5.8 2.8 Z"
              fill="#e4f0ff"
              stroke="#f5df9e"
              strokeWidth="0.45"
            />
          </g>

          {/* Crossed Mongol Composite Recurve Bow & Fletched Arrow */}
          <g stroke={`url(#gk-gold-${idSuffix})`} strokeLinecap="round">
            {/* Characteristic double-curved horn-and-sinew recurve bow silhouette */}
            <path
              d="M 11 45 Q 14 34 22 33 Q 27 33 34 38 Q 41 33 46 33 Q 54 34 57 45"
              strokeWidth="1.5"
            />
            {/* Taut bowstring */}
            <line x1="11.5" y1="44.5" x2="56.5" y2="44.5" stroke="#d8ebff" strokeWidth="0.6" opacity="0.72" />
            {/* Diagonal crossed Mongol fletched arrow */}
            <line x1="15" y1="53" x2="53" y2="27" stroke="#f7e3a6" strokeWidth="1.0" />
            <polygon points="54,26.2 49.4,26.8 51.8,30.2" fill="#fff4cf" stroke="none" />
            <path d="M 15 53 L 19 54.5 M 17.5 51.2 L 21.5 52.7" stroke="#cde4fc" strokeWidth="0.7" />
          </g>

          {/* Nine-Yak-Tail Sulde (苏勒德) Ceremonial Trident Spear Finial at Center */}
          <g transform="translate(34, 39)" stroke="#f6e3aa" strokeLinecap="round">
            {/* Staff shaft */}
            <line x1="0" y1="-12" x2="0" y2="17" strokeWidth="1.2" />
            {/* Trident spearhead finial */}
            <path d="M 0 -17.5 L 2 -11.5 L 0 -12.5 L -2 -11.5 Z" fill="#fff4d2" strokeWidth="0.65" />
            <path d="M -4.2 -13.5 Q -3.5 -9.5 0 -9.5 Q 3.5 -9.5 4.2 -13.5" strokeWidth="0.85" />
            {/* Sulde bronze ring collar & flowing yak-tail plumes */}
            <ellipse cx="0" cy="-6" rx="6.5" ry="2.2" stroke="#dcecff" strokeWidth="0.85" />
            <path
              d="M -6 -5.5 Q -9 2 -8 10 M -3 -4.5 Q -4.5 3 -4 11 M 0 -4 L 0 12 M 3 -4.5 Q 4.5 3 4 11 M 6 -5.5 Q 9 2 8 10"
              stroke="#e8f3ff"
              strokeWidth="0.68"
              opacity="0.85"
            />
          </g>
        </g>

        {/* Primary Steppe Motto engraved cleanly above nameplate */}
        <text
          x="322"
          y="330"
          fill="#f2e4bc"
          fillOpacity="0.82"
          fontSize="8.6"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="1.3"
        >
          TENGRI · PAX MONGOLICA
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens in windswept silver & sun-bleached Tengri gold when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`gk-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5faff" stopOpacity="0.96" />
              <stop offset="36%" stopColor="#9ec8f5" stopOpacity="0.9" />
              <stop offset="70%" stopColor="#f0d588" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#fff8df" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* 1. Sweeping Eurasian Continent Topographic Contours & Silk Road Yam (驿站) Meridian Arcs */}
          <g stroke={`url(#gk-latent-gold-${idSuffix})`} opacity="0.9">
            {/* Upper great-circle Eurasian cartographic meridian arc (East -> West above portrait) */}
            <path
              d="M 24 146 Q 112 62 172 64 Q 232 66 320 144"
              strokeWidth="1.05"
              strokeDasharray="4 3.5"
            />
            <path
              d="M 20 166 Q 114 82 172 84 Q 230 86 324 164"
              strokeWidth="0.65"
              opacity="0.58"
            />
            {/* Lower trans-continental Silk Road Yam relay meridian spanning above nameplate */}
            <path
              d="M 26 270 Q 118 294 172 288 Q 234 282 320 264"
              strokeWidth="0.95"
              strokeDasharray="3 3"
              opacity="0.78"
            />

            {/* Silk Road Yam Relay Beacon Nodes (Karakorum · Samarkand · Caspian · Black Sea) */}
            {[
              { x: 46, y: 128 },
              { x: 96, y: 88 },
              { x: 248, y: 88 },
              { x: 298, y: 126 },
              { x: 266, y: 274 },
              { x: 306, y: 268 },
            ].map((node, i) => (
              <g key={i} transform={`translate(${node.x}, ${node.y})`}>
                <circle cx="0" cy="0" r="4.5" strokeWidth="0.6" opacity="0.68" />
                <polygon
                  points="0,-3.2 1,-1 3.2,0 1,1 0,3.2 -1,1 -3.2,0 -1,-1"
                  fill="#fff7da"
                  stroke="none"
                />
              </g>
            ))}

            {/* Subtle Eurasian Steppe Topographic Ridge Contours along far flanks */}
            <path d="M 22 214 Q 44 202 68 212 Q 52 222 24 226" strokeWidth="0.65" opacity="0.6" />
            <path d="M 276 218 Q 298 206 322 214 Q 308 226 278 229" strokeWidth="0.65" opacity="0.6" />
          </g>

          {/* 2. Engraved Golden Paiza (蒙古黄金牌符) Imperial Passport Tablet — Top-Right Margin */}
          <g
            transform="translate(262, 92)"
            stroke={`url(#gk-latent-gold-${idSuffix})`}
            strokeWidth="0.95"
            opacity="0.95"
          >
            {/* Suspension ring loop at crown of Paiza */}
            <circle cx="22" cy="7" r="6" strokeWidth="1.15" />
            <circle cx="22" cy="7" r="2.4" strokeWidth="0.7" />
            {/* Iconic oblong rounded Paiza imperial gold tablet */}
            <path
              d="M 6 20 Q 6 12 22 12 Q 38 12 38 20 L 38 78 Q 38 86 22 86 Q 6 86 6 78 Z"
              fill="rgba(232, 200, 114, 0.1)"
              strokeWidth="1.3"
            />
            <path
              d="M 10 22 Q 10 16 22 16 Q 34 16 34 22 L 34 76 Q 34 82 22 82 Q 10 82 10 76 Z"
              strokeWidth="0.65"
              opacity="0.78"
            />
            {/* Stylized traditional vertical Mongolian / Phags-pa script spine */}
            <line x1="18" y1="23" x2="18" y2="73" strokeWidth="0.95" />
            <path
              d="M 18 26 L 14 28 M 18 32 L 22.5 34.5 M 18 38 L 13.5 40.5 M 18 45 L 22.5 47 M 18 52 L 14 55 M 18 59 L 22 61 M 18 66 L 14.5 69.5"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
            <line x1="26.5" y1="27" x2="26.5" y2="69" strokeWidth="0.85" opacity="0.85" />
            <path
              d="M 26.5 31 L 30 33 M 26.5 39 L 23.5 41.5 M 26.5 48 L 30.5 50.5 M 26.5 57 L 23.5 59.5 M 26.5 64 L 30 66.5"
              strokeWidth="0.8"
              strokeLinecap="round"
              opacity="0.85"
            />
            <text
              x="22"
              y="96"
              fill="#f5e1a4"
              stroke="none"
              fontSize="5.8"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="1.0"
            >
              PAIZA · 牌符
            </text>
          </g>

          {/* 3. Galloping Steppe Cavalry Frieze Silhouettes & Archival Script — Left Flank */}
          <g
            transform="translate(24, 118)"
            stroke={`url(#gk-latent-gold-${idSuffix})`}
            strokeWidth="0.88"
            opacity="0.92"
          >
            {/* Dynamic galloping mounted archer silhouette 1 */}
            <g transform="translate(4, 24)">
              {/* Steed torso, arched neck & flowing tail */}
              <path
                d="M 6 12 Q 16 8 28 11 L 35 3 Q 38 1 40 4 L 34 14 Q 24 18 10 16 Z"
                fill="rgba(235, 224, 188, 0.22)"
              />
              {/* Galloping legs */}
              <path d="M 10 15 L 4 22 M 13 16 L 10 24 M 27 14 L 34 21 M 30 13 L 39 18" strokeWidth="1" />
              {/* Flowing wind tail */}
              <path d="M 6 12 Q 0 11 -3 15" strokeWidth="0.8" />
              {/* Leaning rider + drawn composite bow */}
              <path d="M 18 10 L 21 2 L 24 5" strokeWidth="1.05" />
              <circle cx="22.5" cy="0" r="2" fill="#fff4cf" stroke="none" />
              <path d="M 27 -2 Q 31 2 27 7" strokeWidth="0.85" />
              <line x1="21" y1="2.5" x2="31" y2="2.5" strokeWidth="0.7" />
            </g>

            {/* Second distant galloping cavalry rider with Sulde lance */}
            <g transform="translate(18, 60) scale(0.84)">
              <path
                d="M 6 12 Q 16 8 28 11 L 35 3 Q 38 1 40 4 L 34 14 Q 24 18 10 16 Z"
                fill="rgba(182, 218, 252, 0.2)"
              />
              <path d="M 10 15 L 3 21 M 14 16 L 12 24 M 27 14 L 35 20 M 31 13 L 40 17" strokeWidth="1" />
              <path d="M 6 12 Q 0 10 -4 14" strokeWidth="0.8" />
              {/* Rider holding streaming wind banner */}
              <path d="M 19 10 L 21 2" strokeWidth="1.1" />
              <circle cx="21.5" cy="0" r="2" fill="#dceeff" stroke="none" />
              <line x1="22" y1="9" x2="29" y2="-10" strokeWidth="0.85" />
              <path d="M 29 -10 Q 21 -12 14 -9 Q 21 -6 28 -7" strokeWidth="0.75" />
            </g>

            {/* Wind speed stream accents */}
            <line x1="2" y1="18" x2="46" y2="18" strokeWidth="0.55" strokeDasharray="6 4" opacity="0.65" />
            <line x1="0" y1="88" x2="54" y2="88" strokeWidth="0.55" strokeDasharray="8 4" opacity="0.65" />

            <text
              x="2"
              y="108"
              fill="#f8e8b8"
              stroke="none"
              fontSize="7.4"
              fontFamily="Noto Serif SC, serif"
              letterSpacing="1.2"
            >
              长生天之下 · 1206
            </text>
            <text
              x="2"
              y="120"
              fill="#c4e0fc"
              stroke="none"
              fontSize="5.8"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.9"
              opacity="0.84"
            >
              ONON · KURULTAI
            </text>
          </g>

          {/* 4. Right-Lower Archival Yam Meridian Caption */}
          <g
            fill={`url(#gk-latent-gold-${idSuffix})`}
            textAnchor="end"
          >
            <text
              x="318"
              y="296"
              fontSize="7.4"
              fontFamily="Noto Serif SC, serif"
              letterSpacing="1.2"
              opacity="0.9"
            >
              欧亚驿道 · 万里苍穹
            </text>
            <text
              x="318"
              y="308"
              fontSize="6.2"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.0"
              opacity="0.8"
            >
              48°N · 108°E → 44°N · 38°E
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
        <linearGradient id={`gk-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#264a78" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#b59248" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#1b3559" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Eurasian Compass Rose, Golden Paiza Medallion & Ulzii Endless-Knot Crest */}
      <g stroke={`url(#gk-back-seal-${idSuffix})`} strokeWidth="0.9">
        {/* Outer Eurasian Latitude/Meridian Compass Rings */}
        <circle cx="172" cy="242" r="112" strokeDasharray="4 6" />
        <circle cx="172" cy="242" r="92" strokeWidth="0.7" opacity="0.8" />
        <ellipse cx="172" cy="242" rx="112" ry="44" strokeWidth="0.65" opacity="0.65" />
        <ellipse cx="172" cy="242" rx="44" ry="112" strokeWidth="0.65" opacity="0.58" />

        {/* 8-Point Steppe Compass Rose Rays */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const isCardinal = deg % 90 === 0;
          const rOuter = isCardinal ? 106 : 74;
          return (
            <line
              key={deg}
              x1={172 + Math.cos(rad) * 32}
              y1={242 + Math.sin(rad) * 32}
              x2={172 + Math.cos(rad) * rOuter}
              y2={242 + Math.sin(rad) * rOuter}
              strokeWidth={isCardinal ? 1.0 : 0.65}
            />
          );
        })}

        {/* Centered Golden Paiza Tablet Silhouette */}
        <circle cx="172" cy="170" r="8" strokeWidth="1" />
        <path
          d="M 142 192 Q 142 178 172 178 Q 202 178 202 192 L 202 292 Q 202 306 172 306 Q 142 306 142 292 Z"
          strokeWidth="1.15"
        />

        {/* Central Ulzii Endless-Knot Geometric Crest inside Paiza */}
        <g transform="translate(172, 242)">
          <polygon points="0,-28 28,0 0,28 -28,0" strokeWidth="1.05" />
          <polygon points="0,-16 16,0 0,16 -16,0" strokeWidth="0.85" />
          <line x1="-20" y1="-8" x2="8" y2="20" strokeWidth="0.75" />
          <line x1="-8" y1="-20" x2="20" y2="8" strokeWidth="0.75" />
          <line x1="20" y1="-8" x2="-8" y2="20" strokeWidth="0.75" />
          <line x1="8" y1="-20" x2="-20" y2="8" strokeWidth="0.75" />
        </g>
      </g>
    </svg>
  ),
};
