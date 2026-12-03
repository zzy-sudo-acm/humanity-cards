import type { CardDefinition, CardSeries, Rarity } from '../types/game';
import { CARDS_MATH } from './cardsMath';
import { CARDS_SCIENCE } from './cardsScience';
import { CARDS_ARTS } from './cardsArts';
import { CARDS_HISTORY } from './cardsHistory';
import { CARDS_RELICS } from './cardsRelics';
import { CARDS_MOMENTS } from './cardsMoments';
import { CARDS_ANOMALY } from './cardsAnomaly';

export const BASE_CARDS: CardDefinition[] = [
  ...CARDS_MATH,
  ...CARDS_SCIENCE,
  ...CARDS_ARTS,
  ...CARDS_HISTORY,
  ...CARDS_RELICS,
  ...CARDS_MOMENTS,
  ...CARDS_ANOMALY,
];

export const BASE_CARD_MAP: Record<string, CardDefinition> = BASE_CARDS.reduce(
  (acc, card) => {
    acc[card.id] = card;
    return acc;
  },
  {} as Record<string, CardDefinition>
);

export function getAllCards(customAnomalies: CardDefinition[] = []): CardDefinition[] {
  if (!customAnomalies.length) return BASE_CARDS;
  return [...BASE_CARDS, ...customAnomalies];
}

export function buildCardMap(customAnomalies: CardDefinition[] = []): Record<string, CardDefinition> {
  if (!customAnomalies.length) return BASE_CARD_MAP;
  const map: Record<string, CardDefinition> = { ...BASE_CARD_MAP };
  for (const c of customAnomalies) {
    map[c.id] = c;
  }
  return map;
}

export function getCardsBySeries(
  cards: CardDefinition[],
  series: CardSeries
): CardDefinition[] {
  return cards.filter((c) => c.series === series);
}

export function getCardsByRarity(
  cards: CardDefinition[],
  rarity: Rarity
): CardDefinition[] {
  return cards.filter((c) => c.rarity === rarity);
}
