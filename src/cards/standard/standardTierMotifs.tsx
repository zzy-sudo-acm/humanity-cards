import React from 'react';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import type {
  StandardCardConfig,
  StandardDomainVisual,
  StandardTierRarity,
} from './standardTierProfiles';

interface MotifContext {
  character: CharacterCardDefinition;
  idSuffix: string;
  domainVisual: StandardDomainVisual;
  config: StandardCardConfig;
}

/**
 * 1. SR (传奇萌星 · Sterling Silver & Amethyst Crystal Chibi Frame)
 */
export function renderSrFrontPlate({
  character,
  idSuffix,
  domainVisual,
  config,
}: MotifContext): React.ReactNode {
  const gradId = `std-sr-silver-${idSuffix}`;
  const sealGlyph = config.sealGlyph ?? domainVisual.sealDefault;
  const caption = config.engravedNote || character.formulaWatermark;

  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4f1fc" stopOpacity="0.92" />
          <stop offset="45%" stopColor={domainVisual.srAccent} stopOpacity="0.82" />
          <stop offset="100%" stopColor="#b8c0d4" stopOpacity="0.8" />
        </linearGradient>
      </defs>

      {/* Recessed shadow & crisp silver-amethyst double hairline frame */}
      <rect x="8" y="8" width="328" height="490" rx="9" stroke="rgba(14, 10, 24, 0.48)" strokeWidth="1.8" />
      <rect x="9" y="9" width="326" height="488" rx="8.5" stroke={`url(#${gradId})`} strokeWidth="1.15" opacity="0.84" />
      <rect
        x="14"
        y="14"
        width="316"
        height="478"
        rx="5.5"
        stroke={domainVisual.srSoft}
        strokeWidth="0.55"
        strokeOpacity="0.34"
      />

      {/* Domain-differentiated silver corner filigree (restrained, architectural) */}
      <g stroke={`url(#${gradId})`} opacity="0.88">
        {domainVisual.domain === 'math' && (
          <>
            <path d="M 10 34 L 10 10 L 34 10 M 15 24 L 15 15 L 24 15" strokeWidth="1.1" />
            <path d="M 310 10 L 334 10 L 334 34 M 320 15 L 329 15 L 329 24" strokeWidth="1.1" />
            <path d="M 10 472 L 10 496 L 34 496 M 15 482 L 15 491 L 24 491" strokeWidth="1.1" />
            <path d="M 310 496 L 334 496 L 334 472 M 320 491 L 329 491 L 329 482" strokeWidth="1.1" />
            {[132, 152, 172, 192, 212, 232].map((y, idx) => (
              <React.Fragment key={y}>
                <line x1="14" y1={y} x2={idx % 2 === 0 ? 19.5 : 17} y2={y} strokeWidth="0.6" opacity="0.52" />
                <line x1="330" y1={y} x2={idx % 2 === 0 ? 324.5 : 327} y2={y} strokeWidth="0.6" opacity="0.52" />
              </React.Fragment>
            ))}
          </>
        )}
        {domainVisual.domain === 'science' && (
          <>
            <path d="M 10 34 L 10 10 L 34 10" strokeWidth="1.1" />
            <path d="M 14 26 A 12 12 0 0 1 26 14" strokeWidth="0.7" />
            <path d="M 310 10 L 334 10 L 334 34" strokeWidth="1.1" />
            <path d="M 318 14 A 12 12 0 0 1 330 26" strokeWidth="0.7" />
            <path d="M 10 472 L 10 496 L 34 496" strokeWidth="1.1" />
            <path d="M 310 496 L 334 496 L 334 472" strokeWidth="1.1" />
          </>
        )}
        {domainVisual.domain === 'arts' && (
          <>
            <path d="M 10 36 L 10 10 L 36 10" strokeWidth="1.1" />
            <path d="M 14 28 C 14 19 19 14 28 14" strokeWidth="0.75" />
            <path d="M 308 10 L 334 10 L 334 36" strokeWidth="1.1" />
            <path d="M 330 28 C 330 19 325 14 316 14" strokeWidth="0.75" />
            <path d="M 10 470 L 10 496 L 36 496" strokeWidth="1.1" />
            <path d="M 308 496 L 334 496 L 334 470" strokeWidth="1.1" />
          </>
        )}
        {domainVisual.domain === 'history' && (
          <>
            <path d="M 10 34 L 10 10 L 34 10" strokeWidth="1.1" />
            <path d="M 14 25 L 14 18 L 18 18 L 18 14 L 25 14" strokeWidth="0.75" />
            <path d="M 310 10 L 334 10 L 334 34" strokeWidth="1.1" />
            <path d="M 330 25 L 330 18 L 326 18 L 326 14 L 319 14" strokeWidth="0.75" />
            <path d="M 10 472 L 10 496 L 34 496" strokeWidth="1.1" />
            <path d="M 310 496 L 334 496 L 334 472" strokeWidth="1.1" />
          </>
        )}

        {/* Top-center delicate silver amethyst diamond */}
        <polygon points="172,13 175.5,17 172,21 168.5,17" fill={domainVisual.srSoft} stroke="none" opacity="0.78" />
        <line x1="146" y1="17" x2="165" y2="17" strokeWidth="0.55" opacity="0.45" />
        <line x1="179" y1="17" x2="198" y2="17" strokeWidth="0.55" opacity="0.45" />
      </g>

      {/* Clean framing border & corner accent — keeps Chibi hero completely unobstructed! */}
      <g transform="translate(302, 312)">
        <circle
          cx="0"
          cy="0"
          r="12"
          stroke={`url(#${gradId})`}
          strokeWidth="1"
          fill="rgba(34, 22, 58, 0.78)"
        />
        <text
          x="0"
          y="3.8"
          textAnchor="middle"
          fontSize="10"
          fill={domainVisual.srSoft}
          stroke="none"
          fontWeight="700"
        >
          {sealGlyph}
        </text>
      </g>

      {/* Subtle engraved formula/motto caption */}
      {caption && (
        <text
          x="26"
          y="343"
          fill="#f4eeff"
          fillOpacity="0.92"
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.85"
          style={{ filter: 'drop-shadow(0 1px 2px rgba(24, 14, 44, 0.85))' }}
        >
          {caption}
        </text>
      )}
    </svg>
  );
}

/**
 * 2. R (典藏 · Porcelain-Cerulean Satin Exhibition Template)
 * Clean, crisp, elegant colored exhibition frame + subtle domain emblem.
 * Zero heavy metal engraving or holographic clutter — built for effortless batch beauty.
 */
export function renderRFrontPlate({
  character,
  idSuffix,
  domainVisual,
  config,
}: MotifContext): React.ReactNode {
  const gradId = `std-r-line-${idSuffix}`;
  const sealGlyph = config.sealGlyph ?? domainVisual.sealDefault;
  const caption = config.engravedNote || character.formulaWatermark;

  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e5f4fc" stopOpacity="0.82" />
          <stop offset="50%" stopColor={domainVisual.rSoft} stopOpacity="0.7" />
          <stop offset="100%" stopColor="#84b8d6" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      {/* Clean exhibition double-rule frame */}
      <rect x="9" y="9" width="326" height="488" rx="8.5" stroke={`url(#${gradId})`} strokeWidth="1" opacity="0.76" />
      <rect
        x="14"
        y="14"
        width="316"
        height="478"
        rx="5.5"
        stroke={domainVisual.rSoft}
        strokeWidth="0.5"
        strokeOpacity="0.28"
      />

      {/* Minimalist clean corner miters */}
      <g stroke={domainVisual.rSoft} strokeWidth="0.95" opacity="0.74">
        <path d="M 11 28 L 11 11 L 28 11" />
        <path d="M 316 11 L 333 11 L 333 28" />
        <path d="M 11 478 L 11 495 L 28 495" />
        <path d="M 316 495 L 333 495 L 333 478" />
      </g>

      {/* Clean corner seal accent — keeps Chibi hero unobstructed */}
      <g transform="translate(302, 312)">
        <rect
          x="-11"
          y="-11"
          width="22"
          height="22"
          rx="5"
          stroke="#d6ecf8"
          strokeWidth="1"
          fill="rgba(22, 58, 82, 0.82)"
        />
        <text x="0" y="3.8" textAnchor="middle" fontSize="9.8" fill="#eef8ff" stroke="none" fontWeight="700">
          {sealGlyph}
        </text>
      </g>

      {caption && (
        <text
          x="26"
          y="343"
          fill="#edf7ff"
          fillOpacity="0.94"
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.65"
          style={{ filter: 'drop-shadow(0 1px 2.5px rgba(12, 32, 48, 0.85))' }}
        >
          {caption}
        </text>
      )}
    </svg>
  );
}

/**
 * 3. N (星火 · Museum Archival Cotton-Paper Catalog Plate)
 * Emphasizes editorial print craft, paper margin rules, registration ticks, and scholarly warmth.
 * Zero metallic flashiness — embodies the quiet dignity of a civilization archivist's folio.
 */
export function renderNFrontPlate({
  character,
  domainVisual,
  config,
}: MotifContext): React.ReactNode {
  const preset = config.motifPreset ?? domainVisual.defaultMotif;
  const sealGlyph = config.sealGlyph ?? domainVisual.sealDefault;
  const caption = config.engravedNote || character.formulaWatermark;

  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
      fill="none"
      aria-hidden="true"
    >
      {/* Editorial museum sketchbook double-hairline print border */}
      <rect
        x="8.5"
        y="8.5"
        width="327"
        height="489"
        rx="7.5"
        stroke="rgba(136, 114, 84, 0.56)"
        strokeWidth="1"
      />
      <rect
        x="13"
        y="13"
        width="318"
        height="480"
        rx="5"
        stroke="rgba(156, 134, 102, 0.36)"
        strokeWidth="0.65"
        strokeDasharray="3 3"
      />

      {/* Archival sketchbook corner registration ticks */}
      <g stroke="rgba(122, 100, 72, 0.72)" strokeWidth="1">
        <path d="M 10 24 L 10 10 L 24 10" />
        <path d="M 320 10 L 334 10 L 334 24" />
        <path d="M 10 482 L 10 496 L 24 496" />
        <path d="M 320 496 L 334 496 L 334 482" />
      </g>

      {/* Cute vermilion-sepia sketchbook seal stamp on lower-right */}
      <g transform="translate(302, 312)">
        <rect
          x="-11"
          y="-11"
          width="22"
          height="22"
          rx="4"
          fill={preset === 'travel-contours' ? 'rgba(158, 66, 48, 0.88)' : 'rgba(120, 96, 68, 0.88)'}
          stroke="#fff7e8"
          strokeWidth="1.2"
        />
        <text
          x="0"
          y="3.8"
          textAnchor="middle"
          fontSize="10"
          fill="#fffaf0"
          stroke="none"
          fontWeight="700"
        >
          {sealGlyph}
        </text>
      </g>

      {caption && (
        <text
          x="24"
          y="343"
          fill="#5c4c38"
          fillOpacity="0.92"
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.5"
        >
          {caption}
        </text>
      )}
    </svg>
  );
}

/**
 * Subtle debossed back-face museum archive watermark for SR / R / N cards.
 * Scales down in ornament weight cleanly from SR -> R -> N.
 */
export function renderStandardBackWatermark(
  rarity: StandardTierRarity,
  domainVisual: StandardDomainVisual,
  config: StandardCardConfig,
  idSuffix: string
): React.ReactNode {
  const strokeHex =
    rarity === 'SR'
      ? '#6b4ba3'
      : rarity === 'R'
        ? '#2e6b8e'
        : '#857761';
  const baseOpacity = rarity === 'SR' ? 0.14 : rarity === 'R' ? 0.11 : 0.085;
  const sealGlyph = config.sealGlyph ?? domainVisual.sealDefault;

  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      fill="none"
      aria-hidden="true"
    >
      <g
        transform="translate(172, 248)"
        stroke={strokeHex}
        strokeOpacity={baseOpacity}
        strokeWidth={rarity === 'N' ? '0.75' : '0.9'}
      >
        {rarity === 'SR' && (
          <>
            <circle cx="0" cy="0" r="88" strokeDasharray="3 5" />
            <circle cx="0" cy="0" r="74" strokeWidth="0.65" />
            {domainVisual.domain === 'math' && (
              <polygon points="0,-64 55,32 -55,32" />
            )}
            {domainVisual.domain === 'science' && (
              <ellipse cx="0" cy="0" rx="84" ry="30" transform="rotate(-20)" />
            )}
            {domainVisual.domain === 'arts' && (
              <polygon points="0,-48 12,-12 48,0 12,12 0,48 -12,12 -48,0 -12,-12" />
            )}
            {domainVisual.domain === 'history' && (
              <rect x="-46" y="-46" width="92" height="92" transform="rotate(45)" />
            )}
          </>
        )}

        {rarity === 'R' && (
          <>
            <circle cx="0" cy="0" r="76" strokeDasharray="4 6" />
            <circle cx="0" cy="0" r="64" strokeWidth="0.55" />
            <line x1="-82" y1="0" x2="82" y2="0" strokeDasharray="2 5" />
          </>
        )}

        {rarity === 'N' && (
          <>
            {/* Quiet archival catalog folio cross-rules + faint seal box */}
            <rect x="-66" y="-66" width="132" height="132" rx="4" strokeDasharray="2 4" />
            <line x1="-84" y1="0" x2="84" y2="0" strokeWidth="0.55" />
            <line x1="0" y1="-84" x2="0" y2="84" strokeWidth="0.55" />
            <text
              x="0"
              y="14"
              textAnchor="middle"
              fontSize="40"
              fill={strokeHex}
              fillOpacity={baseOpacity * 0.72}
              stroke="none"
              fontWeight="700"
            >
              {sealGlyph}
            </text>
          </>
        )}
      </g>
      <desc>{idSuffix}</desc>
    </svg>
  );
}
