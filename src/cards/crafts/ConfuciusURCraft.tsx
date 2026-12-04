import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Flagship Masterpiece Craft — Confucius (UR · 孔子 · 礼乐千秋)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Carved celadon-jade, ceremonial bronze & cinnabar milled chassis (`ur-confucius-chassis`)
 *    with chamfered bevel and 6px celadon-bronze 3D cardstock edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait center (`x=96..248, y=72..268`): strictly unobstructed oil-varnish sheen.
 *    - Layer 1 Permanent Plate: Authentic Shang-Zhou Huiwen (回纹) spiral-fretwork corner brackets,
 *      delicate vertical bamboo-slip silk-cord rail bindings, lower-left suspended Warring-States
 *      Bronze Bianzhong (青铜编钟) bell emblem entwined with a blossoming Xingtan apricot sprig
 *      (杏坛春杏), crisp miniature cinnabar seal stamp `至圣先师` at lower-right margin, and
 *      engraved `仁 · 义 · 礼 · 智 · 信`.
 *    - Layer 2 Angle-Gated Latent Foil (`ur-latent-foil-layer`): Vertical bamboo-slip (简牍)
 *      columns inscribed with `克己复礼`, `有教无类`, `逝者如斯夫`, `论语·学而第一`, classical
 *      Ruyi cloud-scroll filigree, and outer Jade Bi (玉璧) concentric ring geometry.
 *    - Back Watermark: Debossed ceremonial Jade Bi disc, suspended Bianzhong chime bell &
 *      Xingtan apricot branch watermark on warm Xuan silk dossier paper.
 */
export const CONFUCIUS_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'confucius-analects-ur',
  label: '孔子《论语》曲阜杏坛青玉青铜典藏工艺',
  chassisClassName: 'ur-confucius-chassis',
  chassisShadow:
    '0 28px 60px rgba(18, 30, 23, 0.38), 0 8px 20px rgba(24, 36, 28, 0.24), 0 0 0 1px rgba(95, 125, 105, 0.78), 0 0 34px rgba(232, 212, 152, 0.26)',
  backChassisShadow:
    '0 26px 54px rgba(26, 36, 28, 0.26), 0 8px 18px rgba(26, 36, 28, 0.16), 0 0 0 1px rgba(95, 125, 105, 0.62)',
  optical: {
    diffractionStrength: 0.88,
    specularStrength: 0.94,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.82,
    portraitVarnishStrength: 0.42,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#5f7d69',
      highlight: '#f2e4b8',
      shadow: '#26382e',
    },
  },
  frontTheme: {
    badgeBg: 'linear-gradient(135deg, rgba(20, 38, 30, 0.93), rgba(56, 78, 62, 0.88))',
    badgeBorder: 'rgba(232, 206, 142, 0.86)',
    nameplateBorder: 'rgba(208, 152, 102, 0.6)',
  },
  backTheme: {
    paperBackground: '#f7f2e3',
    outerBorderColor: 'rgba(38, 56, 46, 0.34)',
    innerBorderColor: 'rgba(95, 125, 105, 0.48)',
    badgeGradient: 'linear-gradient(135deg, #2d4a3c, #5f7d69)',
    badgeBorderColor: '#26382e',
    accentTextColor: '#45614e',
    archiveStamp: 'QUFU · XINGTAN ARCHIVE · 论语',
  },
  renderFrontPlate: ({ idSuffix }) => {
    const bambooCordYs = [108, 158, 208, 258];
    const railNotchYs = [96, 120, 144, 168, 192, 216, 240, 264];

    // Helper for authentic Shang-Zhou Huiwen (回纹) corner fretwork in each quadrant
    const renderHuiwenCorner = (transform: string, key: string) => (
      <g key={key} transform={transform}>
        {/* Outer L-arm with stepped spiral meander (回字纹) */}
        <path
          d="M 10 46 L 10 10 L 46 10"
          stroke={`url(#cf-jade-gold-${idSuffix})`}
          strokeWidth="1.35"
        />
        {/* Primary Huiwen geometric spiral along corner */}
        <path
          d="M 15 41 L 15 15 L 41 15 L 41 21 L 21 21 L 21 35 L 27 35 L 27 27 L 35 27 L 35 24 L 24 24 L 24 32 L 18 32 L 18 18 L 38 18"
          stroke={`url(#cf-jade-gold-${idSuffix})`}
          strokeWidth="0.88"
          strokeLinejoin="miter"
          opacity="0.88"
        />
        {/* Flanking Huiwen key-scroll extensions along vertical & horizontal legs */}
        <path
          d="M 10 46 L 16 46 L 16 52 L 12.5 52 L 12.5 49"
          stroke="#e8d59c"
          strokeWidth="0.78"
          opacity="0.7"
        />
        <path
          d="M 46 10 L 46 16 L 52 16 L 52 12.5 L 49 12.5"
          stroke="#e8d59c"
          strokeWidth="0.78"
          opacity="0.7"
        />
        {/* Celadon jade stud */}
        <rect
          x="19.5"
          y="19.5"
          width="3"
          height="3"
          fill="#c4dfc8"
          stroke="none"
          opacity="0.82"
        />
      </g>
    );

    return (
      <>
        {/* ===== LAYER 1: PERMANENT CELADON-JADE, CEREMONIAL BRONZE & CINNABAR PLATE ===== */}
        <svg
          viewBox="0 0 344 506"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`cf-jade-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f7ebd0" stopOpacity="0.95" />
              <stop offset="34%" stopColor="#b9d4be" stopOpacity="0.82" />
              <stop offset="68%" stopColor="#e5c87e" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#5f7d69" stopOpacity="0.76" />
            </linearGradient>

            <linearGradient id={`cf-bronze-${idSuffix}`} x1="15%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stopColor="#f5e3b0" stopOpacity="0.96" />
              <stop offset="32%" stopColor="#bfa05c" stopOpacity="0.88" />
              <stop offset="66%" stopColor="#698570" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#32473a" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id={`cf-bell-body-${idSuffix}`} x1="18%" y1="10%" x2="86%" y2="92%">
              <stop offset="0%" stopColor="#e9d292" stopOpacity="0.46" />
              <stop offset="45%" stopColor="#698873" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#26382e" stopOpacity="0.62" />
            </linearGradient>

            <linearGradient id={`cf-blossom-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff8f2" stopOpacity="0.96" />
              <stop offset="55%" stopColor="#f7d2c6" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#e8ab9a" stopOpacity="0.78" />
            </linearGradient>

            <linearGradient id={`cf-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d94636" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#b82e22" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#8f1e16" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Outer milled celadon-bronze double border & recessed trench */}
          <rect
            x="7.5"
            y="7.5"
            width="329"
            height="491"
            rx="10"
            stroke="rgba(12, 22, 16, 0.64)"
            strokeWidth="2.4"
          />
          <rect
            x="8.5"
            y="8.5"
            width="327"
            height="489"
            rx="9.5"
            stroke={`url(#cf-jade-gold-${idSuffix})`}
            strokeWidth="1.35"
          />
          <rect
            x="13.5"
            y="13.5"
            width="317"
            height="479"
            rx="6.5"
            stroke="#c6dec9"
            strokeWidth="0.65"
            strokeOpacity="0.38"
          />

          {/* Authentic Shang-Zhou Huiwen (回纹) fretwork brackets in all 4 corners */}
          {renderHuiwenCorner('', 'tl')}
          {renderHuiwenCorner('translate(344, 0) scale(-1, 1)', 'tr')}
          {renderHuiwenCorner('translate(0, 506) scale(1, -1)', 'bl')}
          {renderHuiwenCorner('translate(344, 506) scale(-1, -1)', 'br')}

          {/* Top ceremonial jade crown inlay (y=16..24, strictly above portrait) */}
          <g stroke="#e8d49c" strokeOpacity="0.56" strokeWidth="0.75">
            <line x1="128" y1="19" x2="158" y2="19" />
            <line x1="186" y1="19" x2="216" y2="19" />
            <circle cx="172" cy="19" r="5" stroke="#c8e0cc" strokeWidth="0.85" />
            <circle cx="172" cy="19" r="2" fill="#f5e3b0" stroke="none" opacity="0.82" />
          </g>

          {/* Delicate vertical bamboo-slip cords (简牍编绳) along left & right inner rails */}
          <g stroke="#e3d09a" strokeWidth="0.72">
            {/* Vertical bamboo slat side edges */}
            <line x1="17.5" y1="90" x2="17.5" y2="274" strokeOpacity="0.36" />
            <line x1="21.5" y1="90" x2="21.5" y2="274" strokeOpacity="0.24" />
            <line x1="326.5" y1="90" x2="326.5" y2="274" strokeOpacity="0.36" />
            <line x1="322.5" y1="90" x2="322.5" y2="274" strokeOpacity="0.24" />

            {/* Bamboo slip segment joint notches */}
            {railNotchYs.map((y) => (
              <React.Fragment key={y}>
                <line x1="13.5" y1={y} x2="17.5" y2={y} strokeOpacity="0.32" />
                <line x1="326.5" y1={y} x2="330.5" y2={y} strokeOpacity="0.32" />
              </React.Fragment>
            ))}

            {/* Woven double silk binding knots (韦编编绳) */}
            {bambooCordYs.map((y) => (
              <React.Fragment key={`cord-${y}`}>
                <path
                  d={`M 13.5 ${y - 2} Q 19.5 ${y} 24.5 ${y - 1.5} M 13.5 ${y + 2} Q 19.5 ${y} 24.5 ${y + 1.5}`}
                  stroke="#f3dfb0"
                  strokeOpacity="0.62"
                  strokeWidth="0.8"
                />
                <circle cx="19.5" cy={y} r="1.2" fill="#c9decb" stroke="none" opacity="0.72" />
                <path
                  d={`M 330.5 ${y - 2} Q 324.5 ${y} 319.5 ${y - 1.5} M 330.5 ${y + 2} Q 324.5 ${y} 319.5 ${y + 1.5}`}
                  stroke="#f3dfb0"
                  strokeOpacity="0.62"
                  strokeWidth="0.8"
                />
                <circle cx="324.5" cy={y} r="1.2" fill="#c9decb" stroke="none" opacity="0.72" />
              </React.Fragment>
            ))}
          </g>

          {/* Outer Jade Bi perimeter arc (r=154 centered at 172,176 — strictly outside portrait face) */}
          <circle
            cx="172"
            cy="176"
            r="154"
            stroke="#c2d9c6"
            strokeWidth="0.65"
            strokeDasharray="3 7"
            opacity="0.3"
          />

          {/* ===== LOWER-LEFT SUSPENDED CEREMONIAL BIANZHONG (青铜编钟) & XINGTAN APRICOT SPRIG (杏坛春杏) ===== */}
          <g transform="translate(20, 266)">
            {/* Carved chime-rack beam (簨) with antique cloud-scroll terminals */}
            <path
              d="M 4 12 C 8 7, 13 8, 16 11 L 60 11 C 63 8, 68 7, 72 12"
              stroke={`url(#cf-bronze-${idSuffix})`}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              x1="12"
              y1="14.5"
              x2="64"
              y2="14.5"
              stroke="#f2e2b4"
              strokeWidth="0.7"
              strokeOpacity="0.62"
            />

            {/* Main Ceremonial Bronze Bianzhong Bell (Yongzhong 甬钟) suspended slightly tilted */}
            <g transform="translate(38, 14.5) rotate(-5)">
              {/* Hanging loop (Xuan 旋) & cylindrical stem (Yong 甬) */}
              <circle cx="0" cy="3" r="2.6" stroke="#f2e2b4" strokeWidth="1" />
              <rect
                x="-2.8"
                y="5.5"
                width="5.6"
                height="9.5"
                rx="1"
                fill={`url(#cf-bell-body-${idSuffix})`}
                stroke="#edd9a3"
                strokeWidth="0.95"
              />
              {/* Ring collar on Yong stem */}
              <line x1="-4" y1="10" x2="4" y2="10" stroke="#fff3d2" strokeWidth="0.95" />

              {/* Almond-shaped Warring States bronze bell body (He-wa 合瓦) with crescent mouth (Yu 于) */}
              <path
                d="M -11.5 15 L 11.5 15 L 16.5 52 Q 0 44 -16.5 52 Z"
                fill={`url(#cf-bell-body-${idSuffix})`}
                stroke={`url(#cf-bronze-${idSuffix})`}
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
              {/* Top shoulder bevel */}
              <line x1="-11.5" y1="15" x2="11.5" y2="15" stroke="#fff4d6" strokeWidth="1.1" />
              {/* Central Zheng (钲) vertical inscription strip */}
              <rect
                x="-3.2"
                y="16.5"
                width="6.4"
                height="21"
                stroke="#e8d294"
                strokeWidth="0.6"
                strokeOpacity="0.72"
              />
              {/* Raised Mei (枚) bronze acoustic nipple bosses (left & right 3x3 clusters) */}
              {[20, 26, 32].map((my) => (
                <React.Fragment key={my}>
                  {[-10.2, -7.6, -5.2, 5.2, 7.6, 10.2].map((mx) => (
                    <circle
                      key={`${mx}-${my}`}
                      cx={mx}
                      cy={my}
                      r="0.95"
                      fill="#f8e8ba"
                      opacity="0.88"
                    />
                  ))}
                </React.Fragment>
              ))}
              {/* Lower Gu (鼓) strike zone cloud-scroll filigree */}
              <path
                d="M -11 41 Q -5 37 0 40.5 Q 5 37 11 41"
                stroke="#d2e6d5"
                strokeWidth="0.72"
                strokeOpacity="0.8"
              />
              <circle cx="0" cy="43.5" r="1.4" fill="#fff3cf" opacity="0.82" />
            </g>

            {/* Subtle harmonic bronze acoustic ripples beneath bell mouth */}
            <path
              d="M 22 72 Q 39 78 56 72"
              stroke="#f2e1ae"
              strokeWidth="0.75"
              strokeDasharray="2.5 3"
              opacity="0.62"
            />
            <path
              d="M 16 76.5 Q 39 84 62 76.5"
              stroke="#b7d4be"
              strokeWidth="0.6"
              strokeDasharray="2 4"
              opacity="0.45"
            />

            {/* Blossoming Xingtan Apricot Sprig (杏坛春杏) sweeping gracefully beside the Bianzhong */}
            <g transform="translate(56, 20)">
              {/* Ink-bronze gnarled apricot bough & secondary twigs */}
              <path
                d="M -4 52 C 12 43, 24 31, 42 22 C 53 16, 62 12, 72 6"
                stroke="#d6b878"
                strokeWidth="1.25"
                strokeLinecap="round"
                opacity="0.86"
              />
              <path
                d="M 22 33 C 24 22, 30 14, 38 7"
                stroke="#c7ab70"
                strokeWidth="0.88"
                strokeLinecap="round"
                opacity="0.78"
              />
              <path
                d="M 41 22 C 49 26, 56 29, 64 28"
                stroke="#c7ab70"
                strokeWidth="0.78"
                strokeLinecap="round"
                opacity="0.72"
              />

              {/* Blossom 1 (hero 5-petal apricot bloom at (38, 22)) */}
              <g transform="translate(38, 22)">
                {[0, 72, 144, 216, 288].map((ang) => (
                  <ellipse
                    key={ang}
                    cx="0"
                    cy="-4.2"
                    rx="2.6"
                    ry="3.9"
                    transform={`rotate(${ang})`}
                    fill={`url(#cf-blossom-${idSuffix})`}
                    stroke="#f7e3c6"
                    strokeWidth="0.35"
                  />
                ))}
                <circle cx="0" cy="0" r="1.6" fill="#f2c96b" />
              </g>

              {/* Blossom 2 (upper branch bloom at (38, 7)) */}
              <g transform="translate(38, 7) scale(0.76)">
                {[18, 90, 162, 234, 306].map((ang) => (
                  <ellipse
                    key={ang}
                    cx="0"
                    cy="-4"
                    rx="2.5"
                    ry="3.7"
                    transform={`rotate(${ang})`}
                    fill={`url(#cf-blossom-${idSuffix})`}
                    stroke="#f7e3c6"
                    strokeWidth="0.35"
                  />
                ))}
                <circle cx="0" cy="0" r="1.5" fill="#f2c96b" />
              </g>

              {/* Blossom 3 (right tip bloom at (66, 9)) */}
              <g transform="translate(66, 9) scale(0.68)">
                {[36, 108, 180, 252, 324].map((ang) => (
                  <ellipse
                    key={ang}
                    cx="0"
                    cy="-3.8"
                    rx="2.4"
                    ry="3.5"
                    transform={`rotate(${ang})`}
                    fill={`url(#cf-blossom-${idSuffix})`}
                  />
                ))}
                <circle cx="0" cy="0" r="1.4" fill="#f5d27a" />
              </g>

              {/* Small apricot buds & drifting loose petals */}
              <ellipse cx="59" cy="27" rx="2.3" ry="1.4" transform="rotate(-18 59 27)" fill="#f6cfc2" opacity="0.86" />
              <ellipse cx="14" cy="40" rx="2" ry="1.2" transform="rotate(28 14 40)" fill="#f8d8cc" opacity="0.8" />
              <path d="M 52 38 Q 55 35 58 37 Q 55 40 52 38 Z" fill="#f9dfd4" opacity="0.72" />
            </g>
          </g>

          {/* ===== CRISP MINIATURE CINNABAR SEAL STAMP `至圣先师` (LOWER-RIGHT MARGIN) ===== */}
          <g transform="translate(295, 290)">
            {/* Weathered carved vermilion stone stamp frame */}
            <rect
              x="0"
              y="0"
              width="27"
              height="27"
              rx="2.6"
              fill={`url(#cf-seal-${idSuffix})`}
              stroke="#f2b8a2"
              strokeWidth="0.55"
              strokeOpacity="0.6"
            />
            <rect
              x="1.9"
              y="1.9"
              width="23.2"
              height="23.2"
              rx="1.2"
              stroke="#fff4e4"
              strokeWidth="0.7"
              strokeOpacity="0.86"
            />
            {/* Traditional 2x2 vertical right-to-left seal layout: 至圣 (right), 先师 (left) */}
            <g
              fill="#fff7ea"
              fontFamily="Noto Serif SC, Songti SC, STSong, serif"
              fontWeight="700"
              fontSize="9.4"
              textAnchor="middle"
            >
              <text x="18.6" y="11.6">至</text>
              <text x="18.6" y="22.1">圣</text>
              <text x="8.4" y="11.6">先</text>
              <text x="8.4" y="22.1">师</text>
            </g>
          </g>

          {/* Primary Confucian Five Virtues engraved cleanly above nameplate */}
          <text
            x="322"
            y="335"
            fill="#f5e6bf"
            fillOpacity="0.82"
            fontSize="9.2"
            fontFamily="Noto Serif SC, Songti SC, STSong, serif"
            textAnchor="end"
            letterSpacing="2.2"
          >
            仁 · 义 · 礼 · 智 · 信
          </text>
        </svg>

        {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
            Hidden head-on; awakens in jade-gold & antique bronze relief on grazing tilt!
            Portrait center (x=96..248, y=72..268) remains strictly clean. */}
        <div className="ur-latent-foil-layer z-20" aria-hidden="true">
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`cf-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff9e2" stopOpacity="0.96" />
                <stop offset="35%" stopColor="#c9e6cf" stopOpacity="0.92" />
                <stop offset="70%" stopColor="#f2d68a" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#f5c2ae" stopOpacity="0.88" />
              </linearGradient>
            </defs>

            {/* Left Margin (x=25..90, y=82..258): Vertical Bamboo-Slip (简牍) Columns with Analects Classics */}
            <g stroke={`url(#cf-latent-${idSuffix})`} opacity="0.92">
              {/* 3 vertical bamboo slats */}
              {[32, 54, 76].map((bx) => (
                <rect
                  key={bx}
                  x={bx - 8}
                  y="86"
                  width="16"
                  height="168"
                  rx="1.5"
                  strokeWidth="0.65"
                  strokeOpacity="0.72"
                />
              ))}
              {/* Woven horizontal binding cords across the 3 slats */}
              <line x1="22" y1="106" x2="86" y2="106" strokeWidth="0.75" strokeDasharray="3 1.5" />
              <line x1="22" y1="170" x2="86" y2="170" strokeWidth="0.75" strokeDasharray="3 1.5" />
              <line x1="22" y1="234" x2="86" y2="234" strokeWidth="0.75" strokeDasharray="3 1.5" />
            </g>

            {/* Vertical Bamboo-Slip Calligraphy (Left Slats) */}
            <g
              fill={`url(#cf-latent-${idSuffix})`}
              fontFamily="Noto Serif SC, Songti SC, STSong, serif"
              fontWeight="600"
              textAnchor="middle"
            >
              {/* Slat 1: 论语·学而第一 */}
              {['论', '语', '·', '学', '而', '第', '一'].map((ch, idx) => (
                <text key={`s1-${idx}`} x="32" y={102 + idx * 21} fontSize="8.8" opacity="0.92">
                  {ch}
                </text>
              ))}
              {/* Slat 2: 克己复礼 */}
              {['克', '己', '复', '礼'].map((ch, idx) => (
                <text key={`s2-${idx}`} x="54" y={122 + idx * 30} fontSize="9.8" opacity="0.94">
                  {ch}
                </text>
              ))}
              {/* Slat 3: 有教无类 */}
              {['有', '教', '无', '类'].map((ch, idx) => (
                <text key={`s3-${idx}`} x="76" y={122 + idx * 30} fontSize="9.8" opacity="0.9">
                  {ch}
                </text>
              ))}
            </g>

            {/* Right Margin (x=256..320, y=82..258): Vertical Bamboo-Slip Columns & Ruyi Cloud Scroll */}
            <g stroke={`url(#cf-latent-${idSuffix})`} opacity="0.9">
              {[282, 306].map((bx) => (
                <rect
                  key={bx}
                  x={bx - 8}
                  y="86"
                  width="16"
                  height="130"
                  rx="1.5"
                  strokeWidth="0.65"
                  strokeOpacity="0.72"
                />
              ))}
              <line x1="272" y1="104" x2="316" y2="104" strokeWidth="0.75" strokeDasharray="3 1.5" />
              <line x1="272" y1="196" x2="316" y2="196" strokeWidth="0.75" strokeDasharray="3 1.5" />
            </g>

            <g
              fill={`url(#cf-latent-${idSuffix})`}
              fontFamily="Noto Serif SC, Songti SC, STSong, serif"
              fontWeight="600"
              textAnchor="middle"
            >
              {/* Right Slat 1: 逝者如斯夫 */}
              {['逝', '者', '如', '斯', '夫'].map((ch, idx) => (
                <text key={`r1-${idx}`} x="306" y={102 + idx * 23} fontSize="9.4" opacity="0.94">
                  {ch}
                </text>
              ))}
              {/* Right Slat 2: 斯文在兹 */}
              {['斯', '文', '在', '兹'].map((ch, idx) => (
                <text key={`r2-${idx}`} x="282" y={114 + idx * 26} fontSize="9.2" opacity="0.88">
                  {ch}
                </text>
              ))}
            </g>

            {/* Classical Ruyi (如意) Cloud-Scroll Filigree nestled in right-lower perimeter */}
            <g
              transform="translate(254, 224)"
              stroke={`url(#cf-latent-${idSuffix})`}
              strokeWidth="0.95"
              opacity="0.9"
            >
              <path d="M 4 22 C 8 10, 22 6, 30 14 C 36 8, 52 10, 56 20 C 60 28, 48 34, 40 28 C 33 34, 18 32, 14 24 C 10 26, 4 26, 4 22 Z" />
              <path d="M 18 19 C 22 14, 30 15, 32 20 C 36 16, 45 17, 47 22" strokeWidth="0.65" opacity="0.76" />
              <path d="M 60 26 C 64 26, 67 22, 65 18 C 63 14, 58 15, 57 19" strokeWidth="0.7" opacity="0.75" />
              <text
                x="34"
                y="45"
                fill="#f5e1a8"
                stroke="none"
                fontSize="5.8"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="middle"
                letterSpacing="1.1"
              >
                LI · YUE · QUFU
              </text>
            </g>

            {/* Ceremonial Jade Bi (玉璧) Concentric Outer Ring Geometry (strictly outside portrait face) */}
            <g stroke={`url(#cf-latent-${idSuffix})`} opacity="0.8">
              <circle cx="172" cy="176" r="154" strokeWidth="1.5" />
              <circle cx="172" cy="176" r="144" strokeWidth="0.7" strokeDasharray="2.5 5.5" />
              {/* Subtle Jade Bi Guwen (谷纹) cardinal studs along the outer ring */}
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const gx = 172 + Math.cos(rad) * 149;
                const gy = 176 + Math.sin(rad) * 149;
                return (
                  <circle
                    key={`bi-${deg}`}
                    cx={gx.toFixed(1)}
                    cy={gy.toFixed(1)}
                    r="1.4"
                    fill="#f8ebc0"
                    stroke="none"
                    opacity="0.72"
                  />
                );
              })}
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
        <linearGradient id={`cf-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#355242" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#6a8a75" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#a88842" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {/* Ceremonial Jade Bi (玉璧) concentric disc, suspended Bianzhong chime bell & Xingtan apricot branch */}
      <g stroke={`url(#cf-back-seal-${idSuffix})`} strokeWidth="0.95">
        {/* Jade Bi outer body & central aperture (好) */}
        <circle cx="172" cy="242" r="106" strokeWidth="1.1" />
        <circle cx="172" cy="242" r="96" strokeDasharray="4 6" strokeWidth="0.75" />
        <circle cx="172" cy="242" r="42" strokeWidth="1.05" />
        <circle cx="172" cy="242" r="35" strokeDasharray="2.5 3.5" strokeWidth="0.65" />

        {/* Subtle Guwen (谷纹) ring marks between inner & outer Bi rings */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = 172 + Math.cos(rad) * 70;
          const y = 242 + Math.sin(rad) * 70;
          return <circle key={deg} cx={x.toFixed(1)} cy={y.toFixed(1)} r="3.4" strokeWidth="0.7" />;
        })}

        {/* Suspended Ceremonial Bianzhong Chime Bell centered within the Jade Bi */}
        <line x1="136" y1="186" x2="208" y2="186" strokeWidth="1.2" />
        <rect x="167" y="186" width="10" height="14" rx="1.5" strokeWidth="0.9" />
        <path d="M 152 200 L 192 200 L 204 276 Q 172 262 140 276 Z" strokeWidth="1.1" />
        <line x1="164" y1="204" x2="164" y2="250" strokeWidth="0.65" />
        <line x1="180" y1="204" x2="180" y2="250" strokeWidth="0.65" />
        <path d="M 148 286 Q 172 296 196 286" strokeDasharray="3 4" strokeWidth="0.8" />

        {/* Graceful Xingtan Apricot Branch sweeping diagonally across lower-right */}
        <path
          d="M 114 316 C 148 302, 184 282, 222 252 C 236 241, 248 232, 260 220"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
        <path d="M 192 276 C 206 278, 220 278, 234 272" strokeWidth="0.8" strokeLinecap="round" />
        {/* 5-petal apricot blossom outlines */}
        {[
          { cx: 222, cy: 252, s: 1 },
          { cx: 248, cy: 230, s: 0.78 },
          { cx: 230, cy: 273, s: 0.72 },
        ].map((b, bi) => (
          <g key={bi} transform={`translate(${b.cx}, ${b.cy}) scale(${b.s})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse
                key={a}
                cx="0"
                cy="-6"
                rx="3.4"
                ry="5.2"
                transform={`rotate(${a})`}
                strokeWidth="0.7"
              />
            ))}
            <circle cx="0" cy="0" r="2" strokeWidth="0.7" />
          </g>
        ))}
      </g>
    </svg>
  ),
};
