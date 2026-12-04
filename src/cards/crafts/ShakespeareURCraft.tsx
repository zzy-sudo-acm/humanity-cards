import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/** Ornate Elizabethan proscenium arch scroll corner with subtle tasseled drapery flourish (mirrored x4) */
const PROSCENIUM_CORNER = (
  <>
    {/* Outer sculpted brass proscenium L-frame */}
    <path d="M 10 52 L 10 10 L 52 10" strokeWidth="1.35" />
    <path d="M 15 44 L 15 15 L 44 15" strokeWidth="0.72" opacity="0.62" />
    {/* Elizabethan acanthus volute scroll tucked cleanly in corner */}
    <path
      d="M 15 36 C 15 24, 24 15, 36 15"
      strokeWidth="0.95"
      opacity="0.88"
    />
    <path
      d="M 17 29 C 19 21, 23 19, 29 17"
      strokeWidth="0.7"
      opacity="0.72"
    />
    <path
      d="M 38 15 C 43 15, 45 19, 41 21 C 38 22, 36 19, 38 17.5"
      strokeWidth="0.78"
      opacity="0.82"
    />
    <path
      d="M 15 38 C 15 43, 19 45, 21 41 C 22 38, 19 36, 17.5 38"
      strokeWidth="0.78"
      opacity="0.82"
    />
    {/* Corner gilded Tudor boss stud */}
    <circle cx="19.5" cy="19.5" r="2.1" strokeWidth="0.8" fill="rgba(140, 29, 49, 0.45)" />
    <circle cx="19.5" cy="19.5" r="0.9" fill="#fff4cf" stroke="none" />
  </>
);

/** Subtle tasseled velvet drapery swag & braided cord hanging along upper proscenium edge (left half, mirrored right) */
const DRAPERY_TASSEL_FLOURISH = (
  <>
    {/* Graceful velvet curtain swag fold along top corner */}
    <path
      d="M 15 48 C 28 45, 40 36, 52 22 C 62 15, 76 14, 92 14"
      strokeWidth="0.9"
      opacity="0.78"
    />
    <path
      d="M 15 58 C 29 52, 42 40, 52 22"
      strokeWidth="0.65"
      opacity="0.52"
    />
    {/* Braided gold tie-back cord & suspended theatre tassel */}
    <path d="M 16 64 Q 24 62 24 72 L 24 85" strokeWidth="0.78" opacity="0.82" />
    <circle cx="24" cy="87.5" r="2.2" fill="rgba(250, 230, 176, 0.32)" strokeWidth="0.75" />
    <path
      d="M 22 90 L 20.8 100 M 24 90 L 24 101.5 M 26 90 L 27.2 100"
      strokeWidth="0.68"
      strokeLinecap="round"
      opacity="0.8"
    />
    <line x1="21.5" y1="90.2" x2="26.5" y2="90.2" strokeWidth="0.9" />
  </>
);

/** Regular octagon points helper for Globe Theatre "Wooden O" geometry */
function octagonPoints(cx: number, cy: number, r: number, startAngle = Math.PI / 8): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = startAngle + (i * Math.PI) / 4;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

/**
 * Flagship Masterpiece Craft — William Shakespeare (UR · 威廉·莎士比亚 · 世界即舞台)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Royal Globe velvet-crimson & Elizabethan gilded proscenium chassis (`ur-shakespeare-chassis`)
 *    with 6px crimson-brass extruded cardstock thickness.
 * 2. Layer 1 Front Plate: Ornate Elizabethan Globe Theatre proscenium arch filigree corners,
 *    tasseled drapery flourishes, gilded stage-column side moldings, lower-left finely engraved
 *    crossed feather quills, Tudor rose & Comedy/Tragedy theatrical masks, and `FIRST FOLIO · 1623`.
 *    Portrait face center remains completely unobstructed.
 * 3. Layer 2 Angle-Gated Latent Foil: Octagonal "Wooden O" Globe Theatre architectural floorplan,
 *    Elizabethan italic inscriptions (`ALL THE WORLD'S A STAGE`, `TO BE, OR NOT TO BE`),
 *    Sonnet rhyme scheme structure (`ABAB · CDCD · EFEF · GG`), and crowned foil sword & crescent moon vignette.
 * 4. Back Watermark: "Wooden O" amphitheatre polygon, crossed quills & theatrical laurel crest.
 */
export const SHAKESPEARE_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'shakespeare-folio-ur',
  label: '莎士比亚《第一对开本·环球剧场》天鹅绒鎏金典藏工艺',
  chassisClassName: 'ur-shakespeare-chassis',
  chassisShadow:
    '0 28px 60px rgba(48, 8, 16, 0.42), 0 8px 20px rgba(48, 8, 16, 0.28), 0 0 0 1px rgba(140, 29, 49, 0.78), 0 0 34px rgba(236, 198, 108, 0.26)',
  backChassisShadow:
    '0 26px 54px rgba(54, 12, 22, 0.28), 0 8px 18px rgba(54, 12, 22, 0.18), 0 0 0 1px rgba(140, 29, 49, 0.62)',
  optical: {
    diffractionStrength: 0.88,
    specularStrength: 0.95,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.84,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#8c1d31',
      highlight: '#fae6b0',
      shadow: '#380912',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(62, 10, 20, 0.94), rgba(134, 24, 44, 0.88))',
    badgeBorder: 'rgba(250, 222, 146, 0.9)',
    nameplateBorder: 'rgba(232, 188, 104, 0.68)',
  },
  backTheme: {
    paperBackground: '#f7f1e3',
    outerBorderColor: 'rgba(104, 20, 36, 0.34)',
    innerBorderColor: 'rgba(186, 134, 46, 0.5)',
    badgeGradient: 'linear-gradient(135deg, #8c1d31, #c98f32)',
    badgeBorderColor: '#631121',
    accentTextColor: '#8c1d31',
    archiveStamp: 'GLOBE THEATRE · FIRST FOLIO 1623',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT ETCHED PROSCENIUM ARCH, DRAPERY & THEATRICAL EMBLEM ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sh-brass-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff6d6" stopOpacity="0.94" />
            <stop offset="38%" stopColor="#dfb152" stopOpacity="0.76" />
            <stop offset="72%" stopColor="#fae4a6" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#996722" stopOpacity="0.72" />
          </linearGradient>

          <linearGradient id={`sh-crimson-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffefb8" stopOpacity="0.95" />
            <stop offset="52%" stopColor="#e5b34f" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#b82c46" stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id={`sh-rail-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fae4a6" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#a8263e" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#f5d588" stopOpacity="0.72" />
          </linearGradient>
        </defs>

        {/* Outer recessed velvet-crimson shadow trench & gilded proscenium border */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(34, 5, 11, 0.64)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#sh-brass-${idSuffix})`}
          strokeWidth="1.35"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#f3cf80"
          strokeWidth="0.62"
          strokeOpacity="0.34"
        />

        {/* Ornate Elizabethan Proscenium Arch Filigree Corners (4-corner symmetry) */}
        <g stroke="#fce6ae" opacity="0.92">
          <g>{PROSCENIUM_CORNER}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{PROSCENIUM_CORNER}</g>
          <g transform="translate(0, 506) scale(1, -1)">{PROSCENIUM_CORNER}</g>
          <g transform="translate(344, 506) scale(-1, -1)">{PROSCENIUM_CORNER}</g>
        </g>

        {/* Tasseled Velvet Drapery Flourishes framing top-left & top-right proscenium wings */}
        <g stroke="#f6d890" opacity="0.72">
          <g>{DRAPERY_TASSEL_FLOURISH}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{DRAPERY_TASSEL_FLOURISH}</g>
        </g>

        {/* Subtle Wooden-O Stage Gallery Outer Halo (frames outer portrait perimeter, face 100% clean) */}
        <circle
          cx="172"
          cy="182"
          r="146"
          stroke="#e8c06e"
          strokeWidth="0.65"
          strokeDasharray="3 6"
          opacity="0.3"
        />

        {/* Gilded Elizabethan Stage Pilaster Side Rails & Rosette Studs */}
        <g stroke={`url(#sh-rail-${idSuffix})`} strokeWidth="0.82" opacity="0.72">
          <line x1="16.5" y1="112" x2="16.5" y2="276" />
          <line x1="327.5" y1="112" x2="327.5" y2="276" />
          {[138, 174, 210, 246].map((y) => (
            <React.Fragment key={y}>
              <circle cx="16.5" cy={y} r="1.7" fill="#fae2a2" stroke="none" opacity="0.72" />
              <circle cx="327.5" cy={y} r="1.7" fill="#fae2a2" stroke="none" opacity="0.72" />
            </React.Fragment>
          ))}
        </g>

        {/* ===== LOWER-LEFT ENGRAVED CROSSED QUILLS, TUDOR ROSE & COMEDY/TRAGEDY MASKS ===== */}
        <g transform="translate(18, 274)">
          {/* Velvet-tinted Elizabethan cartouche backing */}
          <path
            d="M 10 4 L 68 4 Q 76 4 76 12 L 76 56 Q 76 64 68 64 L 10 64 Q 2 64 2 56 L 2 12 Q 2 4 10 4 Z"
            fill="rgba(42, 6, 14, 0.5)"
            stroke="rgba(242, 206, 128, 0.42)"
            strokeWidth="0.8"
          />
          <rect
            x="5.5"
            y="7.5"
            width="67"
            height="53"
            rx="4.5"
            stroke="rgba(186, 44, 70, 0.45)"
            strokeWidth="0.55"
          />

          {/* Crossed Calligraphic Feather Quills */}
          <g stroke={`url(#sh-crimson-gold-${idSuffix})`} strokeLinecap="round" strokeLinejoin="round">
            {/* Quill 1: bottom-left nib to top-right plume */}
            <path d="M 15 54 Q 37 37 63 13" strokeWidth="1.25" />
            <path
              d="M 30 41 C 36 27, 48 16, 63 13 C 60 25, 49 36, 36 42 Z"
              fill="rgba(250, 224, 152, 0.16)"
              strokeWidth="0.78"
            />
            <line x1="46" y1="26" x2="51" y2="29" strokeWidth="0.55" opacity="0.75" />
            <line x1="53" y1="20" x2="57" y2="23" strokeWidth="0.55" opacity="0.75" />

            {/* Quill 2: bottom-right nib to top-left plume */}
            <path d="M 63 54 Q 41 37 15 13" strokeWidth="1.25" />
            <path
              d="M 48 41 C 42 27, 30 16, 15 13 C 18 25, 29 36, 42 42 Z"
              fill="rgba(250, 224, 152, 0.16)"
              strokeWidth="0.78"
            />
            <line x1="32" y1="26" x2="27" y2="29" strokeWidth="0.55" opacity="0.75" />
            <line x1="25" y1="20" x2="21" y2="23" strokeWidth="0.55" opacity="0.75" />
          </g>

          {/* Stylized Comedy Mask (left, cheerful upturn) */}
          <g transform="translate(21, 41)" stroke="#fae5ae" strokeWidth="0.82">
            <path
              d="M -8 -7 C -8 -10, 8 -10, 8 -7 C 9 1, 5 8, 0 9.5 C -5 8, -9 1, -8 -7 Z"
              fill="rgba(130, 22, 42, 0.56)"
            />
            {/* Laughing crescent eyes & smiling mouth */}
            <path d="M -4.6 -2.5 Q -3 -4.6 -1.4 -2.5" strokeLinecap="round" strokeWidth="0.75" />
            <path d="M 1.4 -2.5 Q 3 -4.6 4.6 -2.5" strokeLinecap="round" strokeWidth="0.75" />
            <path
              d="M -4 2.2 Q 0 6.2 4 2.2 Q 0 3.6 -4 2.2 Z"
              fill="#fae5ae"
              fillOpacity="0.65"
              strokeWidth="0.6"
            />
          </g>

          {/* Stylized Tragedy Mask (right, solemn downturn) */}
          <g transform="translate(57, 41)" stroke="#f5d488" strokeWidth="0.82">
            <path
              d="M -8 -7 C -8 -10, 8 -10, 8 -7 C 9 1, 5 8, 0 9.5 C -5 8, -9 1, -8 -7 Z"
              fill="rgba(46, 10, 20, 0.72)"
            />
            {/* Sorrowful angled eyes & downturned tragic mouth */}
            <path d="M -4.8 -2.8 L -1.5 -1.6" strokeLinecap="round" strokeWidth="0.78" />
            <path d="M 4.8 -2.8 L 1.5 -1.6" strokeLinecap="round" strokeWidth="0.78" />
            <path
              d="M -3.8 5 Q 0 1.4 3.8 5"
              strokeLinecap="round"
              strokeWidth="0.85"
            />
          </g>

          {/* Heraldic Tudor Rose centered at quill crossing */}
          <g transform="translate(39, 25)" stroke="#fff0c2" strokeWidth="0.78">
            {/* Outer 5 Tudor petals (crimson-gold enamel tint) */}
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M 0 0 C -3.8 -2.4, -4.6 -7.8, 0 -9.2 C 4.6 -7.8, 3.8 -2.4, 0 0 Z"
                transform={`rotate(${deg})`}
                fill="rgba(168, 32, 56, 0.68)"
              />
            ))}
            {/* Inner 5 white-gold Lancaster/York rose petals */}
            {[36, 108, 180, 252, 324].map((deg) => (
              <path
                key={deg}
                d="M 0 0 C -2.2 -1.4, -2.5 -4.8, 0 -5.6 C 2.5 -4.8, 2.2 -1.4, 0 0 Z"
                transform={`rotate(${deg})`}
                fill="rgba(255, 244, 208, 0.78)"
                strokeWidth="0.55"
              />
            ))}
            <circle cx="0" cy="0" r="1.9" fill="#ffe69e" stroke="#6e1324" strokeWidth="0.5" />
          </g>
        </g>

        {/* Primary Folio Edition Inscription engraved cleanly above nameplate */}
        <text
          x="322"
          y="330"
          fill="#fae4aa"
          fillOpacity="0.82"
          fontSize="8.8"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="1.35"
        >
          FIRST FOLIO · 1623
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens in Elizabethan liquid-gold & rose-crimson gleam when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`sh-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff9e2" stopOpacity="0.96" />
              <stop offset="38%" stopColor="#f5cc6e" stopOpacity="0.92" />
              <stop offset="72%" stopColor="#f08a9c" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#ffebb5" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* 1. Octagonal "Wooden O" Globe Theatre Architectural Floorplan (top-right margin) */}
          <g
            transform="translate(274, 126)"
            stroke={`url(#sh-latent-gold-${idSuffix})`}
            strokeWidth="0.82"
            opacity="0.94"
          >
            {/* Outer timber gallery wall & inner yard amphitheatre octagon */}
            <polygon points={octagonPoints(0, 0, 34)} />
            <polygon points={octagonPoints(0, 0, 27.5)} strokeDasharray="2 1.8" opacity="0.72" />
            <polygon points={octagonPoints(0, 0, 21.5)} />
            {/* Radial timber bay dividers */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
              const a = Math.PI / 8 + (idx * Math.PI) / 4;
              return (
                <line
                  key={idx}
                  x1={(Math.cos(a) * 21.5).toFixed(2)}
                  y1={(Math.sin(a) * 21.5).toFixed(2)}
                  x2={(Math.cos(a) * 34).toFixed(2)}
                  y2={(Math.sin(a) * 34).toFixed(2)}
                  strokeWidth="0.65"
                  opacity="0.74"
                />
              );
            })}
            {/* Projecting Elizabethan thrust apron stage & twin heavens pillars */}
            <rect
              x="-13"
              y="-19"
              width="26"
              height="18"
              fill="rgba(255, 232, 168, 0.16)"
              strokeWidth="0.9"
            />
            <line x1="-17" y1="-19" x2="17" y2="-19" strokeWidth="1.05" />
            <circle cx="-7.5" cy="-6" r="1.4" fill="#fff6d4" stroke="none" />
            <circle cx="7.5" cy="-6" r="1.4" fill="#fff6d4" stroke="none" />
            {/* Yard center mark */}
            <circle cx="0" cy="8.5" r="2.2" strokeDasharray="1.2 1.2" />
            <text
              x="0"
              y="44"
              fill="#ffebb4"
              stroke="none"
              fontSize="5.4"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.75"
            >
              THE GLOBE · WOODEN O
            </text>
          </g>

          {/* 2. Elizabethan Italic Script & Sonnet Rhyme Scheme (left margin, face untouched) */}
          <g
            fill={`url(#sh-latent-gold-${idSuffix})`}
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
          >
            <text x="22" y="118" fontSize="7.9" letterSpacing="0.4" opacity="0.94">
              ALL THE WORLD&apos;S A STAGE
            </text>
            <text x="22" y="131" fontSize="7.8" letterSpacing="0.4" opacity="0.88">
              TO BE, OR NOT TO BE
            </text>
            <line
              x1="22"
              y1="138"
              x2="108"
              y2="138"
              stroke={`url(#sh-latent-gold-${idSuffix})`}
              strokeWidth="0.6"
              opacity="0.62"
            />
          </g>

          {/* Sonnet Rhyme Scheme Architectural Table (ABAB · CDCD · EFEF · GG) */}
          <g
            transform="translate(24, 160)"
            fill={`url(#sh-latent-gold-${idSuffix})`}
            stroke={`url(#sh-latent-gold-${idSuffix})`}
          >
            <text
              x="0"
              y="0"
              stroke="none"
              fontSize="5.8"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.8"
              opacity="0.82"
            >
              SONNET RHYME SCHEME
            </text>
            <text
              x="0"
              y="14"
              stroke="none"
              fontSize="7.4"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              letterSpacing="1.15"
              opacity="0.94"
            >
              ABAB · CDCD · EFEF · GG
            </text>
            {/* Visual quatrain & rhyming couplet brackets */}
            <path d="M 0 22 L 18 22 M 24 22 L 42 22 M 48 22 L 66 22 M 72 22 L 84 22" strokeWidth="0.9" opacity="0.72" />
            <text
              x="0"
              y="33"
              stroke="none"
              fontSize="5.2"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              letterSpacing="0.6"
              opacity="0.78"
            >
              Iambic Pentameter · XIV Lines
            </text>
          </g>

          {/* 3. Crowned Foil Sword (Hamlet Rapier) & Crescent Moon Vignette (right margin) */}
          <g
            transform="translate(292, 226)"
            stroke={`url(#sh-latent-gold-${idSuffix})`}
            strokeWidth="0.88"
            opacity="0.94"
          >
            {/* Luminous waxing crescent moon behind hilt */}
            <path
              d="M 10 -26 A 14 14 0 1 0 10 2 A 10.5 10.5 0 1 1 10 -26 Z"
              fill="rgba(255, 240, 188, 0.22)"
              strokeWidth="0.85"
            />
            {/* Delicate starlight pinpoints around moon */}
            <circle cx="-18" cy="-22" r="1.1" fill="#fff7da" stroke="none" />
            <circle cx="15" cy="-14" r="0.95" fill="#fff7da" stroke="none" />
            <circle cx="-14" cy="6" r="0.85" fill="#f7c87e" stroke="none" />

            {/* Vertical Elizabethan Foil Sword passing through Royal Crown */}
            <line x1="0" y1="-34" x2="0" y2="30" strokeWidth="1.25" />
            {/* Tapered rapier blade diamond tip */}
            <polygon points="0,-38 2.2,-30 0,-27 -2.2,-30" fill="#fff8de" stroke="none" />
            {/* Swept Elizabethan crossguard & pommel */}
            <path d="M -11 16 Q 0 12 11 16" strokeWidth="1.05" />
            <path d="M -7 15 C -9 22, 9 22, 7 15" strokeWidth="0.65" opacity="0.78" />
            <circle cx="0" cy="31.5" r="2.2" fill="#ffe8a6" stroke="none" />

            {/* Royal Crown encircling blade */}
            <path
              d="M -13 -6 L -15 -17 L -6 -11 L 0 -20 L 6 -11 L 15 -17 L 13 -6 Z"
              fill="rgba(255, 228, 152, 0.24)"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            <line x1="-13" y1="-3.5" x2="13" y2="-3.5" strokeWidth="0.85" />
            <circle cx="-15" cy="-18.2" r="1.2" fill="#fff7d8" stroke="none" />
            <circle cx="0" cy="-21.4" r="1.4" fill="#fff7d8" stroke="none" />
            <circle cx="15" cy="-18.2" r="1.2" fill="#fff7d8" stroke="none" />
          </g>

          {/* 4. First Folio Archival Latin & London Colophon (lower-right margin) */}
          <g
            fill={`url(#sh-latent-gold-${idSuffix})`}
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
            textAnchor="end"
          >
            <text x="320" y="294" fontSize="8" letterSpacing="0.55" opacity="0.9">
              COMEDIES, HISTORIES, &amp; TRAGEDIES
            </text>
            <text
              x="320"
              y="306"
              fontSize="6.5"
              fontFamily="JetBrains Mono, monospace"
              fontStyle="normal"
              letterSpacing="1.05"
              opacity="0.8"
            >
              BANKSIDE · LONDON · MDCXXIII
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
        <linearGradient id={`sh-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8c1d31" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#c99038" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#631222" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* "Wooden O" Amphitheatre Polygon, Crossed Quills & Theatrical Laurel Crest Watermark */}
      <g stroke={`url(#sh-back-seal-${idSuffix})`} strokeWidth="0.92">
        {/* Outer & inner Globe Theatre octagonal amphitheatre rings */}
        <polygon points={octagonPoints(172, 244, 108)} />
        <polygon points={octagonPoints(172, 244, 92)} strokeDasharray="4 4" strokeWidth="0.72" />
        <polygon points={octagonPoints(172, 244, 72)} strokeWidth="0.8" />

        {/* Octagonal gallery timber ribs */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const a = Math.PI / 8 + (idx * Math.PI) / 4;
          return (
            <line
              key={idx}
              x1={(172 + Math.cos(a) * 72).toFixed(2)}
              y1={(244 + Math.sin(a) * 72).toFixed(2)}
              x2={(172 + Math.cos(a) * 108).toFixed(2)}
              y2={(244 + Math.sin(a) * 108).toFixed(2)}
              strokeWidth="0.65"
            />
          );
        })}

        {/* Thrust stage platform at center of Wooden O */}
        <rect x="142" y="218" width="60" height="36" rx="2" strokeWidth="0.85" />

        {/* Crossed Feather Quills spanning diagonally across the amphitheatre */}
        <path d="M 118 296 Q 172 246 228 190" strokeWidth="1.2" />
        <path d="M 164 252 C 180 220, 200 198, 228 190 C 222 216, 202 238, 174 256 Z" strokeWidth="0.78" />
        <path d="M 226 296 Q 172 246 116 190" strokeWidth="1.2" />
        <path d="M 180 252 C 164 220, 144 198, 116 190 C 122 216, 142 238, 170 256 Z" strokeWidth="0.78" />

        {/* Theatrical Laurel Crest Arc & Elizabethan Crown crowning top of Wooden O */}
        <path d="M 122 178 C 132 146, 152 134, 172 132 C 192 134, 212 146, 222 178" strokeWidth="0.9" />
        {/* Laurel leaves left & right */}
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(172, 132) scale(${side}, 1)`}>
            <path d="M 12 4 Q 20 -4 26 2 Q 18 8 12 4 Z" strokeWidth="0.68" />
            <path d="M 24 12 Q 34 6 38 14 Q 29 19 24 12 Z" strokeWidth="0.68" />
            <path d="M 35 23 Q 45 19 48 28 Q 38 31 35 23 Z" strokeWidth="0.68" />
            <path d="M 43 36 Q 53 34 54 44 Q 44 45 43 36 Z" strokeWidth="0.68" />
          </g>
        ))}
        {/* Crown crest at apex */}
        <path d="M 158 130 L 155 117 L 165 123 L 172 113 L 179 123 L 189 117 L 186 130 Z" strokeWidth="0.95" />
      </g>
    </svg>
  ),
};
