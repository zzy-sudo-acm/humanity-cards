import React from 'react';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import type { CardFinish } from '../../types/game';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';
import {
  renderSsrBackgroundPattern,
  renderSsrBackWatermark,
  renderSsrCharacterMotif,
  renderSsrDomainFrame,
  renderSsrLatentLayer,
} from './ssrCharacterMotifs';
import {
  getSsrVisualProfile,
  SSR_DOMAIN_META,
  type SsrCharacterVisualProfile,
  type SsrDomainTemplate,
} from './ssrVisualProfiles';

function normalizeSsrFinish(finish?: CardFinish): 'standard' | 'holo' | 'gilded' {
  if (finish === 'holo') return 'holo';
  if (finish === 'gilded' || finish === 'anomaly') return 'gilded';
  return 'standard';
}

export const SSR_FINISH_LABELS: Record<
  'standard' | 'holo' | 'gilded',
  { cn: string; shortCn: string; en: string; badgeBg: string; badgeText: string; badgeBorder: string }
> = {
  standard: {
    cn: '普通典藏',
    shortCn: '典藏',
    en: 'GALLERY EDITION',
    badgeBg: 'rgba(24, 21, 18, 0.86)',
    badgeText: '#e8dec8',
    badgeBorder: 'rgba(205, 188, 152, 0.55)',
  },
  holo: {
    cn: '全息闪卡',
    shortCn: '闪卡',
    en: 'PRISMATIC HOLO',
    badgeBg: 'linear-gradient(135deg, rgba(16, 36, 56, 0.92), rgba(40, 74, 108, 0.88))',
    badgeText: '#dff7ff',
    badgeBorder: 'rgba(136, 224, 248, 0.82)',
  },
  gilded: {
    cn: '24K 镀金卡',
    shortCn: '24K镀金',
    en: '24K GILDED',
    badgeBg: 'linear-gradient(135deg, rgba(56, 36, 6, 0.94), rgba(142, 96, 20, 0.9))',
    badgeText: '#fff2c2',
    badgeBorder: 'rgba(248, 214, 118, 0.92)',
  },
};

function buildFallbackProfile(character: CharacterCardDefinition): SsrCharacterVisualProfile {
  const domain: SsrDomainTemplate =
    character.domain === 'math' ||
    character.domain === 'science' ||
    character.domain === 'arts' ||
    character.domain === 'history'
      ? character.domain
      : 'history';

  return {
    characterId: character.id,
    domain,
    themeTitle: character.epithet,
    archiveStamp: character.mottoBanner,
    motifId:
      domain === 'math'
        ? 'gauss-bell'
        : domain === 'science'
          ? 'galileo-telescope'
          : domain === 'arts'
            ? 'mozart-allegro'
            : 'socrates-athens',
    bgPattern: domain === 'arts' ? 'canvas-weave' : domain === 'history' ? 'archival-map' : 'grid-geo',
    palette: {
      deep: '#1a1814',
      primary: '#473926',
      secondary: '#8f7850',
      accent: '#e5c475',
      inkLight: '#f8efd6',
      paperTint: '#f6f1e4',
      backAccent: '#7d5a1c',
    },
    latentLines: [character.mottoBanner, character.englishName.toUpperCase(), character.era],
    engravedCaption: character.formulaWatermark || character.mottoBanner,
    reveal: {
      epigraph: character.epithet,
      symbols: SSR_DOMAIN_META[domain].defaultSymbols,
      glowHex: '#e5c475',
      secondaryHex: '#9ec5e6',
    },
  };
}

/**
 * Data-driven SSR Hall-of-Fame Craft Factory.
 * Generates a full CharacterCardCraftSpec from 4 reusable domain templates +
 * 35 individual character visual profiles + 3 distinct material finishes (standard / holo / gilded).
 * Strictly preserves all 18 UR flagship crafts untouched and maintains a clear visual tier below UR.
 */
export function buildSsrCharacterCraft(
  character: CharacterCardDefinition,
  finish?: CardFinish
): CharacterCardCraftSpec {
  const profile = getSsrVisualProfile(character) ?? buildFallbackProfile(character);
  const f = normalizeSsrFinish(finish);
  const { palette, domain } = profile;
  const domainMeta = SSR_DOMAIN_META[domain];
  const isGilded = f === 'gilded';
  const isHolo = f === 'holo';

  const cssVars = {
    '--ssr-deep': palette.deep,
    '--ssr-primary': palette.primary,
    '--ssr-secondary': palette.secondary,
    '--ssr-accent': palette.accent,
    '--ssr-ink': palette.inkLight,
  } as React.CSSProperties;

  const chassisClassName =
    f === 'gilded'
      ? 'ssr-chassis-gilded'
      : f === 'holo'
        ? 'ssr-chassis-holo'
        : 'ssr-chassis-standard';

  const plateClassName =
    f === 'gilded'
      ? 'ssr-plate-gilded ssr-gilded-fillet'
      : f === 'holo'
        ? 'ssr-plate-holo'
        : 'ssr-plate-standard';

  const chassisShadow = isGilded
    ? '0 24px 52px rgba(38, 26, 8, 0.32), 0 6px 18px rgba(42, 28, 10, 0.2), 0 0 0 1px rgba(176, 128, 34, 0.72), 0 0 26px rgba(235, 186, 74, 0.26)'
    : isHolo
      ? '0 22px 48px rgba(16, 22, 34, 0.3), 0 6px 16px rgba(16, 22, 34, 0.18), 0 0 0 1px rgba(128, 186, 218, 0.56), 0 0 20px rgba(132, 210, 240, 0.18)'
      : '0 20px 42px rgba(32, 26, 18, 0.24), 0 5px 14px rgba(32, 26, 18, 0.14), 0 0 0 1px rgba(128, 114, 92, 0.5)';

  const backChassisShadow = isGilded
    ? '0 22px 46px rgba(38, 26, 10, 0.26), 0 0 0 1px rgba(166, 120, 34, 0.6)'
    : '0 20px 40px rgba(32, 26, 18, 0.2), 0 0 0 1px rgba(128, 114, 92, 0.45)';

  const optical = isGilded
    ? {
        diffractionStrength: 0.56,
        specularStrength: 0.9,
        metalRimStrength: 0.96,
        diamondSparkleStrength: 0.72,
        portraitVarnishStrength: 0.42,
        hasLatentFoil: true,
        thicknessPx: 5,
        edgePalette: {
          base: '#a6751d',
          highlight: '#fae096',
          shadow: '#54380a',
        },
      }
    : isHolo
      ? {
          diffractionStrength: 0.68,
          specularStrength: 0.78,
          metalRimStrength: 0.84,
          diamondSparkleStrength: 0.56,
          portraitVarnishStrength: 0.38,
          hasLatentFoil: true,
          thicknessPx: 4.2,
          edgePalette: {
            base: palette.secondary,
            highlight: '#eef6fc',
            shadow: palette.deep,
          },
        }
      : {
          diffractionStrength: 0.0,
          specularStrength: 0.44,
          metalRimStrength: 0.62,
          diamondSparkleStrength: 0.0,
          portraitVarnishStrength: 0.32,
          hasLatentFoil: false,
          thicknessPx: 3.5,
          edgePalette: {
            base: palette.primary,
            highlight: palette.inkLight,
            shadow: palette.deep,
          },
        };

  return {
    id: `ssr-${domain}-${character.id.toLowerCase()}-${f}`,
    label: `${domainMeta.label}模板 · ${profile.themeTitle}（${SSR_FINISH_LABELS[f].cn}）`,
    chassisClassName,
    plateClassName,
    chassisStyle: cssVars,
    chassisShadow,
    backChassisShadow,
    optical,
    frontTheme: {
      badgeBg: isGilded
        ? 'linear-gradient(135deg, rgba(44, 28, 6, 0.94), rgba(114, 76, 16, 0.88))'
        : `linear-gradient(135deg, ${palette.deep}ee, ${palette.primary}e0)`,
      badgeBorder: isGilded ? 'rgba(248, 214, 122, 0.92)' : `${palette.accent}b8`,
      nameplateBorder: isGilded ? 'rgba(246, 206, 108, 0.72)' : `${palette.accent}78`,
      holoStyle: cssVars,
      footerTag: SSR_FINISH_LABELS[f].en,
      finishPill:
        f === 'standard'
          ? undefined
          : {
              label: SSR_FINISH_LABELS[f].shortCn,
              bg: SSR_FINISH_LABELS[f].badgeBg,
              color: SSR_FINISH_LABELS[f].badgeText,
              border: SSR_FINISH_LABELS[f].badgeBorder,
            },
    },
    backTheme: {
      paperBackground: palette.paperTint,
      outerBorderColor: isGilded ? 'rgba(148, 104, 24, 0.42)' : `${palette.primary}4a`,
      innerBorderColor: isGilded ? 'rgba(198, 146, 44, 0.52)' : `${palette.secondary}66`,
      badgeGradient: isGilded
        ? 'linear-gradient(135deg, #9c6b12, #dfb04a)'
        : `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`,
      badgeBorderColor: isGilded ? '#7d530b' : palette.deep,
      accentTextColor: isGilded ? '#8c5c0e' : palette.backAccent,
      archiveStamp: profile.archiveStamp,
    },
    renderFrontPlate: ({ idSuffix }) => (
      <>
        {renderSsrBackgroundPattern(profile.bgPattern, `${idSuffix}-${f}`, palette)}
        {renderSsrDomainFrame(domain, `${idSuffix}-${f}`, palette, f)}
        {renderSsrCharacterMotif(
          profile.motifId,
          `${idSuffix}-${f}`,
          palette,
          profile.engravedCaption,
          f
        )}
        {renderSsrLatentLayer(profile.latentLines, `${idSuffix}-${f}`, palette, f)}
      </>
    ),
    renderBackWatermark: ({ idSuffix }) =>
      renderSsrBackWatermark(domain, `${idSuffix}-${f}`, palette),
  };
}
