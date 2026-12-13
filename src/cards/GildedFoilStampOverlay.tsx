import React from 'react';
import type { CharacterCardDefinition } from '../data/charactersSchema';

interface GildedFoilStampOverlayProps {
  character: CharacterCardDefinition;
  idSuffix: string;
  reducedMotion: boolean;
  thumbnail: boolean;
}

/**
 * Embossed 24K Gold Foil Brocade / Damask & Domain Motif Stamp Layer for UR & SSR cards.
 *
 * Renders two synchronized planes:
 * 1) A subtle resting 24K embossed engraving watermark around the card perimeter & lower framing.
 * 2) A luminous hot-stamped foil-reveal plane driven by a top-left -> bottom-right diagonal mask sweep
 *    (`.foil-stamp-sweep-reveal`), so every floral scroll, guilloché rosette, domain hallmark, and
 *    side-rail inscription catches real directional light as the glint travels across the card!
 */
export const GildedFoilStampOverlay: React.FC<GildedFoilStampOverlayProps> = ({
  character,
  idSuffix,
  reducedMotion,
  thumbnail,
}) => {
  const isUr = character.rarity === 'UR';
  const domain = character.domain;
  const stampId = `gfoil-${idSuffix}`;

  const renderDomainStampGraphics = (gradId: string, strong: boolean) => {
    const strokeMain = `url(#${gradId})`;
    const baseOpacity = strong ? 0.96 : 0.34;
    const fineOpacity = strong ? 0.78 : 0.22;

    return (
      <g stroke={strokeMain} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Four-corner Baroque / Museum Embossed Floral Scroll Cartouches */}
        {[
          { tx: 16, ty: 16, sx: 1, sy: 1 },
          { tx: 328, ty: 16, sx: -1, sy: 1 },
          { tx: 16, ty: 490, sx: 1, sy: -1 },
          { tx: 328, ty: 490, sx: -1, sy: -1 },
        ].map((corner, i) => (
          <g
            key={i}
            transform={`translate(${corner.tx}, ${corner.ty}) scale(${corner.sx}, ${corner.sy})`}
            opacity={baseOpacity}
          >
            {/* Outer corner flourish & curled acanthus leaf */}
            <path d="M 2 44 C 2 22, 10 8, 28 4 C 18 14, 14 24, 14 38" strokeWidth={strong ? '1.35' : '0.9'} />
            <path d="M 44 2 C 22 2, 8 10, 4 28 C 14 18, 24 14, 38 14" strokeWidth={strong ? '1.35' : '0.9'} />
            {/* Petal rosette jewel */}
            <path
              d="M 10 10 Q 19 6 22 14 Q 14 19 10 10 Z"
              fill={strong ? '#fff2c2' : '#e6be62'}
              fillOpacity={strong ? '0.32' : '0.1'}
              strokeWidth="0.85"
            />
            <path d="M 18 22 C 24 22, 28 18, 30 12" strokeWidth="0.75" opacity={fineOpacity} />
            <circle cx="9.5" cy="9.5" r={strong ? '2.1' : '1.4'} fill={strong ? '#fff8dd' : '#f2cf78'} stroke="none" />
            <circle cx="24" cy="7.5" r="1.1" fill={strong ? '#ffe8a2' : '#e2b855'} stroke="none" />
            <circle cx="7.5" cy="24" r="1.1" fill={strong ? '#ffe8a2' : '#e2b855'} stroke="none" />
          </g>
        ))}

        {/* Embossed side-rail filigree diamond beading & floral vines */}
        <g opacity={fineOpacity}>
          {[96, 134, 172, 210, 248, 286].map((y) => (
            <React.Fragment key={y}>
              <path
                d={`M 16 ${y} L 20.5 ${y - 4.5} L 25 ${y} L 20.5 ${y + 4.5} Z`}
                strokeWidth={strong ? '0.95' : '0.65'}
                fill={strong ? '#ffe8a0' : 'none'}
                fillOpacity={strong ? '0.22' : '0'}
              />
              <path
                d={`M 328 ${y} L 323.5 ${y - 4.5} L 319 ${y} L 323.5 ${y + 4.5} Z`}
                strokeWidth={strong ? '0.95' : '0.65'}
                fill={strong ? '#ffe8a0' : 'none'}
                fillOpacity={strong ? '0.22' : '0'}
              />
              <circle cx="20.5" cy={y + 19} r="1" fill={strong ? '#fff3c4' : '#e4be64'} stroke="none" />
              <circle cx="323.5" cy={y + 19} r="1" fill={strong ? '#fff3c4' : '#e4be64'} stroke="none" />
            </React.Fragment>
          ))}
        </g>

        {/* Central-outer Guilloché Damask Foil Pattern (strictly masked away from portrait center) */}
        <g mask={`url(#${stampId}-face-cutout-${strong ? 's' : 'b'})`}>
          {/* Repeating luxury guilloché diagonal foil lattice */}
          <rect
            x="16"
            y="16"
            width="312"
            height="474"
            rx="7"
            fill={`url(#${stampId}-brocade-${strong ? 's' : 'b'})`}
            stroke="none"
            opacity={strong ? 0.92 : 0.42}
          />

          {/* Majestic circular halo filigree behind upper-middle frame */}
          <circle
            cx="172"
            cy="192"
            r="142"
            strokeWidth={strong ? '1.15' : '0.7'}
            strokeDasharray="3 5"
            opacity={fineOpacity}
          />
          <circle
            cx="172"
            cy="192"
            r="152"
            strokeWidth={strong ? '0.85' : '0.55'}
            opacity={fineOpacity * 0.85}
          />

          {/* Domain-specific sculpted foil stamps (clearly visible as glint sweeps past!) */}
          {domain === 'math' && (
            <g opacity={baseOpacity}>
              {/* Geometric compass rosettes left & right */}
              <g transform="translate(52, 266)">
                <circle cx="0" cy="0" r="24" strokeWidth={strong ? '1.1' : '0.7'} />
                <polygon points="0,-24 20.8,12 -20.8,12" strokeWidth={strong ? '0.95' : '0.6'} />
                <polygon points="0,24 20.8,-12 -20.8,-12" strokeWidth={strong ? '0.95' : '0.6'} />
                <circle cx="0" cy="0" r="6" strokeWidth="0.85" />
              </g>
              <g transform="translate(292, 266)">
                <circle cx="0" cy="0" r="24" strokeWidth={strong ? '1.1' : '0.7'} />
                <rect x="-15" y="-15" width="30" height="30" transform="rotate(45)" strokeWidth={strong ? '0.9' : '0.6'} />
                <path d="M -18 0 Q 0 -16 18 0 Q 0 16 -18 0" strokeWidth="0.8" />
              </g>
              <text
                x="52"
                y="114"
                textAnchor="middle"
                fontSize="13"
                fontFamily="Cinzel, Georgia, serif"
                fill={strokeMain}
                stroke="none"
                opacity={strong ? 0.88 : 0.28}
              >
                ∑ · π
              </text>
              <text
                x="292"
                y="114"
                textAnchor="middle"
                fontSize="13"
                fontFamily="Cinzel, Georgia, serif"
                fill={strokeMain}
                stroke="none"
                opacity={strong ? 0.88 : 0.28}
              >
                ∫ · ∞
              </text>
            </g>
          )}

          {domain === 'science' && (
            <g opacity={baseOpacity}>
              {/* Armillary astrolabe & orbital flower stamps */}
              <g transform="translate(54, 268)">
                <ellipse cx="0" cy="0" rx="28" ry="10" transform="rotate(-32)" strokeWidth={strong ? '1.1' : '0.7'} />
                <ellipse cx="0" cy="0" rx="28" ry="10" transform="rotate(32)" strokeWidth={strong ? '1.1' : '0.7'} />
                <circle cx="0" cy="0" r="5" fill={strong ? '#fff4ca' : 'none'} fillOpacity="0.4" strokeWidth="0.9" />
              </g>
              <g transform="translate(290, 268)">
                <circle cx="0" cy="0" r="22" strokeWidth={strong ? '1.05' : '0.68'} strokeDasharray="2 3" />
                <path d="M 0 -26 L 4 -4 L 26 0 L 4 4 L 0 26 L -4 4 L -26 0 L -4 -4 Z" strokeWidth={strong ? '1.0' : '0.65'} fill={strong ? '#ffefc2' : 'none'} fillOpacity="0.24" />
              </g>
            </g>
          )}

          {domain === 'arts' && (
            <g opacity={baseOpacity}>
              {/* Classical botanical laurel & renaissance medallion stamps */}
              <g transform="translate(52, 266)">
                <path d="M -6 26 C -22 10, -22 -14, -2 -26 C -8 -10, -8 10, -2 24" strokeWidth={strong ? '1.15' : '0.75'} />
                <path d="M 6 26 C 22 10, 22 -14, 2 -26 C 8 -10, 8 10, 2 24" strokeWidth={strong ? '1.15' : '0.75'} />
                <path d="M 0 -14 L 4 -3 L 14 0 L 4 3 L 0 14 L -4 3 L -14 0 L -4 -3 Z" fill={strong ? '#fff0c4' : 'none'} fillOpacity="0.28" strokeWidth="0.9" />
              </g>
              <g transform="translate(292, 266)">
                <circle cx="0" cy="0" r="22" strokeWidth={strong ? '1.05' : '0.68'} />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-11"
                    rx="3.2"
                    ry="8"
                    transform={`rotate(${deg})`}
                    strokeWidth="0.78"
                  />
                ))}
                <circle cx="0" cy="0" r="4" fill={strong ? '#fff4cc' : 'none'} fillOpacity="0.45" strokeWidth="0.8" />
              </g>
            </g>
          )}

          {(domain === 'history' || domain === 'anomaly') && (
            <g opacity={baseOpacity}>
              {/* Imperial cloud-fret & compass medallion stamps */}
              <g transform="translate(52, 268)">
                <rect x="-20" y="-20" width="40" height="40" transform="rotate(45)" strokeWidth={strong ? '1.1' : '0.7'} />
                <rect x="-13" y="-13" width="26" height="26" transform="rotate(45)" strokeWidth={strong ? '0.9' : '0.58'} />
                <circle cx="0" cy="0" r="6" strokeWidth="0.9" />
              </g>
              <g transform="translate(292, 268)">
                <circle cx="0" cy="0" r="23" strokeWidth={strong ? '1.1' : '0.7'} />
                <path d="M 0 -22 L 5 -5 L 22 0 L 5 5 L 0 22 L -5 5 L -22 0 L -5 -5 Z" strokeWidth={strong ? '1.0' : '0.65'} />
                <circle cx="0" cy="0" r="9" strokeDasharray="2 2.5" strokeWidth="0.75" />
              </g>
            </g>
          )}

          {/* Top & Bottom Center Crown Filigree Ribbon */}
          <g transform="translate(172, 22)" opacity={baseOpacity}>
            <path d="M -52 0 Q -26 -8 0 0 Q 26 -8 52 0" strokeWidth={strong ? '1.15' : '0.75'} />
            <path d="M -10 0 L 0 -6 L 10 0 L 0 6 Z" fill={strong ? '#fff3c6' : 'none'} fillOpacity="0.34" strokeWidth="0.9" />
            <circle cx="-28" cy="-2" r="1.4" fill={strong ? '#ffe9a8' : '#e0b754'} stroke="none" />
            <circle cx="28" cy="-2" r="1.4" fill={strong ? '#ffe9a8' : '#e0b754'} stroke="none" />
          </g>

          {/* Lower Embossed Stamp Ribbon right above Nameplate */}
          <g transform="translate(172, 324)" opacity={baseOpacity}>
            <line x1="-136" y1="0" x2="-44" y2="0" strokeWidth={strong ? '0.95' : '0.6'} />
            <line x1="44" y1="0" x2="136" y2="0" strokeWidth={strong ? '0.95' : '0.6'} />
            <path
              d="M -36 0 L -26 -5 L 0 -8 L 26 -5 L 36 0 L 26 5 L 0 8 L -26 5 Z"
              strokeWidth={strong ? '1.1' : '0.7'}
              fill={strong ? '#ffe59c' : 'none'}
              fillOpacity={strong ? '0.18' : '0'}
            />
            <text
              x="0"
              y="2.6"
              textAnchor="middle"
              fontSize="6.5"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.4"
              fill={strokeMain}
              stroke="none"
            >
              {isUr ? 'UR · MYTHIC GOLD' : '24K · GILDED'}
            </text>
          </g>
        </g>

        {/* Vertical micro-stamped archival gold lettering along outer margins */}
        {strong && (
          <g
            fill={strokeMain}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6"
            letterSpacing="1.6"
            opacity="0.88"
          >
            <text x="19" y="218" transform="rotate(-90 19 218)" textAnchor="middle">
              {character.mottoBanner.slice(0, 26)}
            </text>
            <text x="325" y="218" transform="rotate(90 325 218)" textAnchor="middle">
              {isUr ? 'HUMANITY IMPERIAL ARCHIVE' : 'HALL OF FAME · 24K BULLION'}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <>
      {/* 1. Resting Subtle Embossed 24K Foil Print Layer (always gives tactile gold-leaf relief) */}
      <svg
        viewBox="0 0 344 506"
        className="absolute inset-0 w-full h-full pointer-events-none z-[14]"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${stampId}-grad-b`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#dfb14b" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#9e6d16" stopOpacity="0.68" />
          </linearGradient>
          {/* SVG masks use LUMINANCE: #ffffff = visible, #000000 = hidden! Keep face center softly clear. */}
          <radialGradient id={`${stampId}-face-grad-b`} cx="50%" cy="35%" r="48%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="78%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </radialGradient>
          <mask id={`${stampId}-face-cutout-b`}>
            <rect width="344" height="506" fill={`url(#${stampId}-face-grad-b)`} />
          </mask>
          <pattern
            id={`${stampId}-brocade-b`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <path
              d="M 14 2 L 26 14 L 14 26 L 2 14 Z"
              stroke="#e8c160"
              strokeWidth="0.55"
              strokeOpacity="0.32"
              fill="none"
            />
            <circle cx="14" cy="14" r="2.2" stroke="#f6dc8d" strokeWidth="0.45" strokeOpacity="0.35" fill="none" />
          </pattern>
        </defs>
        {renderDomainStampGraphics(`${stampId}-grad-b`, false)}
      </svg>

      {/* 2. Animated Top-Left -> Bottom-Right Glint-Revealed Embossed Foil Stamp Layer */}
      {!thumbnail && !reducedMotion && (
        <div
          className={`foil-stamp-sweep-reveal ${isUr ? 'foil-stamp-sweep-ur' : 'foil-stamp-sweep-ssr'} z-[22]`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id={`${stampId}-grad-s`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="32%" stopColor="#fff3bf" stopOpacity="0.98" />
                <stop offset="68%" stopColor="#f2c452" stopOpacity="0.95" />
                <stop offset="100%" stopColor={isUr ? '#a8ecff' : '#ffe99d'} stopOpacity="0.96" />
              </linearGradient>
              <radialGradient id={`${stampId}-face-grad-s`} cx="50%" cy="35%" r="48%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
                <stop offset="46%" stopColor="#ffffff" stopOpacity="0.46" />
                <stop offset="72%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
              </radialGradient>
              <mask id={`${stampId}-face-cutout-s`}>
                <rect width="344" height="506" fill={`url(#${stampId}-face-grad-s)`} />
              </mask>
              <pattern
                id={`${stampId}-brocade-s`}
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <path
                  d="M 14 2 L 26 14 L 14 26 L 2 14 Z"
                  stroke="#fff4c4"
                  strokeWidth="1.05"
                  strokeOpacity="0.85"
                  fill="none"
                />
                <path
                  d="M 14 6 L 22 14 L 14 22 L 6 14 Z"
                  stroke="#f7cc60"
                  strokeWidth="0.7"
                  strokeOpacity="0.74"
                  fill="none"
                />
                <circle cx="14" cy="14" r="2.2" fill="#fffbe0" fillOpacity="0.78" stroke="none" />
              </pattern>
            </defs>
            {renderDomainStampGraphics(`${stampId}-grad-s`, true)}
          </svg>
        </div>
      )}

      {/* 3. Synchronized Top-Left -> Bottom-Right Mirror Specular Light Beam */}
      {!thumbnail && !reducedMotion && (
        <div
          className={`diagonal-gilded-glint ${isUr ? 'diagonal-gilded-glint-ur' : 'diagonal-gilded-glint-ssr'} z-[32]`}
          aria-hidden="true"
        />
      )}
    </>
  );
};
