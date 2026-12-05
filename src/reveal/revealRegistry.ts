import type { CharacterCardDefinition } from '../data/charactersSchema';
import { AnomalyExRevealStage } from './cinematics/AnomalyExRevealStage';
import { AristotleRevealStage } from './cinematics/AristotleRevealStage';
import { BachRevealStage } from './cinematics/BachRevealStage';
import { BuddhaRevealStage } from './cinematics/BuddhaRevealStage';
import { ConfuciusRevealStage } from './cinematics/ConfuciusRevealStage';
import { DarwinRevealStage } from './cinematics/DarwinRevealStage';
import { DaVinciRevealStage } from './cinematics/DaVinciRevealStage';
import { EinsteinRevealStage } from './cinematics/EinsteinRevealStage';
import { EuclidRevealStage } from './cinematics/EuclidRevealStage';
import { GenericUrRevealStage } from './cinematics/GenericUrRevealStage';
import { GenghisKhanRevealStage } from './cinematics/GenghisKhanRevealStage';
import { GutenbergRevealStage } from './cinematics/GutenbergRevealStage';
import { JesusRevealStage } from './cinematics/JesusRevealStage';
import { MarxRevealStage } from './cinematics/MarxRevealStage';
import { MuhammadRevealStage } from './cinematics/MuhammadRevealStage';
import { NewtonRevealStage } from './cinematics/NewtonRevealStage';
import { PlatoRevealStage } from './cinematics/PlatoRevealStage';
import { QinShiHuangRevealStage } from './cinematics/QinShiHuangRevealStage';
import { ShakespeareRevealStage } from './cinematics/ShakespeareRevealStage';
import { SsrDomainRevealStage } from './cinematics/SsrDomainRevealStage';
import { TuringRevealStage } from './cinematics/TuringRevealStage';
import type { RevealArchetype, RevealDirectorComponent } from './types';

const EXCLUSIVE_REVEAL_REGISTRY: Record<string, RevealDirectorComponent> = {
  'newton-ur-cinematic': NewtonRevealStage,
  'euclid-ur-cinematic': EuclidRevealStage,
  'einstein-ur-cinematic': EinsteinRevealStage,
  'darwin-ur-cinematic': DarwinRevealStage,
  'aristotle-ur-cinematic': AristotleRevealStage,
  'plato-ur-cinematic': PlatoRevealStage,
  'confucius-ur-cinematic': ConfuciusRevealStage,
  'marx-ur-cinematic': MarxRevealStage,
  'buddha-ur-cinematic': BuddhaRevealStage,
  'jesus-ur-cinematic': JesusRevealStage,
  'muhammad-ur-cinematic': MuhammadRevealStage,
  'davinci-ur-cinematic': DaVinciRevealStage,
  'bach-ur-cinematic': BachRevealStage,
  'shakespeare-ur-cinematic': ShakespeareRevealStage,
  'gutenberg-ur-cinematic': GutenbergRevealStage,
  'turing-ur-cinematic': TuringRevealStage,
  'qinshihuang-ur-cinematic': QinShiHuangRevealStage,
  'genghiskhan-ur-cinematic': GenghisKhanRevealStage,
};

/**
 * Extensible registration hook for flagship UR character exclusive reveals.
 * Adding a new UR cinematic requires zero changes to DrawStageView or EX reveal logic.
 */
export function registerRevealCinematic(
  cinematicId: string,
  component: RevealDirectorComponent
): void {
  EXCLUSIVE_REVEAL_REGISTRY[cinematicId] = component;
}

export function resolveRevealDirector(character: CharacterCardDefinition): {
  archetype: RevealArchetype;
  Component: RevealDirectorComponent;
} | null {
  // 1. Character-exclusive UR cinematic (all 18 flagship UR figures)
  if (character.revealCinematicId && EXCLUSIVE_REVEAL_REGISTRY[character.revealCinematicId]) {
    return {
      archetype: 'character-exclusive',
      Component: EXCLUSIVE_REVEAL_REGISTRY[character.revealCinematicId],
    };
  }

  // 2. EX Anomaly characters ALWAYS use their own containment-breach reveal
  if (character.rarity === 'EX') {
    return {
      archetype: 'anomaly-ex',
      Component: AnomalyExRevealStage,
    };
  }

  // 3. Fallback generic UR reveal for any future UR figure without a bespoke film yet
  if (character.rarity === 'UR') {
    return {
      archetype: 'generic-ur',
      Component: GenericUrRevealStage,
    };
  }

  // 4. Configurable 4-domain Hall-of-Fame reveal for all 35 SSR characters
  if (character.rarity === 'SSR') {
    return {
      archetype: 'ssr-domain',
      Component: SsrDomainRevealStage,
    };
  }

  // 5. SR / R / N intentionally do NOT launch a fullscreen cinematic reveal;
  //    they use lightweight in-tray flip highlights via `src/reveal/lowTierFlipMeta.ts`.
  return null;
}
