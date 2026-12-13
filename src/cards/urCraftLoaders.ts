import { INITIAL_UR_CRAFTS } from 'virtual:ur-craft-bootstrap';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { CharacterCardCraftSpec } from './cardCraftRegistry';

export type UrCraftLoader = () => Promise<CharacterCardCraftSpec>;

/**
 * Lazy on-demand module loaders for all 18 bespoke UR flagship crafts.
 * Isolated from SSR / SR / R / N craft factories so startup views (`DrawStageView`,
 * `UrTheaterModal`, `revealRegistry`) can preload UR craft chunks without pulling
 * card-plate SVG factories into the main entry chunk.
 */
export const UR_CRAFT_LOADERS: Record<string, UrCraftLoader> = {
  'aristotle-lyceum-ur': () => import('./crafts/AristotleURCraft').then((m) => m.ARISTOTLE_UR_CRAFT),
  'bach-fugue-ur': () => import('./crafts/BachURCraft').then((m) => m.BACH_UR_CRAFT),
  'buddha-bodhi-ur': () => import('./crafts/BuddhaURCraft').then((m) => m.BUDDHA_UR_CRAFT),
  'confucius-analects-ur': () => import('./crafts/ConfuciusURCraft').then((m) => m.CONFUCIUS_UR_CRAFT),
  'darwin-origin-ur': () => import('./crafts/DarwinURCraft').then((m) => m.DARWIN_UR_CRAFT),
  'davinci-codex-ur': () => import('./crafts/DaVinciURCraft').then((m) => m.DAVINCI_UR_CRAFT),
  'einstein-relativity-ur': () => import('./crafts/EinsteinURCraft').then((m) => m.EINSTEIN_UR_CRAFT),
  'euclid-elements-ur': () => import('./crafts/EuclidURCraft').then((m) => m.EUCLID_UR_CRAFT),
  'genghiskhan-steppe-ur': () => import('./crafts/GenghisKhanURCraft').then((m) => m.GENGHISKHAN_UR_CRAFT),
  'gutenberg-press-ur': () => import('./crafts/GutenbergURCraft').then((m) => m.GUTENBERG_UR_CRAFT),
  'jesus-lux-ur': () => import('./crafts/JesusURCraft').then((m) => m.JESUS_UR_CRAFT),
  'marx-kapital-ur': () => import('./crafts/MarxURCraft').then((m) => m.MARX_UR_CRAFT),
  'muhammad-noor-ur': () => import('./crafts/MuhammadURCraft').then((m) => m.MUHAMMAD_UR_CRAFT),
  'newton-principia-ur': () => import('./crafts/NewtonURCraft').then((m) => m.NEWTON_UR_CRAFT),
  'plato-academy-ur': () => import('./crafts/PlatoURCraft').then((m) => m.PLATO_UR_CRAFT),
  'qinshihuang-empire-ur': () => import('./crafts/QinShiHuangURCraft').then((m) => m.QINSHIHUANG_UR_CRAFT),
  'shakespeare-folio-ur': () => import('./crafts/ShakespeareURCraft').then((m) => m.SHAKESPEARE_UR_CRAFT),
  'turing-machine-ur': () => import('./crafts/TuringURCraft').then((m) => m.TURING_UR_CRAFT),
};

const CRAFT_REGISTRY: Record<string, CharacterCardCraftSpec> = {
  ...INITIAL_UR_CRAFTS,
};

const pendingCraftLoads = new Map<string, Promise<CharacterCardCraftSpec | null>>();
const craftListeners = new Set<() => void>();
let registryVersion = 0;

function notifyCraftListeners(): void {
  registryVersion += 1;
  for (const listener of craftListeners) {
    listener();
  }
}

export function subscribeCraftRegistry(listener: () => void): () => void {
  craftListeners.add(listener);
  return () => {
    craftListeners.delete(listener);
  };
}

export function getCraftRegistryVersion(): number {
  return registryVersion;
}

export function getRegisteredCardCraft(craftId?: string): CharacterCardCraftSpec | null {
  if (!craftId || !Object.hasOwn(CRAFT_REGISTRY, craftId)) return null;
  return CRAFT_REGISTRY[craftId];
}

export function registerCharacterCardCraft(spec: CharacterCardCraftSpec): void {
  CRAFT_REGISTRY[spec.id] = spec;
  notifyCraftListeners();
}

export function hasLoadedUrCraft(craftId?: string): boolean {
  return Boolean(craftId && Object.hasOwn(CRAFT_REGISTRY, craftId));
}

export function needsAsyncUrCraft(craftId?: string): boolean {
  return Boolean(
    craftId && !Object.hasOwn(CRAFT_REGISTRY, craftId) && Object.hasOwn(UR_CRAFT_LOADERS, craftId)
  );
}

/**
 * Dynamically loads and caches a single UR craft module by its `cardCraftId`.
 * Deduplicates concurrent requests and clears failed promises so subsequent retries recover cleanly.
 */
export function loadUrCraftById(craftId: string): Promise<CharacterCardCraftSpec | null> {
  if (Object.hasOwn(CRAFT_REGISTRY, craftId)) {
    return Promise.resolve(CRAFT_REGISTRY[craftId]);
  }
  if (!Object.hasOwn(UR_CRAFT_LOADERS, craftId)) {
    return Promise.resolve(null);
  }
  const existing = pendingCraftLoads.get(craftId);
  if (existing) return existing;

  const loader = UR_CRAFT_LOADERS[craftId];
  const promise = loader()
    .then((spec) => {
      pendingCraftLoads.delete(craftId);
      CRAFT_REGISTRY[spec.id] = spec;
      if (spec.id !== craftId) {
        CRAFT_REGISTRY[craftId] = spec;
      }
      notifyCraftListeners();
      return spec;
    })
    .catch((error: unknown) => {
      pendingCraftLoads.delete(craftId);
      throw error;
    });

  pendingCraftLoads.set(craftId, promise);
  return promise;
}

/** Fire-and-forget preload helper that safely swallows transient prefetch errors. */
export function preloadUrCraftById(craftId?: string): Promise<CharacterCardCraftSpec | null> {
  if (!craftId || Object.hasOwn(CRAFT_REGISTRY, craftId) || !Object.hasOwn(UR_CRAFT_LOADERS, craftId)) {
    return Promise.resolve(
      craftId && Object.hasOwn(CRAFT_REGISTRY, craftId) ? CRAFT_REGISTRY[craftId] : null
    );
  }
  return loadUrCraftById(craftId).catch(() => null);
}

export function preloadCharacterCardCraft(
  character?: CharacterCardDefinition | null
): Promise<CharacterCardCraftSpec | null> {
  return preloadUrCraftById(character?.cardCraftId);
}

export function preloadCharacterCardCrafts(characters: readonly CharacterCardDefinition[]): void {
  for (const character of characters) {
    if (character.cardCraftId && !Object.hasOwn(CRAFT_REGISTRY, character.cardCraftId)) {
      void preloadUrCraftById(character.cardCraftId);
    }
  }
}
