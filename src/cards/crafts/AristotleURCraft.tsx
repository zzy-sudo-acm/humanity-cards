import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

const GREEK_KEY_CORNER = (
  <>
    {/* Outer sculpted architectural L-bracket */}
    <path d="M 10 46 L 10 10 L 46 10" strokeWidth="1.35" />
    {/* Authentic continuous Hellenic Meander (Greek Key) horizontal & vertical fret */}
    <path
      d="M 44 15 L 22 15 L 22 21.5 L 35 21.5 L 35 18.2 L 26.5 18.2"
      strokeWidth="0.95"
      opacity="0.88"
    />
    <path
      d="M 15 44 L 15 22 L 21.5 22 L 21.5 35 L 18.2 35 L 18.2 26.5"
      strokeWidth="0.95"
      opacity="0.88"
    />
    {/* Interlocking corner square boss & bronze rivet */}
    <rect x="14.5" y="14.5" width="4.8" height="4.8" strokeWidth="0.85" opacity="0.9" />
    <circle cx="16.9" cy="16.9" r="1.1" fill="#fff2cc" stroke="none" />
  </>
);

const DORIC_COLUMN_MOLDING = (
  <>
    {/* Abacus slab & curved echinus capital */}
    <rect x="13" y="96" width="13.5" height="3.2" rx="0.6" strokeWidth="0.85" />
    <path d="M 14.2 99.2 Q 15.2 104 16.4 105.2 L 23.1 105.2 Q 24.3 104 25.3 99.2" strokeWidth="0.8" />
    <line x1="15.8" y1="107.2" x2="23.7" y2="107.2" strokeWidth="0.7" opacity="0.7" />
    {/* Fluted shaft outer borders */}
    <line x1="16.2" y1="107.2" x2="15.5" y2="294" strokeWidth="0.85" />
    <line x1="23.3" y1="107.2" x2="24" y2="294" strokeWidth="0.85" />
    {/* Three vertical Doric concave flute lines */}
    <line x1="18.1" y1="109.5" x2="17.8" y2="291.5" strokeWidth="0.55" opacity="0.65" />
    <line x1="19.75" y1="109.5" x2="19.75" y2="291.5" strokeWidth="0.6" opacity="0.78" />
    <line x1="21.4" y1="109.5" x2="21.7" y2="291.5" strokeWidth="0.55" opacity="0.65" />
    {/* Stylobate plinth base */}
    <line x1="14.2" y1="294" x2="25.3" y2="294" strokeWidth="0.8" />
    <rect x="13" y="295.4" width="13.5" height="3.8" rx="0.6" strokeWidth="0.85" />
  </>
);

const OLIVE_LAUREL_SPRAY = (
  <>
    {/* Delicate arched Athenian olive-laurel branch */}
    <path d="M 27 89 Q 36 72 56 64" strokeWidth="0.85" strokeLinecap="round" />
    <path d="M 32 81 Q 27 75 30 69 Q 35 74 32 81 Z" fill="rgba(245, 218, 152, 0.24)" strokeWidth="0.65" />
    <path d="M 38 75 Q 43 79 41 85 Q 36 81 38 75 Z" fill="rgba(245, 218, 152, 0.2)" strokeWidth="0.65" />
    <path d="M 41 72 Q 38 65 44 61 Q 47 67 41 72 Z" fill="rgba(245, 218, 152, 0.24)" strokeWidth="0.65" />
    <path d="M 48 67 Q 54 71 53 76 Q 47 73 48 67 Z" fill="rgba(245, 218, 152, 0.2)" strokeWidth="0.65" />
    <path d="M 52 65 Q 57 59 63 60 Q 60 66 52 65 Z" fill="rgba(255, 236, 178, 0.3)" strokeWidth="0.65" />
    <circle cx="35" cy="79" r="1.25" fill="#f7deb0" stroke="none" opacity="0.82" />
    <circle cx="47" cy="70" r="1.15" fill="#f7deb0" stroke="none" opacity="0.78" />
  </>
);

/**
 * Flagship Masterpiece Craft — Aristotle (UR · 亚里士多德 · 理性的黎明)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Fluted Doric ochre-marble & burnished olive-bronze chassis (`ur-aristotle-chassis`)
 *    with 6px gilded olive-bronze cardstock thickness.
 * 2. Layer 1 Front Plate: Authentic Hellenic Greek Key (Meander) corners, fluted Doric column
 *    vertical side moldings, arched olive-laurel relief, lower-left Aristotelian Square of
 *    Opposition & Syllogism Tri-Ring (`A → B → C`), and formal deduction rule `A → B, B → C ⊢ A → C`.
 * 3. Layer 2 Angle-Gated Latent Foil: Classical Square of Opposition (`A · E · I · O`),
 *    Golden Mean (`ΜΕΣΟΤΗΣ`) balance beam scales, six taxonomy medallions (Logic, Physics,
 *    Metaphysics, Ethics, Politics, Poetics), and Greek `ΟΡΓΑΝΟΝ · ΗΘΙΚΑ ΝΙΚΟΜΑΧΕΙΑ`.
 * 4. Back Watermark: Geometric Owl of Athena coin medallion & Lyceum colonnade arch.
 */
export const ARISTOTLE_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'aristotle-lyceum-ur',
  label: '亚里士多德《工具论·吕克昂学园》博物青铜典藏工艺',
  chassisClassName: 'ur-aristotle-chassis',
  chassisShadow:
    '0 28px 60px rgba(46, 28, 10, 0.36), 0 8px 20px rgba(46, 28, 10, 0.24), 0 0 0 1px rgba(140, 102, 50, 0.72), 0 0 32px rgba(218, 174, 96, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(52, 34, 14, 0.26), 0 8px 18px rgba(52, 34, 14, 0.16), 0 0 0 1px rgba(140, 102, 50, 0.62)',
  optical: {
    diffractionStrength: 0.86,
    specularStrength: 0.94,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.78,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#8c6632',
      highlight: '#f5e2b5',
      shadow: '#3d2810',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(58, 30, 14, 0.92), rgba(124, 72, 30, 0.88))',
    badgeBorder: 'rgba(242, 206, 134, 0.88)',
    nameplateBorder: 'rgba(228, 186, 108, 0.64)',
  },
  backTheme: {
    paperBackground: '#f6f0e1',
    outerBorderColor: 'rgba(98, 60, 26, 0.32)',
    innerBorderColor: 'rgba(176, 106, 48, 0.48)',
    badgeGradient: 'linear-gradient(135deg, #9c5a26, #cfa050)',
    badgeBorderColor: '#7a451a',
    accentTextColor: '#8c4e1c',
    archiveStamp: 'LYCEUM · PERIPATETIC ARCHIVE',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT ETCHED HELLENIC MEANDER, DORIC COLUMNS & SYLLOGISM TRI-RING ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`ar-bronze-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.92" />
            <stop offset="38%" stopColor="#d9a85c" stopOpacity="0.72" />
            <stop offset="72%" stopColor="#f3dab0" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#8c5a26" stopOpacity="0.68" />
          </linearGradient>

          <linearGradient id={`ar-column-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fae7bc" stopOpacity="0.82" />
            <stop offset="50%" stopColor="#c7954c" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#f2d69f" stopOpacity="0.76" />
          </linearGradient>

          <linearGradient id={`ar-syllogism-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff5d4" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#e3b15b" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#b57135" stopOpacity="0.75" />
          </linearGradient>
        </defs>

        {/* Outer milled bronze-terracotta inlay trench & hairline */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(22, 13, 5, 0.58)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#ar-bronze-${idSuffix})`}
          strokeWidth="1.35"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#e8c382"
          strokeWidth="0.6"
          strokeOpacity="0.32"
        />

        {/* Authentic Greek Key (Meander) Corner Brackets — 4-corner mirrored symmetry */}
        <g stroke="#fae3ae" opacity="0.9">
          <g>{GREEK_KEY_CORNER}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{GREEK_KEY_CORNER}</g>
          <g transform="translate(0, 506) scale(1, -1)">{GREEK_KEY_CORNER}</g>
          <g transform="translate(344, 506) scale(-1, -1)">{GREEK_KEY_CORNER}</g>
        </g>

        {/* Fluted Doric Column Vertical Side Moldings along inner left & right margins */}
        <g stroke={`url(#ar-column-${idSuffix})`} opacity="0.78">
          <g>{DORIC_COLUMN_MOLDING}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{DORIC_COLUMN_MOLDING}</g>
        </g>

        {/* Delicate Olive-Laurel Branch Relief framing upper arch corners (portrait face 100% clear) */}
        <g stroke="#f5d99e" opacity="0.64">
          <g>{OLIVE_LAUREL_SPRAY}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{OLIVE_LAUREL_SPRAY}</g>
        </g>

        {/* Subtle Lyceum Colonnade Arch Halo around upper portrait perimeter */}
        <path
          d="M 34 252 A 142 142 0 0 1 310 252"
          stroke="#e8c17a"
          strokeWidth="0.65"
          strokeDasharray="3 6"
          opacity="0.28"
        />

        {/* ===== LOWER-LEFT ENGRAVED SQUARE OF OPPOSITION & SYLLOGISM TRI-RING (A → B → C) ===== */}
        <g transform="translate(22, 282)">
          {/* Recessed warm bronze emblem backing halo */}
          <rect
            x="2"
            y="2"
            width="66"
            height="56"
            rx="6"
            fill="rgba(26, 15, 7, 0.42)"
            stroke="rgba(232, 190, 114, 0.36)"
            strokeWidth="0.75"
          />

          {/* Engraved Square of Opposition outer diamond-square crosshair */}
          <rect
            x="7"
            y="7"
            width="56"
            height="46"
            rx="2.5"
            stroke={`url(#ar-syllogism-${idSuffix})`}
            strokeWidth="0.75"
            opacity="0.7"
          />
          <line x1="7" y1="7" x2="63" y2="53" stroke="#e8c27a" strokeWidth="0.45" strokeDasharray="2 2.5" opacity="0.45" />
          <line x1="63" y1="7" x2="7" y2="53" stroke="#e8c27a" strokeWidth="0.45" strokeDasharray="2 2.5" opacity="0.45" />
          <circle cx="7" cy="7" r="1.4" fill="#fff2cc" />
          <circle cx="63" cy="7" r="1.4" fill="#fff2cc" />
          <circle cx="7" cy="53" r="1.4" fill="#f0c878" />
          <circle cx="63" cy="53" r="1.4" fill="#f0c878" />

          {/* Interlocking Syllogism Tri-Ring: A → B → C */}
          <g stroke={`url(#ar-syllogism-${idSuffix})`} strokeWidth="1.05">
            <circle cx="21" cy="30" r="10.5" fill="rgba(235, 190, 108, 0.08)" />
            <circle cx="35" cy="30" r="10.5" fill="rgba(235, 190, 108, 0.1)" />
            <circle cx="49" cy="30" r="10.5" fill="rgba(255, 232, 168, 0.12)" />
          </g>

          {/* Syllogism term labels & deduction arrows */}
          <g
            fill="#fff1c9"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontWeight="700"
            fontSize="7.5"
            textAnchor="middle"
          >
            <text x="19" y="32.5">A</text>
            <text x="35" y="32.5">B</text>
            <text x="51" y="32.5">C</text>
          </g>
          <text
            x="35"
            y="49.5"
            fill="#f5d590"
            fillOpacity="0.88"
            fontSize="5.4"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
            letterSpacing="0.8"
          >
            A → B → C
          </text>
        </g>

        {/* Primary Aristotelian Syllogism Formula engraved cleanly above nameplate */}
        <text
          x="322"
          y="330"
          fill="#f8e3b0"
          fillOpacity="0.78"
          fontSize="8.6"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="1.0"
        >
          A → B, B → C ⊢ A → C
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens in burnished bronze-gold relief when tilted into grazing light! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`ar-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff8e0" stopOpacity="0.96" />
              <stop offset="36%" stopColor="#efc26d" stopOpacity="0.92" />
              <stop offset="70%" stopColor="#d98948" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#fae7b8" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* 1. Classical Square of Opposition (A · E · I · O Contraries & Subcontraries) — top-right margin */}
          <g
            transform="translate(232, 92)"
            stroke={`url(#ar-latent-gold-${idSuffix})`}
            strokeWidth="0.85"
            opacity="0.92"
          >
            <rect x="12" y="10" width="58" height="52" />
            {/* Contradictory diagonals */}
            <line x1="12" y1="10" x2="70" y2="62" strokeDasharray="2.5 2.5" opacity="0.8" />
            <line x1="70" y1="10" x2="12" y2="62" strokeDasharray="2.5 2.5" opacity="0.8" />
            {/* Corner vertices A, E, I, O */}
            <circle cx="12" cy="10" r="2.2" fill="#fff7da" stroke="none" />
            <circle cx="70" cy="10" r="2.2" fill="#fff7da" stroke="none" />
            <circle cx="12" cy="62" r="2.2" fill="#f3c66e" stroke="none" />
            <circle cx="70" cy="62" r="2.2" fill="#f3c66e" stroke="none" />
            <g fill="#fff4d1" stroke="none" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700" fontSize="9.5">
              <text x="4" y="13" textAnchor="end">A</text>
              <text x="78" y="13" textAnchor="start">E</text>
              <text x="4" y="65" textAnchor="end">I</text>
              <text x="78" y="65" textAnchor="start">O</text>
            </g>
            <g fill="#f7dca0" stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="4.9" textAnchor="middle" letterSpacing="0.5">
              <text x="41" y="6.5">CONTRARIAE</text>
              <text x="41" y="70.5">SUBCONTRARIAE</text>
            </g>
          </g>

          {/* 2. Golden Mean (ΜΕΣΟΤΗΣ) Balance Beam Scales — upper-left margin */}
          <g
            transform="translate(60, 126)"
            stroke={`url(#ar-latent-gold-${idSuffix})`}
            strokeWidth="0.9"
            opacity="0.92"
          >
            {/* Central column fulcrum & triangular pedestal */}
            <line x1="0" y1="-16" x2="0" y2="24" strokeWidth="1.05" />
            <path d="M -11 24 L 0 18 L 11 24 Z" fill="rgba(248, 214, 134, 0.25)" />
            <circle cx="0" cy="-16" r="2.5" fill="#fff7dc" stroke="none" />
            {/* Leveled equilibrium beam */}
            <line x1="-26" y1="-14" x2="26" y2="-14" strokeWidth="1.15" />
            {/* Left pan (Deficiency) */}
            <line x1="-24" y1="-14" x2="-30" y2="3" strokeWidth="0.65" />
            <line x1="-24" y1="-14" x2="-18" y2="3" strokeWidth="0.65" />
            <path d="M -32 3 Q -24 9 -16 3 Z" fill="rgba(248, 214, 134, 0.22)" />
            {/* Right pan (Excess) */}
            <line x1="24" y1="-14" x2="18" y2="3" strokeWidth="0.65" />
            <line x1="24" y1="-14" x2="30" y2="3" strokeWidth="0.65" />
            <path d="M 16 3 Q 24 9 32 3 Z" fill="rgba(248, 214, 134, 0.22)" />
            {/* Greek Golden Mean inscription */}
            <text
              x="0"
              y="35"
              fill="#fff3cb"
              stroke="none"
              fontSize="6.8"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="600"
              textAnchor="middle"
              letterSpacing="1.3"
            >
              ΜΕΣΟΤΗΣ
            </text>
          </g>

          {/* 3. Six Taxonomy Medallions (Logic, Physics, Metaphysics, Ethics, Politics, Poetics)
              Flanking outer left & right margins cleanly outside portrait face */}
          <g stroke={`url(#ar-latent-gold-${idSuffix})`} strokeWidth="0.72" opacity="0.88">
            {/* Left stack: Logic, Physics, Metaphysics */}
            {[
              { y: 192, label: 'LOGIC', glyph: 'tri' },
              { y: 226, label: 'PHYSICS', glyph: 'orbit' },
              { y: 260, label: 'METAPHYS.', glyph: 'star' },
            ].map((item) => (
              <g key={item.label} transform={`translate(46, ${item.y})`}>
                <circle cx="0" cy="0" r="11" strokeDasharray="2 1.8" opacity="0.75" />
                <circle cx="0" cy="0" r="7.5" />
                {item.glyph === 'tri' && (
                  <>
                    <circle cx="-2" cy="0" r="3" />
                    <circle cx="2" cy="0" r="3" />
                  </>
                )}
                {item.glyph === 'orbit' && (
                  <>
                    <ellipse cx="0" cy="0" rx="5.2" ry="2.2" transform="rotate(-24)" />
                    <circle cx="0" cy="0" r="1.4" fill="#fff6d4" stroke="none" />
                  </>
                )}
                {item.glyph === 'star' && (
                  <polygon points="0,-5 1.4,-1.4 5,0 1.4,1.4 0,5 -1.4,1.4 -5,0 -1.4,-1.4" fill="rgba(255,242,196,0.35)" />
                )}
                <text
                  x="15"
                  y="2.2"
                  fill="#fae3ad"
                  stroke="none"
                  fontSize="5.4"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="0.55"
                >
                  {item.label}
                </text>
              </g>
            ))}

            {/* Right stack: Ethics, Politics, Poetics */}
            {[
              { y: 192, label: 'ETHICS', glyph: 'scale' },
              { y: 226, label: 'POLITICS', glyph: 'polis' },
              { y: 260, label: 'POETICS', glyph: 'lyre' },
            ].map((item) => (
              <g key={item.label} transform={`translate(298, ${item.y})`}>
                <circle cx="0" cy="0" r="11" strokeDasharray="2 1.8" opacity="0.75" />
                <circle cx="0" cy="0" r="7.5" />
                {item.glyph === 'scale' && (
                  <>
                    <line x1="-4.5" y1="-1" x2="4.5" y2="-1" />
                    <line x1="0" y1="-4" x2="0" y2="4.5" />
                  </>
                )}
                {item.glyph === 'polis' && (
                  <>
                    <polygon points="0,-4.5 4.8,-1 -4.8,-1" />
                    <line x1="-3" y1="-1" x2="-3" y2="4" />
                    <line x1="0" y1="-1" x2="0" y2="4" />
                    <line x1="3" y1="-1" x2="3" y2="4" />
                  </>
                )}
                {item.glyph === 'lyre' && (
                  <>
                    <path d="M -3.5 -3.5 Q -4.5 3 0 4 Q 4.5 3 3.5 -3.5" />
                    <line x1="-1.2" y1="-3" x2="-1.2" y2="3.2" />
                    <line x1="1.2" y1="-3" x2="1.2" y2="3.2" />
                  </>
                )}
                <text
                  x="-15"
                  y="2.2"
                  fill="#fae3ad"
                  stroke="none"
                  fontSize="5.4"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="end"
                  letterSpacing="0.55"
                >
                  {item.label}
                </text>
              </g>
            ))}
          </g>

          {/* 4. Greek Manuscript Inscriptions: ΟΡΓΑΝΟΝ · ΗΘΙΚΑ ΝΙΚΟΜΑΧΕΙΑ */}
          <g
            fill={`url(#ar-latent-gold-${idSuffix})`}
            fontFamily="Cormorant Garamond, Georgia, serif"
            textAnchor="end"
          >
            <text x="318" y="294" fontSize="8.2" fontStyle="italic" letterSpacing="0.9" opacity="0.92">
              ΟΡΓΑΝΟΝ · ΗΘΙΚΑ ΝΙΚΟΜΑΧΕΙΑ
            </text>
            <text
              x="318"
              y="306"
              fontSize="6.6"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.1"
              opacity="0.8"
            >
              LYCEUM · CCCXXXV BCE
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
        <linearGradient id={`ar-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8c5820" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#c99646" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#6e4216" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Owl of Athena Geometric Medallion & Lyceum Colonnade Arch Watermark */}
      <g stroke={`url(#ar-back-seal-${idSuffix})`} strokeWidth="0.9">
        {/* Outer Attic tetradrachm medallion rings */}
        <circle cx="172" cy="244" r="110" strokeDasharray="4 6" />
        <circle cx="172" cy="244" r="96" strokeWidth="0.7" opacity="0.75" />

        {/* Lyceum Classical Colonnade Pediment & Arch */}
        <polygon points="172,158 242,190 102,190" strokeWidth="0.95" />
        <line x1="108" y1="194" x2="236" y2="194" strokeWidth="0.75" />
        <path d="M 122 292 L 122 232 A 50 48 0 0 1 222 232 L 222 292" strokeWidth="0.85" />
        {/* Four fluted Lyceum columns */}
        {[110, 128, 216, 234].map((colX) => (
          <g key={colX}>
            <line x1={colX - 3.5} y1="194" x2={colX - 3.5} y2="292" strokeWidth="0.7" />
            <line x1={colX} y1="196" x2={colX} y2="290" strokeWidth="0.45" opacity="0.6" />
            <line x1={colX + 3.5} y1="194" x2={colX + 3.5} y2="292" strokeWidth="0.7" />
          </g>
        ))}
        <line x1="98" y1="292" x2="246" y2="292" strokeWidth="1" />
        <line x1="92" y1="297" x2="252" y2="297" strokeWidth="0.75" />

        {/* Stylized Geometric Owl of Athena centered inside arch */}
        <g transform="translate(172, 240)">
          {/* Brow & ear tufts */}
          <path d="M -22 -24 L -12 -14 L 0 -18 L 12 -14 L 22 -24" strokeWidth="1" />
          {/* Wise geometric eyes */}
          <circle cx="-10" cy="-6" r="7.5" strokeWidth="0.95" />
          <circle cx="-10" cy="-6" r="3" />
          <circle cx="10" cy="-6" r="7.5" strokeWidth="0.95" />
          <circle cx="10" cy="-6" r="3" />
          {/* Beak */}
          <polygon points="0,-2 4,5 0,10 -4,5" strokeWidth="0.85" />
          {/* Sculpted chevron body & folded wings */}
          <path d="M -22 -14 Q -28 12 -12 34 L 0 42 L 12 34 Q 28 12 22 -14" strokeWidth="0.95" />
          <path d="M -14 14 L 0 24 L 14 14" strokeWidth="0.7" opacity="0.78" />
          <path d="M -11 23 L 0 32 L 11 23" strokeWidth="0.7" opacity="0.72" />
          {/* Olive sprig perch */}
          <path d="M -30 42 Q 0 38 30 42" strokeWidth="0.85" />
        </g>
      </g>
    </svg>
  ),
};
