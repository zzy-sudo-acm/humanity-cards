import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

interface OrganRailPipeSpec {
  offsetX: number;
  width: number;
  topY: number;
  mouthY: number;
  footY: number;
}

// 5 graduated Baroque pipe-organ fluted spires per side (strictly framing outer rails x=16..48 & 296..328)
const RAIL_PIPES: OrganRailPipeSpec[] = [
  { offsetX: 0, width: 5.4, topY: 78, mouthY: 222, footY: 256 },
  { offsetX: 6.4, width: 4.8, topY: 94, mouthY: 226, footY: 256 },
  { offsetX: 12.2, width: 4.4, topY: 112, mouthY: 230, footY: 256 },
  { offsetX: 17.6, width: 4.0, topY: 132, mouthY: 234, footY: 256 },
  { offsetX: 22.6, width: 3.6, topY: 152, mouthY: 237, footY: 256 },
];

const CIRCLE_OF_FIFTHS_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];

/**
 * Flagship Masterpiece Craft — Johann Sebastian Bach (UR · 约翰·塞巴斯蒂安·巴赫 · 永恒的赋格)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Cathedral ebony lacquer & burnished pipe-organ pewter-gold milled chassis (`ur-bach-chassis`)
 *    with vertical fluted organ-case texture and 6px pewter-ebony-gold 3D cardstock edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=100..244, y=75..265`): strictly unobstructed oil-painting varnish sheen.
 *    - Layer 1 Permanent Plate: Symmetrical vertical Baroque Pipe Organ fluted spires framing the
 *      left & right inner rails, refined calligraphic Baroque scroll corner brackets, lower engraved
 *      5-line music staff carrying the exact B-A-C-H motif (`B♭–A–C–B♮` quarter notes with flat &
 *      natural accidentals), and `S.D.G. · BWV 1080`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): 4-Voice Polyphonic Fugue Counterpoint
 *      Score (Soprano, Alto, Tenor, Bass interwoven note-streams & barlines), Bach's authentic
 *      mirrored monogram crest (`JSB` mirrored crown motif), Circle of Fifths / Well-Tempered Clavier
 *      12-tone geometric wheel, and `DIE KUNST DER FUGE`.
 *    - Back Watermark: Symmetrical Thomaskirche cathedral organ pipe facade + mirrored `JSB` seal.
 */
export const BACH_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'bach-fugue-ur',
  label: '巴赫《赋格的艺术》圣托马斯乌木管风琴典藏工艺',
  chassisClassName: 'ur-bach-chassis',
  chassisShadow:
    '0 28px 60px rgba(18, 12, 10, 0.42), 0 8px 20px rgba(20, 14, 10, 0.28), 0 0 0 1px rgba(110, 88, 59, 0.78), 0 0 34px rgba(224, 198, 134, 0.26)',
  backChassisShadow:
    '0 26px 54px rgba(22, 16, 12, 0.3), 0 8px 18px rgba(22, 16, 12, 0.18), 0 0 0 1px rgba(110, 88, 59, 0.62)',
  optical: {
    diffractionStrength: 0.9,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.85,
    portraitVarnishStrength: 0.4,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#6e583b',
      highlight: '#faf0cf',
      shadow: '#1c1512',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(18, 13, 12, 0.95), rgba(62, 46, 28, 0.88))',
    badgeBorder: 'rgba(250, 240, 207, 0.88)',
    nameplateBorder: 'rgba(220, 188, 124, 0.62)',
  },
  backTheme: {
    paperBackground: '#f6f1e3',
    outerBorderColor: 'rgba(28, 21, 18, 0.36)',
    innerBorderColor: 'rgba(138, 106, 54, 0.48)',
    badgeGradient: 'linear-gradient(135deg, #2b211a, #8c6d3b)',
    badgeBorderColor: '#1c1512',
    accentTextColor: '#694e24',
    archiveStamp: 'THOMASKIRCHE LEIPZIG · S.D.G.',
  },
  renderFrontPlate: ({ idSuffix }) => {
    // 5-line treble music staff coordinates (below portrait, above nameplate)
    const staffLines = [282, 289, 296, 303, 310];

    return (
      <>
        {/* ===== LAYER 1: PERMANENT BAROQUE ORGAN SPIRES, SCROLLWORK & B-A-C-H STAFF ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`bc-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff9e4" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#dec07c" stopOpacity="0.78" />
              <stop offset="70%" stopColor="#c9ccd4" stopOpacity="0.76" />
              <stop offset="100%" stopColor="#947442" stopOpacity="0.7" />
            </linearGradient>

            {/* Cylindrical metallic pewter-gold sheen across individual organ pipes */}
            <linearGradient id={`bc-pipe-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#4f4337" stopOpacity="0.55" />
              <stop offset="32%" stopColor="#f5edd4" stopOpacity="0.88" />
              <stop offset="54%" stopColor="#d6d8df" stopOpacity="0.65" />
              <stop offset="82%" stopColor="#bfa064" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#2e241c" stopOpacity="0.58" />
            </linearGradient>

            <linearGradient id={`bc-staff-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e8cd8c" stopOpacity="0.22" />
              <stop offset="14%" stopColor="#faf0cf" stopOpacity="0.82" />
              <stop offset="86%" stopColor="#e5c47a" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#bfa060" stopOpacity="0.24" />
            </linearGradient>
          </defs>

          {/* Outer cathedral ebony & organ-gold milled double frame + recessed groove */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(12, 9, 8, 0.72)"
            strokeWidth="2.5"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#bc-gold-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#efe0b4"
            strokeWidth="0.65"
            strokeOpacity="0.38"
          />

          {/* Refined Calligraphic Baroque Scroll Corner Brackets (4 corners) */}
          <g stroke={`url(#bc-gold-${idSuffix})`} strokeWidth="1.15" opacity="0.92">
            {/* Top-Left Baroque scroll */}
            <path d="M 10 44 L 10 10 L 44 10" strokeWidth="1.35" />
            <path d="M 15 36 C 15 21 21 15 36 15" strokeWidth="0.9" />
            <path d="M 16 27 C 21 27 24 23 23 19 C 22 16 19 16 18 19" strokeWidth="0.8" />
            <path d="M 27 16 C 27 21 31 23 35 20" strokeWidth="0.72" opacity="0.78" />
            <circle cx="21" cy="21" r="1.4" fill="#fff7da" stroke="none" />

            {/* Top-Right Baroque scroll */}
            <path d="M 300 10 L 334 10 L 334 44" strokeWidth="1.35" />
            <path d="M 329 36 C 329 21 323 15 308 15" strokeWidth="0.9" />
            <path d="M 328 27 C 323 27 320 23 321 19 C 322 16 325 16 326 19" strokeWidth="0.8" />
            <path d="M 317 16 C 317 21 313 23 309 20" strokeWidth="0.72" opacity="0.78" />
            <circle cx="323" cy="21" r="1.4" fill="#fff7da" stroke="none" />

            {/* Bottom-Left Baroque scroll */}
            <path d="M 10 462 L 10 496 L 44 496" strokeWidth="1.35" />
            <path d="M 15 470 C 15 485 21 491 36 491" strokeWidth="0.9" />
            <circle cx="21" cy="485" r="1.4" fill="#fff7da" stroke="none" />

            {/* Bottom-Right Baroque scroll */}
            <path d="M 300 496 L 334 496 L 334 462" strokeWidth="1.35" />
            <path d="M 329 470 C 329 485 323 491 308 491" strokeWidth="0.9" />
            <circle cx="323" cy="485" r="1.4" fill="#fff7da" stroke="none" />
          </g>

          {/* Subtle Gothic Cathedral Vault Arch crowning top frame (y=17..44, safely above portrait!) */}
          <path
            d="M 118 28 Q 172 12 226 28"
            stroke="#f0dba2"
            strokeWidth="0.75"
            strokeOpacity="0.45"
          />
          <circle cx="172" cy="19" r="1.9" fill="#faf0cf" opacity="0.75" />

          {/* ===== SYMMETRICAL VERTICAL BAROQUE PIPE ORGAN FLUTED SPIRES (LEFT & RIGHT INNER RAILS) ===== */}
          {/* Left Organ Rank (x=17..45) */}
          <g opacity="0.88">
            {RAIL_PIPES.map((p, idx) => {
              const x = 17 + p.offsetX;
              const midX = x + p.width * 0.5;
              return (
                <g key={`lp-${idx}`}>
                  {/* Fluted metallic pipe shaft */}
                  <rect
                    x={x}
                    y={p.topY}
                    width={p.width}
                    height={p.mouthY - p.topY}
                    fill={`url(#bc-pipe-${idSuffix})`}
                    stroke="#f5e6be"
                    strokeWidth="0.45"
                    strokeOpacity="0.72"
                  />
                  {/* Pointed Gothic/Baroque pipe spire crown */}
                  <polygon
                    points={`${x},${p.topY} ${midX},${p.topY - 5.5} ${x + p.width},${p.topY}`}
                    fill="#faf0cf"
                    fillOpacity="0.65"
                  />
                  {/* Pipe mouth / labium bevel */}
                  <polygon
                    points={`${x + 0.5},${p.mouthY} ${midX},${p.mouthY - 4.5} ${x + p.width - 0.5},${p.mouthY}`}
                    fill="#181210"
                    fillOpacity="0.78"
                    stroke="#ebd294"
                    strokeWidth="0.4"
                  />
                  {/* Tapered conical organ pipe foot descending to windchest */}
                  <polygon
                    points={`${x},${p.mouthY} ${x + p.width},${p.mouthY} ${midX},${p.footY}`}
                    fill={`url(#bc-pipe-${idSuffix})`}
                    fillOpacity="0.72"
                    stroke="#dfc07c"
                    strokeWidth="0.4"
                    strokeOpacity="0.62"
                  />
                </g>
              );
            })}
            {/* Left carved oak-and-brass organ windchest cornice */}
            <path d="M 15.5 256 L 45.5 256 L 42 263 L 15.5 263 Z" fill="rgba(42, 31, 22, 0.72)" stroke="#e6c884" strokeWidth="0.75" />
            <line x1="15.5" y1="222" x2="44.5" y2="237" stroke="#f5e1ab" strokeWidth="0.6" strokeOpacity="0.65" />
          </g>

          {/* Right Organ Rank (exact cathedral mirror at x=299..327) */}
          <g opacity="0.88">
            {RAIL_PIPES.map((p, idx) => {
              const x = 327 - p.offsetX - p.width;
              const midX = x + p.width * 0.5;
              return (
                <g key={`rp-${idx}`}>
                  <rect
                    x={x}
                    y={p.topY}
                    width={p.width}
                    height={p.mouthY - p.topY}
                    fill={`url(#bc-pipe-${idSuffix})`}
                    stroke="#f5e6be"
                    strokeWidth="0.45"
                    strokeOpacity="0.72"
                  />
                  <polygon
                    points={`${x},${p.topY} ${midX},${p.topY - 5.5} ${x + p.width},${p.topY}`}
                    fill="#faf0cf"
                    fillOpacity="0.65"
                  />
                  <polygon
                    points={`${x + 0.5},${p.mouthY} ${midX},${p.mouthY - 4.5} ${x + p.width - 0.5},${p.mouthY}`}
                    fill="#181210"
                    fillOpacity="0.78"
                    stroke="#ebd294"
                    strokeWidth="0.4"
                  />
                  <polygon
                    points={`${x},${p.mouthY} ${x + p.width},${p.mouthY} ${midX},${p.footY}`}
                    fill={`url(#bc-pipe-${idSuffix})`}
                    fillOpacity="0.72"
                    stroke="#dfc07c"
                    strokeWidth="0.4"
                    strokeOpacity="0.62"
                  />
                </g>
              );
            })}
            {/* Right carved oak-and-brass organ windchest cornice */}
            <path d="M 328.5 256 L 298.5 256 L 302 263 L 328.5 263 Z" fill="rgba(42, 31, 22, 0.72)" stroke="#e6c884" strokeWidth="0.75" />
            <line x1="328.5" y1="222" x2="299.5" y2="237" stroke="#f5e1ab" strokeWidth="0.6" strokeOpacity="0.65" />
          </g>

          {/* ===== LOWER ENGRAVED 5-LINE MUSIC STAFF CARRYING THE EXACT B-A-C-H MOTIF (B♭–A–C–B♮) ===== */}
          <g>
            {/* Subtle dark parchment-ebony backing glaze behind staff for razor legibility */}
            <rect
              x="20"
              y="273"
              width="304"
              height="48"
              rx="4"
              fill="rgba(14, 10, 9, 0.34)"
            />

            {/* 5 gleaming Baroque horizontal staff lines (F5=282, D5=289, B4=296, G4=303, E4=310) */}
            {staffLines.map((y) => (
              <line
                key={y}
                x1="24"
                y1={y}
                x2="320"
                y2={y}
                stroke={`url(#bc-staff-${idSuffix})`}
                strokeWidth="0.72"
              />
            ))}

            {/* Initial & closing Baroque measure barlines */}
            <line x1="26" y1="282" x2="26" y2="310" stroke="#f3dfaa" strokeWidth="1.2" opacity="0.82" />
            <line x1="248" y1="282" x2="248" y2="310" stroke="#e8cd8c" strokeWidth="0.85" opacity="0.76" />
            <line x1="315" y1="282" x2="315" y2="310" stroke="#e8cd8c" strokeWidth="0.75" opacity="0.72" />
            <line x1="319" y1="282" x2="319" y2="310" stroke="#f5e2ae" strokeWidth="1.6" opacity="0.82" />

            {/* Stylized Engraved Baroque Treble Clef (G-clef centered on G4=303) */}
            <g transform="translate(33, 274)" stroke="#fff2ca" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.92">
              <path d="M 8 41 C 4 41 3 37 5.5 35.5 C 8 34 10 37 8.5 39" fill="none" />
              <path
                d="M 8 40 L 8.5 5 C 8.5 1 12.5 1.5 12.2 6 C 11.8 11 2.2 18 2.5 25.5 C 2.8 31.5 9.5 33.8 13.2 29.8 C 16 26.8 13.8 21.8 9.2 22 C 5.8 22.2 4.8 25.5 6.8 27.6"
                fill="none"
              />
            </g>

            {/* Alla Breve Baroque time signature (¢) */}
            <g transform="translate(54, 296)" stroke="#ecd396" strokeWidth="0.95" opacity="0.78">
              <path d="M 4 -4.5 A 4.8 5.2 0 1 0 4 4.5" />
              <line x1="1" y1="-7.5" x2="1" y2="7.5" strokeWidth="0.8" />
            </g>

            {/* Phrase slur overarching the B-A-C-H fugue subject */}
            <path
              d="M 88 286 Q 151 273 214 285"
              stroke="#fae8b4"
              strokeWidth="0.85"
              strokeOpacity="0.68"
            />

            {/* NOTE 1: B♭4 (German 'B') — on middle line y=296, preceded by flat accidental (♭) */}
            <g>
              {/* Engraved flat accidental ♭ */}
              <path
                d="M 73.5 286 L 73.5 299.5 C 76.2 298.8 78.6 296.5 78.2 294.2 C 77.9 292.4 75.5 292.6 73.5 294.6"
                stroke="#fff3cc"
                strokeWidth="1.05"
                strokeLinecap="round"
                fill="none"
              />
              {/* Tilted quarter notehead & downward stem */}
              <ellipse cx="87" cy="296" rx="4.2" ry="3.05" transform="rotate(-20 87 296)" fill="#fff5d4" />
              <line x1="83.4" y1="297" x2="83.4" y2="316" stroke="#fff2c8" strokeWidth="1.15" />
              <text x="87" y="321" fill="#f5de9c" fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle" opacity="0.86">
                B♭
              </text>
            </g>

            {/* NOTE 2: A4 — in second space y=299.5, upward stem */}
            <g>
              <ellipse cx="129" cy="299.5" rx="4.2" ry="3.05" transform="rotate(-20 129 299.5)" fill="#fff5d4" />
              <line x1="132.6" y1="298.5" x2="132.6" y2="278.5" stroke="#fff2c8" strokeWidth="1.15" />
              <text x="129" y="321" fill="#f5de9c" fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle" opacity="0.86">
                A
              </text>
            </g>

            {/* NOTE 3: C5 — in third space y=292.5, downward stem */}
            <g>
              <ellipse cx="169" cy="292.5" rx="4.2" ry="3.05" transform="rotate(-20 169 292.5)" fill="#fff5d4" />
              <line x1="165.4" y1="293.5" x2="165.4" y2="313.5" stroke="#fff2c8" strokeWidth="1.15" />
              <text x="169" y="321" fill="#f5de9c" fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle" opacity="0.86">
                C
              </text>
            </g>

            {/* NOTE 4: B♮4 (German 'H') — on middle line y=296, preceded by natural accidental (♮) */}
            <g>
              {/* Engraved natural accidental ♮ */}
              <g stroke="#fff3cc" strokeWidth="0.95" strokeLinecap="round">
                <line x1="199" y1="287" x2="199" y2="298.5" />
                <line x1="203.8" y1="293.2" x2="203.8" y2="305" />
                <line x1="199" y1="294.2" x2="203.8" y2="293.2" strokeWidth="1.25" />
                <line x1="199" y1="298.5" x2="203.8" y2="297.5" strokeWidth="1.25" />
              </g>
              <ellipse cx="215" cy="296" rx="4.2" ry="3.05" transform="rotate(-20 215 296)" fill="#fff5d4" />
              <line x1="211.4" y1="297" x2="211.4" y2="316" stroke="#fff2c8" strokeWidth="1.15" />
              <text x="215" y="321" fill="#f5de9c" fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle" opacity="0.86">
                B♮
              </text>
            </g>

            {/* Contrapuntal cadence tail (whole note resolution D5 in final measure) */}
            <g opacity="0.72">
              <ellipse cx="282" cy="289" rx="4.8" ry="3.2" stroke="#f5dfa4" strokeWidth="1.25" fill="none" />
              <path d="M 274 282 Q 282 276 290 282" stroke="#f5dfa4" strokeWidth="0.8" />
              <circle cx="282" cy="281.5" r="1.1" fill="#fff5d4" />
            </g>
          </g>

          {/* Primary Dedication & Catalog Engraved cleanly above nameplate */}
          <text
            x="322"
            y="333"
            fill="#faf0cf"
            fillOpacity="0.82"
            fontSize="8.8"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="end"
            letterSpacing="1.15"
          >
            S.D.G. · BWV 1080
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in burnished organ pewter-gold relief on grazing tilt!
            Portrait center (x=100..244, y=75..265) remains strictly clean. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`bc-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fffdf2" stopOpacity="0.96" />
                <stop offset="38%" stopColor="#f2d58c" stopOpacity="0.94" />
                <stop offset="72%" stopColor="#d5d9e2" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffeab8" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {/* Upper-Left Margin (x=22..96, y=82..162): Bach's Authentic Mirrored Monogram Crest (JSB + Crown) */}
            <g transform="translate(66, 122)" opacity="0.94">
              {/* Engraved Baroque oval cartouche */}
              <ellipse
                cx="0"
                cy="4"
                rx="26"
                ry="29"
                stroke={`url(#bc-latent-${idSuffix})`}
                strokeWidth="0.85"
                strokeDasharray="3 2.5"
              />
              <ellipse cx="0" cy="4" rx="22" ry="25" stroke={`url(#bc-latent-${idSuffix})`} strokeWidth="0.55" opacity="0.7" />
              {/* 5-pearl Baroque Coronet Crown above monogram */}
              <g transform="translate(0, -29)" stroke={`url(#bc-latent-${idSuffix})`} strokeWidth="0.9">
                <path d="M -11 5 L -13 -3 L -6 1 L 0 -5 L 6 1 L 13 -3 L 11 5 Z" fill="rgba(255, 244, 206, 0.22)" />
                <circle cx="-13" cy="-4.5" r="1.1" fill="#fff9e2" stroke="none" />
                <circle cx="0" cy="-6.5" r="1.3" fill="#fff9e2" stroke="none" />
                <circle cx="13" cy="-4.5" r="1.1" fill="#fff9e2" stroke="none" />
              </g>
              {/* Authentic Intertwined JSB + Exact Horizontal Mirror (scale(-1, 1)) */}
              <g
                fill={`url(#bc-latent-${idSuffix})`}
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                fontWeight="700"
                textAnchor="middle"
              >
                <text x="-4" y="12" fontSize="22" opacity="0.9">
                  JSB
                </text>
                <g transform="scale(-1, 1)">
                  <text x="-4" y="12" fontSize="22" opacity="0.62">
                    JSB
                  </text>
                </g>
              </g>
              <text
                x="0"
                y="43"
                fill="#f5df9c"
                fontSize="5.2"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                SIGILLUM · 1722
              </text>
            </g>

            {/* Upper-Right Margin (x=248..324, y=82..166): Circle of Fifths / Well-Tempered Clavier 12-Tone Wheel */}
            <g transform="translate(278, 124)" stroke={`url(#bc-latent-${idSuffix})`} opacity="0.92">
              <circle cx="0" cy="0" r="28" strokeWidth="0.9" />
              <circle cx="0" cy="0" r="19" strokeWidth="0.65" strokeOpacity="0.8" />
              <circle cx="0" cy="0" r="9.5" strokeWidth="0.55" strokeDasharray="1.8 2" />
              {/* 12 harmonic spokes + inscribed 12-tone geometric star chords */}
              {CIRCLE_OF_FIFTHS_KEYS.map((keyName, idx) => {
                const a = -Math.PI / 2 + (idx * Math.PI * 2) / 12;
                const nextA = -Math.PI / 2 + (((idx + 5) % 12) * Math.PI * 2) / 12;
                const xIn = Math.cos(a) * 19;
                const yIn = Math.sin(a) * 19;
                const xOut = Math.cos(a) * 28;
                const yOut = Math.sin(a) * 28;
                const xTxt = Math.cos(a) * 23.6;
                const yTxt = Math.sin(a) * 23.6 + 1.8;
                return (
                  <g key={keyName}>
                    <line x1={xIn} y1={yIn} x2={xOut} y2={yOut} strokeWidth="0.45" strokeOpacity="0.55" />
                    <line
                      x1={xIn}
                      y1={yIn}
                      x2={Math.cos(nextA) * 19}
                      y2={Math.sin(nextA) * 19}
                      strokeWidth="0.42"
                      strokeOpacity="0.48"
                    />
                    <text
                      x={xTxt}
                      y={yTxt}
                      fill="#fff6d8"
                      stroke="none"
                      fontSize="4.6"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {keyName}
                    </text>
                  </g>
                );
              })}
              <text
                x="0"
                y="39"
                fill="#f5df9c"
                stroke="none"
                fontSize="5.2"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.7"
              >
                W.T.C. · XXIV
              </text>
            </g>

            {/* Left Lower-Mid Margin (x=22..96, y=178..252): 4-Voice Polyphonic Fugue Counterpoint Score (S & A) */}
            <g transform="translate(24, 178)" stroke={`url(#bc-latent-${idSuffix})`} opacity="0.9">
              {/* Soprano Voice miniature 4-line staff */}
              <text x="0" y="9" fill="#fff3cc" stroke="none" fontSize="6.5" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">
                S.
              </text>
              {[2, 6, 10, 14].map((y) => (
                <line key={`s-${y}`} x1="10" y1={y} x2="70" y2={y} strokeWidth="0.45" strokeOpacity="0.72" />
              ))}
              {/* Beamed Soprano contrapuntal eighth-notes */}
              <g fill="#fff8de" strokeWidth="0.7">
                <circle cx="18" cy="10" r="1.6" />
                <line x1="19.5" y1="10" x2="19.5" y2="1" />
                <circle cx="30" cy="12" r="1.6" />
                <line x1="31.5" y1="12" x2="31.5" y2="2" />
                <circle cx="42" cy="6" r="1.6" />
                <line x1="43.5" y1="6" x2="43.5" y2="-1" />
                <circle cx="54" cy="8" r="1.6" />
                <line x1="55.5" y1="8" x2="55.5" y2="0" />
                <line x1="19.5" y1="1" x2="55.5" y2="0" strokeWidth="1.25" />
                <line x1="66" y1="2" x2="66" y2="14" strokeWidth="0.6" />
              </g>

              {/* Alto Voice miniature staggered answer */}
              <g transform="translate(0, 26)">
                <text x="0" y="9" fill="#fff3cc" stroke="none" fontSize="6.5" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">
                  A.
                </text>
                {[2, 6, 10, 14].map((y) => (
                  <line key={`a-${y}`} x1="10" y1={y} x2="70" y2={y} strokeWidth="0.45" strokeOpacity="0.72" />
                ))}
                <g fill="#f5dc98" strokeWidth="0.7">
                  <circle cx="26" cy="8" r="1.6" />
                  <line x1="27.5" y1="8" x2="27.5" y2="-1" />
                  <circle cx="38" cy="10" r="1.6" />
                  <line x1="39.5" y1="10" x2="39.5" y2="0" />
                  <circle cx="50" cy="4" r="1.6" />
                  <line x1="51.5" y1="4" x2="51.5" y2="-2" />
                  <circle cx="62" cy="6" r="1.6" />
                  <line x1="63.5" y1="6" x2="63.5" y2="-1" />
                  <line x1="27.5" y1="-1" x2="63.5" y2="-1" strokeWidth="1.25" />
                </g>
              </g>

              <text
                x="38"
                y="56"
                fill="#f5df9c"
                stroke="none"
                fontSize="5.4"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="0.7"
              >
                CONTRAPUNCTUS XIV
              </text>
            </g>

            {/* Right Lower-Mid Margin (x=248..322, y=178..256): Tenor & Bass Counterpoint + DIE KUNST DER FUGE */}
            <g transform="translate(248, 178)" stroke={`url(#bc-latent-${idSuffix})`} opacity="0.9">
              {/* Tenor Voice */}
              <text x="0" y="9" fill="#fff3cc" stroke="none" fontSize="6.5" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">
                T.
              </text>
              {[2, 6, 10, 14].map((y) => (
                <line key={`t-${y}`} x1="10" y1={y} x2="70" y2={y} strokeWidth="0.45" strokeOpacity="0.72" />
              ))}
              <g fill="#fff8de" strokeWidth="0.7">
                <circle cx="20" cy="6" r="1.6" />
                <line x1="18.5" y1="6" x2="18.5" y2="16" />
                <circle cx="34" cy="8" r="1.6" />
                <line x1="32.5" y1="8" x2="32.5" y2="17" />
                <circle cx="48" cy="4" r="1.6" />
                <line x1="46.5" y1="4" x2="46.5" y2="15" />
                <circle cx="62" cy="6" r="1.6" />
                <line x1="60.5" y1="6" x2="60.5" y2="16" />
                <line x1="18.5" y1="16" x2="60.5" y2="16" strokeWidth="1.25" />
              </g>

              {/* Bass Voice pedal */}
              <g transform="translate(0, 26)">
                <text x="0" y="9" fill="#fff3cc" stroke="none" fontSize="6.5" fontFamily="Cormorant Garamond, Georgia, serif" fontStyle="italic">
                  B.
                </text>
                {[2, 6, 10, 14].map((y) => (
                  <line key={`b-${y}`} x1="10" y1={y} x2="70" y2={y} strokeWidth="0.45" strokeOpacity="0.72" />
                ))}
                <g fill="#d5d9e2" strokeWidth="0.7">
                  <ellipse cx="24" cy="10" rx="2.2" ry="1.5" fill="none" strokeWidth="0.9" />
                  <line x1="26" y1="10" x2="26" y2="1" />
                  <ellipse cx="48" cy="12" rx="2.2" ry="1.5" fill="none" strokeWidth="0.9" />
                  <line x1="50" y1="12" x2="50" y2="3" />
                  <line x1="66" y1="2" x2="66" y2="14" strokeWidth="0.7" />
                </g>
              </g>

              <text
                x="72"
                y="56"
                fill="#fff1c4"
                stroke="none"
                fontSize="6.5"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                fontWeight="600"
                textAnchor="end"
                letterSpacing="0.8"
              >
                DIE KUNST DER FUGE
              </text>
              <text
                x="72"
                y="67"
                fill="#e2d5b2"
                stroke="none"
                fontSize="5.6"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="end"
                letterSpacing="0.7"
              >
                SOLI DEO GLORIA · MDCCL
              </text>
            </g>

            {/* Outer luminous Gothic organ arch accent framing portrait perimeter */}
            <path
              d="M 18 262 L 18 68 Q 172 8 326 68 L 326 262"
              stroke={`url(#bc-latent-${idSuffix})`}
              strokeWidth="1.2"
              opacity="0.72"
            />
          </svg>
        </div>
      </>
    );
  },
  renderBackWatermark: ({ idSuffix }) => {
    // Symmetrical 13-pipe Baroque cathedral organ facade silhouette for debossed archival back seal
    const pipes = [
      { x: -64, w: 6, top: -48 },
      { x: -55, w: 6, top: -64 },
      { x: -46, w: 6, top: -52 },
      { x: -34, w: 5.5, top: -36 },
      { x: -26, w: 5.5, top: -44 },
      { x: -16, w: 6.5, top: -72 },
      { x: -3.5, w: 7, top: -88 }, // central spire
      { x: 9.5, w: 6.5, top: -72 },
      { x: 20.5, w: 5.5, top: -44 },
      { x: 28.5, w: 5.5, top: -36 },
      { x: 40, w: 6, top: -52 },
      { x: 49, w: 6, top: -64 },
      { x: 58, w: 6, top: -48 },
    ];

    return (
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`bc-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#33261d" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#94743e" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1c1512" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        <g transform="translate(172, 246)" stroke={`url(#bc-back-seal-${idSuffix})`} strokeWidth="0.95">
          {/* Outer Baroque archival seal circle */}
          <circle cx="0" cy="0" r="106" strokeDasharray="4 6" strokeWidth="0.75" />
          <circle cx="0" cy="0" r="96" strokeWidth="0.85" />

          {/* Symmetrical Thomaskirche Pipe Organ Spires */}
          {pipes.map((p, idx) => (
            <g key={idx}>
              <rect x={p.x} y={p.top} width={p.w} height={36 - p.top} strokeWidth="0.8" />
              <polygon points={`${p.x},${p.top} ${p.x + p.w * 0.5},${p.top - 7} ${p.x + p.w},${p.top}`} strokeWidth="0.7" />
              <line x1={p.x} y1={24} x2={p.x + p.w} y2={24} strokeWidth="0.6" />
            </g>
          ))}
          {/* Organ windchest plinth */}
          <rect x="-72" y="36" width="144" height="10" strokeWidth="0.9" />

          {/* Mirrored JSB Baroque Monogram Seal nested in lower cartouche */}
          <g transform="translate(0, 74)">
            <ellipse cx="0" cy="0" rx="28" ry="16" strokeWidth="0.8" />
            <g
              fill={`url(#bc-back-seal-${idSuffix})`}
              stroke="none"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              fontWeight="700"
              textAnchor="middle"
            >
              <text x="-2" y="6" fontSize="16">
                JSB
              </text>
              <g transform="scale(-1, 1)">
                <text x="-2" y="6" fontSize="16" opacity="0.65">
                  JSB
                </text>
              </g>
            </g>
          </g>
        </g>
      </svg>
    );
  },
};
