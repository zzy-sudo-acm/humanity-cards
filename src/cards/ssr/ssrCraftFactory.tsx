import { SSR_FINISH_LABELS } from './ssrVisualProfiles';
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

function normalizeSsrFinish(_finish?: CardFinish): 'gilded' {
  // All SSR Hall-of-Fame cards are unified as flagship 24K Gilded Bullion editions.
  return 'gilded';
}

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

  const cssVars = {
    '--ssr-deep': palette.deep,
    '--ssr-primary': palette.primary,
    '--ssr-secondary': palette.secondary,
    '--ssr-accent': palette.accent,
    '--ssr-ink': palette.inkLight,
  } as React.CSSProperties;

  return {
    id: `ssr-${domain}-${character.id.toLowerCase()}-${f}`,
    label: `${domainMeta.label}模板 · ${profile.themeTitle}（${SSR_FINISH_LABELS[f].cn}）`,
    chassisClassName: 'ssr-chassis-gilded',
    plateClassName: 'ssr-plate-gilded ssr-gilded-fillet',
    chassisStyle: cssVars,
    chassisShadow:
      '0 26px 56px rgba(42, 28, 6, 0.36), 0 8px 20px rgba(46, 30, 8, 0.22), 0 0 0 1px rgba(196, 144, 38, 0.82), 0 0 32px rgba(242, 194, 78, 0.32)',
    backChassisShadow:
      '0 22px 46px rgba(38, 26, 10, 0.28), 0 0 0 1px rgba(176, 128, 34, 0.68)',
    optical: {
      diffractionStrength: 0.64,
      specularStrength: 0.94,
      metalRimStrength: 0.98,
      diamondSparkleStrength: 0.78,
      portraitVarnishStrength: 0.44,
      hasLatentFoil: true,
      thicknessPx: 5.2,
      edgePalette: {
        base: '#ad7a1c',
        highlight: '#fff0ad',
        shadow: '#543608',
      },
    },
    frontTheme: {
      badgeBg: 'linear-gradient(135deg, rgba(46, 28, 5, 0.95), rgba(126, 84, 16, 0.9))',
      badgeBorder: 'rgba(252, 220, 128, 0.95)',
      badgeBoxShadow:
        '0 6px 18px rgba(26, 15, 2, 0.52), inset 0 1px 0 rgba(255, 248, 214, 0.5)',
      nameplateBg: 'rgba(20, 14, 6, 0.84)',
      nameplateBorder: 'rgba(248, 210, 112, 0.82)',
      nameplateShadow:
        '0 14px 30px rgba(14, 9, 2, 0.72), inset 0 1px 0 rgba(255, 242, 196, 0.32)',
      holoStyle: cssVars,
      footerTag: SSR_FINISH_LABELS[f].en,
      finishPill: {
        label: SSR_FINISH_LABELS[f].shortCn,
        bg: SSR_FINISH_LABELS[f].badgeBg,
        color: SSR_FINISH_LABELS[f].badgeText,
        border: SSR_FINISH_LABELS[f].badgeBorder,
      },
    },
    backTheme: {
      paperBackground: palette.paperTint,
      outerBorderColor: 'rgba(158, 112, 24, 0.48)',
      innerBorderColor: 'rgba(212, 158, 48, 0.58)',
      badgeGradient: 'linear-gradient(135deg, #9c6b12, #e5b74e)',
      badgeBorderColor: '#7d530b',
      accentTextColor: '#8c5c0e',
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
