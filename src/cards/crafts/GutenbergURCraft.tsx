import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/** Authentic master-printer corner registration crop mark (╋) & mitered L-crop (mirrored x4) */
const PRINTER_CROP_CORNER = (
  <>
    {/* Outer mitered folio trim crop marks */}
    <path d="M 10 42 L 10 10 L 42 10" strokeWidth="1.25" />
    <line x1="10" y1="22" x2="5" y2="22" strokeWidth="0.75" opacity="0.78" />
    <line x1="22" y1="10" x2="22" y2="5" strokeWidth="0.75" opacity="0.78" />
    {/* Master-printer registration crosshair target (╋) */}
    <circle cx="21" cy="21" r="4.6" strokeWidth="0.75" opacity="0.86" />
    <line x1="14.2" y1="21" x2="27.8" y2="21" strokeWidth="0.8" opacity="0.94" />
    <line x1="21" y1="14.2" x2="21" y2="27.8" strokeWidth="0.8" opacity="0.94" />
    <circle cx="21" cy="21" r="1.2" fill="#f2ead4" stroke="none" />
  </>
);

/** 2-column 42-line Mainz Bible rhythmic typographic leading ticks along left/right rails */
const FORTY_TWO_LINE_TICKS = Array.from({ length: 21 }, (_, idx) => 112 + idx * 8.2);

/** Reversed (mirror-cast) lead movable-type glyphs arranged like a real 15th-century composing case */
const MIRROR_TYPE_ROWS: string[][] = [
  ['G', 'U', 'T', 'E', 'N', 'B', 'E', 'R', 'G'],
  ['M', 'A', 'I', 'N', 'Z', '1', '4', '5', '5'],
  ['I', 'N', 'P', 'R', 'I', 'N', 'C', 'I', 'P'],
];

/**
 * Flagship Masterpiece Craft — Johannes Gutenberg (UR · 约翰内斯·古登堡 · 知识的解放)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Cast lead-pewter type-metal, rubric vermilion & parchment-gold chassis (`ur-gutenberg-chassis`)
 *    with 6px pewter-alloy extruded cardstock thickness.
 * 2. Layer 1 Front Plate: Authentic master-printer corner registration crop marks (`╋`),
 *    fine typographic leading rules & subtle 2-column 42-line page margin ticks along left/right rails,
 *    lower-left engraved cast-metal movable type blocks & wooden screw-press spindle wheel with a
 *    rubricated vermilion gothic flourish, and `MAINZ · 1455 PRESS`. Portrait face center stays spotless.
 * 3. Layer 2 Angle-Gated Latent Foil: Reversed mirror-cast lead type matrix (authentic backwards
 *    letters as cast on real letterpress blocks), elevation blueprint of the Gutenberg oak screw press,
 *    42-line double-column illuminated manuscript layout grid, and `BIBLIA LATINA · XLII LINEAE · MCCCCLV`.
 * 4. Back Watermark: Printer's colophon twin-shield emblem & screw-press threaded spindle watermark.
 */
export const GUTENBERG_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'gutenberg-press-ur',
  label: '古登堡《美因茨四十二行活字印刷》铅锡合金典藏工艺',
  chassisClassName: 'ur-gutenberg-chassis',
  chassisShadow:
    '0 28px 60px rgba(24, 26, 32, 0.42), 0 8px 20px rgba(24, 26, 32, 0.28), 0 0 0 1px rgba(95, 100, 112, 0.78), 0 0 32px rgba(242, 234, 212, 0.22)',
  backChassisShadow:
    '0 26px 54px rgba(32, 34, 40, 0.28), 0 8px 18px rgba(32, 34, 40, 0.18), 0 0 0 1px rgba(95, 100, 112, 0.62)',
  optical: {
    diffractionStrength: 0.86,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.8,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#5f6470',
      highlight: '#f2ead4',
      shadow: '#222429',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(22, 23, 29, 0.95), rgba(118, 34, 24, 0.88))',
    badgeBorder: 'rgba(240, 228, 198, 0.88)',
    nameplateBorder: 'rgba(218, 206, 178, 0.66)',
  },
  backTheme: {
    paperBackground: '#f6f2e7',
    outerBorderColor: 'rgba(54, 58, 68, 0.34)',
    innerBorderColor: 'rgba(176, 56, 40, 0.48)',
    badgeGradient: 'linear-gradient(135deg, #4b505c, #a83526)',
    badgeBorderColor: '#2d3038',
    accentTextColor: '#9c2f22',
    archiveStamp: 'MAINZ ATELIER · 42-LINE PRESS 1455',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT PRINTER REGISTRATION MARKS, 42-LINE RAILS & PRESS EMBLEM ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`gu-pewter-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f5f3ec" stopOpacity="0.94" />
            <stop offset="38%" stopColor="#a7adb9" stopOpacity="0.76" />
            <stop offset="72%" stopColor="#f0e2be" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#656b78" stopOpacity="0.72" />
          </linearGradient>

          <linearGradient id={`gu-rubric-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff7a66" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#c93d2b" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#851e13" stopOpacity="0.86" />
          </linearGradient>

          <linearGradient id={`gu-type-face-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eef0f5" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#9aa1b0" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#4c515e" stopOpacity="0.82" />
          </linearGradient>
        </defs>

        {/* Outer iron-black letterpress trench & pewter-gold double folio frame */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(14, 15, 19, 0.65)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#gu-pewter-${idSuffix})`}
          strokeWidth="1.35"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#e8dcc0"
          strokeWidth="0.62"
          strokeOpacity="0.34"
        />

        {/* Authentic Master-Printer Corner Registration Crop Marks (╋) — 4-corner symmetry */}
        <g stroke="#ece4d0" opacity="0.92">
          <g>{PRINTER_CROP_CORNER}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{PRINTER_CROP_CORNER}</g>
          <g transform="translate(0, 506) scale(1, -1)">{PRINTER_CROP_CORNER}</g>
          <g transform="translate(344, 506) scale(-1, -1)">{PRINTER_CROP_CORNER}</g>
        </g>

        {/* Fine Leading Rules & Subtle 2-Column 42-Line Page Margin Ticks along left & right rails */}
        <g stroke="#d5d8e0" strokeOpacity="0.45" strokeWidth="0.72">
          {/* Vertical folio galley margin rules */}
          <line x1="16.5" y1="106" x2="16.5" y2="282" />
          <line x1="20.5" y1="106" x2="20.5" y2="282" strokeOpacity="0.22" />
          <line x1="327.5" y1="106" x2="327.5" y2="282" />
          <line x1="323.5" y1="106" x2="323.5" y2="282" strokeOpacity="0.22" />
          {/* Calibrated 42-line typographic baseline ticks (every 5th line accented in rubric red-gold) */}
          {FORTY_TWO_LINE_TICKS.map((y, idx) => {
            const major = idx % 5 === 0;
            return (
              <React.Fragment key={y}>
                <line
                  x1="13.5"
                  y1={y}
                  x2={major ? 22.5 : 18.2}
                  y2={y}
                  stroke={major ? '#e88b76' : '#dfe2ea'}
                  strokeOpacity={major ? 0.72 : 0.36}
                />
                <line
                  x1="330.5"
                  y1={y}
                  x2={major ? 321.5 : 325.8}
                  y2={y}
                  stroke={major ? '#e88b76' : '#dfe2ea'}
                  strokeOpacity={major ? 0.72 : 0.36}
                />
              </React.Fragment>
            );
          })}
        </g>

        {/* Top & bottom subtle 2-column gutter registration markers (portrait face remains untouched) */}
        <g stroke="#e8dcc0" strokeOpacity="0.48" strokeWidth="0.75">
          <line x1="168" y1="13.5" x2="168" y2="21.5" />
          <line x1="176" y1="13.5" x2="176" y2="21.5" />
          <line x1="172" y1="9" x2="172" y2="17" stroke="#d95341" strokeOpacity="0.72" />
        </g>

        {/* ===== LOWER-LEFT ENGRAVED MOVABLE TYPE BLOCKS, SCREW-PRESS SPINDLE & RUBRIC FLOURISH ===== */}
        <g transform="translate(18, 272)">
          {/* Recessed printer's chase frame backing */}
          <rect
            x="2"
            y="4"
            width="78"
            height="60"
            rx="5.5"
            fill="rgba(16, 17, 22, 0.54)"
            stroke="rgba(222, 214, 194, 0.42)"
            strokeWidth="0.8"
          />
          <rect
            x="5.5"
            y="7.5"
            width="71"
            height="53"
            rx="3.5"
            stroke="rgba(196, 62, 44, 0.48)"
            strokeWidth="0.55"
          />

          {/* Rubricated Vermilion Gothic Flourish & Illuminated Lombardic Initial 'G' (left) */}
          <g transform="translate(10, 12)">
            {/* Delicate medieval vine penwork flourish in vermilion */}
            <path
              d="M 1.5 3.5 C 5 -1, 14 -1, 17.5 3.5 M 1.5 22.5 C 6 27, 15 26, 18.5 21.5"
              stroke={`url(#gu-rubric-${idSuffix})`}
              strokeWidth="0.8"
              strokeLinecap="round"
            />
            <rect
              x="1.5"
              y="4.5"
              width="16"
              height="16.5"
              rx="2"
              fill="rgba(184, 46, 30, 0.34)"
              stroke={`url(#gu-rubric-${idSuffix})`}
              strokeWidth="0.95"
            />
            {/* Blackletter Gothic Initial 'G' */}
            <path
              d="M 13.8 9.2 C 12.2 7.2, 6.2 7.5, 5.4 12.6 C 4.8 16.8, 8.6 18.4, 12.2 17.6 L 13.6 17.2 L 13.6 13.4 L 9.8 13.4"
              stroke="#fae8c8"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Red rubric tail scroll */}
            <path
              d="M 2 24 C 0 31, 4 38, 12 40 C 16 41, 18 39, 16 37"
              stroke={`url(#gu-rubric-${idSuffix})`}
              strokeWidth="0.85"
              strokeLinecap="round"
            />
            <circle cx="15.8" cy="37" r="1.1" fill="#e85845" />
          </g>

          {/* Cast-Metal Movable Type Blocks seated in brass composing stick (center-bottom) */}
          <g transform="translate(29, 34)" stroke="#e6e8ef" strokeWidth="0.72">
            {/* Composing stick brass rail */}
            <rect
              x="-2"
              y="16"
              width="32"
              height="4.5"
              rx="1"
              fill="rgba(232, 198, 122, 0.28)"
              stroke="#ebd298"
            />
            {/* Three 3D isometric lead-tin sorts */}
            {[0, 9.5, 19].map((bx, idx) => (
              <g key={bx} transform={`translate(${bx}, 0)`}>
                {/* Type block front body + nick groove */}
                <rect
                  x="0"
                  y="3"
                  width="8"
                  height="13"
                  rx="0.6"
                  fill={`url(#gu-type-face-${idSuffix})`}
                  fillOpacity="0.42"
                />
                {/* Beveled top shoulder */}
                <polygon
                  points="0,3 2.5,0.5 10.5,0.5 8,3"
                  fill="rgba(246, 248, 255, 0.32)"
                />
                {/* Type block nick */}
                <line x1="0" y1="11.5" x2="8" y2="11.5" stroke="#222429" strokeWidth="0.85" />
                {/* Raised mirrored relief bar on top face */}
                <line
                  x1={idx === 1 ? 2.5 : 2}
                  y1="1.7"
                  x2={idx === 1 ? 8 : 7.5}
                  y2="1.7"
                  stroke="#fff6dd"
                  strokeWidth="1.05"
                />
              </g>
            ))}
          </g>

          {/* Wooden Screw-Press Threaded Spindle & Press Wheel (right side of emblem) */}
          <g transform="translate(61, 13)" stroke="#f0e4c8" strokeWidth="0.85">
            {/* Press head beam */}
            <rect x="-11" y="0" width="22" height="3.8" rx="0.8" fill="rgba(232, 206, 152, 0.22)" />
            {/* Helical threaded wooden spindle */}
            <rect x="-3.2" y="3.8" width="6.4" height="22" fill="rgba(218, 222, 232, 0.16)" />
            {[7, 11, 15, 19, 23].map((ty) => (
              <line key={ty} x1="-3.4" y1={ty} x2="3.4" y2={ty - 1.8} strokeWidth="0.78" />
            ))}
            {/* Spindle press flywheel / cross-lever */}
            <circle cx="0" cy="29.5" r="7.5" stroke="#ebd49b" strokeWidth="0.95" />
            <circle cx="0" cy="29.5" r="2.2" fill="#f5e9cc" stroke="none" />
            <line x1="-10.5" y1="29.5" x2="10.5" y2="29.5" stroke="#f5e9cc" strokeWidth="1.15" />
            <line x1="0" y1="22" x2="0" y2="37" stroke="#ebd49b" strokeWidth="0.8" />
            {/* Heavy iron platen plate beneath spindle */}
            <rect x="-10" y="39.5" width="20" height="3.2" rx="0.6" fill="rgba(182, 188, 202, 0.42)" />
          </g>
        </g>

        {/* Primary Mainz Atelier Inscription engraved cleanly above nameplate */}
        <text
          x="322"
          y="330"
          fill="#f2e6cb"
          fillOpacity="0.84"
          fontSize="8.8"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="1.25"
        >
          MAINZ · 1455 PRESS
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens in cast lead-silver, parchment-gold & rubric vermilion when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`gu-latent-metal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="35%" stopColor="#d5dbe8" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#f3d492" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#eb6b58" stopOpacity="0.86" />
            </linearGradient>
          </defs>

          {/* 1. Reversed Mirror-Cast Lead Type Matrix (authentic backwards letters as cast on real sorts!) — upper-left */}
          <g transform="translate(24, 98)" opacity="0.94">
            <text
              x="0"
              y="-4"
              fill="#f3ddb0"
              fontSize="5.2"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.8"
            >
              MIRROR-CAST TYPE MATRIX
            </text>
            {MIRROR_TYPE_ROWS.map((row, rIdx) => (
              <g key={rIdx} transform={`translate(0, ${rIdx * 13.5})`}>
                {row.map((glyph, cIdx) => {
                  const cellX = cIdx * 10.6;
                  return (
                    <g key={`${rIdx}-${cIdx}`} transform={`translate(${cellX}, 0)`}>
                      <rect
                        x="0"
                        y="0"
                        width="9.4"
                        height="11.8"
                        rx="0.8"
                        stroke={`url(#gu-latent-metal-${idSuffix})`}
                        strokeWidth="0.62"
                        fill={rIdx === 0 && cIdx === 0 ? 'rgba(220, 68, 48, 0.24)' : 'rgba(225, 232, 245, 0.08)'}
                      />
                      {/* Horizontally mirrored character exactly as cast in lead-tin-antimony alloy! */}
                      <g transform="translate(4.7, 8.7) scale(-1, 1)">
                        <text
                          x="0"
                          y="0"
                          textAnchor="middle"
                          fill={rIdx === 0 && cIdx === 0 ? '#ff9d8c' : '#f7f4eb'}
                          fontSize="7.4"
                          fontFamily="Cormorant Garamond, Georgia, serif"
                          fontWeight="700"
                        >
                          {glyph}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            ))}
          </g>

          {/* 2. Elevation Blueprint of the Gutenberg Oak Screw Press (top-right margin) */}
          <g
            transform="translate(230, 86)"
            stroke={`url(#gu-latent-metal-${idSuffix})`}
            strokeWidth="0.82"
            opacity="0.94"
          >
            {/* Outer drafting blueprint frame lines */}
            <line x1="0" y1="8" x2="86" y2="8" strokeDasharray="2 2" opacity="0.45" />
            <line x1="0" y1="88" x2="86" y2="88" strokeDasharray="2 2" opacity="0.45" />
            {/* Twin vertical oak cheeks */}
            <rect x="14" y="10" width="6.5" height="78" fill="rgba(242, 234, 212, 0.08)" />
            <rect x="65.5" y="10" width="6.5" height="78" fill="rgba(242, 234, 212, 0.08)" />
            {/* Heavy upper cap & head crossbeams */}
            <rect x="8" y="10" width="70" height="7" fill="rgba(242, 234, 212, 0.14)" />
            <rect x="20.5" y="21" width="45" height="6" />
            {/* Central helical wooden screw spindle */}
            <rect x="39" y="17" width="8" height="32" fill="rgba(220, 228, 242, 0.16)" />
            {[22, 27, 32, 37, 42, 46].map((sy) => (
              <line key={sy} x1="38.5" y1={sy} x2="47.5" y2={sy - 2.4} strokeWidth="0.72" />
            ))}
            {/* Press bar lever extending right */}
            <line x1="47" y1="39" x2="80" y2="32" strokeWidth="1.2" />
            <circle cx="81.5" cy="31.6" r="2.2" fill="#f7e6bf" stroke="none" />
            {/* Suspended heavy platen */}
            <rect x="25" y="49" width="36" height="4.8" fill="rgba(235, 240, 250, 0.28)" />
            {/* Movable type coffin bed & stone */}
            <rect x="10" y="60" width="66" height="5.5" />
            <line x1="20.5" y1="68" x2="65.5" y2="68" strokeWidth="0.7" />
            {/* Heavy oak winter beam & trestle feet */}
            <rect x="6" y="84" width="74" height="4" />
            <text
              x="43"
              y="98"
              fill="#f5e3ba"
              stroke="none"
              fontSize="5.4"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.8"
            >
              TORCULAR · 1455
            </text>
          </g>

          {/* 3. 42-Line Double-Column Illuminated Manuscript Layout Grid (outer left & right rails, face clear!) */}
          <g stroke={`url(#gu-latent-metal-${idSuffix})`} opacity="0.82">
            {/* Left column miniature 42-line grid block */}
            <rect x="24" y="166" width="52" height="92" strokeWidth="0.72" strokeDasharray="2.5 2" />
            {/* Rubricated miniature initial box */}
            <rect
              x="27"
              y="170"
              width="12"
              height="12"
              stroke="#f26b58"
              strokeWidth="0.85"
              fill="rgba(220, 66, 46, 0.22)"
            />
            {Array.from({ length: 12 }, (_, idx) => {
              const ly = 173 + idx * 6.8;
              const startX = idx < 2 ? 42 : 27;
              return (
                <line
                  key={`lc-${idx}`}
                  x1={startX}
                  y1={ly}
                  x2={72}
                  y2={ly}
                  strokeWidth="0.58"
                  opacity={idx % 3 === 0 ? 0.78 : 0.48}
                />
              );
            })}
            <text
              x="50"
              y="268"
              fill="#f2dfb6"
              stroke="none"
              fontSize="5"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.65"
            >
              COL. I · XLII
            </text>

            {/* Right column miniature 42-line grid block */}
            <rect x="268" y="200" width="52" height="72" strokeWidth="0.72" strokeDasharray="2.5 2" />
            {Array.from({ length: 9 }, (_, idx) => {
              const ly = 207 + idx * 6.8;
              return (
                <line
                  key={`rc-${idx}`}
                  x1={272}
                  y1={ly}
                  x2={316}
                  y2={ly}
                  strokeWidth="0.58"
                  opacity={idx % 2 === 0 ? 0.74 : 0.45}
                />
              );
            })}
            <text
              x="294"
              y="281"
              fill="#f2dfb6"
              stroke="none"
              fontSize="5"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.65"
            >
              COL. II · XLII
            </text>
          </g>

          {/* 4. Archival Mainz Biblia Latina Inscription (lower-right margin) */}
          <g
            fill={`url(#gu-latent-metal-${idSuffix})`}
            textAnchor="end"
          >
            <text
              x="320"
              y="296"
              fontSize="7.4"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.7"
              opacity="0.92"
            >
              BIBLIA LATINA · XLII LINEAE · MCCCCLV
            </text>
            <text
              x="320"
              y="308"
              fontSize="7.6"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
              letterSpacing="0.65"
              opacity="0.82"
            >
              Ars Artificialiter Scribendi · Moguntiae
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
        <linearGradient id={`gu-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#464b57" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#a83526" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7a6434" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      {/* Printer's Colophon Twin-Shield Emblem & Screw-Press Spindle Watermark */}
      <g stroke={`url(#gu-back-seal-${idSuffix})`} strokeWidth="0.95">
        {/* Outer archival medallion ring with 4 printer registration crosshairs */}
        <circle cx="172" cy="244" r="108" strokeDasharray="4 6" />
        <circle cx="172" cy="244" r="94" strokeWidth="0.72" />
        {[0, 90, 180, 270].map((deg) => (
          <g key={deg} transform={`translate(172, 244) rotate(${deg})`}>
            <line x1="0" y1="-116" x2="0" y2="-100" strokeWidth="0.85" />
            <line x1="-5" y1="-108" x2="5" y2="-108" strokeWidth="0.7" />
          </g>
        ))}

        {/* Vertical Gutenberg Screw-Press Threaded Spindle & Lever Beam behind colophon */}
        <rect x="166" y="160" width="12" height="148" strokeWidth="0.85" />
        {[172, 184, 196, 208, 220, 232, 244, 256, 268, 280, 292].map((sy) => (
          <line key={sy} x1="165" y1={sy} x2="179" y2={sy - 5} strokeWidth="0.72" />
        ))}
        {/* Horizontal screw-press oak crossbeam & lever handles */}
        <line x1="108" y1="186" x2="236" y2="186" strokeWidth="1.25" />
        <circle cx="106" cy="186" r="4" />
        <circle cx="238" cy="186" r="4" />
        <rect x="136" y="308" width="72" height="7" rx="1.5" />

        {/* Iconic 15th-Century Mainz Printer's Colophon: Twin Heraldic Shields suspended from notched branch */}
        {/* Left hanging shield */}
        <g transform="translate(142, 240) rotate(-6)">
          <line x1="0" y1="-54" x2="0" y2="-28" strokeWidth="0.85" />
          <path d="M -20 -28 L 20 -28 L 20 2 C 20 22, 0 34, 0 34 C 0 34, -20 22, -20 2 Z" strokeWidth="1.05" />
          {/* Double-cross foundry mark */}
          <line x1="0" y1="-18" x2="0" y2="16" strokeWidth="0.9" />
          <line x1="-9" y1="-8" x2="9" y2="-8" strokeWidth="0.9" />
          <line x1="-6" y1="4" x2="6" y2="4" strokeWidth="0.8" />
        </g>

        {/* Right hanging shield */}
        <g transform="translate(202, 240) rotate(6)">
          <line x1="0" y1="-54" x2="0" y2="-28" strokeWidth="0.85" />
          <path d="M -20 -28 L 20 -28 L 20 2 C 20 22, 0 34, 0 34 C 0 34, -20 22, -20 2 Z" strokeWidth="1.05" />
          {/* Chevron & 3 cast-type stars */}
          <path d="M -12 8 L 0 -10 L 12 8" strokeWidth="0.9" />
          <circle cx="0" cy="-16" r="2.2" />
          <circle cx="-6" cy="14" r="2" />
          <circle cx="6" cy="14" r="2" />
        </g>
      </g>
    </svg>
  ),
};
