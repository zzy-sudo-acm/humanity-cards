import React from 'react';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import type { CardFinish } from '../../types/game';
import type { CharacterCardCraftSpec } from '../cardCraftRegistry';
import {
  renderNFrontPlate,
  renderRFrontPlate,
  renderSrFrontPlate,
  renderStandardBackWatermark,
} from './standardTierMotifs';
import {
  getStandardCardConfig,
  resolveStandardDomain,
  STANDARD_DOMAIN_VISUALS,
  type StandardTierRarity,
} from './standardTierProfiles';

/**
 * Reusable, zero-boilerplate Craft Factory for SR / R / N Standard-Pool Cards.
 *
 * Hierarchy design (clearly below UR & SSR while maintaining cohesive museum taste):
 * - SR (传奇): Brushed sterling silver & royal amethyst chassis, refined domain filigree,
 *              restrained silver-violet prism glint, silver-foil typography, no latent foil.
 * - R  (典藏): Porcelain-cerulean satin enamel chassis, clean double-fillet exhibition border,
 *              domain emblem, soft satin specular only (zero diffraction/sparkle).
 * - N  (星火): Matte archival cotton-paper catalog plate, letterpress registration rules,
 *              warm cream archival paper nameplate & dark ink typography, near-zero sheen.
 *
 * Any future SR / R / N character added to the catalog renders cleanly automatically
 * using only its `rarity` and `domain` — optional 1-line entries in `STANDARD_CARD_CONFIGS`
 * can add reusable sub-motifs without ever creating bespoke per-character components.
 */
export function buildStandardCharacterCraft(
  character: CharacterCardDefinition,
  finish?: CardFinish
): CharacterCardCraftSpec {
  const rarity: StandardTierRarity =
    character.rarity === 'SR' || character.rarity === 'R' ? character.rarity : 'N';
  const domain = resolveStandardDomain(character);
  const domainVisual = STANDARD_DOMAIN_VISUALS[domain];
  const config = getStandardCardConfig(character);
  const hasEnhancedFinish = finish === 'holo' || finish === 'gilded';

  if (rarity === 'SR') {
    const cssVars = {
      '--std-domain-accent': domainVisual.srAccent,
      '--std-domain-soft': domainVisual.srSoft,
    } as React.CSSProperties;

    return {
      id: `std-sr-${domain}-${character.id.toLowerCase()}`,
      label: `SR 传奇萌星 Q版模板 · ${domainVisual.label}`,
      chassisClassName: 'std-chassis-sr',
      plateClassName: 'std-plate-sr',
      chassisStyle: cssVars,
      chassisShadow:
        '0 20px 42px rgba(28, 20, 44, 0.25), 0 5px 14px rgba(28, 20, 44, 0.14), 0 0 0 1px rgba(150, 126, 206, 0.52), 0 0 18px rgba(164, 134, 224, 0.14)',
      backChassisShadow:
        '0 18px 38px rgba(28, 20, 44, 0.2), 0 0 0 1px rgba(138, 114, 192, 0.45)',
      optical: {
        diffractionStrength: hasEnhancedFinish ? 0.28 : 0.22,
        specularStrength: hasEnhancedFinish ? 0.56 : 0.48,
        metalRimStrength: 0.66,
        diamondSparkleStrength: hasEnhancedFinish ? 0.2 : 0.14,
        portraitVarnishStrength: 0.26,
        hasLatentFoil: false,
        thicknessPx: 3.5,
        edgePalette: {
          base: '#715b99',
          highlight: '#e5dff5',
          shadow: '#362652',
        },
      },
      frontTheme: {
        badgeBg: 'linear-gradient(135deg, rgba(30, 20, 48, 0.92), rgba(70, 48, 108, 0.88))',
        badgeBorder: 'rgba(214, 200, 242, 0.82)',
        badgeBoxShadow:
          '0 5px 14px rgba(16, 10, 28, 0.44), inset 0 1px 0 rgba(242, 236, 255, 0.35)',
        badgeTextClass: 'text-silver-amethyst-foil',
        badgeSubtitleColor: '#ece5fa',
        badgeDividerColor: 'rgba(212, 198, 242, 0.48)',
        starColor: '#ded2fa',
        domainChip: {
          label: `${domainVisual.glyph} ${domainVisual.shortLabel}`,
          bg: 'rgba(28, 20, 44, 0.78)',
          color: domainVisual.srSoft,
          border: 'rgba(196, 182, 232, 0.5)',
        },
        serialBoxBg: 'rgba(18, 14, 28, 0.64)',
        serialBoxBorder: 'rgba(202, 190, 232, 0.42)',
        serialTitleColor: '#eae3f8',
        serialEraColor: '#cbc2dc',
        nameplateBg: 'rgba(18, 14, 27, 0.84)',
        nameplateBorder: 'rgba(198, 184, 232, 0.52)',
        nameplateShadow:
          '0 12px 26px rgba(12, 8, 22, 0.64), inset 0 1px 0 rgba(242, 236, 255, 0.2)',
        nameTextClass: 'text-silver-foil',
        mottoColor: domainVisual.srAccent,
        englishColor: 'rgba(232, 225, 246, 0.9)',
        signatureColor: '#ebe4fa',
        footerTag: 'CHIBI SILVER',
        footerTagColor: 'rgba(218, 206, 246, 0.88)',
        epithetColor: '#ece4f8',
        epithetDividerColor: 'rgba(198, 184, 232, 0.28)',
        scoreColor: '#e4d8fa',
        vignetteBackground:
          'linear-gradient(180deg, rgba(44, 28, 76, 0.16) 0%, transparent 16%, transparent 64%, rgba(36, 22, 66, 0.56) 86%, rgba(24, 15, 44, 0.84) 100%)',
        holoStyle: cssVars,
      },
      backTheme: {
        paperBackground: '#f5f2f8',
        outerBorderColor: 'rgba(78, 52, 122, 0.3)',
        innerBorderColor: 'rgba(148, 122, 198, 0.44)',
        badgeGradient: 'linear-gradient(135deg, #56358e, #8a68c7)',
        badgeBorderColor: '#3f256b',
        accentTextColor: '#5c3b96',
        archiveStamp: config.archiveStamp ?? `LEGENDARY · ${domainVisual.english}`,
      },
      renderFrontPlate: ({ character: char, idSuffix }) =>
        renderSrFrontPlate({ character: char, idSuffix, domainVisual, config }),
      renderBackWatermark: ({ idSuffix }) =>
        renderStandardBackWatermark('SR', domainVisual, config, idSuffix),
    };
  }

  if (rarity === 'R') {
    const cssVars = {
      '--std-domain-accent': domainVisual.rAccent,
      '--std-domain-soft': domainVisual.rSoft,
    } as React.CSSProperties;

    return {
      id: `std-r-${domain}-${character.id.toLowerCase()}`,
      label: `R 典藏萌星 Q版模板 · ${domainVisual.label}`,
      chassisClassName: 'std-chassis-r',
      plateClassName: 'std-plate-r',
      chassisStyle: cssVars,
      chassisShadow:
        '0 18px 36px rgba(20, 36, 48, 0.2), 0 4px 12px rgba(20, 36, 48, 0.12), 0 0 0 1px rgba(96, 148, 182, 0.46)',
      backChassisShadow:
        '0 16px 32px rgba(20, 36, 48, 0.16), 0 0 0 1px rgba(96, 148, 182, 0.38)',
      optical: {
        diffractionStrength: 0,
        specularStrength: hasEnhancedFinish ? 0.36 : 0.3,
        metalRimStrength: 0.34,
        diamondSparkleStrength: 0,
        portraitVarnishStrength: 0.2,
        hasLatentFoil: false,
        thicknessPx: 3.0,
        edgePalette: {
          base: '#3d7091',
          highlight: '#c4e0f2',
          shadow: '#1e3c50',
        },
      },
      frontTheme: {
        badgeBg: 'linear-gradient(135deg, rgba(22, 56, 78, 0.92), rgba(44, 102, 134, 0.88))',
        badgeBorder: 'rgba(176, 214, 236, 0.78)',
        badgeBoxShadow:
          '0 5px 12px rgba(10, 24, 34, 0.38), inset 0 1px 0 rgba(226, 244, 255, 0.3)',
        badgeTextClass: '',
        badgeTextColor: '#eef8ff',
        badgeSubtitleColor: '#d7eefc',
        badgeDividerColor: 'rgba(180, 218, 240, 0.45)',
        starColor: '#b7e0f7',
        domainChip: {
          label: `${domainVisual.glyph} ${domainVisual.shortLabel}`,
          bg: 'rgba(20, 44, 62, 0.76)',
          color: '#dcf0fc',
          border: 'rgba(156, 200, 226, 0.48)',
        },
        serialBoxBg: 'rgba(14, 28, 38, 0.62)',
        serialBoxBorder: 'rgba(164, 204, 228, 0.38)',
        serialTitleColor: '#e2f2fc',
        serialEraColor: '#bfd5e3',
        nameplateBg: 'rgba(15, 25, 34, 0.84)',
        nameplateBorder: 'rgba(150, 196, 222, 0.46)',
        nameplateShadow:
          '0 10px 22px rgba(10, 20, 28, 0.56), inset 0 1px 0 rgba(220, 242, 255, 0.16)',
        nameTextClass: '',
        nameTextColor: '#f7f5ef',
        mottoColor: '#a6d2ec',
        englishColor: 'rgba(218, 234, 245, 0.88)',
        signatureColor: '#e4f1fa',
        footerTag: 'CHIBI GLAZE',
        footerTagColor: 'rgba(188, 224, 244, 0.86)',
        epithetColor: '#e3f0f7',
        epithetDividerColor: 'rgba(154, 198, 224, 0.28)',
        scoreColor: '#bfe3f7',
        vignetteBackground:
          'linear-gradient(180deg, rgba(22, 62, 88, 0.12) 0%, transparent 16%, transparent 66%, rgba(18, 48, 70, 0.5) 86%, rgba(14, 34, 50, 0.8) 100%)',
        holoStyle: cssVars,
      },
      backTheme: {
        paperBackground: '#f2f5f6',
        outerBorderColor: 'rgba(34, 78, 106, 0.28)',
        innerBorderColor: 'rgba(104, 158, 190, 0.4)',
        badgeGradient: 'linear-gradient(135deg, #215b7c, #498eb5)',
        badgeBorderColor: '#19455e',
        accentTextColor: '#235e80',
        archiveStamp: config.archiveStamp ?? `COLLECTION · ${domainVisual.english}`,
      },
      renderFrontPlate: ({ character: char, idSuffix }) =>
        renderRFrontPlate({ character: char, idSuffix, domainVisual, config }),
      renderBackWatermark: ({ idSuffix }) =>
        renderStandardBackWatermark('R', domainVisual, config, idSuffix),
    };
  }

  // N (星火 · Museum Archival Cotton-Paper Catalog Card)
  const cssVars = {
    '--std-domain-accent': domainVisual.nInk,
    '--std-domain-soft': domainVisual.nSeal,
  } as React.CSSProperties;

  return {
    id: `std-n-${domain}-${character.id.toLowerCase()}`,
    label: `N 星火萌星 Q版手账模板 · ${domainVisual.label}`,
    chassisClassName: 'std-chassis-n',
    plateClassName: 'std-plate-n',
    chassisStyle: cssVars,
    chassisShadow:
      '0 14px 28px rgba(46, 38, 26, 0.16), 0 3px 9px rgba(46, 38, 26, 0.1), 0 0 0 1px rgba(144, 130, 108, 0.44)',
    backChassisShadow:
      '0 14px 26px rgba(46, 38, 26, 0.14), 0 0 0 1px rgba(144, 130, 108, 0.38)',
    optical: {
      diffractionStrength: 0,
      specularStrength: 0.06,
      metalRimStrength: 0.08,
      diamondSparkleStrength: 0,
      portraitVarnishStrength: 0.06,
      hasLatentFoil: false,
      thicknessPx: 2.4,
      edgePalette: {
        base: '#bfb39e',
        highlight: '#ebe4d4',
        shadow: '#857966',
      },
    },
    frontTheme: {
      badgeBg: 'rgba(247, 241, 229, 0.94)',
      badgeBorder: 'rgba(116, 102, 82, 0.62)',
      badgeBoxShadow: '0 3px 8px rgba(24, 18, 12, 0.22)',
      badgeTextClass: '',
      badgeTextColor: '#3a3126',
      badgeSubtitleColor: '#5c5040',
      badgeDividerColor: 'rgba(116, 102, 82, 0.38)',
      starColor: '#d9c69e',
      domainChip: {
        label: `${domainVisual.glyph} ${domainVisual.shortLabel}`,
        bg: 'rgba(246, 240, 228, 0.9)',
        color: domainVisual.nInk,
        border: 'rgba(126, 112, 92, 0.45)',
      },
      serialBoxBg: 'rgba(247, 241, 229, 0.92)',
      serialBoxBorder: 'rgba(116, 102, 82, 0.5)',
      serialTitleColor: '#3a3126',
      serialEraColor: '#6d604e',
      nameplateBg: 'rgba(247, 241, 229, 0.95)',
      nameplateBorder: 'rgba(120, 105, 84, 0.52)',
      nameplateShadow: '0 8px 18px rgba(22, 16, 10, 0.28)',
      nameTextClass: '',
      nameTextColor: '#221c15',
      mottoColor: '#756651',
      englishColor: '#5f5343',
      signatureColor: '#3e3428',
      footerTag: 'CHIBI SKETCH',
      footerTagColor: '#7d6f5b',
      epithetColor: '#453b2f',
      epithetDividerColor: 'rgba(116, 102, 82, 0.26)',
      scoreColor: '#6b5a42',
      vignetteBackground:
        'linear-gradient(180deg, rgba(126, 102, 68, 0.08) 0%, transparent 14%, transparent 68%, rgba(154, 128, 92, 0.26) 88%, rgba(128, 104, 72, 0.44) 100%)',
      holoStyle: cssVars,
    },
    backTheme: {
      paperBackground: '#f3ede0',
      outerBorderColor: 'rgba(104, 92, 74, 0.34)',
      innerBorderColor: 'rgba(148, 134, 112, 0.32)',
      badgeGradient: 'linear-gradient(135deg, #695f50, #8a7f6d)',
      badgeBorderColor: '#4f473b',
      accentTextColor: '#665947',
      archiveStamp: config.archiveStamp ?? `CATALOG FOLIO · ${domainVisual.english}`,
    },
    renderFrontPlate: ({ character: char, idSuffix }) =>
      renderNFrontPlate({ character: char, idSuffix, domainVisual, config }),
    renderBackWatermark: ({ idSuffix }) =>
      renderStandardBackWatermark('N', domainVisual, config, idSuffix),
  };
}
