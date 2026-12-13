import React, { useMemo } from 'react';
import { ChibiPortraitArt } from '../cards/chibi/ChibiPortraitArt';
import { GildedFoilStampOverlay } from '../cards/GildedFoilStampOverlay';
import type { CharacterCardCraftSpec } from '../cards/cardCraftRegistry';
import type {
  CharacterCardDefinition,
  CharacterRarity,
} from '../data/charactersSchema';
import type { LowTierFlipOverlayKind } from '../reveal/lowTierFlipMeta';

export const RARITY_CARD_LABEL: Record<
  CharacterRarity,
  {
    badgeTitle: string;
    stars: number;
    foilPower: number;
    footerTag: string;
    chassisBg?: string;
    shadowGlow: string;
    thicknessPx: number;
    edgePalette: { base: string; highlight: string; shadow: string };
  }
> = {
  UR: {
    badgeTitle: '群星典藏',
    stars: 5,
    foilPower: 1.0,
    footerTag: 'MYTHIC FOIL',
    shadowGlow:
      '0 24px 52px rgba(42, 32, 18, 0.28), 0 0 0 1px rgba(154, 110, 32, 0.58), 0 0 34px rgba(226, 178, 72, 0.26)',
    thicknessPx: 5,
    edgePalette: { base: '#a57622', highlight: '#f5dc92', shadow: '#5c3f0e' },
  },
  EX: {
    badgeTitle: '异常收容',
    stars: 5,
    foilPower: 1.04,
    footerTag: 'ANOMALY 404',
    chassisBg:
      'linear-gradient(128deg, #0f685c 0%, #5df5d8 24%, #ffffff 40%, #ff4f8b 62%, #9a6bff 82%, #194d57 100%)',
    shadowGlow:
      '0 24px 52px rgba(18, 22, 36, 0.34), 0 0 0 1px rgba(93, 245, 216, 0.6), 0 0 34px rgba(93, 245, 216, 0.3)',
    thicknessPx: 5,
    edgePalette: { base: '#1a8b7d', highlight: '#7ffce8', shadow: '#112a36' },
  },
  SSR: {
    badgeTitle: '殿堂巨匠',
    stars: 4,
    foilPower: 0.78,
    footerTag: 'GILDED FOIL',
    chassisBg:
      'linear-gradient(124deg, #87601c 0%, #e8c36c 24%, #fff6d4 44%, #bf892a 66%, #f0cf7b 85%, #7c5617 100%)',
    shadowGlow:
      '0 22px 46px rgba(44, 34, 18, 0.26), 0 0 0 1px rgba(176, 128, 42, 0.5), 0 0 24px rgba(226, 178, 72, 0.22)',
    thicknessPx: 4,
    edgePalette: { base: '#9e7224', highlight: '#f2d07e', shadow: '#5c4110' },
  },
  SR: {
    badgeTitle: '传奇先驱',
    stars: 3,
    foilPower: 0.42,
    footerTag: 'SILVER FOIL',
    chassisBg:
      'linear-gradient(124deg, #4b3275 0%, #a98be0 26%, #f0e6ff 46%, #7452b0 68%, #bfa5f0 86%, #3f2863 100%)',
    shadowGlow:
      '0 20px 42px rgba(38, 28, 56, 0.25), 0 0 0 1px rgba(132, 96, 196, 0.45)',
    thicknessPx: 3.5,
    edgePalette: { base: '#6b4ba3', highlight: '#cdb8f5', shadow: '#352254' },
  },
  R: {
    badgeTitle: '文明典藏',
    stars: 2,
    foilPower: 0.24,
    footerTag: 'CURATED EDITION',
    chassisBg:
      'linear-gradient(124deg, #274f6e 0%, #7cb3d9 28%, #e4f3ff 48%, #3c7299 70%, #8ec2e6 88%, #21445e 100%)',
    shadowGlow:
      '0 18px 36px rgba(28, 42, 56, 0.22), 0 0 0 1px rgba(84, 138, 178, 0.42)',
    thicknessPx: 3,
    edgePalette: { base: '#3d6f94', highlight: '#b8dcf5', shadow: '#1d394f' },
  },
  N: {
    badgeTitle: '星火档案',
    stars: 1,
    foilPower: 0.06,
    footerTag: 'ARCHIVE CATALOG',
    chassisBg:
      'linear-gradient(124deg, #73695a 0%, #cfc5b4 30%, #f5f0e6 50%, #9c917f 74%, #d6cbb8 90%, #635a4c 100%)',
    shadowGlow:
      '0 16px 32px rgba(44, 36, 24, 0.18), 0 0 0 1px rgba(138, 126, 106, 0.38)',
    thicknessPx: 2.4,
    edgePalette: { base: '#bfb39e', highlight: '#ebe4d4', shadow: '#857966' },
  },
};

export interface CharacterCardFrontProps {
  character: CharacterCardDefinition;
  craft: CharacterCardCraftSpec | null;
  idSuffix: string;
  halfDepth?: number;
  reducedMotion?: boolean;
  thumbnail?: boolean;
  revealOverlay?: LowTierFlipOverlayKind;
}

/**
 * Pure visual front-face primitive shared by both the interactive `CharacterCard3D`
 * and the lightweight non-interactive `CharacterCardThumbnail`.
 */
export const CharacterCardFront: React.FC<CharacterCardFrontProps> = React.memo(
  function CharacterCardFront({
    character,
    craft,
    idSuffix,
    halfDepth = 0,
    reducedMotion = false,
    thumbnail = false,
    revealOverlay = 'none',
  }) {
    const rSpec = RARITY_CARD_LABEL[character.rarity];
    const frontChassisClass = craft ? craft.chassisClassName : 'ur-gold-chassis';
    const frontChassisShadow = craft ? craft.chassisShadow : rSpec.shadowGlow;
    const isChibiTier =
      character.rarity === 'SR' || character.rarity === 'R' || character.rarity === 'N';

    const diffractionStrength = craft ? craft.optical.diffractionStrength : rSpec.foilPower;
    const diamondStrength = craft ? craft.optical.diamondSparkleStrength : rSpec.foilPower;
    const showDiffraction = diffractionStrength > 0;
    const showDiamond = diamondStrength > 0;
    const showDeepDiamond = showDiamond && character.rarity !== 'SR';

    const frontPlate = useMemo(
      () => craft?.renderFrontPlate({ character, idSuffix }),
      [craft, character, idSuffix]
    );

    const starIndices = useMemo(
      () => Array.from({ length: rSpec.stars }, (_, i) => i),
      [rSpec.stars]
    );

    return (
      <div
        className={`ur-card-face ur-card-face-front ${frontChassisClass}`}
        style={{
          ...craft?.chassisStyle,
          transform: thumbnail ? undefined : `translateZ(${halfDepth.toFixed(2)}px)`,
          background: craft ? undefined : rSpec.chassisBg,
          boxShadow: frontChassisShadow,
        }}
      >
        {/* Sculpted brushed-gold outer bezel bevel & chamfer reflection (metal zone) */}
        <div className="ur-metal-bevel-overlay" aria-hidden="true" />
        {(character.rarity === 'UR' || character.rarity === 'SSR') &&
          !thumbnail &&
          !reducedMotion && <div className="chassis-diagonal-glint" aria-hidden="true" />}

        <div
          className={`relative w-full h-full rounded-[12.5px] overflow-hidden bg-[#16120e] ur-recessed-plate ${craft?.plateClassName ?? ''}`}
          style={craft?.frontTheme?.holoStyle}
        >
          {/* Portrait Zone: Q-version Chibi Illustration for SR/R/N, Museum Oil Painting for UR/SSR/EX */}
          {isChibiTier ? (
            <ChibiPortraitArt
              character={character}
              idSuffix={idSuffix}
              variant="card"
              lazy={thumbnail}
            />
          ) : (
            <>
              <img
                src={character.portraitUrl}
                alt={`${character.name} (${character.englishName})`}
                draggable={false}
                loading={thumbnail ? 'lazy' : undefined}
                decoding={thumbnail ? 'async' : undefined}
                className="absolute inset-0 w-full h-full object-cover scale-[1.03]"
                style={{
                  objectPosition: character.portraitPosition || '50% 20%',
                  height: character.portraitHeight,
                  filter:
                    craft?.frontTheme?.portraitFilter ??
                    'contrast(1.11) saturate(1.1) brightness(1.0)',
                }}
              />

              {character.portraitCaption && (
                <span
                  data-testid="portrait-caption"
                  className="absolute z-20 bottom-[38%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-[#292117]/80 px-1.5 py-0.5 text-[9px] text-[#fbf1dc] pointer-events-none"
                >
                  {character.portraitCaption}
                </span>
              )}
            </>
          )}

          {/* Gallery vignette framing portrait & legibility backing for nameplate */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                craft?.frontTheme?.vignetteBackground ??
                `
                    radial-gradient(ellipse 86% 66% at 50% 34%, transparent 48%, rgba(11, 8, 5, 0.56) 100%),
                    linear-gradient(180deg, rgba(11, 8, 5, 0.42) 0%, transparent 19%, transparent 56%, rgba(11, 8, 5, 0.84) 82%, rgba(7, 5, 3, 0.96) 100%)
                  `,
            }}
          />

          {/* Zonal Portrait Oil-Varnish Sheen (warm, color-true, zero rainbow distortion) */}
          <div className="ur-portrait-varnish z-10" aria-hidden="true" />

          {/* Bespoke Master Craft Plate OR Standard Character Filigree for non-bespoke cards */}
          {craft ? (
            frontPlate
          ) : (
            <svg
              viewBox="0 0 344 506"
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`goldLine-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff4ca" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#e3b652" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#8ce8ff" stopOpacity="0.72" />
                </linearGradient>
              </defs>
              <rect
                x="8"
                y="8"
                width="328"
                height="490"
                rx="9"
                stroke={`url(#goldLine-${idSuffix})`}
                strokeWidth="1.2"
                strokeOpacity="0.75"
              />
              <rect
                x="13"
                y="13"
                width="318"
                height="480"
                rx="6"
                stroke="#f5d584"
                strokeWidth="0.6"
                strokeOpacity="0.32"
              />
              <g stroke="#ffe8a6" strokeWidth="1.2" opacity="0.88">
                <path d="M 10 34 L 10 10 L 34 10" />
                <path d="M 310 10 L 334 10 L 334 34" />
                <path d="M 10 472 L 10 496 L 34 496" />
                <path d="M 310 496 L 334 496 L 334 472" />
              </g>
              <circle
                cx="176"
                cy="176"
                r="146"
                stroke="#f2cf7c"
                strokeWidth="0.75"
                strokeDasharray="4 6"
                opacity="0.42"
              />
              <ellipse
                cx="172"
                cy="186"
                rx="164"
                ry="62"
                transform="rotate(-21 172 186)"
                stroke={`url(#goldLine-${idSuffix})`}
                strokeWidth="0.9"
                opacity="0.46"
              />
              {character.formulaWatermark && (
                <text
                  x="320"
                  y="328"
                  fill="#f7df9d"
                  fillOpacity="0.62"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="end"
                  letterSpacing="1.2"
                >
                  {character.formulaWatermark}
                </text>
              )}
            </svg>
          )}

          {/* Embossed 24K Gold Foil Brocade Stamps + Synchronized Top-Left -> Bottom-Right Sweep (UR & SSR) */}
          {(character.rarity === 'UR' || character.rarity === 'SSR') && (
            <GildedFoilStampOverlay
              character={character}
              idSuffix={idSuffix}
              reducedMotion={reducedMotion}
              thumbnail={thumbnail}
            />
          )}

          {/* Layered Angle-Driven Optical Foil Stack (omit layers locked to opacity: 0 on R / N / SR) */}
          {showDiffraction && (
            <>
              <div className="ur-holo-diffraction z-20" aria-hidden="true" />
              <div className="ur-holo-rainbow-sweep z-20" aria-hidden="true" />
            </>
          )}
          {showDiamond && <div className="ur-diamond-sparkles z-20" aria-hidden="true" />}
          {showDeepDiamond && (
            <div className="ur-diamond-sparkles-deep z-20" aria-hidden="true" />
          )}
          <div className="ur-specular-flash z-30" aria-hidden="true" />
          <div className="ur-studio-glare z-30" aria-hidden="true" />
          {revealOverlay === 'sr-sheen' && (
            <div className="std-flip-sheen-sr" aria-hidden="true" />
          )}
          {revealOverlay === 'r-flash' && <div className="std-flip-flash-r" aria-hidden="true" />}

          {/* Floating Top Crest & Bottom Luxury Nameplate (z-40 — crisp readability at all angles) */}
          <div className="relative z-40 flex flex-col justify-between h-full p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border"
                  style={{
                    background:
                      craft?.frontTheme?.badgeBg ??
                      'linear-gradient(135deg, rgba(28, 19, 7, 0.9), rgba(66, 46, 14, 0.85))',
                    borderColor: craft?.frontTheme?.badgeBorder ?? 'rgba(248, 214, 122, 0.86)',
                    boxShadow:
                      craft?.frontTheme?.badgeBoxShadow ??
                      '0 6px 18px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255, 246, 210, 0.42)',
                  }}
                >
                  <span
                    className={`font-display font-extrabold text-base leading-none tracking-wider ${
                      craft?.frontTheme?.badgeTextClass ?? 'text-gold-foil'
                    }`}
                    style={
                      craft?.frontTheme?.badgeTextColor
                        ? { color: craft.frontTheme.badgeTextColor }
                        : undefined
                    }
                  >
                    {character.rarity}
                  </span>
                  <span
                    className="h-3 w-[1px]"
                    style={{
                      backgroundColor:
                        craft?.frontTheme?.badgeDividerColor ?? 'rgba(245, 212, 132, 0.45)',
                    }}
                  />
                  <span
                    className="text-[10px] font-medium tracking-[0.14em]"
                    style={{ color: craft?.frontTheme?.badgeSubtitleColor ?? '#fff0c6' }}
                  >
                    {rSpec.badgeTitle}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 pl-1">
                  <div
                    className="flex items-center gap-0.5 text-[11px] text-[#ffe18c] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                    style={
                      craft?.frontTheme?.starColor
                        ? { color: craft.frontTheme.starColor }
                        : undefined
                    }
                  >
                    {starIndices.map((i) => (
                      <span key={i}>★</span>
                    ))}
                  </div>
                  {craft?.frontTheme?.domainChip && (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[8.5px] font-semibold tracking-wider border shadow-xs${
                        thumbnail ? '' : ' backdrop-blur-[3px]'
                      }`}
                      style={{
                        background: craft.frontTheme.domainChip.bg,
                        color: craft.frontTheme.domainChip.color,
                        borderColor: craft.frontTheme.domainChip.border,
                      }}
                    >
                      {craft.frontTheme.domainChip.label}
                    </span>
                  )}
                  {craft?.frontTheme?.finishPill && (
                    <span
                      className="px-1.5 py-0.2 rounded text-[8.5px] font-mono-archival font-bold tracking-wider border shadow-xs"
                      style={{
                        background: craft.frontTheme.finishPill.bg,
                        color: craft.frontTheme.finishPill.color,
                        borderColor: craft.frontTheme.finishPill.border,
                      }}
                    >
                      {craft.frontTheme.finishPill.label}
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`text-right px-2.5 py-1 rounded-md border shadow-[inset_0_1px_0_rgba(255,244,204,0.18)]${
                  thumbnail ? '' : ' backdrop-blur-[4px]'
                }`}
                style={{
                  backgroundColor: craft?.frontTheme?.serialBoxBg ?? 'rgba(0, 0, 0, 0.58)',
                  borderColor: craft?.frontTheme?.serialBoxBorder ?? 'rgba(245, 213, 132, 0.42)',
                }}
              >
                <div
                  className="font-mono-archival text-[10px] font-semibold tracking-[0.16em]"
                  style={{ color: craft?.frontTheme?.serialTitleColor ?? '#f7e2aa' }}
                >
                  NO. {String(character.number).padStart(3, '0')}
                </div>
                <div
                  className="font-mono-archival text-[9px] tracking-[0.1em]"
                  style={{ color: craft?.frontTheme?.serialEraColor ?? '#dfd5c2' }}
                >
                  {character.era}
                </div>
              </div>
            </div>

            <div className="mt-auto">
              <div
                className={`rounded-xl px-3.5 py-3 border${
                  thumbnail ? '' : ' backdrop-blur-[7px]'
                }`}
                style={{
                  backgroundColor: craft?.frontTheme?.nameplateBg ?? 'rgba(15, 12, 8, 0.8)',
                  borderColor: craft?.frontTheme?.nameplateBorder ?? 'rgba(240, 202, 114, 0.52)',
                  boxShadow:
                    craft?.frontTheme?.nameplateShadow ??
                    '0 14px 30px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,244,204,0.22)',
                }}
              >
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div
                      className="font-mono-archival text-[8.5px] tracking-[0.2em] uppercase whitespace-nowrap"
                      style={{ color: craft?.frontTheme?.mottoColor ?? '#e8c673' }}
                    >
                      {character.mottoBanner}
                    </div>
                    <h2
                      className={`${
                        character.name.length >= 9
                          ? 'text-[17px] sm:text-[19px]'
                          : character.name.length >= 7
                            ? 'text-[19.5px] sm:text-[22px]'
                            : 'text-[25px] sm:text-[28px]'
                      } font-bold leading-tight tracking-[0.05em] ${
                        craft?.frontTheme?.nameTextClass ?? 'text-gold-foil'
                      } mt-0.5 whitespace-nowrap`}
                      style={
                        craft?.frontTheme?.nameTextColor
                          ? { color: craft.frontTheme.nameTextColor }
                          : undefined
                      }
                    >
                      {character.name}
                    </h2>
                    <div
                      className="font-editorial italic text-xs sm:text-[13px] tracking-[0.06em]"
                      style={{
                        color: craft?.frontTheme?.englishColor ?? 'rgba(239, 224, 188, 0.92)',
                      }}
                    >
                      {character.englishName}
                    </div>
                  </div>

                  <div className="text-right shrink-0 pb-0.5">
                    <div
                      className={`font-editorial italic font-semibold ${
                        character.rarity !== 'UR' && character.signature.length >= 12
                          ? 'text-[13px] sm:text-[15px]'
                          : 'text-base sm:text-lg'
                      } leading-none drop-shadow`}
                      style={{ color: craft?.frontTheme?.signatureColor ?? '#ffebb2' }}
                    >
                      {character.signature}
                    </div>
                    <div
                      className="text-[8px] font-mono-archival tracking-wider mt-1"
                      style={{
                        color: craft?.frontTheme?.footerTagColor ?? 'rgba(212, 188, 132, 0.82)',
                      }}
                    >
                      {craft?.frontTheme?.footerTag ?? rSpec.footerTag}
                    </div>
                  </div>
                </div>

                <div
                  className="mt-2 pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                  style={{
                    borderColor:
                      craft?.frontTheme?.epithetDividerColor ?? 'rgba(240, 202, 114, 0.25)',
                    color: craft?.frontTheme?.epithetColor ?? '#ede3cf',
                  }}
                >
                  <span className="truncate">{character.epithet}</span>
                  <span
                    className="shrink-0 font-mono-archival text-[10px]"
                    style={{ color: craft?.frontTheme?.scoreColor ?? '#f3d182' }}
                  >
                    评分 {character.score}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
