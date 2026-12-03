import type { CharacterCardDefinition } from '../data/charactersSchema';
import { AnomalyExRevealStage } from './cinematics/AnomalyExRevealStage';
import { GenericUrRevealStage } from './cinematics/GenericUrRevealStage';
import { NewtonRevealStage } from './cinematics/NewtonRevealStage';
import type { RevealArchetype, RevealDirectorComponent } from './types';

const EXCLUSIVE_REVEAL_REGISTRY: Record<string, RevealDirectorComponent> = {
  'newton-ur-cinematic': NewtonRevealStage,
};

/**
 * Extensible registration hook for future flagship UR character exclusive reveals.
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
  // 1. Character-exclusive UR cinematic (e.g., Newton's 4-Act Principia & Opticks film)
  if (character.revealCinematicId && EXCLUSIVE_REVEAL_REGISTRY[character.revealCinematicId]) {
    return {
      archetype: 'character-exclusive',
      Component: EXCLUSIVE_REVEAL_REGISTRY[character.revealCinematicId],
    };
  }

  // 2. EX Anomaly characters ALWAYS use their own containment-breach reveal (never Newton's!)
  if (character.rarity === 'EX') {
    return {
      archetype: 'anomaly-ex',
      Component: AnomalyExRevealStage,
    };
  }

  // 3. Other UR figures (Einstein, da Vinci, future UR characters) use clean generic UR reveal
  if (character.rarity === 'UR') {
    return {
      archetype: 'generic-ur',
      Component: GenericUrRevealStage,
    };
  }

  return null;
}
