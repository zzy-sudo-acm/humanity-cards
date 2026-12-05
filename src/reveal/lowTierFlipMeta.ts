import type { CharacterRarity } from '../data/charactersSchema';

export type LowTierFlipOverlayKind = 'sr-sheen' | 'r-flash' | 'none';

export interface LowTierFlipEffectSpec {
  cardAnimClass: string;
  overlayKind: LowTierFlipOverlayKind;
  audioTier: 'SR' | 'R' | 'N' | null;
  completionAnimation: string;
  summary: string;
}

/**
 * Lightweight, non-cinematic flip highlight specifications for SR / R / N cards
 * inside the Pack Results Tray (and Dev Studio preview).
 *
 * Strictly separate from fullscreen UR / EX / SSR reveal directors:
 * - SR: crisp flip + single silver-amethyst diagonal sheen + restrained outer halo (~0.8s)
 * - R : clean flip + brief soft cerulean edge light flash (~0.48s)
 * - N : natural archival paper turn, zero glare or extra flash (~0.26s)
 */
export function resolveLowTierFlipEffect(
  rarity: CharacterRarity,
  reducedMotion = false
): LowTierFlipEffectSpec {
  if (rarity === 'SR') {
    return {
      cardAnimClass: reducedMotion ? '' : 'std-flip-reveal-sr',
      overlayKind: reducedMotion ? 'none' : 'sr-sheen',
      audioTier: 'SR',
      completionAnimation: 'stdFlipSheenSweep',
      summary: '短暂银紫流光 + 轻光晕（非全屏演出）',
    };
  }
  if (rarity === 'R') {
    return {
      cardAnimClass: reducedMotion ? '' : 'std-flip-reveal-r',
      overlayKind: reducedMotion ? 'none' : 'r-flash',
      audioTier: 'R',
      completionAnimation: 'stdFlipGlintR',
      summary: '基础蓝白翻牌微光（克制清晰）',
    };
  }
  if (rarity === 'N') {
    return {
      cardAnimClass: reducedMotion ? '' : 'std-flip-reveal-n',
      overlayKind: 'none',
      audioTier: 'N',
      completionAnimation: 'stdFlipSettleN',
      summary: '自然档案纸质翻牌（无额外光效）',
    };
  }
  return {
    cardAnimClass: '',
    overlayKind: 'none',
    audioTier: null,
    completionAnimation: '',
    summary: '高等级独立演出体系',
  };
}
