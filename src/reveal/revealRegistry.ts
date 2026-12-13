import { preloadUrCraftById } from '../cards/urCraftLoaders';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { RevealArchetype, RevealDirectorComponent } from './types';

export interface RevealDirector {
  archetype: RevealArchetype;
  load: () => Promise<RevealDirectorComponent>;
}

function createDirector(
  archetype: RevealArchetype,
  load: RevealDirector['load'],
  craftId?: string
): RevealDirector {
  let pending: Promise<RevealDirectorComponent> | undefined;
  return {
    archetype,
    load: () => {
      if (craftId) {
        void preloadUrCraftById(craftId);
      }
      return (pending ??= load().catch((error: unknown) => {
        pending = undefined;
        throw error;
      }));
    },
  };
}

const exclusive = (load: RevealDirector['load'], craftId?: string) =>
  createDirector('character-exclusive', load, craftId);

const EXCLUSIVE_REVEAL_REGISTRY: Record<string, RevealDirector> = {
  'newton-ur-cinematic': exclusive(() => import('./cinematics/NewtonRevealStage').then((module) => module.NewtonRevealStage), 'newton-principia-ur'),
  'euclid-ur-cinematic': exclusive(() => import('./cinematics/EuclidRevealStage').then((module) => module.EuclidRevealStage), 'euclid-elements-ur'),
  'einstein-ur-cinematic': exclusive(() => import('./cinematics/EinsteinRevealStage').then((module) => module.EinsteinRevealStage), 'einstein-relativity-ur'),
  'darwin-ur-cinematic': exclusive(() => import('./cinematics/DarwinRevealStage').then((module) => module.DarwinRevealStage), 'darwin-origin-ur'),
  'aristotle-ur-cinematic': exclusive(() => import('./cinematics/AristotleRevealStage').then((module) => module.AristotleRevealStage), 'aristotle-lyceum-ur'),
  'plato-ur-cinematic': exclusive(() => import('./cinematics/PlatoRevealStage').then((module) => module.PlatoRevealStage), 'plato-academy-ur'),
  'confucius-ur-cinematic': exclusive(() => import('./cinematics/ConfuciusRevealStage').then((module) => module.ConfuciusRevealStage), 'confucius-analects-ur'),
  'marx-ur-cinematic': exclusive(() => import('./cinematics/MarxRevealStage').then((module) => module.MarxRevealStage), 'marx-kapital-ur'),
  'buddha-ur-cinematic': exclusive(() => import('./cinematics/BuddhaRevealStage').then((module) => module.BuddhaRevealStage), 'buddha-bodhi-ur'),
  'jesus-ur-cinematic': exclusive(() => import('./cinematics/JesusRevealStage').then((module) => module.JesusRevealStage), 'jesus-lux-ur'),
  'muhammad-ur-cinematic': exclusive(() => import('./cinematics/MuhammadRevealStage').then((module) => module.MuhammadRevealStage), 'muhammad-noor-ur'),
  'davinci-ur-cinematic': exclusive(() => import('./cinematics/DaVinciRevealStage').then((module) => module.DaVinciRevealStage), 'davinci-codex-ur'),
  'bach-ur-cinematic': exclusive(() => import('./cinematics/BachRevealStage').then((module) => module.BachRevealStage), 'bach-fugue-ur'),
  'shakespeare-ur-cinematic': exclusive(() => import('./cinematics/ShakespeareRevealStage').then((module) => module.ShakespeareRevealStage), 'shakespeare-folio-ur'),
  'gutenberg-ur-cinematic': exclusive(() => import('./cinematics/GutenbergRevealStage').then((module) => module.GutenbergRevealStage), 'gutenberg-press-ur'),
  'turing-ur-cinematic': exclusive(() => import('./cinematics/TuringRevealStage').then((module) => module.TuringRevealStage), 'turing-machine-ur'),
  'qinshihuang-ur-cinematic': exclusive(() => import('./cinematics/QinShiHuangRevealStage').then((module) => module.QinShiHuangRevealStage), 'qinshihuang-empire-ur'),
  'genghiskhan-ur-cinematic': exclusive(() => import('./cinematics/GenghisKhanRevealStage').then((module) => module.GenghisKhanRevealStage), 'genghiskhan-steppe-ur'),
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
