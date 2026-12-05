import React from 'react';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import type {
  StandardCardConfig,
  StandardDomainVisual,
  StandardMotifPreset,
  StandardTierRarity,
} from './standardTierProfiles';

interface MotifContext {
  character: CharacterCardDefinition;
  idSuffix: string;
  domainVisual: StandardDomainVisual;
  config: StandardCardConfig;
}

/**
 * Reusable lower-band domain/discipline emblem for SR (silver-amethyst etched craft).
 * Strictly keeps the upper-center portrait face zone (x=96..248, y=72..258) 100% clear.
 */
function renderSrLowerCrest(
  preset: StandardMotifPreset,
  gradId: string,
  accent: string,
  soft: string,
  sealGlyph: string
): React.ReactNode {
  if (preset === 'pi-astrolabe') {
    // Precision Eastern calculating rods (算筹), inscribed circle-polygon arc & celestial calendar ticks
    return (
      <g stroke={`url(#${gradId})`}>
        {/* Horizontal horizon rule + fine graduated astronomical calendar scale */}
        <line x1="24" y1="316" x2="320" y2="316" strokeWidth="0.7" opacity="0.62" />
        {[38, 52, 66, 80, 94, 108, 236, 250, 264, 278, 292, 306].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1={idx % 2 === 0 ? 310 : 312.5}
            x2={x}
            y2="316"
            strokeWidth="0.65"
            opacity="0.58"
          />
        ))}
        {/* Left: Inscribed polygon / circle approximation medallion (割圆术) */}
        <g transform="translate(56, 290)" opacity="0.88">
          <circle cx="0" cy="0" r="19" strokeWidth="0.95" />
          <circle cx="0" cy="0" r="13.5" strokeWidth="0.55" strokeDasharray="2 2.5" opacity="0.7" />
          <polygon
            points="0,-19 16.5,-9.5 16.5,9.5 0,19 -16.5,9.5 -16.5,-9.5"
            strokeWidth="0.75"
            fill={accent}
            fillOpacity="0.08"
          />
          <circle cx="0" cy="0" r="2" fill={soft} stroke="none" />
        </g>
        {/* Right: Classical vertical/horizontal counting rods (算筹 3-5-5 / 1-1-3 rhythm) */}
        <g transform="translate(248, 279)" opacity="0.82" strokeWidth="1.05">
          {/* 3 vertical rods */}
          <line x1="0" y1="2" x2="0" y2="16" />
          <line x1="4.5" y1="2" x2="4.5" y2="16" />
          <line x1="9" y1="2" x2="9" y2="16" />
          {/* divider dot */}
          <circle cx="17" cy="9" r="1.1" fill={soft} stroke="none" />
          {/* 5 horizontal/vertical rod group */}
          <line x1="23" y1="3" x2="36" y2="3" />
          <line x1="25" y1="7" x2="25" y2="16" />
          <line x1="29.5" y1="7" x2="29.5" y2="16" />
          <line x1="34" y1="7" x2="34" y2="16" />
          {/* subtle circular seal crest */}
          <circle cx="52" cy="9" r="9.5" strokeWidth="0.75" fill={accent} fillOpacity="0.08" />
          <text
            x="52"
            y="12.2"
            textAnchor="middle"
            fontSize="8.5"
            fill={soft}
            stroke="none"
            fontWeight="600"
          >
            {sealGlyph}
          </text>
        </g>
      </g>
    );
  }

  if (preset === 'science-instrument') {
    return (
      <g stroke={`url(#${gradId})`} opacity="0.84">
        <line x1="26" y1="314" x2="318" y2="314" strokeWidth="0.65" opacity="0.58" />
        <g transform="translate(56, 292)">
          <circle cx="0" cy="0" r="17" strokeWidth="0.85" />
          <ellipse cx="0" cy="0" rx="22" ry="7.5" transform="rotate(-22)" strokeWidth="0.75" />
          <circle cx="0" cy="0" r="2.2" fill={soft} stroke="none" />
        </g>
        <path
          d="M 232 296 Q 246 280 260 296 T 288 296 T 314 296"
          strokeWidth="0.95"
          opacity="0.78"
        />
      </g>
    );
  }

  if (preset === 'arts-scroll') {
    return (
      <g stroke={`url(#${gradId})`} opacity="0.82">
        <path d="M 26 308 Q 92 290 172 308 T 318 308" strokeWidth="0.85" />
        <path d="M 42 315 Q 112 302 172 315 T 302 315" strokeWidth="0.55" strokeDasharray="3 3" opacity="0.6" />
        <g transform="translate(294, 290)">
          <rect x="-10" y="-10" width="20" height="20" rx="3" strokeWidth="0.8" fill={accent} fillOpacity="0.08" />
          <text x="0" y="3.2" textAnchor="middle" fontSize="9" fill={soft} stroke="none" fontWeight="600">
            {sealGlyph}
          </text>
        </g>
      </g>
    );
  }

  // Default math-draft / history-archive / general SR heraldry
  return (
    <g stroke={`url(#${gradId})`} opacity="0.82">
      <line x1="26" y1="314" x2="318" y2="314" strokeWidth="0.65" opacity="0.58" />
      <g transform="translate(54, 292)">
        <circle cx="0" cy="0" r="15" strokeWidth="0.85" />
        <polygon points="0,-10 10,0 0,10 -10,0" strokeWidth="0.7" fill={accent} fillOpacity="0.1" />
      </g>
      <g transform="translate(292, 292)">
        <circle cx="0" cy="0" r="10.5" strokeWidth="0.75" fill={accent} fillOpacity="0.08" />
        <text x="0" y="3.2" textAnchor="middle" fontSize="8.8" fill={soft} stroke="none" fontWeight="600">
          {sealGlyph}
        </text>
      </g>
    </g>
  );
}

/**
 * 1. SR (传奇 · Sterling Silver & Amethyst Crystal Template)
 * Refined metallic silver double-fillet frame, domain corners, modest lower-band crest.
 * Intentionally simpler and cooler than SSR (no multi-layer parallax, no latent foil).
 */
export function renderSrFrontPlate({
  character,
  idSuffix,
  domainVisual,
  config,
}: MotifContext): React.ReactNode {
  const gradId = `std-sr-silver-${idSuffix}`;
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

      {/* Modest lower-band domain ornament (soft dark drop shadow ensures crisp silver legibility on bright portraits) */}
      <g style={{ filter: 'drop-shadow(0 1px 2px rgba(10, 6, 20, 0.62))' }}>
        {renderSrLowerCrest(preset, gradId, domainVisual.srAccent, domainVisual.srSoft, sealGlyph)}
      </g>

      {/* Subtle engraved formula/motto caption */}
      {caption && (
        <text
          x="172"
          y="332"
          textAnchor="middle"
          fill={domainVisual.srSoft}
          fillOpacity="0.88"
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.9"
          style={{ filter: 'drop-shadow(0 1px 2px rgba(8, 5, 16, 0.85))' }}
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

      {/* Subtle lower-band literati/exhibition accent */}
      <g
        stroke={`url(#${gradId})`}
        opacity="0.84"
        style={{ filter: 'drop-shadow(0 1px 2px rgba(10, 22, 32, 0.58))' }}
      >
        {preset === 'calligraphy-seal' ? (
          <>
            {/* Flowing ink-brush horizontal rhythm + classical Jin literati seal mark */}
            <path d="M 26 312 Q 86 303 142 312 T 264 310" strokeWidth="0.9" />
            <path d="M 46 317 Q 108 313 172 317 T 250 315" strokeWidth="0.5" opacity="0.65" />
            {/* Small classical seal stamp on lower-right */}
            <g transform="translate(296, 304)">
              <rect
                x="-11"
                y="-11"
                width="22"
                height="22"
                rx="2.5"
                stroke="#d6ecf8"
                strokeWidth="0.85"
                fill="rgba(18, 48, 70, 0.68)"
              />
              <rect x="-8.5" y="-8.5" width="17" height="17" rx="1.5" stroke="#9ecae3" strokeWidth="0.45" opacity="0.75" />
              <text x="0" y="3.5" textAnchor="middle" fontSize="9.5" fill="#eef8ff" stroke="none" fontWeight="600">
                {sealGlyph}
              </text>
            </g>
          </>
        ) : (
          <>
            <line x1="28" y1="316" x2="278" y2="316" strokeWidth="0.7" opacity="0.68" />
            <g transform="translate(298, 308)">
              <circle cx="0" cy="0" r="10" strokeWidth="0.8" fill="rgba(18, 46, 66, 0.58)" />
              <text x="0" y="3.2" textAnchor="middle" fontSize="8.8" fill="#e6f5ff" stroke="none" fontWeight="600">
                {sealGlyph}
              </text>
            </g>
          </>
        )}
      </g>

      {caption && (
        <text
          x="26"
          y="331"
          fill="#e2f2fc"
          fillOpacity="0.9"
          fontSize="7.4"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.65"
          style={{ filter: 'drop-shadow(0 1px 2.5px rgba(8, 18, 28, 0.85))' }}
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
      {/* Editorial museum catalog double-hairline print border */}
      <rect
        x="8.5"
        y="8.5"
        width="327"
        height="489"
        rx="7.5"
        stroke="rgba(235, 224, 202, 0.62)"
        strokeWidth="0.9"
      />
      <rect
        x="13"
        y="13"
        width="318"
        height="480"
        rx="5"
        stroke="rgba(220, 206, 180, 0.34)"
        strokeWidth="0.55"
        strokeDasharray="2 3"
      />

      {/* Archival print corner registration ticks */}
      <g stroke="rgba(240, 231, 212, 0.72)" strokeWidth="0.85">
        <path d="M 10 24 L 10 10 L 24 10" />
        <path d="M 320 10 L 334 10 L 334 24" />
        <path d="M 10 482 L 10 496 L 24 496" />
        <path d="M 320 496 L 334 496 L 334 482" />
      </g>

      {/* Subtle archival field-note / catalog ornament right above the cream paper nameplate */}
      <g style={{ filter: 'drop-shadow(0 1px 2px rgba(24, 18, 10, 0.56))' }}>
        {preset === 'travel-contours' ? (
          <g stroke="rgba(246, 238, 222, 0.84)" opacity="0.92">
            {/* Restrained hand-drawn mountain ridge & field-survey contour lines */}
            <path d="M 22 316 Q 66 296 108 310 T 192 302 T 274 313" strokeWidth="0.85" />
            <path
              d="M 24 322 Q 74 308 124 318 T 226 312 T 274 320"
              strokeWidth="0.6"
              strokeDasharray="3 3"
              opacity="0.78"
            />
            {/* Minimalist field compass marker on left */}
            <g transform="translate(36, 300)" opacity="0.88">
              <circle cx="0" cy="0" r="8" strokeWidth="0.7" />
              <line x1="0" y1="-10" x2="0" y2="10" strokeWidth="0.6" />
              <line x1="-10" y1="0" x2="10" y2="0" strokeWidth="0.6" />
              <polygon points="0,-6.5 1.8,0 0,6.5 -1.8,0" fill="rgba(248, 240, 224, 0.84)" stroke="none" />
            </g>
            {/* Quiet vermilion-sepia archival stamp (印章感) */}
            <g transform="translate(302, 308)">
              <rect
                x="-10.5"
                y="-10.5"
                width="21"
                height="21"
                rx="2"
                fill="rgba(140, 62, 46, 0.84)"
                stroke="rgba(246, 236, 216, 0.82)"
                strokeWidth="0.8"
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fontSize="9.5"
                fill="#faf4e8"
                stroke="none"
                fontWeight="700"
              >
                {sealGlyph}
              </text>
            </g>
          </g>
        ) : (
          <g stroke="rgba(244, 235, 216, 0.78)" opacity="0.88">
            <line x1="22" y1="318" x2="282" y2="318" strokeWidth="0.65" strokeDasharray="3 3" />
            <g transform="translate(302, 310)">
              <rect
                x="-10"
                y="-10"
                width="20"
                height="20"
                rx="2"
                fill="rgba(104, 88, 66, 0.82)"
                stroke="rgba(244, 235, 216, 0.8)"
                strokeWidth="0.75"
              />
              <text x="0" y="3.4" textAnchor="middle" fontSize="9" fill="#faf4e6" stroke="none" fontWeight="700">
                {sealGlyph}
              </text>
            </g>
          </g>
        )}
      </g>

      {caption && (
        <text
          x="22"
          y="333"
          fill="#f8f2e4"
          fillOpacity="0.92"
          fontSize="7.3"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.5"
          style={{ filter: 'drop-shadow(0 1px 2.5px rgba(20, 14, 8, 0.88))' }}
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
