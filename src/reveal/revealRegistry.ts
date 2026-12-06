import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { RevealArchetype, RevealDirectorComponent } from './types';

export interface RevealDirector {
  archetype: RevealArchetype;
  load: () => Promise<RevealDirectorComponent>;
}

function createDirector(archetype: RevealArchetype, load: RevealDirector["load"]): RevealDirector {
  let pending: Promise<RevealDirectorComponent> | undefined;
  return {
    archetype,
    load: () => pending ??= load().catch((error: unknown) => {
      pending = undefined;
      throw error;
    }),
  };
}

const exclusive = (load: RevealDirector["load"]) => createDirector('character-exclusive', load);

const EXCLUSIVE_REVEAL_REGISTRY: Record<string, RevealDirector> = {
  'newton-ur-cinematic': exclusive(() => import('./cinematics/NewtonRevealStage').then((module) => module.NewtonRevealStage)),
  'euclid-ur-cinematic': exclusive(() => import('./cinematics/EuclidRevealStage').then((module) => module.EuclidRevealStage)),
  'einstein-ur-cinematic': exclusive(() => import('./cinematics/EinsteinRevealStage').then((module) => module.EinsteinRevealStage)),
  'darwin-ur-cinematic': exclusive(() => import('./cinematics/DarwinRevealStage').then((module) => module.DarwinRevealStage)),
  'aristotle-ur-cinematic': exclusive(() => import('./cinematics/AristotleRevealStage').then((module) => module.AristotleRevealStage)),
  'plato-ur-cinematic': exclusive(() => import('./cinematics/PlatoRevealStage').then((module) => module.PlatoRevealStage)),
  'confucius-ur-cinematic': exclusive(() => import('./cinematics/ConfuciusRevealStage').then((module) => module.ConfuciusRevealStage)),
  'marx-ur-cinematic': exclusive(() => import('./cinematics/MarxRevealStage').then((module) => module.MarxRevealStage)),
  'buddha-ur-cinematic': exclusive(() => import('./cinematics/BuddhaRevealStage').then((module) => module.BuddhaRevealStage)),
  'jesus-ur-cinematic': exclusive(() => import('./cinematics/JesusRevealStage').then((module) => module.JesusRevealStage)),
  'muhammad-ur-cinematic': exclusive(() => import('./cinematics/MuhammadRevealStage').then((module) => module.MuhammadRevealStage)),
  'davinci-ur-cinematic': exclusive(() => import('./cinematics/DaVinciRevealStage').then((module) => module.DaVinciRevealStage)),
  'bach-ur-cinematic': exclusive(() => import('./cinematics/BachRevealStage').then((module) => module.BachRevealStage)),
  'shakespeare-ur-cinematic': exclusive(() => import('./cinematics/ShakespeareRevealStage').then((module) => module.ShakespeareRevealStage)),
  'gutenberg-ur-cinematic': exclusive(() => import('./cinematics/GutenbergRevealStage').then((module) => module.GutenbergRevealStage)),
  'turing-ur-cinematic': exclusive(() => import('./cinematics/TuringRevealStage').then((module) => module.TuringRevealStage)),
  'qinshihuang-ur-cinematic': exclusive(() => import('./cinematics/QinShiHuangRevealStage').then((module) => module.QinShiHuangRevealStage)),
  'genghiskhan-ur-cinematic': exclusive(() => import('./cinematics/GenghisKhanRevealStage').then((module) => module.GenghisKhanRevealStage)),
};

const anomaly = createDirector('anomaly-ex', () =>
  import('./cinematics/AnomalyExRevealStage').then((module) => module.AnomalyExRevealStage)
);
const genericUr = createDirector('generic-ur', () =>
  import('./cinematics/GenericUrRevealStage').then((module) => module.GenericUrRevealStage)
);
const ssr = createDirector('ssr-domain', () =>
  import('./cinematics/SsrDomainRevealStage').then((module) => module.SsrDomainRevealStage)
);

export function registerRevealCinematic(cinematicId: string, component: RevealDirectorComponent): void {
  EXCLUSIVE_REVEAL_REGISTRY[cinematicId] = exclusive(() => Promise.resolve(component));
}

export function resolveRevealDirector(character: CharacterCardDefinition): RevealDirector | null {
  const id = character.revealCinematicId;
  if (id && Object.hasOwn(EXCLUSIVE_REVEAL_REGISTRY, id)) return EXCLUSIVE_REVEAL_REGISTRY[id];
  if (character.rarity === 'EX') return anomaly;
  if (character.rarity === 'UR') return genericUr;
  if (character.rarity === 'SSR') return ssr;
  return null;
}
