import React from 'react';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { escapeXml, getCachedSvgImageUrl } from './svgAssetCache';

interface GildedFoilStampOverlayProps {
  character: CharacterCardDefinition;
  idSuffix: string;
  reducedMotion: boolean;
  thumbnail: boolean;
}

const CORNER_TRANSFORMS: readonly [number, number, number, number][] = [
  [16, 16, 1, 1],
  [328, 16, -1, 1],
  [16, 490, 1, -1],
  [328, 490, -1, -1],
];

const SIDE_RAIL_Y = [96, 134, 172, 210, 248, 286] as const;
const ARTS_PETAL_DEGREES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

function buildDomainMotifSvg(domain: CharacterCardDefinition['domain'], strong: boolean): string {
  const baseOpacity = strong ? 0.96 : 0.34;
  if (domain === 'math') {
    return `<g opacity="${baseOpacity}">
      <g transform="translate(52, 266)">
        <circle cx="0" cy="0" r="24" stroke-width="${strong ? '1.1' : '0.7'}"/>
        <polygon points="0,-24 20.8,12 -20.8,12" stroke-width="${strong ? '0.95' : '0.6'}"/>
        <polygon points="0,24 20.8,-12 -20.8,-12" stroke-width="${strong ? '0.95' : '0.6'}"/>
        <circle cx="0" cy="0" r="6" stroke-width="0.85"/>
      </g>
      <g transform="translate(292, 266)">
        <circle cx="0" cy="0" r="24" stroke-width="${strong ? '1.1' : '0.7'}"/>
        <rect x="-15" y="-15" width="30" height="30" transform="rotate(45)" stroke-width="${strong ? '0.9' : '0.6'}"/>
        <path d="M -18 0 Q 0 -16 18 0 Q 0 16 -18 0" stroke-width="0.8"/>
      </g>
      <text x="52" y="114" text-anchor="middle" font-size="13" font-family="Cinzel, Georgia, serif" fill="url(#g)" stroke="none" opacity="${strong ? 0.88 : 0.28}">∑ · π</text>
      <text x="292" y="114" text-anchor="middle" font-size="13" font-family="Cinzel, Georgia, serif" fill="url(#g)" stroke="none" opacity="${strong ? 0.88 : 0.28}">∫ · ∞</text>
    </g>`;
  }
  if (domain === 'science') {
    return `<g opacity="${baseOpacity}">
      <g transform="translate(54, 268)">
        <ellipse cx="0" cy="0" rx="28" ry="10" transform="rotate(-32)" stroke-width="${strong ? '1.1' : '0.7'}"/>
        <ellipse cx="0" cy="0" rx="28" ry="10" transform="rotate(32)" stroke-width="${strong ? '1.1' : '0.7'}"/>
        <circle cx="0" cy="0" r="5" fill="${strong ? '#fff4ca' : 'none'}" fill-opacity="0.4" stroke-width="0.9"/>
      </g>
      <g transform="translate(290, 268)">
        <circle cx="0" cy="0" r="22" stroke-width="${strong ? '1.05' : '0.68'}" stroke-dasharray="2 3"/>
        <path d="M 0 -26 L 4 -4 L 26 0 L 4 4 L 0 26 L -4 4 L -26 0 L -4 -4 Z" stroke-width="${strong ? '1.0' : '0.65'}" fill="${strong ? '#ffefc2' : 'none'}" fill-opacity="0.24"/>
      </g>
    </g>`;
  }
  if (domain === 'arts') {
    const petals = ARTS_PETAL_DEGREES.map(
      (deg) => `<ellipse cx="0" cy="-11" rx="3.2" ry="8" transform="rotate(${deg})" stroke-width="0.78"/>`,
    ).join('');
    return `<g opacity="${baseOpacity}">
      <g transform="translate(52, 266)">
        <path d="M -6 26 C -22 10, -22 -14, -2 -26 C -8 -10, -8 10, -2 24" stroke-width="${strong ? '1.15' : '0.75'}"/>
        <path d="M 6 26 C 22 10, 22 -14, 2 -26 C 8 -10, 8 10, 2 24" stroke-width="${strong ? '1.15' : '0.75'}"/>
        <path d="M 0 -14 L 4 -3 L 14 0 L 4 3 L 0 14 L -4 3 L -14 0 L -4 -3 Z" fill="${strong ? '#fff0c4' : 'none'}" fill-opacity="0.28" stroke-width="0.9"/>
      </g>
      <g transform="translate(292, 266)">
        <circle cx="0" cy="0" r="22" stroke-width="${strong ? '1.05' : '0.68'}"/>
        ${petals}
        <circle cx="0" cy="0" r="4" fill="${strong ? '#fff4cc' : 'none'}" fill-opacity="0.45" stroke-width="0.8"/>
      </g>
    </g>`;
  }
  return `<g opacity="${baseOpacity}">
    <g transform="translate(52, 268)">
      <rect x="-20" y="-20" width="40" height="40" transform="rotate(45)" stroke-width="${strong ? '1.1' : '0.7'}"/>
      <rect x="-13" y="-13" width="26" height="26" transform="rotate(45)" stroke-width="${strong ? '0.9' : '0.58'}"/>
      <circle cx="0" cy="0" r="6" stroke-width="0.9"/>
    </g>
    <g transform="translate(292, 268)">
      <circle cx="0" cy="0" r="23" stroke-width="${strong ? '1.1' : '0.7'}"/>
      <path d="M 0 -22 L 5 -5 L 22 0 L 5 5 L 0 22 L -5 5 L -22 0 L -5 -5 Z" stroke-width="${strong ? '1.0' : '0.65'}"/>
      <circle cx="0" cy="0" r="9" stroke-dasharray="2 2.5" stroke-width="0.75"/>
    </g>
  </g>`;
}

function buildFoilStampSvg(
  isUr: boolean,
  domain: CharacterCardDefinition['domain'],
  strong: boolean,
  mottoBanner?: string,
): string {
  const baseOpacity = strong ? 0.96 : 0.34;
  const fineOpacity = strong ? 0.78 : 0.22;

  // Reuse single <g id="corner"> via <use> for all 4 Baroque floral cartouches
  const cornerDef = `<g id="c" opacity="${baseOpacity}">
    <path d="M 2 44 C 2 22, 10 8, 28 4 C 18 14, 14 24, 14 38" stroke-width="${strong ? '1.35' : '0.9'}"/>
    <path d="M 44 2 C 22 2, 8 10, 4 28 C 14 18, 24 14, 38 14" stroke-width="${strong ? '1.35' : '0.9'}"/>
    <path d="M 10 10 Q 19 6 22 14 Q 14 19 10 10 Z" fill="${strong ? '#fff2c2' : '#e6be62'}" fill-opacity="${strong ? '0.32' : '0.1'}" stroke-width="0.85"/>
    <path d="M 18 22 C 24 22, 28 18, 30 12" stroke-width="0.75" opacity="${fineOpacity}"/>
    <circle cx="9.5" cy="9.5" r="${strong ? '2.1' : '1.4'}" fill="${strong ? '#fff8dd' : '#f2cf78'}" stroke="none"/>
    <circle cx="24" cy="7.5" r="1.1" fill="${strong ? '#ffe8a2' : '#e2b855'}" stroke="none"/>
    <circle cx="7.5" cy="24" r="1.1" fill="${strong ? '#ffe8a2' : '#e2b855'}" stroke="none"/>
  </g>`;

  const corners = CORNER_TRANSFORMS.map(
    ([tx, ty, sx, sy]) => `<use href="#c" transform="translate(${tx}, ${ty}) scale(${sx}, ${sy})"/>`,
  ).join('');

  const railPaths = SIDE_RAIL_Y.map(
    (y) =>
      `M 16 ${y} L 20.5 ${y - 4.5} L 25 ${y} L 20.5 ${y + 4.5} Z M 328 ${y} L 323.5 ${y - 4.5} L 319 ${y} L 323.5 ${y + 4.5} Z`,
  ).join(' ');
  const railDots = SIDE_RAIL_Y.map(
    (y) => `<circle cx="20.5" cy="${y + 19}" r="1"/><circle cx="323.5" cy="${y + 19}" r="1"/>`,
  ).join('');

  const gradDef = strong
    ? `<linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="32%" stop-color="#fff3bf" stop-opacity="0.98"/>
        <stop offset="68%" stop-color="#f2c452" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${isUr ? '#a8ecff' : '#ffe99d'}" stop-opacity="0.96"/>
      </linearGradient>
      <radialGradient id="fg" cx="50%" cy="35%" r="48%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
        <stop offset="46%" stop-color="#ffffff" stop-opacity="0.46"/>
        <stop offset="72%" stop-color="#ffffff" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
      </radialGradient>
      <pattern id="br" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M 14 2 L 26 14 L 14 26 L 2 14 Z" stroke="#fff4c4" stroke-width="1.05" stroke-opacity="0.85" fill="none"/>
        <path d="M 14 6 L 22 14 L 14 22 L 6 14 Z" stroke="#f7cc60" stroke-width="0.7" stroke-opacity="0.74" fill="none"/>
        <circle cx="14" cy="14" r="2.2" fill="#fffbe0" fill-opacity="0.78" stroke="none"/>
      </pattern>
      <filter id="glow" x="-8%" y="-6%" width="116%" height="112%">
        <feDropShadow dx="0" dy="0" stdDeviation="${isUr ? '3' : '3.5'}" flood-color="${isUr ? '#ffea94' : '#ffe070'}" flood-opacity="${isUr ? '0.92' : '0.96'}"/>
        <feDropShadow dx="0" dy="0" stdDeviation="${isUr ? '6' : '7'}" flood-color="${isUr ? '#84e8ff' : '#ebae2a'}" flood-opacity="${isUr ? '0.42' : '0.45'}"/>
      </filter>`
    : `<linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff4cf" stop-opacity="0.92"/>
        <stop offset="50%" stop-color="#dfb14b" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#9e6d16" stop-opacity="0.68"/>
      </linearGradient>
      <radialGradient id="fg" cx="50%" cy="35%" r="48%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.06"/>
        <stop offset="48%" stop-color="#ffffff" stop-opacity="0.18"/>
        <stop offset="78%" stop-color="#ffffff" stop-opacity="0.82"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
      </radialGradient>
      <pattern id="br" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M 14 2 L 26 14 L 14 26 L 2 14 Z" stroke="#e8c160" stroke-width="0.55" stroke-opacity="0.32" fill="none"/>
        <circle cx="14" cy="14" r="2.2" stroke="#f6dc8d" stroke-width="0.45" stroke-opacity="0.35" fill="none"/>
      </pattern>`;

  const marginLettering = strong
    ? `<g fill="url(#g)" stroke="none" font-family="JetBrains Mono, monospace" font-size="6" letter-spacing="1.6" opacity="0.88">
        <text x="19" y="218" transform="rotate(-90 19 218)" text-anchor="middle">${escapeXml((mottoBanner ?? '').slice(0, 26))}</text>
        <text x="325" y="218" transform="rotate(90 325 218)" text-anchor="middle">${isUr ? 'HUMANITY IMPERIAL ARCHIVE' : 'HALL OF FAME · 24K BULLION'}</text>
      </g>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 344 506" width="344" height="506" fill="none">
    <defs>
      ${gradDef}
      <mask id="fc"><rect width="344" height="506" fill="url(#fg)"/></mask>
      ${cornerDef}
    </defs>
    <g stroke="url(#g)" fill="none" stroke-linecap="round" stroke-linejoin="round"${strong ? ' filter="url(#glow)"' : ''}>
      ${corners}
      <g opacity="${fineOpacity}">
        <path d="${railPaths}" stroke-width="${strong ? '0.95' : '0.65'}" fill="${strong ? '#ffe8a0' : 'none'}" fill-opacity="${strong ? '0.22' : '0'}"/>
        <g fill="${strong ? '#fff3c4' : '#e4be64'}" stroke="none">${railDots}</g>
      </g>
      <g mask="url(#fc)">
        <rect x="16" y="16" width="312" height="474" rx="7" fill="url(#br)" stroke="none" opacity="${strong ? 0.92 : 0.42}"/>
        <circle cx="172" cy="192" r="142" stroke-width="${strong ? '1.15' : '0.7'}" stroke-dasharray="3 5" opacity="${fineOpacity}"/>
        <circle cx="172" cy="192" r="152" stroke-width="${strong ? '0.85' : '0.55'}" opacity="${(fineOpacity * 0.85).toFixed(3)}"/>
        ${buildDomainMotifSvg(domain, strong)}
        <g transform="translate(172, 22)" opacity="${baseOpacity}">
          <path d="M -52 0 Q -26 -8 0 0 Q 26 -8 52 0" stroke-width="${strong ? '1.15' : '0.75'}"/>
          <path d="M -10 0 L 0 -6 L 10 0 L 0 6 Z" fill="${strong ? '#fff3c6' : 'none'}" fill-opacity="0.34" stroke-width="0.9"/>
          <circle cx="-28" cy="-2" r="1.4" fill="${strong ? '#ffe9a8' : '#e0b754'}" stroke="none"/>
          <circle cx="28" cy="-2" r="1.4" fill="${strong ? '#ffe9a8' : '#e0b754'}" stroke="none"/>
        </g>
        <g transform="translate(172, 324)" opacity="${baseOpacity}">
          <line x1="-136" y1="0" x2="-44" y2="0" stroke-width="${strong ? '0.95' : '0.6'}"/>
          <line x1="44" y1="0" x2="136" y2="0" stroke-width="${strong ? '0.95' : '0.6'}"/>
          <path d="M -36 0 L -26 -5 L 0 -8 L 26 -5 L 36 0 L 26 5 L 0 8 L -26 5 Z" stroke-width="${strong ? '1.1' : '0.7'}" fill="${strong ? '#ffe59c' : 'none'}" fill-opacity="${strong ? '0.18' : '0'}"/>
          <text x="0" y="2.6" text-anchor="middle" font-size="6.5" font-family="JetBrains Mono, monospace" letter-spacing="1.4" fill="url(#g)" stroke="none">${isUr ? 'UR · MYTHIC GOLD' : '24K · GILDED'}</text>
        </g>
      </g>
      ${marginLettering}
    </g>
  </svg>`;
}

/**
 * Embossed 24K Gold Foil Brocade / Damask & Domain Motif Stamp Layer for UR & SSR cards.
 *
 * Uses cached self-contained SVG image textures (just 8 shared textures for all 53 resting plates!)
 * and a 100% GPU-composited transform sweep (isolated multiply-mask + screen blend) so directional
 * hot-stamped glint sweeps across every filigree, rosette, and domain hallmark with zero main-thread repaint.
 */
export const GildedFoilStampOverlay: React.FC<GildedFoilStampOverlayProps> = React.memo(({
  character,
  reducedMotion,
  thumbnail,
}) => {
  const isUr = character.rarity === 'UR';
  const domain = character.domain;

  // All 53 UR & SSR resting watermarks share only 8 unique cached textures (2 rarities x 4 domains)!
  const baseUrl = getCachedSvgImageUrl(
    `gfoil-base:${isUr ? 'ur' : 'ssr'}:${domain}`,
    () => buildFoilStampSvg(isUr, domain, false),
  );

  const showSweep = !thumbnail && !reducedMotion;
  const strongUrl = showSweep
    ? getCachedSvgImageUrl(
        `gfoil-strong:${character.id}`,
        () => buildFoilStampSvg(isUr, domain, true, character.mottoBanner),
      )
    : null;

  return (
    <>
      {/* 1. Resting Subtle Embossed 24K Foil Print Layer (cached shared GPU texture) */}
      <img
        src={baseUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading={thumbnail ? 'lazy' : undefined}
        decoding={thumbnail ? 'async' : undefined}
        className="absolute inset-0 w-full h-full pointer-events-none z-[14] select-none"
      />

      {/* 2. GPU-Composited Top-Left -> Bottom-Right Glint-Revealed Embossed Foil Stamp Layer */}
      {showSweep && strongUrl && (
        <div className="foil-stamp-sweep-reveal z-[22]" aria-hidden="true">
          <img
            src={strongUrl}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full select-none"
          />
          <div className="foil-stamp-sweep-mask" />
        </div>
      )}

      {/* 3. Synchronized GPU-Composited Top-Left -> Bottom-Right Mirror Specular Light Beam */}
      {showSweep && (
        <div
          className={`diagonal-gilded-glint ${isUr ? 'diagonal-gilded-glint-ur' : 'diagonal-gilded-glint-ssr'} z-[32]`}
          aria-hidden="true"
        />
      )}
    </>
  );
});
