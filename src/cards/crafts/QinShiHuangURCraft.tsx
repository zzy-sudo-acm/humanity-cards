import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Authentic Qin Bronze Panlong (蟠龙/夔龙几何回纹) Corner Fretwork Bracket
 * Mirrored symmetrically across all 4 corners of the card plate.
 */
const QIN_PANLONG_CORNER = (
  <>
    {/* Outer heavy cast-bronze corner L-bracket */}
    <path d="M 10 48 L 10 10 L 48 10" strokeWidth="1.45" />
    {/* Stepped archaic Panlong / Huiwen interlocking dragon-scroll fret */}
    <path
      d="M 46 15.2 L 24 15.2 L 24 21.6 L 37.5 21.6 L 37.5 18.4 L 29.2 18.4"
      strokeWidth="0.95"
      opacity="0.9"
    />
    <path
      d="M 15.2 46 L 15.2 24 L 21.6 24 L 21.6 37.5 L 18.4 37.5 L 18.4 29.2"
      strokeWidth="0.95"
      opacity="0.9"
    />
    {/* Coiled Panlong archaic snout finial & imperial corner stud */}
    <path d="M 42 15.2 Q 46 15.2 46 19.2 Q 46 21.8 43 21.8" strokeWidth="0.8" opacity="0.78" />
    <path d="M 15.2 42 Q 15.2 46 19.2 46 Q 21.8 46 21.8 43" strokeWidth="0.8" opacity="0.78" />
    {/* Recessed imperial square boss with cinnabar lacquer core & bronze rivet */}
    <rect x="14.2" y="14.2" width="6.2" height="6.2" fill="rgba(168, 42, 30, 0.36)" strokeWidth="0.9" />
    <circle cx="17.3" cy="17.3" r="1.25" fill="#fff0c2" stroke="none" />
  </>
);

/**
 * Unified Qin Standard Bronze Ruler (度量衡刻度 · 秦尺寸分刻度)
 * Engraved along left & right inner margins cleanly outside the portrait zone.
 */
const QIN_RULER_TICKS = Array.from({ length: 19 }, (_, idx) => {
  const y = 104 + idx * 10;
  const isMajor = idx % 5 === 0;
  const isHalf = idx % 5 === 2 || idx % 5 === 3;
  return { y, len: isMajor ? 8.5 : isHalf ? 5.2 : 3.2, isMajor };
});

/**
 * Flagship Masterpiece Craft — Qin Shi Huang (UR · 秦始皇 · 天下归一)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Imperial Xuan-Black obsidian lacquer, antique cast bronze & cinnabar vermilion chassis
 *    (`ur-qinshihuang-chassis`) with 6px cast-bronze gilded edge walls.
 * 2. Layer 1 Front Plate (Portrait center 100% clean):
 *    - Authentic Qin bronze Panlong (蟠龙) geometric dragon-fretwork corner brackets
 *    - Unified Qin standard bronze ruler (度量衡刻度) hash-marks along left & right inner rails
 *    - Lower-left finely engraved Qin Banliang (半两) round coin with square center hole &
 *      cinnabar imperial seal-box border
 *    - Engraved sovereign edict: `书同文 · 车同轨 · 统一度量衡`
 * 3. Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`):
 *    - Archaic Small Seal (小篆) inspired imperial square Chuan-guo Seal (`受命于天 · 既寿永昌`)
 *    - Unified chariot-axle gauge schematic (`车同轨 · 六尺`)
 *    - Great Wall mountain ridge & watchtower silhouette relief
 *    - Terracotta warrior lamellar armor plates & Six-Kingdoms-to-One imperial map contours
 * 4. Back Watermark: Imperial square Chuan-guo seal grid, Banliang coin ring & Great Wall silhouette.
 */
export const QINSHIHUANG_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'qinshihuang-empire-ur',
  label: '秦始皇《咸阳金石·天下归一》玄黑青铜典藏工艺',
  chassisClassName: 'ur-qinshihuang-chassis',
  chassisShadow:
    '0 28px 60px rgba(20, 12, 10, 0.42), 0 8px 20px rgba(20, 12, 10, 0.28), 0 0 0 1px rgba(138, 98, 36, 0.72), 0 0 34px rgba(188, 62, 42, 0.22)',
  backChassisShadow:
    '0 26px 54px rgba(28, 18, 12, 0.28), 0 8px 18px rgba(28, 18, 12, 0.18), 0 0 0 1px rgba(138, 98, 36, 0.62)',
  optical: {
    diffractionStrength: 0.88,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.82,
    portraitVarnishStrength: 0.44,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#6e5022',
      highlight: '#f7df99',
      shadow: '#171110',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(18, 12, 13, 0.94), rgba(124, 30, 24, 0.88))',
    badgeBorder: 'rgba(238, 198, 114, 0.9)',
    nameplateBorder: 'rgba(222, 178, 92, 0.68)',
  },
  backTheme: {
    paperBackground: '#f6efe0',
    outerBorderColor: 'rgba(42, 28, 22, 0.34)',
    innerBorderColor: 'rgba(166, 52, 38, 0.46)',
    badgeGradient: 'linear-gradient(135deg, #241a19, #a62d22)',
    badgeBorderColor: '#6e4e20',
    accentTextColor: '#8e281e',
    archiveStamp: 'XIANYANG · 咸阳宫档案 · 221 BCE',
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT CAST BRONZE PANLONG FRETWORK, STANDARD RULER & BANLIANG COIN ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`qsh-bronze-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff2c8" stopOpacity="0.94" />
            <stop offset="36%" stopColor="#d9aa52" stopOpacity="0.78" />
            <stop offset="68%" stopColor="#c94b34" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#f5d98a" stopOpacity="0.88" />
          </linearGradient>

          <linearGradient id={`qsh-rail-${idSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fae2a2" stopOpacity="0.84" />
            <stop offset="50%" stopColor="#c2903c" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#f3d68b" stopOpacity="0.8" />
          </linearGradient>

          <linearGradient id={`qsh-coin-${idSuffix}`} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#fff5d2" stopOpacity="0.96" />
            <stop offset="48%" stopColor="#d8a346" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#8f611c" stopOpacity="0.82" />
          </linearGradient>
        </defs>

        {/* Outer Xuan-black recessed shadow trench & bronze-gold inlay border */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(12, 8, 8, 0.68)"
          strokeWidth="2.5"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#qsh-bronze-${idSuffix})`}
          strokeWidth="1.4"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#d9543a"
          strokeWidth="0.6"
          strokeOpacity="0.34"
        />

        {/* Authentic Qin Bronze Panlong / Geometric Dragon-Fretwork Corner Brackets (4-way mirror) */}
        <g stroke="#f7df99" opacity="0.92">
          <g>{QIN_PANLONG_CORNER}</g>
          <g transform="translate(344, 0) scale(-1, 1)">{QIN_PANLONG_CORNER}</g>
          <g transform="translate(0, 506) scale(1, -1)">{QIN_PANLONG_CORNER}</g>
          <g transform="translate(344, 506) scale(-1, -1)">{QIN_PANLONG_CORNER}</g>
        </g>

        {/* Unified Qin Standard Bronze Ruler (度量衡刻度) along Left & Right Inner Rails */}
        <g stroke={`url(#qsh-rail-${idSuffix})`} opacity="0.8">
          {/* Vertical scale spines */}
          <line x1="14.5" y1="98" x2="14.5" y2="290" strokeWidth="0.85" />
          <line x1="329.5" y1="98" x2="329.5" y2="290" strokeWidth="0.85" />
          {/* Top & bottom ruler end-caps */}
          <path d="M 12 98 L 24 98 M 12 290 L 24 290" strokeWidth="1.05" />
          <path d="M 320 98 L 332 98 M 320 290 L 332 290" strokeWidth="1.05" />

          {QIN_RULER_TICKS.map((t, idx) => (
            <React.Fragment key={t.y}>
              <line
                x1="14.5"
                y1={t.y}
                x2={14.5 + t.len}
                y2={t.y}
                strokeWidth={t.isMajor ? 1.05 : 0.65}
                strokeOpacity={t.isMajor ? 0.92 : 0.62}
              />
              <line
                x1="329.5"
                y1={t.y}
                x2={329.5 - t.len}
                y2={t.y}
                strokeWidth={t.isMajor ? 1.05 : 0.65}
                strokeOpacity={t.isMajor ? 0.92 : 0.62}
              />
              {t.isMajor && (
                <>
                  <circle cx={25.5} cy={t.y} r="1.0" fill="#e65a3c" stroke="none" opacity="0.85" />
                  <circle cx={318.5} cy={t.y} r="1.0" fill="#e65a3c" stroke="none" opacity="0.85" />
                </>
              )}
              {idx === 5 && (
                <text
                  x="27"
                  y={t.y + 2}
                  fill="#f2d68d"
                  fillOpacity="0.65"
                  stroke="none"
                  fontSize="5.2"
                  fontFamily="JetBrains Mono, monospace"
                >
                  寸
                </text>
              )}
              {idx === 15 && (
                <text
                  x="317"
                  y={t.y + 2}
                  fill="#f2d68d"
                  fillOpacity="0.65"
                  stroke="none"
                  fontSize="5.2"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="end"
                >
                  尺
                </text>
              )}
            </React.Fragment>
          ))}
        </g>

        {/* Subtle Imperial Meridian Perimeter Arc behind Upper Portrait (center face untouched) */}
        <path
          d="M 32 256 A 144 144 0 0 1 312 256"
          stroke="#e5bd6c"
          strokeWidth="0.65"
          strokeDasharray="3 6"
          opacity="0.28"
        />

        {/* ===== LOWER-LEFT ENGRAVED QIN BANLIANG (半两) COIN & IMPERIAL SEAL-BOX BORDER ===== */}
        <g transform="translate(21, 278)">
          {/* Cinnabar-and-obsidian imperial seal-box border */}
          <rect
            x="1"
            y="1"
            width="62"
            height="60"
            rx="4"
            fill="rgba(18, 11, 10, 0.56)"
            stroke="#c94330"
            strokeWidth="1.05"
            strokeOpacity="0.78"
          />
          <rect
            x="4.5"
            y="4.5"
            width="55"
            height="53"
            rx="2"
            stroke="#f0cb78"
            strokeWidth="0.65"
            strokeOpacity="0.62"
          />
          {/* Corner seal-box notches */}
          <path d="M 4.5 11 L 11 11 L 11 4.5" stroke="#f5d98e" strokeWidth="0.75" opacity="0.75" />
          <path d="M 59.5 11 L 53 11 L 53 4.5" stroke="#f5d98e" strokeWidth="0.75" opacity="0.75" />
          <path d="M 4.5 51 L 11 51 L 11 57.5" stroke="#f5d98e" strokeWidth="0.75" opacity="0.75" />
          <path d="M 59.5 51 L 53 51 L 53 57.5" stroke="#f5d98e" strokeWidth="0.75" opacity="0.75" />

          {/* Qin Banliang Round Coin (天圆地方 — 外圆内方) */}
          <g transform="translate(32, 31)">
            {/* Cast bronze outer body & raised outer rim */}
            <circle
              cx="0"
              cy="0"
              r="22"
              fill="rgba(164, 118, 42, 0.16)"
              stroke={`url(#qsh-coin-${idSuffix})`}
              strokeWidth="1.65"
            />
            <circle
              cx="0"
              cy="0"
              r="18.6"
              stroke="#fae19e"
              strokeWidth="0.6"
              strokeOpacity="0.65"
            />

            {/* Iconic Square Center Hole (内方穿孔) */}
            <rect
              x="-6.2"
              y="-6.2"
              width="12.4"
              height="12.4"
              fill="rgba(14, 9, 9, 0.85)"
              stroke="#ffebc0"
              strokeWidth="1.25"
            />
            <rect
              x="-4.2"
              y="-4.2"
              width="8.4"
              height="8.4"
              stroke="#c94330"
              strokeWidth="0.55"
              strokeOpacity="0.7"
            />

            {/* Stylized Small-Seal (小篆) vector glyphs for 兩 (left) & 半 (right) */}
            {/* Left flank: archaic symmetrical seal 兩 */}
            <g stroke="#fce3a2" strokeWidth="0.85" strokeLinecap="round" opacity="0.9">
              <line x1="-15.2" y1="-5.2" x2="-9.6" y2="-5.2" />
              <line x1="-12.4" y1="-5.2" x2="-12.4" y2="5.4" />
              <path d="M -15.6 -2 L -15.6 5.2 M -9.2 -2 L -9.2 5.2" />
              <line x1="-15.6" y1="0.8" x2="-9.2" y2="0.8" />
            </g>
            {/* Right flank: archaic symmetrical seal 半 */}
            <g stroke="#fce3a2" strokeWidth="0.85" strokeLinecap="round" opacity="0.9">
              <path d="M 9.8 -5.4 L 11.4 -2.8 M 15.2 -5.4 L 13.6 -2.8" />
              <line x1="9.6" y1="-1.2" x2="15.4" y2="-1.2" />
              <line x1="9.2" y1="2.2" x2="15.8" y2="2.2" />
              <line x1="12.5" y1="-5.6" x2="12.5" y2="5.8" />
            </g>
            {/* Cardinal imperial dots */}
            <circle cx="0" cy="-12.4" r="1.1" fill="#e6563b" stroke="none" />
            <circle cx="0" cy="12.4" r="1.1" fill="#f7df99" stroke="none" />
          </g>
        </g>

        {/* Imperial Standardization Edict engraved cleanly above bottom nameplate */}
        <text
          x="322"
          y="330"
          fill="#f7df99"
          fillOpacity="0.82"
          fontSize="9"
          fontFamily="Noto Serif SC, Songti SC, Georgia, serif"
          textAnchor="end"
          letterSpacing="1.6"
        >
          书同文 · 车同轨 · 统一度量衡
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens in molten bronze & cinnabar-gold relief when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`qsh-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7d8" stopOpacity="0.96" />
              <stop offset="38%" stopColor="#e8ba58" stopOpacity="0.92" />
              <stop offset="70%" stopColor="#e0563c" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#fae29e" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* 1. Archaic Small Seal (小篆) Inspired Imperial Square Chuan-guo Seal — Top-Right Margin */}
          <g
            transform="translate(244, 88)"
            stroke={`url(#qsh-latent-gold-${idSuffix})`}
            strokeWidth="0.95"
            opacity="0.94"
          >
            {/* Outer double jade-seal border */}
            <rect x="0" y="0" width="66" height="66" rx="2.5" strokeWidth="1.45" />
            <rect x="3.5" y="3.5" width="59" height="59" rx="1.2" strokeWidth="0.7" opacity="0.82" />
            {/* Seal 2x4 archaic grid dividers */}
            <line x1="33" y1="3.5" x2="33" y2="62.5" strokeWidth="0.55" opacity="0.62" />
            <line x1="3.5" y1="18.2" x2="62.5" y2="18.2" strokeWidth="0.5" opacity="0.45" />
            <line x1="3.5" y1="33" x2="62.5" y2="33" strokeWidth="0.5" opacity="0.45" />
            <line x1="3.5" y1="47.8" x2="62.5" y2="47.8" strokeWidth="0.5" opacity="0.45" />

            {/* Stylized Small-Seal geometric symmetrical strokes inside the 8 seal cells */}
            {/* Right column (受 命 于 天) */}
            <g strokeWidth="0.9" strokeLinecap="round">
              {/* 受 */}
              <path d="M 40 7.5 L 55 7.5 M 47.5 6.5 L 47.5 15.5 M 41 11.5 Q 47.5 14 54 11.5 M 42 15.2 L 53 15.2" />
              {/* 命 */}
              <path d="M 47.5 20.5 L 40 25.5 M 47.5 20.5 L 55 25.5 M 42 25.5 L 53 25.5 M 43 27.5 L 43 30.8 L 47 30.8 L 47 27.5 M 51 27.2 L 51 31" />
              {/* 于 */}
              <path d="M 40.5 36.2 L 54.5 36.2 M 39.5 40.4 L 55.5 40.4 M 47.5 36.2 L 47.5 45.2 Q 47.5 46.2 44.5 46.2" />
              {/* 天 */}
              <path d="M 41 51 L 54 51 M 39.5 55 L 55.5 55 M 47.5 51 L 47.5 56 Q 47.5 59.5 41 60.5 M 47.5 56 Q 47.5 59.5 54 60.5" />
              {/* Left column (既 寿 永 昌) */}
              {/* 既 */}
              <path d="M 10 7.5 L 16.5 7.5 L 16.5 15 L 10 15 Z M 10 11.2 L 16.5 11.2 M 20 8 L 26.5 8 M 22 8 L 22 15.2 L 27 15.2" />
              {/* 寿 */}
              <path d="M 10.5 21.2 L 26 21.2 M 12 24.4 L 24.5 24.4 M 10 27.6 L 26.5 27.6 M 18.2 20.4 L 18.2 31 M 13 30.5 L 24 30.5" />
              {/* 永 */}
              <path d="M 18.2 35.2 L 18.2 45.5 M 12.5 38.5 L 24 38.5 M 11 44 Q 15 41.5 18.2 41.5 Q 21.5 41.5 25.5 44" />
              {/* 昌 */}
              <path d="M 12.2 50 L 24.2 50 L 24.2 54.4 L 12.2 54.4 Z M 10.5 56.2 L 26 56.2 L 26 60.8 L 10.5 60.8 Z M 10.5 58.5 L 26 58.5" />
            </g>

            {/* Caption underneath imperial seal */}
            <text
              x="33"
              y="76"
              fill="#fae0a0"
              stroke="none"
              fontSize="6.4"
              fontFamily="Noto Serif SC, Songti SC, serif"
              textAnchor="middle"
              letterSpacing="1.2"
            >
              受命于天 · 既寿永昌
            </text>
          </g>

          {/* 2. Unified Chariot-Axle Gauge Diagram (车同轨 · 六尺轨距) — Upper-Left Margin */}
          <g
            transform="translate(27, 96)"
            stroke={`url(#qsh-latent-gold-${idSuffix})`}
            strokeWidth="0.88"
            opacity="0.92"
          >
            {/* Left & right spoked Qin chariot wheels in architectural side-front view */}
            <ellipse cx="14" cy="24" rx="8.5" ry="16" strokeWidth="1.1" />
            <ellipse cx="14" cy="24" rx="2.6" ry="4.5" />
            <line x1="14" y1="8" x2="14" y2="40" strokeWidth="0.6" />
            <line x1="6" y1="24" x2="22" y2="24" strokeWidth="0.6" />
            <line x1="8.5" y1="13" x2="19.5" y2="35" strokeWidth="0.55" />
            <line x1="19.5" y1="13" x2="8.5" y2="35" strokeWidth="0.55" />

            <ellipse cx="62" cy="24" rx="8.5" ry="16" strokeWidth="1.1" />
            <ellipse cx="62" cy="24" rx="2.6" ry="4.5" />
            <line x1="62" y1="8" x2="62" y2="40" strokeWidth="0.6" />
            <line x1="54" y1="24" x2="70" y2="24" strokeWidth="0.6" />
            <line x1="56.5" y1="13" x2="67.5" y2="35" strokeWidth="0.55" />
            <line x1="67.5" y1="13" x2="56.5" y2="35" strokeWidth="0.55" />

            {/* Standardized Chariot Axle Shaft & Yoke Box */}
            <line x1="14" y1="24" x2="62" y2="24" strokeWidth="1.5" />
            <rect x="27" y="17" width="22" height="7" rx="1" fill="rgba(244, 206, 118, 0.14)" />

            {/* Twin Parallel Unified Chariot Tracks (车同轨) extending below */}
            <line x1="14" y1="40" x2="6" y2="54" strokeWidth="1.05" strokeDasharray="3 2" />
            <line x1="62" y1="40" x2="70" y2="54" strokeWidth="1.05" strokeDasharray="3 2" />
            {/* Dimension caliper span */}
            <line x1="14" y1="47" x2="62" y2="47" strokeWidth="0.7" />
            <line x1="14" y1="44" x2="14" y2="50" strokeWidth="0.8" />
            <line x1="62" y1="44" x2="62" y2="50" strokeWidth="0.8" />
            <text
              x="38"
              y="62"
              fill="#fae2a6"
              stroke="none"
              fontSize="6.4"
              fontFamily="Noto Serif SC, Songti SC, serif"
              textAnchor="middle"
              letterSpacing="1.1"
            >
              车同轨 · 六尺
            </text>
          </g>

          {/* 3. Left Flank: Terracotta Warrior Lamellar Armor Plates (兵马俑札甲) & Six-Kingdoms Convergence */}
          <g
            transform="translate(26, 182)"
            stroke={`url(#qsh-latent-gold-${idSuffix})`}
            strokeWidth="0.75"
            opacity="0.86"
          >
            {/* Three interlocking rows of Qin Terracotta lamellar bronze/clay armor scales */}
            {[0, 1, 2].map((row) =>
              [0, 1, 2, 3].map((col) => {
                const px = col * 12 + (row % 2 === 1 ? 3 : 0);
                const py = row * 13;
                return (
                  <g key={`${row}-${col}`} transform={`translate(${px}, ${py})`}>
                    <rect
                      x="0"
                      y="0"
                      width="10.5"
                      height="11.5"
                      rx="1.2"
                      fill="rgba(232, 184, 88, 0.08)"
                    />
                    {/* Twin crimson-gold lacing cord rivets */}
                    <line x1="3.2" y1="3" x2="7.3" y2="3" strokeWidth="0.65" />
                    <circle cx="3.2" cy="8.5" r="0.7" fill="#fff0c0" stroke="none" />
                    <circle cx="7.3" cy="8.5" r="0.7" fill="#fff0c0" stroke="none" />
                  </g>
                );
              })
            )}

            {/* Six-Kingdoms-to-One Imperial Map River Contours & Xianyang Node */}
            <g transform="translate(0, 48)">
              <path
                d="M 2 22 Q 16 14 26 20 T 52 12"
                strokeWidth="0.85"
                strokeDasharray="2.5 2"
                opacity="0.78"
              />
              <path
                d="M 4 35 Q 20 28 32 34 T 56 26"
                strokeWidth="0.75"
                opacity="0.68"
              />
              {/* 6 subdued peripheral state dots converging via vectors to central Xianyang star */}
              {[
                { x: 46, y: 6 },
                { x: 52, y: 18 },
                { x: 48, y: 31 },
                { x: 34, y: 36 },
                { x: 36, y: 8 },
                { x: 26, y: 3 },
              ].map((pt, i) => (
                <React.Fragment key={i}>
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2="16"
                    y2="20"
                    strokeWidth="0.55"
                    strokeOpacity="0.55"
                  />
                  <circle cx={pt.x} cy={pt.y} r="1.4" fill="#e86c4c" stroke="none" />
                </React.Fragment>
              ))}
              <polygon
                points="16,15 17.5,18.5 21,20 17.5,21.5 16,25 14.5,21.5 11,20 14.5,18.5"
                fill="#fff4ce"
                stroke="none"
              />
              <text
                x="16"
                y="34"
                fill="#fae2a4"
                stroke="none"
                fontSize="5.4"
                fontFamily="Noto Serif SC, serif"
                textAnchor="middle"
              >
                咸阳
              </text>
            </g>
          </g>

          {/* 4. Right Flank: Great Wall Mountain Ridge & Beacon Watchtower Silhouette Relief */}
          <g
            transform="translate(238, 188)"
            stroke={`url(#qsh-latent-gold-${idSuffix})`}
            strokeWidth="0.85"
            opacity="0.9"
          >
            {/* Sweeping Northern Mountain Contours */}
            <path d="M 4 52 Q 22 28 40 38 Q 58 22 80 34" strokeWidth="0.7" opacity="0.65" />
            <path d="M 0 68 Q 28 46 52 54 Q 68 42 82 48" strokeWidth="0.65" opacity="0.52" />

            {/* Great Wall crenellated battlement wall climbing the ridge */}
            <path
              d="M 4 46 L 14 38 L 22 36 L 22 25 L 34 25 L 34 34 L 54 27 L 54 18 L 66 18 L 66 26 L 80 22"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Battlement merlons on watchtowers */}
            <path
              d="M 22 25 L 22 22.5 L 25 22.5 L 25 25 L 28 25 L 28 22.5 L 31 22.5 L 31 25 L 34 25"
              strokeWidth="0.75"
            />
            <path
              d="M 54 18 L 54 15.5 L 57 15.5 L 57 18 L 60 18 L 60 15.5 L 63 15.5 L 63 18 L 66 18"
              strokeWidth="0.75"
            />
            {/* Wall foundation ribbon */}
            <path
              d="M 4 53 L 22 43 L 34 41 L 54 34 L 66 33 L 80 29"
              strokeWidth="0.8"
              opacity="0.75"
            />
            {/* Beacon fire wisps rising from watchtowers */}
            <path
              d="M 28 20 Q 25 14 29 10 Q 32 7 30 3"
              strokeWidth="0.7"
              strokeDasharray="2 1.8"
              opacity="0.82"
            />
            <path
              d="M 60 13 Q 58 8 61 4"
              strokeWidth="0.7"
              strokeDasharray="2 1.8"
              opacity="0.82"
            />

            {/* Right-margin imperial archival dates */}
            <text
              x="80"
              y="92"
              fill="#fce4a6"
              stroke="none"
              fontSize="7.4"
              fontFamily="Noto Serif SC, serif"
              textAnchor="end"
              letterSpacing="1.2"
            >
              六合归一 · 万里长城
            </text>
            <text
              x="80"
              y="104"
              fill="#f0c878"
              stroke="none"
              fontSize="6.4"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
              letterSpacing="1.1"
              opacity="0.84"
            >
              QIN DYNASTY · 221 BCE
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
        <linearGradient id={`qsh-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8c2b20" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#b88432" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#5e3f16" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Imperial Square Chuan-guo Seal Grid, Banliang Coin Ring & Great Wall Silhouette */}
      <g stroke={`url(#qsh-back-seal-${idSuffix})`} strokeWidth="0.95">
        {/* Outer Banliang Circular Medallion */}
        <circle cx="172" cy="242" r="112" strokeDasharray="4 6" />
        <circle cx="172" cy="242" r="96" strokeWidth="0.85" />

        {/* Imperial Square Chuan-guo Seal Grid (传国玉玺方格) */}
        <rect x="114" y="184" width="116" height="116" rx="4" strokeWidth="1.15" />
        <rect x="122" y="192" width="100" height="100" rx="2" strokeWidth="0.7" opacity="0.82" />
        <line x1="172" y1="192" x2="172" y2="292" strokeWidth="0.6" opacity="0.65" />
        <line x1="122" y1="242" x2="222" y2="242" strokeWidth="0.6" opacity="0.65" />

        {/* Central Banliang Square Aperture */}
        <rect x="150" y="220" width="44" height="44" strokeWidth="1.2" />
        <rect x="156" y="226" width="32" height="32" strokeWidth="0.65" opacity="0.7" />

        {/* Great Wall Mountain Ridge & Watchtower Silhouette across lower half */}
        <path
          d="M 68 308 Q 108 280 140 292 L 140 278 L 156 278 L 156 289 L 188 289 L 188 278 L 204 278 L 204 292 Q 236 280 276 308"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path d="M 80 318 Q 172 296 264 318" strokeWidth="0.75" opacity="0.7" />
      </g>
    </svg>
  ),
};
