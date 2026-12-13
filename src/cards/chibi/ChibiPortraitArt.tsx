import React from 'react';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import { escapeXml, getCachedSvgImageUrl } from '../svgAssetCache';
import {
  CHIBI_SKIN_PALETTES,
  getChibiProfile,
  type ChibiBeard,
  type ChibiEyes,
  type ChibiGlasses,
  type ChibiHairStyle,
  type ChibiHat,
  type ChibiMouth,
  type ChibiOutfit,
  type ChibiProfile,
  type ChibiProp,
} from './chibiProfiles';

const INK = '#3b2820';

interface ChibiPortraitArtProps {
  character: CharacterCardDefinition;
  idSuffix: string;
  /** 'card' fills the full 344x506 card stage; 'avatar' crops tightly around head + hat */
  variant?: 'card' | 'avatar';
  /** Enables lazy loading & async decoding for gallery thumbnails and sidebar avatars */
  lazy?: boolean;
  className?: string;
}

function buildBackHairSvg(style: ChibiHairStyle, color: string): string {
  const wrap = (inner: string) =>
    `<g fill="${color}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round">${inner}</g>`;
  switch (style) {
    case 'victorian-ringlets':
      return wrap(
        `<ellipse cx="-48" cy="14" rx="18" ry="30"/><ellipse cx="48" cy="14" rx="18" ry="30"/><circle cx="-50" cy="40" r="13"/><circle cx="50" cy="40" r="13"/><ellipse cx="0" cy="-42" rx="58" ry="48"/>`,
      );
    case 'tudor-curls':
      return wrap(
        `<circle cx="-48" cy="-14" r="20"/><circle cx="48" cy="-14" r="20"/><circle cx="-44" cy="12" r="16"/><circle cx="44" cy="12" r="16"/><ellipse cx="0" cy="-46" rx="56" ry="46"/>`,
      );
    case 'noble-bun':
      return wrap(
        `<ellipse cx="-44" cy="16" rx="16" ry="32"/><ellipse cx="44" cy="16" rx="16" ry="32"/><circle cx="-30" cy="-76" r="17"/><circle cx="30" cy="-76" r="17"/><ellipse cx="0" cy="-46" rx="58" ry="48"/>`,
      );
    case 'bob-waves':
      return wrap(
        `<path d="M -58 -24 C -66 10, -56 36, -34 40 L 34 40 C 56 36, 66 10, 58 -24 C 54 -72, 32 -90, 0 -90 C -32 -90, -54 -72, -58 -24 Z"/>`,
      );
    case 'baroque-wig':
      return wrap(
        `<circle cx="-52" cy="-28" r="19"/><circle cx="52" cy="-28" r="19"/><circle cx="-54" cy="-2" r="18"/><circle cx="54" cy="-2" r="18"/><circle cx="-48" cy="24" r="16"/><circle cx="48" cy="24" r="16"/><circle cx="-26" cy="-74" r="22"/><circle cx="26" cy="-74" r="22"/><ellipse cx="0" cy="-54" rx="52" ry="38"/>`,
      );
    case 'long-flowing':
      return wrap(
        `<path d="M -56 -26 C -64 16, -54 54, -38 62 L 38 62 C 54 54, 64 16, 56 -26 C 54 -72, 32 -90, 0 -90 C -32 -90, -54 -72, -56 -26 Z"/>`,
      );
    case 'romantic-waves':
      return wrap(
        `<path d="M -58 -22 C -66 4, -56 28, -42 36 L 42 36 C 56 28, 66 4, 58 -22 C 56 -72, 32 -92, 0 -92 C -32 -92, -56 -72, -58 -22 Z"/>`,
      );
    case 'scholar-bun':
      return wrap(
        `<circle cx="0" cy="-90" r="16"/><path d="M -54 -22 C -58 8, -48 30, -34 36 L 34 36 C 48 30, 58 8, 54 -22 C 52 -70, 32 -88, 0 -88 C -32 -88, -52 -70, -54 -22 Z"/>`,
      );
    case 'monk-shaved':
      return '';
    default:
      return `<ellipse cx="0" cy="-42" rx="56" ry="48" fill="${color}" stroke="${INK}" stroke-width="2.5"/>`;
  }
}

function buildFrontBangsSvg(style: ChibiHairStyle, color: string): string {
  if (style === 'monk-shaved') {
    return `<g opacity="0.55">
      <ellipse cx="-16" cy="-64" rx="14" ry="6" transform="rotate(-14 -16 -64)" fill="#ffffff" opacity="0.6"/>
      <g fill="#a36c4c">
        <circle cx="-8" cy="-58" r="1.4"/><circle cx="0" cy="-58" r="1.4"/><circle cx="8" cy="-58" r="1.4"/>
        <circle cx="-8" cy="-52" r="1.4"/><circle cx="0" cy="-52" r="1.4"/><circle cx="8" cy="-52" r="1.4"/>
      </g>
    </g>`;
  }

  const d =
    style === 'curly-fluffy' || style === 'baroque-wig' || style === 'tudor-curls'
      ? 'M -54 -24 C -58 -68, -32 -90, 0 -89 C 32 -90, 58 -68, 54 -24 C 46 -32, 40 -42, 34 -46 C 24 -36, 12 -36, 2 -46 C -8 -35, -22 -36, -34 -46 C -42 -40, -48 -32, -54 -24 Z'
      : style === 'slick-neat' || style === 'short-parted'
        ? 'M -53 -24 C -56 -68, -32 -89, 0 -89 C 32 -89, 56 -68, 53 -24 C 46 -40, 38 -52, 26 -54 C 14 -44, -4 -42, -16 -52 C -26 -42, -42 -42, -53 -24 Z'
        : style === 'roman-crop'
          ? 'M -53 -26 C -55 -68, -32 -88, 0 -88 C 32 -88, 55 -68, 53 -26 C 44 -42, 34 -48, 22 -44 C 14 -50, 4 -48, -2 -42 C -12 -50, -24 -48, -32 -42 C -42 -48, -48 -38, -53 -26 Z'
          : 'M -54 -22 C -56 -70, -32 -90, 0 -90 C 32 -90, 56 -70, 54 -22 C 46 -38, 38 -48, 28 -44 C 20 -52, 10 -46, 0 -38 C -10 -46, -20 -52, -28 -44 C -38 -48, -46 -38, -54 -22 Z';

  return `<g>
    <path d="${d}" fill="${color}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M -30 -63 Q -12 -74 6 -67" fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round" opacity="0.34"/>
    <circle cx="18" cy="-64" r="2.8" fill="#ffffff" opacity="0.34"/>
  </g>`;
}

function buildStandardEyeSvg(cx: number, cy: number, starry: boolean, sleepy: boolean, isFemale?: boolean): string {
  const lash = isFemale
    ? `<path d="${cx < 0 ? 'M -10.5 -5 L -14.5 -8.5' : 'M 10.5 -5 L 14.5 -8.5'}" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`
    : '';
  const pupil = starry
    ? `<path d="M -1.5 -5.8 L -0.2 -2.2 L 3.4 -0.9 L -0.2 0.4 L -1.5 4 L -2.8 0.4 L -6.4 -0.9 L -2.8 -2.2 Z" fill="#fff9db"/>`
    : `<circle cx="-2.8" cy="-3.6" r="3.4" fill="#ffffff"/>`;

  return `<g transform="translate(${cx}, ${cy})">
    <ellipse cx="0" cy="0" rx="10.5" ry="${sleepy ? '9.5' : '11.5'}" fill="#ffffff"/>
    <ellipse cx="0" cy="0.6" rx="8.6" ry="${sleepy ? '8.2' : '10.2'}" fill="#2d1e18"/>
    <path d="M -5.8 4.2 Q 0 9.4 5.8 4.2 Q 0 6.8 -5.8 4.2 Z" fill="#a36b4f" opacity="0.72"/>
    ${pupil}
    <circle cx="3.2" cy="3.6" r="1.5" fill="#ffffff" opacity="0.95"/>
    <path d="${sleepy ? 'M -11 -4 Q 0 -10 11 -3' : 'M -11 -4.5 Q 0 -13.5 11 -4.5'}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    ${lash}
  </g>`;
}

function buildEyesSvg(eyes: ChibiEyes, isFemale?: boolean): string {
  if (eyes === 'wise') {
    return `<g fill="none" stroke="${INK}" stroke-linecap="round">
      <path d="M -31 -8 Q -21 -18 -11 -8" stroke-width="3.2"/>
      <path d="M 11 -8 Q 21 -18 31 -8" stroke-width="3.2"/>
      <path d="M -29 -24 Q -21 -28 -13 -24" stroke-width="2.1" opacity="0.75"/>
      <path d="M 13 -24 Q 21 -28 29 -24" stroke-width="2.1" opacity="0.75"/>
    </g>`;
  }
  if (eyes === 'wink') {
    return `<g>
      ${buildStandardEyeSvg(-21, -8, false, false, isFemale)}
      <path d="M 11 -7 Q 21 -16 31 -7" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M -28 -25 Q -21 -29 -14 -25" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M 14 -23 Q 21 -27 28 -22" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
    </g>`;
  }
  const brows =
    eyes === 'determined'
      ? `<g stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M -30 -25 L -13 -21"/><path d="M 30 -25 L 13 -21"/></g>`
      : eyes === 'dreamy'
        ? `<g stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.8"><path d="M -30 -23 Q -21 -28 -13 -25"/><path d="M 13 -25 Q 21 -28 30 -23"/></g>`
        : `<g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" fill="none" opacity="0.82"><path d="M -29 -25 Q -21 -29 -13 -25"/><path d="M 13 -25 Q 21 -29 29 -25"/></g>`;

  return `<g>
    ${buildStandardEyeSvg(-21, -8, eyes === 'starry', eyes === 'dreamy', isFemale)}
    ${buildStandardEyeSvg(21, -8, eyes === 'starry', eyes === 'dreamy', isFemale)}
    ${brows}
  </g>`;
}

function buildGlassesSvg(glasses: ChibiGlasses): string {
  if (glasses === 'none') return '';
  const strokeCol = glasses === 'pince-nez' ? '#c89b3c' : '#4a3a30';
  const stems =
    glasses === 'round'
      ? `<line x1="-35.5" y1="-9" x2="-49" y2="-11" stroke="${strokeCol}" stroke-width="2.1"/><line x1="35.5" y1="-9" x2="49" y2="-11" stroke="${strokeCol}" stroke-width="2.1"/>`
      : '';
  return `<g>
    <circle cx="-21" cy="-8" r="14.5" fill="#e8f6ff" fill-opacity="0.32" stroke="${strokeCol}" stroke-width="2.3"/>
    <circle cx="21" cy="-8" r="14.5" fill="#e8f6ff" fill-opacity="0.32" stroke="${strokeCol}" stroke-width="2.3"/>
    <path d="M -6.5 -9 Q 0 -12 6.5 -9" fill="none" stroke="${strokeCol}" stroke-width="2.2"/>
    ${stems}
    <line x1="-29" y1="-14" x2="-22" y2="-18" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>
    <line x1="13" y1="-14" x2="20" y2="-18" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>
  </g>`;
}

function buildMouthSvg(mouth: ChibiMouth): string {
  switch (mouth) {
    case 'joy':
      return `<g><path d="M -9 10 Q 0 11 9 10 C 8 22, -8 22, -9 10 Z" fill="#d96b6b" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="0" cy="17.5" rx="4.5" ry="2.5" fill="#f7a09c"/></g>`;
    case 'cat':
      return `<path d="M -9 12 Q -4.5 17 0 12 Q 4.5 17 9 12" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'smirk':
      return `<path d="M -6 14 Q 2 17 10 10.5" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`;
    case 'serene':
      return `<path d="M -6 13 Q 0 16.5 6 13" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
    default:
      return `<path d="M -8 11.5 Q 0 19 8 11.5" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  }
}

function buildBeardSvg(beard: ChibiBeard, color: string): string {
  switch (beard) {
    case 'none':
      return '';
    case 'long-sage':
      return `<g fill="${color}" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"><path d="M -16 11 Q -6 5 0 10 Q 6 5 16 11 Q 8 16 0 13 Q -8 16 -16 11 Z"/><path d="M -12 24 C -14 48, -6 66, 0 70 C 6 66, 14 48, 12 24 Q 0 31 -12 24 Z"/></g>`;
    case 'goatee':
      return `<g fill="${color}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M -13 10 Q 0 6 13 10 Q 6 14 0 12 Q -6 14 -13 10 Z"/><path d="M -8 27 Q 0 46 8 27 Q 0 32 -8 27 Z"/></g>`;
    case 'handlebar':
      return `<path d="M -21 10 C -17 17, -7 14, 0 11 C 7 14, 17 17, 21 10 C 18 19, 8 18, 0 14 C -8 18, -18 19, -21 10 Z" fill="${color}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'walrus':
      return `<path d="M -18 10 C -14 6, 14 6, 18 10 C 17 17, 8 17, 0 15 C -8 17, -17 17, -18 10 Z" fill="${color}" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/>`;
    case 'chin-curtain':
      return `<path d="M -43 6 C -42 32, -24 44, 0 44 C 24 44, 42 32, 43 6 C 36 22, 20 30, 0 30 C -20 30, -36 22, -43 6 Z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    case 'full-fluffy':
      return `<g fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M -42 6 C -44 34, -24 52, 0 54 C 24 52, 44 34, 42 6 C 34 22, 18 26, 0 26 C -18 26, -34 22, -42 6 Z"/><path d="M -16 11 Q 0 6 16 11 Q 8 16 0 14 Q -8 16 -16 11 Z"/></g>`;
    case 'van-dyke':
      return `<g fill="${color}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"><path d="M -14 11 Q -5 7 0 11 Q 5 7 14 11 Q 6 14 0 12.5 Q -6 14 -14 11 Z"/><path d="M -6 27 L 0 41 L 6 27 Z"/></g>`;
    case 'short-neat':
      return `<path d="M -38 10 C -36 30, -20 40, 0 41 C 20 40, 36 30, 38 10 C 30 24, 16 29, 0 29 C -16 29, -30 24, -38 10 Z" fill="${color}" stroke="${INK}" stroke-width="2" stroke-linejoin="round" opacity="0.92"/>`;
    case 'sideburns':
      return `<g fill="${color}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M -49 -12 C -52 2, -46 16, -36 18 C -39 8, -40 -2, -42 -12 Z"/><path d="M 49 -12 C 52 2, 46 16, 36 18 C 39 8, 40 -2, 42 -12 Z"/></g>`;
  }
}

function buildHatSvg(hat: ChibiHat, primary: string, secondary: string): string {
  switch (hat) {
    case 'none':
      return '';
    case 'emperor-crown': {
      const tassels = [-34, -20, -6, 8, 22, 36]
        .map(
          (x) =>
            `<line x1="${x}" y1="-96" x2="${x}" y2="-76" stroke="#f5d278" stroke-width="1.6"/><circle cx="${x}" cy="-74" r="2.6" fill="#fff3c2" stroke="${INK}" stroke-width="1.2"/>`,
        )
        .join('');
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="-46" y="-108" width="92" height="12" rx="4" fill="#2c2420"/><rect x="-26" y="-96" width="52" height="22" rx="6" fill="#d9a432"/><circle cx="0" cy="-85" r="5" fill="#cf3e2e"/>${tassels}</g>`;
    }
    case 'empress-phoenix':
      return `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M -38 -74 C -36 -104, -12 -114, 0 -116 C 12 -114, 36 -104, 38 -74 Z" fill="#f0c351"/><path d="M -14 -106 L 0 -122 L 14 -106 L 0 -98 Z" fill="#d9414e"/><circle cx="-22" cy="-88" r="5" fill="#5cc9b5"/><circle cx="22" cy="-88" r="5" fill="#5cc9b5"/><circle cx="0" cy="-88" r="6" fill="#fff2bd"/><line x1="-42" y1="-78" x2="-56" y2="-86" stroke="#f0c351" stroke-width="2.6"/><line x1="42" y1="-78" x2="56" y2="-86" stroke="#f0c351" stroke-width="2.6"/><circle cx="-58" cy="-87" r="4" fill="#e65360"/><circle cx="58" cy="-87" r="4" fill="#e65360"/></g>`;
    case 'tudor-crown':
      return `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M -32 -76 L -38 -102 L -16 -90 L 0 -110 L 16 -90 L 38 -102 L 32 -76 Z" fill="#f2c95c"/><circle cx="0" cy="-111" r="4.5" fill="#fff9e2"/><circle cx="-38" cy="-103" r="3.8" fill="#fff9e2"/><circle cx="38" cy="-103" r="3.8" fill="#fff9e2"/><circle cx="0" cy="-86" r="4.5" fill="#c9364a"/><circle cx="-18" cy="-84" r="3.2" fill="#3e82b5"/><circle cx="18" cy="-84" r="3.2" fill="#3e82b5"/></g>`;
    case 'laurel': {
      const leaves = [-42, -30, -16, 16, 30, 42]
        .map(
          (x, idx) =>
            `<ellipse cx="${x}" cy="${-66 - (idx === 2 || idx === 3 ? 10 : idx === 1 || idx === 4 ? 6 : 0)}" rx="10" ry="5" transform="rotate(${x < 0 ? -28 : 28} ${x} -66)"/>`,
        )
        .join('');
      return `<g fill="#f2ca5c" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round">${leaves}<circle cx="0" cy="-78" r="5" fill="#fff2ba"/></g>`;
    }
    case 'han-guan':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><path d="M -28 -76 L -22 -106 Q 0 -114 22 -106 L 28 -76 Z" fill="#2f2a2b"/><rect x="-32" y="-82" width="64" height="9" rx="4" fill="#d9ae4c"/><line x1="-38" y1="-94" x2="38" y2="-94" stroke="#f2cf78" stroke-width="2.6"/><circle cx="-39" cy="-94" r="3.5" fill="#f2cf78"/><circle cx="39" cy="-94" r="3.5" fill="#f2cf78"/></g>`;
    case 'tang-futou':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><path d="M -38 -68 C -38 -98, -18 -106, 0 -106 C 18 -106, 38 -98, 38 -68 Z" fill="#2d2930"/><path d="M -36 -76 Q -54 -72 -58 -52" fill="none" stroke="#2d2930" stroke-width="6" stroke-linecap="round"/><path d="M 36 -76 Q 54 -72 58 -52" fill="none" stroke="#2d2930" stroke-width="6" stroke-linecap="round"/><rect x="-12" y="-84" width="24" height="8" rx="3" fill="${secondary}"/></g>`;
    case 'song-futou':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><rect x="-86" y="-86" width="172" height="9" rx="4.5" fill="#2b262b"/><path d="M -34 -68 C -34 -96, -16 -104, 0 -104 C 16 -104, 34 -96, 34 -68 Z" fill="#2f2a30"/><rect x="-36" y="-76" width="72" height="8" rx="4" fill="#d6b25e"/></g>`;
    case 'ming-guan':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><path d="M -34 -72 L -28 -104 L 28 -104 L 34 -72 Z" fill="#323540"/><rect x="-38" y="-77" width="76" height="8" rx="4" fill="#4f5666"/><circle cx="0" cy="-89" r="5" fill="#e8c366"/></g>`;
    case 'straw-hat':
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M -78 -62 Q 0 -122 78 -62 Q 0 -50 -78 -62 Z" fill="#e6c47a"/><path d="M -52 -68 Q 0 -106 52 -68" fill="none" stroke="#b88c3e" stroke-width="1.8" stroke-dasharray="5 4"/><path d="M -26 -86 Q 0 -98 26 -86" fill="none" stroke="#b88c3e" stroke-width="1.8"/><circle cx="0" cy="-102" r="5" fill="#c99b46"/></g>`;
    case 'lincoln-hat':
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="-30" y="-128" width="60" height="58" rx="6" fill="#2b2d36"/><rect x="-30" y="-82" width="60" height="10" fill="#5a4b40"/><ellipse cx="0" cy="-70" rx="48" ry="8" fill="#2b2d36"/></g>`;
    case 'beret':
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M -46 -68 C -60 -94, -18 -110, 22 -102 C 56 -96, 56 -72, 36 -66 Z" fill="${primary}"/><path d="M -2 -104 L 4 -114" stroke-width="3.2" stroke-linecap="round"/></g>`;
    case 'turban':
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><ellipse cx="0" cy="-78" rx="52" ry="26" fill="#f7f0df"/><path d="M -46 -76 Q 0 -98 46 -76" fill="none" stroke="#c9b48a" stroke-width="2"/><path d="M -42 -68 Q 0 -86 42 -68" fill="none" stroke="#c9b48a" stroke-width="2"/><circle cx="0" cy="-84" r="7" fill="#d99f2b"/><circle cx="0" cy="-84" r="3.5" fill="#3ab59d" stroke="none"/></g>`;
    case 'persian-crown':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><path d="M -36 -74 L -36 -104 L -22 -94 L -12 -108 L 0 -94 L 12 -108 L 22 -94 L 36 -104 L 36 -74 Z" fill="#edb945"/><rect x="-38" y="-80" width="76" height="9" rx="3" fill="${primary}"/><circle cx="0" cy="-88" r="4.5" fill="#46c2b0"/></g>`;
    case 'navy-cap':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><path d="M -44 -76 L -50 -98 Q 0 -110 50 -98 L 44 -76 Z" fill="#f7f8fa"/><rect x="-42" y="-79" width="84" height="10" rx="3" fill="#213a5e"/><path d="M -40 -69 Q 0 -60 40 -69 Z" fill="#182b47"/><circle cx="0" cy="-88" r="6" fill="#f0c756"/></g>`;
    case 'tricorn':
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M -58 -68 L -38 -102 L 0 -88 L 38 -102 L 58 -68 Q 0 -58 -58 -68 Z" fill="#2a3a59"/><path d="M -52 -72 L -36 -96 L 0 -84 L 36 -96 L 52 -72" fill="none" stroke="#f0cd72" stroke-width="2.5"/></g>`;
    case 'bonnet':
      return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"><path d="M -52 -40 C -58 -86, -28 -106, 0 -106 C 28 -106, 58 -86, 52 -40 C 44 -64, 24 -76, 0 -76 C -24 -76, -44 -64, -52 -40 Z" fill="#ebd9b4"/><path d="M -38 -76 Q 0 -86 38 -76" fill="none" stroke="${primary}" stroke-width="6" stroke-linecap="round"/></g>`;
    case 'war-helm':
      return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M -48 -58 C -48 -94, -24 -106, 0 -106 C 24 -106, 48 -94, 48 -58 Z" fill="#8b96a6"/><rect x="-50" y="-66" width="100" height="10" rx="4" fill="#d9ae4c"/><path d="M 0 -106 L 0 -122" stroke="#c93a3a" stroke-width="4" stroke-linecap="round"/><path d="M -8 -116 Q 0 -128 12 -114" fill="#d94444"/></g>`;
  }
}

function buildOutfitSvg(outfit: ChibiOutfit, primary: string, secondary: string): string {
  let body: string;
  if (outfit === 'victorian-dress') {
    body = `<path d="M -24 40 C -44 74, -50 108, -42 122 L 42 122 C 50 108, 44 74, 24 40 Z" fill="${primary}"/><path d="M -16 58 L -22 122 L 22 122 L 16 58 Z" fill="${secondary}"/><path d="M -22 40 Q -12 52 0 46 Q 12 52 22 40 Q 0 36 -22 40 Z" fill="#fffaf0"/><circle cx="0" cy="52" r="4.5" fill="#f0c256"/>`;
  } else if (outfit === 'hanfu-scholar' || outfit === 'imperial-robe' || outfit === 'tang-robe' || outfit === 'kimono') {
    body = `<path d="M -24 42 C -46 56, -48 86, -34 94 L -22 86 Z" fill="${primary}"/><path d="M 24 42 C 46 56, 48 86, 34 94 L 22 86 Z" fill="${primary}"/><path d="M -26 40 C -36 74, -38 106, -32 122 L 32 122 C 38 106, 36 74, 26 40 Z" fill="${primary}"/><path d="M -16 38 L 12 72 L 18 68 L -8 38 Z" fill="${secondary}"/><path d="M 16 38 L -4 62 L 2 66 L 20 38 Z" fill="${secondary}"/><rect x="-31" y="76" width="62" height="11" rx="4" fill="${secondary}"/><circle cx="0" cy="82" r="4.5" fill="${outfit === 'imperial-robe' ? '#f5cd5c' : '#63b89c'}"/>${outfit === 'imperial-robe' ? '<circle cx="0" cy="102" r="9" fill="#f5cd5c" opacity="0.85" stroke-width="1.8"/>' : ''}`;
  } else if (outfit === 'roman-toga') {
    body = `<path d="M -26 40 C -34 74, -34 106, -28 122 L 28 122 C 34 106, 34 74, 26 40 Z" fill="${primary}"/><path d="M -26 42 L 30 88 L 24 108 L -30 60 Z" fill="${secondary}"/><circle cx="-18" cy="48" r="5" fill="#f0c654"/>`;
  } else if (outfit === 'monk-robe') {
    body = `<path d="M -26 40 C -35 74, -36 106, -30 122 L 30 122 C 36 106, 35 74, 26 40 Z" fill="${primary}"/><path d="M -26 44 L 30 78 L 28 118 L -28 96 Z" fill="${secondary}"/><circle cx="-16" cy="54" r="4.5" fill="#e6b84c"/>`;
  } else if (outfit === 'armor-cloak') {
    body = `<path d="M -28 42 C -46 70, -48 106, -38 120 L 38 120 C 48 106, 46 70, 28 42 Z" fill="${secondary}"/><path d="M -24 42 L -26 116 L 26 116 L 24 42 Z" fill="${primary}"/><path d="M -22 58 L 22 58" stroke="#f2cf72" stroke-width="2.8"/><rect x="-24" y="76" width="48" height="9" rx="3" fill="#e8bf58"/><circle cx="-18" cy="46" r="5" fill="#f2cf72"/><circle cx="18" cy="46" r="5" fill="#f2cf72"/>`;
  } else if (outfit === 'arab-robe' || outfit === 'indian-robe') {
    body = `<path d="M -26 40 C -38 74, -38 106, -32 122 L 32 122 C 38 106, 38 74, 26 40 Z" fill="${primary}"/><path d="M -24 42 L 0 88 L 24 42" fill="none" stroke="${secondary}" stroke-width="6"/><rect x="-30" y="78" width="60" height="10" rx="4" fill="${secondary}"/><circle cx="0" cy="83" r="4.5" fill="#f5d272"/>`;
  } else {
    const neck =
      outfit === 'baroque-coat'
        ? `<path d="M -9 44 Q 0 58 9 44 Q 6 66 0 68 Q -6 66 -9 44 Z" fill="${secondary}"/>`
        : outfit === 'navy-uniform'
          ? `<path d="M -3 44 L 3 44 L 5 68 L 0 73 L -5 68 Z" fill="#182b47"/><circle cx="-12" cy="78" r="2.6" fill="#f2cf68" stroke="none"/><circle cx="12" cy="78" r="2.6" fill="#f2cf68" stroke="none"/><circle cx="-12" cy="92" r="2.6" fill="#f2cf68" stroke="none"/><circle cx="12" cy="92" r="2.6" fill="#f2cf68" stroke="none"/>`
          : `<path d="M -9 43 L 0 49 L 9 43 L 9 53 L 0 49 L -9 53 Z" fill="${secondary}"/><circle cx="0" cy="78" r="2.5" fill="${secondary}" stroke="none"/><circle cx="0" cy="92" r="2.5" fill="${secondary}" stroke="none"/>`;
    body = `<path d="M -26 40 C -36 74, -34 106, -28 120 L 28 120 C 34 106, 36 74, 26 40 Z" fill="${primary}"/><path d="M -12 39 L 0 74 L 12 39 Z" fill="#fffaf0"/>${neck}`;
  }

  return `<g stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="-16" cy="126" rx="12" ry="7.5" fill="#473228"/>
    <ellipse cx="16" cy="126" rx="12" ry="7.5" fill="#473228"/>
    <ellipse cx="-18" cy="124" rx="4" ry="2" fill="#7d6152" stroke="none"/>
    <ellipse cx="14" cy="124" rx="4" ry="2" fill="#7d6152" stroke="none"/>
    ${body}
    <ellipse cx="-34" cy="70" rx="11" ry="18" transform="rotate(18 -34 70)" fill="${primary}"/>
    <ellipse cx="34" cy="68" rx="11" ry="18" transform="rotate(-24 34 68)" fill="${primary}"/>
  </g>`;
}

const PROP_SVG_MAP: Record<ChibiProp, string> = {
  'tesla-coil': `<rect x="-12" y="12" width="24" height="16" rx="3" fill="#4f4375"/><rect x="-6" y="-12" width="12" height="24" rx="2" fill="#d99a4e"/><ellipse cx="0" cy="-16" rx="15" ry="6.5" fill="#cfd9eb"/><path d="M -18 -26 L -8 -20 L -14 -14" fill="none" stroke="#6ee7ff" stroke-width="2.6"/><path d="M 18 -28 L 10 -20 L 17 -14" fill="none" stroke="#6ee7ff" stroke-width="2.6"/><path d="M 0 -34 L -4 -25 L 4 -24 L -1 -16" fill="none" stroke="#b8f5ff" stroke-width="2.4"/>`,
  'schrodinger-cat': `<rect x="-20" y="2" width="40" height="26" rx="4" fill="#d9ae78"/><path d="M -20 2 L -26 -6 L 4 -6 L 0 2 Z" fill="#e8c390"/><polygon points="-12,-14 -8,-28 0,-18" fill="#fff7eb"/><polygon points="12,-14 8,-28 0,-18" fill="#fff7eb"/><ellipse cx="0" cy="-8" rx="15" ry="12" fill="#fff7eb"/><circle cx="-5" cy="-9" r="2" fill="${INK}" stroke="none"/><circle cx="5" cy="-9" r="2" fill="${INK}" stroke="none"/><path d="M -3 -5 Q 0 -2 3 -5" fill="none" stroke-width="1.6"/><circle cx="-9" cy="-6" r="2.4" fill="#f5a29c" stroke="none" opacity="0.7"/><circle cx="9" cy="-6" r="2.4" fill="#f5a29c" stroke="none" opacity="0.7"/>`,
  'bongo-drum': `<path d="M -16 -6 L -12 22 L 2 22 L 4 -6 Z" fill="#c97a46"/><path d="M 4 -2 L 6 22 L 18 22 L 20 -2 Z" fill="#b36536"/><ellipse cx="-6" cy="-6" rx="10" ry="4.5" fill="#fff3d6"/><ellipse cx="12" cy="-2" rx="8.5" ry="4" fill="#fff3d6"/>`,
  'wine-gourd': `<circle cx="0" cy="12" r="14" fill="#e0a846"/><circle cx="0" cy="-7" r="9" fill="#eab85c"/><rect x="-3.5" y="-19" width="7" height="6" rx="2" fill="#a84836"/><path d="M -9 0 Q 0 4 9 0" fill="none" stroke="#c73c32" stroke-width="3.2"/><path d="M 12 -32 A 10 10 0 1 0 22 -18 A 7.5 7.5 0 1 1 12 -32 Z" fill="#ffe894" stroke-width="1.6"/>`,
  'brush-scroll': `<rect x="-18" y="-2" width="32" height="24" rx="3" fill="#fbf3df"/><rect x="-22" y="-4" width="6" height="28" rx="3" fill="#9c6838"/><rect x="12" y="-4" width="6" height="28" rx="3" fill="#9c6838"/><path d="M -10 5 L 4 5 M -10 11 L 6 11 M -10 17 L 0 17" stroke="#5c4b3c" stroke-width="1.6"/><line x1="-6" y1="16" x2="14" y2="-24" stroke="#85522e" stroke-width="4"/><path d="M 14 -24 L 20 -32 L 18 -20 Z" fill="#2b2523"/>`,
  'pi-wheel': `<circle cx="0" cy="2" r="20" fill="#f5e7c4"/><circle cx="0" cy="2" r="14" fill="none" stroke="#8763a6" stroke-width="1.8" stroke-dasharray="3 3"/><text x="0" y="9" text-anchor="middle" font-size="20" font-weight="800" fill="#52357a" stroke="none" font-family="Georgia, serif">π</text>`,
  seismoscope: `<ellipse cx="0" cy="18" rx="18" ry="6" fill="#708275"/><path d="M -16 14 C -18 -8, -10 -18, 0 -18 C 10 -18, 18 -8, 16 14 Z" fill="#8fa895"/><ellipse cx="0" cy="-18" rx="10" ry="4" fill="#d9b45a"/><circle cx="-17" cy="2" r="3.5" fill="#e6c05c"/><circle cx="17" cy="2" r="3.5" fill="#e6c05c"/><circle cx="0" cy="2" r="4" fill="#e6c05c"/>`,
  'compass-map': `<circle cx="0" cy="4" r="19" fill="#f2d072"/><circle cx="0" cy="4" r="14" fill="#fffaf0"/><polygon points="0,-7 4,4 0,15 -4,4" fill="#d44a3a" stroke-width="1.4"/><polygon points="0,15 4,4 -4,4" fill="#3a6b96" stroke-width="1.4"/>`,
  'travel-staff': `<line x1="2" y1="-34" x2="-4" y2="48" stroke="#8f6b3e" stroke-width="5.5"/><path d="M 2 -28 Q 16 -24 14 -14 Q 6 -10 1 -16 Z" fill="#d9704a"/><circle cx="10" cy="-19" r="3" fill="#ffe5a0" stroke="none"/>`,
  'gear-card': `<circle cx="4" cy="6" r="16" fill="#e6be60"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((d) => `<rect x="1" y="-15" width="6" height="6" rx="1.5" fill="#e6be60" transform="rotate(${d} 4 6)"/>`).join('')}<circle cx="4" cy="6" r="6" fill="#fff7e2"/><rect x="-18" y="-18" width="22" height="16" rx="2" fill="#fbf4e2"/><circle cx="-12" cy="-12" r="1.6" fill="${INK}" stroke="none"/><circle cx="-6" cy="-12" r="1.6" fill="${INK}" stroke="none"/><circle cx="-9" cy="-7" r="1.6" fill="${INK}" stroke="none"/>`,
  'moth-terminal': `<rect x="-18" y="-8" width="36" height="28" rx="5" fill="#d8e0e8"/><rect x="-13" y="-3" width="26" height="17" rx="2.5" fill="#214d44"/><path d="M -8 5 L -4 9 L -8 12 M 0 12 L 8 12" stroke="#78f2c8" stroke-width="1.8" fill="none"/><ellipse cx="8" cy="-15" rx="7" ry="4.5" transform="rotate(-24 8 -15)" fill="#ffe09e"/><ellipse cx="18" cy="-15" rx="7" ry="4.5" transform="rotate(24 18 -15)" fill="#ffe09e"/><ellipse cx="13" cy="-13" rx="2.5" ry="5" fill="#825b3c"/>`,
  rocket: `<g transform="rotate(18)"><path d="M 0 -28 C 12 -14, 12 8, 9 18 L -9 18 C -12 8, -12 -14, 0 -28 Z" fill="#f5f7fa"/><path d="M -7 -16 Q 0 -26 7 -16 Z" fill="#d9443e"/><polygon points="-9,6 -18,20 -8,18" fill="#d9443e"/><polygon points="9,6 18,20 8,18" fill="#d9443e"/><circle cx="0" cy="-2" r="5.5" fill="#63b8e8"/><path d="M -5 19 Q 0 32 5 19 Z" fill="#ffae42"/></g>`,
  'palette-brush': `<path d="M -18 4 C -22 -14, 14 -20, 20 -2 C 24 14, 6 24, -8 18 C -12 16, -6 10, -10 8 C -14 6, -16 10, -18 4 Z" fill="#e8c38c"/><circle cx="-6" cy="-6" r="3.6" fill="#e05858" stroke="none"/><circle cx="5" cy="-8" r="3.6" fill="#f2c444" stroke="none"/><circle cx="11" cy="1" r="3.6" fill="#4a8cd4" stroke="none"/><circle cx="4" cy="10" r="3.6" fill="#52b578" stroke="none"/><line x1="-14" y1="22" x2="18" y2="-22" stroke="#8c5832" stroke-width="3.5"/>`,
  violin: `<g transform="rotate(18)"><path d="M -9 -8 C -14 -2, -6 4, -12 12 C -16 20, -6 26, 0 26 C 6 26, 16 20, 12 12 C 6 4, 14 -2, 9 -8 C 6 -14, -6 -14, -9 -8 Z" fill="#c4713a"/><rect x="-2.5" y="-28" width="5" height="20" fill="#4f3224"/><line x1="0" y1="-26" x2="0" y2="20" stroke="#ffe5a3" stroke-width="1.2"/></g>`,
  'fossil-hammer': `<circle cx="-2" cy="8" r="16" fill="#e8d6b0"/><path d="M -2 8 m 0 -10 a 10 10 0 1 1 -8 15 a 7 7 0 1 1 10 -8 a 4 4 0 1 1 -4 4" fill="none" stroke="#8c6b42" stroke-width="2.2"/><line x1="12" y1="22" x2="18" y2="-16" stroke="#855a36" stroke-width="4"/><rect x="8" y="-22" width="18" height="8" rx="2" fill="#7c8a96"/>`,
  'lightning-kite': `<polygon points="4,-28 20,-8 4,14 -12,-8" fill="#e65a4c"/><line x1="4" y1="-28" x2="4" y2="14" stroke="#fff3d1" stroke-width="1.6"/><line x1="-12" y1="-8" x2="20" y2="-8" stroke="#fff3d1" stroke-width="1.6"/><path d="M 4 14 Q -4 24 4 30" fill="none" stroke="#f5d272" stroke-width="2"/><path d="M -18 -24 L -10 -14 L -16 -12 L -8 -2" fill="none" stroke="#ffe05c" stroke-width="2.8"/>`,
  'battery-bolt': `<rect x="-13" y="-12" width="26" height="34" rx="4" fill="#d99a4a"/><rect x="-13" y="-2" width="26" height="7" fill="#7b96a8"/><rect x="-13" y="10" width="26" height="7" fill="#7b96a8"/><path d="M 2 -24 L -7 -9 L 1 -9 L -4 6 L 9 -12 L 1 -12 Z" fill="#ffe15c" stroke-width="1.7"/>`,
  thermometer: `<rect x="-6" y="-24" width="12" height="34" rx="6" fill="#f7fbff"/><circle cx="0" cy="14" r="10" fill="#e04e46"/><rect x="-2.5" y="-12" width="5" height="24" rx="2.5" fill="#e04e46" stroke="none"/>`,
  flask: `<path d="M -6 -22 L -6 -6 L -18 18 C -20 22, -16 26, -10 26 L 10 26 C 16 26, 20 22, 18 18 L 6 -6 L 6 -22 Z" fill="#eaf8ff"/><path d="M -14 10 L -17 18 C -18 21, -15 24, -10 24 L 10 24 C 15 24, 18 21, 17 18 L 14 10 Z" fill="#63d4b8" stroke="none"/><circle cx="-3" cy="-28" r="3.5" fill="#8ce8d8"/><circle cx="6" cy="-34" r="2.6" fill="#ffd978"/>`,
  'atom-orbit': `<ellipse cx="0" cy="0" rx="22" ry="9" transform="rotate(-32)" fill="none" stroke="#5cc4e8" stroke-width="2.4"/><ellipse cx="0" cy="0" rx="22" ry="9" transform="rotate(32)" fill="none" stroke="#9e84f0" stroke-width="2.4"/><ellipse cx="0" cy="0" rx="22" ry="9" transform="rotate(90)" fill="none" stroke="#f0c45c" stroke-width="2.4"/><circle cx="0" cy="0" r="6" fill="#ffdf78"/>`,
  telescope: `<g transform="rotate(-28)"><rect x="-22" y="-6" width="38" height="12" rx="4" fill="#d9a848"/><rect x="12" y="-8" width="12" height="16" rx="3" fill="#63a8d8"/><line x1="-8" y1="6" x2="-16" y2="24" stroke="#6e4e34" stroke-width="3"/><line x1="2" y1="6" x2="10" y2="24" stroke="#6e4e34" stroke-width="3"/></g>`,
  pendulum: `<line x1="-14" y1="-26" x2="14" y2="-26" stroke-width="3"/><line x1="0" y1="-26" x2="8" y2="12" stroke="#d4a644" stroke-width="2"/><circle cx="10" cy="18" r="10" fill="#f0c458"/><path d="M -12 22 Q 4 30 22 20" fill="none" stroke="#8a7254" stroke-dasharray="3 3" stroke-width="1.6"/>`,
  'bamboo-slip': `${[-14, -7, 0, 7, 14].map((x) => `<rect x="${x - 3}" y="-14" width="6" height="38" rx="1.5" fill="#e8cfa0"/>`).join('')}<line x1="-17" y1="-4" x2="17" y2="-4" stroke="#9e5a34" stroke-width="2"/><line x1="-17" y1="14" x2="17" y2="14" stroke="#9e5a34" stroke-width="2"/>`,
  'movable-type': `<rect x="-18" y="-12" width="36" height="34" rx="4" fill="#8f6342"/>${[-9, 3].flatMap((x) => [-6, 6].map((y) => `<rect x="${x}" y="${y}" width="9" height="9" rx="1.5" fill="#f2e2c4" stroke-width="1.6"/>`)).join('')}`,
  'quill-book': `<rect x="-16" y="-4" width="30" height="28" rx="4" fill="#7d4a58"/><rect x="-11" y="0" width="20" height="20" rx="2" fill="#fbf3df" stroke-width="1.5"/><path d="M 4 8 C 12 -10, 22 -24, 24 -32 C 12 -26, 4 -12, 0 8 Z" fill="#fffaf0"/>`,
  'math-cube': `<polygon points="0,-20 18,-10 0,0 -18,-10" fill="#b8d9fa"/><polygon points="-18,-10 0,0 0,20 -18,10" fill="#85b5e8"/><polygon points="18,-10 0,0 0,20 18,10" fill="#5e92cf"/>`,
  'sword-scepter': `<g transform="rotate(22)"><rect x="-3" y="-26" width="6" height="36" rx="3" fill="#dce6f2"/><rect x="-12" y="8" width="24" height="6" rx="3" fill="#eab846"/><rect x="-3" y="14" width="6" height="12" rx="2" fill="#8c3c36"/><circle cx="0" cy="27" r="4.5" fill="#eab846"/></g>`,
  'royal-orb': `<circle cx="0" cy="8" r="15" fill="#f2c44e"/><line x1="-15" y1="8" x2="15" y2="8" stroke="#c93e46" stroke-width="3.2"/><line x1="0" y1="-18" x2="0" y2="-6" stroke="#f2c44e" stroke-width="3.5"/><line x1="-7" y1="-13" x2="7" y2="-13" stroke="#f2c44e" stroke-width="3.5"/>`,
  'dharma-wheel': `<circle cx="0" cy="4" r="18" fill="none" stroke="#e6b038" stroke-width="4"/>${[0, 45, 90, 135].map((d) => `<line x1="0" y1="-14" x2="0" y2="22" stroke="#e6b038" stroke-width="2.2" transform="rotate(${d} 0 4)"/>`).join('')}<circle cx="0" cy="4" r="5" fill="#fff0b8"/>`,
  'lotus-bead': `<path d="M 0 -10 Q 10 4 0 18 Q -10 4 0 -10 Z" fill="#f7b2c4"/><path d="M -2 18 Q -18 8 -14 -4 Q -4 4 -2 18 Z" fill="#f29cb2"/><path d="M 2 18 Q 18 8 14 -4 Q 4 4 2 18 Z" fill="#f29cb2"/><circle cx="0" cy="10" r="4" fill="#ffe58c" stroke="none"/>`,
  'sculpt-bust': `<rect x="-12" y="14" width="24" height="12" rx="2" fill="#9c9488"/><path d="M -10 14 C -12 4, -8 -2, 0 -2 C 8 -2, 12 4, 10 14 Z" fill="#c7bfb2"/><circle cx="0" cy="-10" r="9" fill="#d9d2c5"/>`,
  'water-wheel': `<circle cx="0" cy="4" r="17" fill="none" stroke="#9e6d42" stroke-width="4"/>${[0, 60, 120].map((d) => `<line x1="0" y1="-16" x2="0" y2="24" stroke="#9e6d42" stroke-width="2.4" transform="rotate(${d} 0 4)"/>`).join('')}<circle cx="0" cy="4" r="5" fill="#7ac4e8"/>`,
  stethoscope: `<path d="M -12 -16 C -12 4, 12 4, 12 -16" fill="none" stroke="#425866" stroke-width="3.2"/><path d="M 0 0 C 0 18, 12 20, 12 12" fill="none" stroke="#425866" stroke-width="3.2"/><circle cx="12" cy="10" r="6" fill="#d9e8f2"/>`,
  'speech-scroll': `<rect x="-15" y="-12" width="30" height="34" rx="4" fill="#fbf3dc"/><path d="M -9 -3 L 9 -3 M -9 4 L 9 4 M -9 11 L 4 11" stroke="#6b5844" stroke-width="2"/><circle cx="8" cy="14" r="4.5" fill="#c9443e"/>`,
};

function buildPropSvg(prop: ChibiProp, skinBase: string): string {
  return `<g>
    <circle cx="-39" cy="86" r="8.5" fill="${skinBase}" stroke="${INK}" stroke-width="2.3"/>
    <circle cx="42" cy="80" r="8.5" fill="${skinBase}" stroke="${INK}" stroke-width="2.3"/>
    <g transform="translate(56, 62)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${PROP_SVG_MAP[prop]}</g>
  </g>`;
}

function buildChibiSvg(character: CharacterCardDefinition, variant: 'card' | 'avatar'): string {
  const profile: ChibiProfile = getChibiProfile(character);
  const skin = CHIBI_SKIN_PALETTES[profile.skin];
  const isSr = character.rarity === 'SR';
  const isR = character.rarity === 'R';

  const bgTop = isSr ? '#f3ecff' : isR ? '#edf8ff' : '#fdf7ec';
  const bgMid = isSr ? '#dcd0fa' : isR ? '#cce9fa' : '#f3e5cc';
  const bgLow = isSr ? '#4c3875' : isR ? '#285a78' : '#e2d2b5';
  const haloFill = isSr ? '#fff8ff' : isR ? '#ffffff' : '#fffbf2';
  const accentPill = isSr ? '#8867c9' : isR ? '#3e84ad' : '#9c7852';

  const cushion =
    variant === 'card'
      ? `<g><ellipse cx="0" cy="126" rx="68" ry="15" fill="${isSr ? '#efe6ff' : isR ? '#f0f9ff' : '#f7efe0'}" stroke="${isSr ? '#b49ce6' : isR ? '#8ac0df' : '#cbb896'}" stroke-width="2"/><ellipse cx="0" cy="124" rx="54" ry="9" fill="#ffffff" opacity="0.55"/></g>`
      : '';

  const figure = `<g transform="translate(172, 196)">
    <ellipse cx="0" cy="130" rx="58" ry="12" fill="${isSr ? '#38245c' : isR ? '#1c425c' : '#856c4c'}" opacity="0.22"/>
    ${cushion}
    <g${variant === 'card' ? ' filter="url(#sticker)"' : ''}>
      ${buildBackHairSvg(profile.hairStyle, profile.hairColor)}
      ${buildOutfitSvg(profile.outfit, profile.outfitPrimary, profile.outfitSecondary)}
      <circle cx="-53" cy="-8" r="10.5" fill="${skin.base}" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="53" cy="-8" r="10.5" fill="${skin.base}" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="-52" cy="-7" r="4.5" fill="${skin.ear}"/>
      <circle cx="52" cy="-7" r="4.5" fill="${skin.ear}"/>
      <path d="M -52 -24 C -54 -68, -32 -86, 0 -86 C 32 -86, 54 -68, 52 -24 C 52 15, 34 38, 0 39 C -34 38, -52 15, -52 -24 Z" fill="url(#skin)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <ellipse cx="-32" cy="5" rx="11.5" ry="6.5" fill="url(#blush)"/>
      <ellipse cx="32" cy="5" rx="11.5" ry="6.5" fill="url(#blush)"/>
      <circle cx="-36" cy="3" r="1.8" fill="#ffffff" opacity="0.72"/>
      <circle cx="28" cy="3" r="1.8" fill="#ffffff" opacity="0.72"/>
      ${buildEyesSvg(profile.eyes, profile.isFemale)}
      ${buildGlassesSvg(profile.glasses)}
      <circle cx="0" cy="2" r="1.6" fill="${skin.shade}"/>
      ${buildMouthSvg(profile.mouth)}
      ${buildBeardSvg(profile.beard, profile.hairColor)}
      ${buildFrontBangsSvg(profile.hairStyle, profile.hairColor)}
      ${buildHatSvg(profile.hat, profile.outfitPrimary, profile.outfitSecondary)}
      ${buildPropSvg(profile.prop, skin.base)}
    </g>
  </g>`;

  const skinBlushDefs = `<radialGradient id="skin" cx="45%" cy="35%" r="65%">
    <stop offset="0%" stop-color="${skin.base}"/>
    <stop offset="76%" stop-color="${skin.base}"/>
    <stop offset="100%" stop-color="${skin.shade}"/>
  </radialGradient>
  <radialGradient id="blush" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="${skin.blush}" stop-opacity="${variant === 'avatar' ? '0.68' : '0.72'}"/>
    <stop offset="100%" stop-color="${skin.blush}" stop-opacity="0"/>
  </radialGradient>`;

  if (variant === 'avatar') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="84 74 176 176" width="176" height="176">
      <defs>${skinBlushDefs}</defs>
      <rect x="84" y="74" width="176" height="176" fill="${bgMid}"/>
      <circle cx="172" cy="176" r="78" fill="${haloFill}" opacity="0.65"/>
      ${figure}
    </svg>`;
  }

  const skyMotif = isSr
    ? `<g fill="#ffffff" opacity="0.78"><path d="M 60 118 L 63 125 L 70 128 L 63 131 L 60 138 L 57 131 L 50 128 L 57 125 Z"/><path d="M 288 122 L 290 128 L 296 130 L 290 132 L 288 138 L 286 132 L 280 130 L 286 128 Z"/><circle cx="48" cy="240" r="3.5" opacity="0.65"/><circle cx="298" cy="222" r="4" opacity="0.65"/><circle cx="80" cy="296" r="3" opacity="0.55"/></g>`
    : isR
      ? `<g fill="#ffffff" opacity="0.72"><ellipse cx="64" cy="142" rx="34" ry="14"/><circle cx="52" cy="134" r="14"/><circle cx="72" cy="136" r="12"/><ellipse cx="282" cy="162" rx="30" ry="12"/><circle cx="272" cy="155" r="12"/><circle cx="290" cy="156" r="10"/></g>`
      : `<g fill="none" stroke="#c4ad88" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.65"><circle cx="172" cy="196" r="118"/><circle cx="172" cy="196" r="126" stroke-opacity="0.4"/></g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 344 506" width="344" height="506">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${bgTop}"/>
        <stop offset="56%" stop-color="${bgMid}"/>
        <stop offset="86%" stop-color="${bgLow}"/>
        <stop offset="100%" stop-color="${isSr ? '#281d42' : isR ? '#17364c' : '#d7c6a8'}"/>
      </linearGradient>
      ${skinBlushDefs}
      <filter id="sticker" x="-14%" y="-14%" width="128%" height="128%">
        <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="3.2"/>
        <feFlood flood-color="#ffffff" flood-opacity="0.92" result="WHITE"/>
        <feComposite in="WHITE" in2="DILATED" operator="in" result="OUTLINE"/>
        <feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="${isSr ? '#3a2266' : isR ? '#1d4969' : '#6e5536'}" flood-opacity="0.22"/>
        <feMerge><feMergeNode in="OUTLINE"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect width="344" height="506" fill="url(#bg)"/>
    <path d="M 28 360 L 28 192 A 144 144 0 0 1 316 192 L 316 360 Z" fill="${haloFill}" opacity="${isSr ? '0.42' : isR ? '0.52' : '0.62'}"/>
    <circle cx="172" cy="196" r="108" fill="#ffffff" opacity="${isSr ? '0.32' : '0.45'}"/>
    ${skyMotif}
    <g font-family="Noto Serif SC, Georgia, serif" font-weight="700" text-anchor="middle">
      <g transform="translate(56, 174) rotate(-12)">
        <circle cx="0" cy="0" r="17" fill="#ffffff" fill-opacity="0.82" stroke="${accentPill}" stroke-width="1.6"/>
        <text x="0" y="5" font-size="13" fill="${accentPill}">${escapeXml(profile.doodles[0])}</text>
      </g>
      <g transform="translate(288, 178) rotate(11)">
        <circle cx="0" cy="0" r="16" fill="#ffffff" fill-opacity="0.82" stroke="${accentPill}" stroke-width="1.6"/>
        <text x="0" y="5" font-size="13" fill="${accentPill}">${escapeXml(profile.doodles[1])}</text>
      </g>
      <g transform="translate(66, 286) rotate(-8)">
        <circle cx="0" cy="0" r="13.5" fill="#ffffff" fill-opacity="0.78" stroke="${accentPill}" stroke-width="1.4"/>
        <text x="0" y="4.5" font-size="11.5" fill="${accentPill}">${escapeXml(profile.doodles[2])}</text>
      </g>
    </g>
    ${figure}
  </svg>`;
}

/**
 * Illustrated Studio Chibi Renderer for ALL 145 SR / R / N Collectible Cards!
 * Renders each character's self-contained storybook SVG once into an isolated cached image texture,
 * cutting 145-card gallery DOM overhead by >99% while preserving 100% vector quality and die-cut aura.
 */
export const ChibiPortraitArt: React.FC<ChibiPortraitArtProps> = React.memo(({
  character,
  variant = 'card',
  lazy,
  className = 'absolute inset-0 w-full h-full pointer-events-none',
}) => {
  const src = getCachedSvgImageUrl(
    `chibi:${character.id}:${variant}`,
    () => buildChibiSvg(character, variant),
  );
  const shouldLazy = lazy ?? variant === 'avatar';

  return (
    <img
      src={src}
      alt={variant === 'avatar' ? '' : `${character.name} Q版小人插画`}
      aria-hidden={variant === 'avatar' ? true : undefined}
      draggable={false}
      loading={shouldLazy ? 'lazy' : undefined}
      decoding={shouldLazy ? 'async' : undefined}
      className={`${className} select-none`}
    />
  );
});
