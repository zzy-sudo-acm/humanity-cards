import React from 'react';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';

/**
 * Flagship Masterpiece Craft — Sir Isaac Newton (UR · 艾萨克·牛顿)
 *
 * Layered Museum Foil & Material Architecture:
 * 1. Sculpted 24K antique-gold milled chassis with chamfered bevel, debossed inner trench,
 *    corner astronomical mint brackets, and 4-sided gilded cardstock edge thickness.
 * 2. Zonal optical separation:
 *    - Portrait zone: clean oil-varnish sheen, zero rainbow face wash.
 *    - Etched gold filigree: refined celestial protractor & Keplerian ellipses.
 *    - Optical glass prism (lower-left): realistic Snell refraction with continuous spectral ribbon.
 *    - Angle-gated LATENT FOIL (`ur-latent-foil-layer`): Principia Book I geometric orbital proof,
 *      fluxion symbols (`ẋ`, `ÿ`, `∫ y dx`), Latin inscription & Newton's laws — virtually invisible
 *      head-on, awakening in crisp liquid-gold + silver-prism relief when tilted into grazing light!
 */
export const NEWTON_UR_CRAFT: CharacterCardCraftSpec = {
  id: 'newton-principia-ur',
  label: '牛顿《自然哲学的数学原理》博物馆典藏工艺',
  chassisClassName: 'ur-newton-chassis',
  chassisShadow:
    '0 28px 60px rgba(34, 24, 10, 0.34), 0 8px 20px rgba(34, 24, 10, 0.22), 0 0 0 1px rgba(138, 96, 24, 0.72), 0 0 32px rgba(212, 166, 68, 0.24)',
  backChassisShadow:
    '0 26px 54px rgba(38, 28, 14, 0.26), 0 8px 18px rgba(38, 28, 14, 0.16), 0 0 0 1px rgba(138, 96, 24, 0.62)',
  optical: {
    diffractionStrength: 0.92,
    specularStrength: 0.96,
    metalRimStrength: 1.0,
    diamondSparkleStrength: 0.85,
    portraitVarnishStrength: 0.42,
    hasLatentFoil: true,
    thicknessPx: 6,
    edgePalette: {
      base: '#9f7322',
      highlight: '#f7de95',
      shadow: '#54390c',
    },
  },
  renderFrontPlate: ({ idSuffix }) => (
    <>
      {/* ===== LAYER 1: PERMANENT FINE ETCHED 24K GOLD FILIGREE & GLASS PRISM ===== */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`n-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff4cd" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#d8a744" stopOpacity="0.68" />
            <stop offset="78%" stopColor="#f8df96" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#9c6e1b" stopOpacity="0.62" />
          </linearGradient>

          <linearGradient id={`n-orbit-glint-${idSuffix}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b88628" stopOpacity="0.22" />
            <stop offset="35%" stopColor="#fff5cf" stopOpacity="0.78" />
            <stop offset="68%" stopColor="#e2b451" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#8ce8ff" stopOpacity="0.45" />
          </linearGradient>

          {/* True continuous visible spectrum for Newton's prism refraction */}
          <linearGradient id={`n-spec-fade-${idSuffix}`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="42%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id={`n-spec-mask-${idSuffix}`}>
            <rect x="64" y="276" width="265" height="90" fill={`url(#n-spec-fade-${idSuffix})`} />
          </mask>

          {/* Realistic cut glass prism fill */}
          <linearGradient id={`n-glass-${idSuffix}`} x1="18%" y1="8%" x2="88%" y2="94%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
            <stop offset="36%" stopColor="#d9f4ff" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#9ec8e8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffe5a3" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* Outer milled gold inlay frame + recessed shadow groove */}
        <rect
          x="7.5"
          y="7.5"
          width="329"
          height="491"
          rx="10"
          stroke="rgba(16, 11, 5, 0.55)"
          strokeWidth="2.4"
        />
        <rect
          x="8.5"
          y="8.5"
          width="327"
          height="489"
          rx="9.5"
          stroke={`url(#n-gold-${idSuffix})`}
          strokeWidth="1.35"
        />
        <rect
          x="13.5"
          y="13.5"
          width="317"
          height="479"
          rx="6.5"
          stroke="#f5d584"
          strokeWidth="0.65"
          strokeOpacity="0.34"
        />

        {/* Sculpted astronomical corner brackets with fine brass rivets */}
        <g stroke="#ffe8a8" strokeWidth="1.25" opacity="0.9">
          <path d="M 10 38 L 10 10 L 38 10" />
          <path d="M 15 30 L 15 15 L 30 15" strokeWidth="0.7" opacity="0.55" />
          <circle cx="19" cy="19" r="1.4" fill="#fff2c2" stroke="none" />

          <path d="M 306 10 L 334 10 L 334 38" />
          <path d="M 314 15 L 329 15 L 329 30" strokeWidth="0.7" opacity="0.55" />
          <circle cx="325" cy="19" r="1.4" fill="#fff2c2" stroke="none" />

          <path d="M 10 468 L 10 496 L 38 496" />
          <path d="M 15 476 L 15 491 L 30 491" strokeWidth="0.7" opacity="0.55" />
          <circle cx="19" cy="487" r="1.4" fill="#fff2c2" stroke="none" />

          <path d="M 306 496 L 334 496 L 334 468" />
          <path d="M 314 491 L 329 491 L 329 476" strokeWidth="0.7" opacity="0.55" />
          <circle cx="325" cy="487" r="1.4" fill="#fff2c2" stroke="none" />
        </g>

        {/* Subtle equatorial degree ticks along left & right inner rails */}
        <g stroke="#f0cd78" strokeOpacity="0.35" strokeWidth="0.75">
          {[140, 162, 184, 206, 228, 250, 272].map((y, idx) => (
            <React.Fragment key={y}>
              <line x1="13.5" y1={y} x2={idx % 2 === 0 ? 20 : 17} y2={y} />
              <line x1="330.5" y1={y} x2={idx % 2 === 0 ? 324 : 327} y2={y} />
            </React.Fragment>
          ))}
        </g>

        {/* Celestial Protractor Arc & Keplerian Planetary Ellipses (framed cleanly around portrait) */}
        <circle
          cx="174"
          cy="178"
          r="146"
          stroke="#e8c36e"
          strokeWidth="0.7"
          strokeDasharray="3 6"
          opacity="0.36"
        />
        <ellipse
          cx="172"
          cy="188"
          rx="162"
          ry="60"
          transform="rotate(-20 172 188)"
          stroke={`url(#n-orbit-glint-${idSuffix})`}
          strokeWidth="1"
          opacity="0.58"
        />
        <ellipse
          cx="172"
          cy="188"
          rx="154"
          ry="50"
          transform="rotate(16 172 188)"
          stroke="#f3d280"
          strokeWidth="0.6"
          strokeDasharray="2 5"
          opacity="0.34"
        />
        {/* Perihelion & aphelion orbital node markers */}
        <circle cx="316" cy="136" r="2.6" fill="#fff4cc" opacity="0.88" />
        <circle cx="316" cy="136" r="5.5" stroke="#f2cf7c" strokeWidth="0.65" opacity="0.48" />
        <circle cx="30" cy="240" r="2.1" fill="#a8e8ff" opacity="0.8" />

        {/* ===== ENGRAVED OPTICAL PRISM & CONTINUOUS SPECTRAL DISPERSION (OPTICKS 1704) ===== */}
        <g transform="translate(16, 294)">
          {/* Collimated incident white beam */}
          <line
            x1="-12"
            y1="40"
            x2="37"
            y2="25"
            stroke="#fffef6"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.9"
          />
          <line
            x1="-12"
            y1="40"
            x2="37"
            y2="25"
            stroke="#fff7da"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.16"
          />

          {/* Continuous spectrum fan masked smoothly */}
          <g mask={`url(#n-spec-mask-${idSuffix})`} transform="translate(-16, -294)">
            <polygon points="73,315 322,282 322,291 74,317" fill="#eb4b46" fillOpacity="0.62" />
            <polygon points="74,317 322,291 322,300 75,319" fill="#f5983b" fillOpacity="0.66" />
            <polygon points="75,319 322,300 322,309 75,321" fill="#fae05c" fillOpacity="0.7" />
            <polygon points="75,321 322,309 322,318 76,323" fill="#4ee09c" fillOpacity="0.64" />
            <polygon points="76,323 322,318 322,327 75,325" fill="#46c8f5" fillOpacity="0.68" />
            <polygon points="75,325 322,327 322,336 74,327" fill="#6b7dff" fillOpacity="0.62" />
            <polygon points="74,327 322,336 322,344 73,329" fill="#a86ef2" fillOpacity="0.58" />
          </g>

          {/* Cut crown-glass prism body + internal refracted ray + Fresnel edge highlight */}
          <polygon
            points="46,3 69,46 23,46"
            fill={`url(#n-glass-${idSuffix})`}
            stroke="#ffebb3"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <line x1="37" y1="25" x2="58" y2="27" stroke="#ffffff" strokeWidth="2.4" opacity="0.65" />
          <polygon
            points="46,9 62,42 30,42"
            stroke="#c2f2ff"
            strokeWidth="0.6"
            opacity="0.58"
          />
          <line x1="46" y1="3" x2="36" y2="24" stroke="#ffffff" strokeWidth="1.1" opacity="0.82" />
        </g>

        {/* Primary Gravitation Formula engraved cleanly above nameplate */}
        <text
          x="322"
          y="330"
          fill="#f8e1a2"
          fillOpacity="0.72"
          fontSize="8.8"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="end"
          letterSpacing="1.1"
        >
          F = G·m₁m₂ / r²
        </text>
      </svg>

      {/* ===== LAYER 2: ANGLE-GATED LATENT HOT-FOIL ENGRAVINGS =====
          Hidden head-on; awakens smoothly in liquid gold & silver-prism sheen when tilted! */}
      <div className="ur-latent-foil-layer z-20" aria-hidden="true">
        <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id={`n-latent-gold-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#f0c45c" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#a6f0ff" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#ffeaab" stopOpacity="0.94" />
            </linearGradient>
          </defs>

          {/* Principia Book I, Prop. XI geometric ellipse & centripetal force construction (top-right corner) */}
          <g
            transform="translate(226, 98)"
            stroke={`url(#n-latent-gold-${idSuffix})`}
            strokeWidth="0.85"
            opacity="0.92"
          >
            <ellipse cx="42" cy="34" rx="38" ry="22" transform="rotate(-18 42 34)" />
            {/* Focal radii & tangent vector */}
            <line x1="25" y1="39" x2="67" y2="17" />
            <line x1="67" y1="17" x2="88" y2="30" strokeDasharray="2 2" />
            <line x1="25" y1="39" x2="60" y2="52" strokeDasharray="2 2" />
            <circle cx="25" cy="39" r="2.2" fill="#fff7d4" stroke="none" />
            <circle cx="67" cy="17" r="1.8" fill="#9cf0ff" stroke="none" />
            <text
              x="16"
              y="47"
              fill="#fff3c6"
              stroke="none"
              fontSize="7"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
            >
              S
            </text>
            <text
              x="71"
              y="14"
              fill="#fff3c6"
              stroke="none"
              fontSize="7"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontStyle="italic"
            >
              P
            </text>
            <text
              x="44"
              y="66"
              fill="#ffe9a8"
              stroke="none"
              fontSize="6"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              letterSpacing="0.8"
            >
              PROP. XI · PROB. VI
            </text>
          </g>

          {/* Left-margin Fluxion Manuscript Symbols (Method of Fluxions, 1671) */}
          <g
            fill={`url(#n-latent-gold-${idSuffix})`}
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
          >
            <text x="24" y="128" fontSize="13" opacity="0.9">
              ẋ · ÿ = φ(t)
            </text>
            <text x="24" y="144" fontSize="9" fontFamily="JetBrains Mono, monospace" fontStyle="normal" opacity="0.82">
              d/dt(mv) = F
            </text>
            <text x="24" y="158" fontSize="10.5" opacity="0.82">
              ∫ xⁿ dx = xⁿ⁺¹/(n+1)
            </text>
          </g>

          {/* Right-margin Latin Principia Manuscript Lines */}
          <g
            fill={`url(#n-latent-gold-${idSuffix})`}
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
            textAnchor="end"
          >
            <text x="320" y="216" fontSize="8.5" letterSpacing="0.6" opacity="0.86">
              PHILOSOPHIÆ NATURALIS
            </text>
            <text x="320" y="228" fontSize="8.5" letterSpacing="0.6" opacity="0.86">
              PRINCIPIA MATHEMATICA
            </text>
            <text x="320" y="242" fontSize="7.2" fontFamily="JetBrains Mono, monospace" fontStyle="normal" opacity="0.8">
              LEX III · ACTIO = REACTIO
            </text>
            <text x="320" y="255" fontSize="7.2" fontFamily="JetBrains Mono, monospace" fontStyle="normal" opacity="0.78">
              OPTICKS · MDCCIV
            </text>
          </g>

          {/* Second latent golden highlight along the main Keplerian ellipse */}
          <ellipse
            cx="172"
            cy="188"
            rx="162"
            ry="60"
            transform="rotate(-20 172 188)"
            stroke={`url(#n-latent-gold-${idSuffix})`}
            strokeWidth="1.8"
            opacity="0.85"
          />

          {/* Micro-engraved Royal Society geometric crest in upper-left margin */}
          <g transform="translate(36, 212)" stroke={`url(#n-latent-gold-${idSuffix})`} strokeWidth="0.75" opacity="0.8">
            <circle cx="0" cy="0" r="14" strokeDasharray="2 2" />
            <circle cx="0" cy="0" r="8" />
            <line x1="-18" y1="0" x2="18" y2="0" />
            <line x1="0" y1="-18" x2="0" y2="18" />
            <polygon points="0,-11 3,-3 11,0 3,3 0,11 -3,3 -11,0 -3,-3" fill="rgba(255, 244, 200, 0.35)" />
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
        <linearGradient id={`n-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9c7224" stopOpacity="0.16" />
          <stop offset="50%" stopColor="#d4a644" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7a5818" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {/* Subtle debossed museum Principia orbital ring & prism watermark behind dossier */}
      <g stroke={`url(#n-back-seal-${idSuffix})`} strokeWidth="0.9">
        <circle cx="172" cy="242" r="108" strokeDasharray="4 6" />
        <ellipse cx="172" cy="242" rx="128" ry="44" transform="rotate(-18 172 242)" />
        <polygon points="172,196 202,256 142,256" strokeWidth="0.85" />
      </g>
    </svg>
  ),
};
