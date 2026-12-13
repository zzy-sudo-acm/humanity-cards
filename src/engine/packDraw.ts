import { CHARACTER_CATALOG, RARITY_DISPLAY_META } from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import type { CardFinish, PackDefinition } from '../types/game';

const RARITIES: CharacterRarity[] = ['N', 'R', 'SR', 'SSR', 'UR', 'EX'];
const FINISHES: CardFinish[] = ['standard', 'holo', 'gilded', 'anomaly'];
const FINISH_WEIGHTS = { standard: 0.72, holo: 0.21, gilded: 0.06, anomaly: 0.01 };
const rarityRank = (rarity: CharacterRarity) => RARITIES.indexOf(rarity);

type CollectionPool = Record<CharacterRarity, CharacterCardDefinition[]>;
type Guarantee = NonNullable<PackDefinition['poolRule']['guaranteedSlots']>[number];
export type DrawBlock = 'complete' | 'guarantee' | 'capacity';

export interface PackDrawPlan {
  count: number;
  guarantees: Guarantee[];
  rarityWeights: Record<CharacterRarity, number>;
}

export interface PackPull {
  character: CharacterCardDefinition;
  finish: CardFinish;
}

export function buildCollectionPool(ownedCounts: Record<string, number>): CollectionPool {
  const pool: CollectionPool = { N: [], R: [], SR: [], SSR: [], UR: [], EX: [] };
  for (const character of CHARACTER_CATALOG) {
    if (!(ownedCounts[character.id] > 0)) pool[character.rarity].push(character);
  }
  return pool;
}

function eligibleRarities(
  weights: PackDrawPlan['rarityWeights'],
  guarantee?: Guarantee,
): CharacterRarity[] {
  if (guarantee?.exactRarity) return [guarantee.exactRarity];
  const minimum = guarantee?.minRarity ? rarityRank(guarantee.minRarity) : 0;
  return RARITIES.filter((rarity) => rarityRank(rarity) >= minimum && weights[rarity] > 0);
}

export function planPackDraw(pack: PackDefinition, pool: CollectionPool): PackDrawPlan | DrawBlock {
  const remaining = Object.fromEntries(RARITIES.map((rarity) => [rarity, pool[rarity].length])) as Record<CharacterRarity, number>;
  if (RARITIES.every((rarity) => remaining[rarity] === 0)) return 'complete';

  const override = pack.poolRule.rarityRateOverride;
  const anomaly = pack.poolRule.seriesWeights.anomaly ?? 1;
  const anomalyBoost = anomaly > 1.5 ? Math.min(2.2, 0.8 + anomaly * 0.18) : 1;
  const rarityWeights = Object.fromEntries(RARITIES.map((rarity) => {
    const weight = override ? (override[rarity] ?? 0) * 100 : RARITY_DISPLAY_META[rarity].weight;
    return [rarity, Math.max(0, weight) * (rarity === 'EX' ? anomalyBoost : 1)];
  })) as PackDrawPlan['rarityWeights'];

  // Exact tiers have first claim. Minimum-tier candidate sets then nest from strict to broad.
  const guarantees = (pack.poolRule.guaranteedSlots ?? [])
    .flatMap((slot) => Array.from({ length: slot.count }, () => slot))
    .sort((a, b) =>
      Number(Boolean(b.exactRarity)) - Number(Boolean(a.exactRarity)) ||
      rarityRank(b.minRarity ?? 'N') - rarityRank(a.minRarity ?? 'N')
    );
  for (const slot of guarantees) {
    const tier = eligibleRarities(rarityWeights, slot).find((rarity) => remaining[rarity] > 0);
    if (!tier) return 'guarantee';
    remaining[tier] -= 1;
  }

  const ordinary = eligibleRarities(rarityWeights).reduce((sum, rarity) => sum + remaining[rarity], 0);
  const count = Math.min(pack.cardsPerPack, guarantees.length + ordinary);
  return count > 0 && guarantees.length <= count ? { count, guarantees, rarityWeights } : 'capacity';
}

function matchesEpoch(era: string, epoch: NonNullable<PackDefinition['poolRule']['eraEpoch']>): boolean {
  // Look only at the first date. An unknown birth date must not turn the death date into a birth year.
  const start = era.split(/\s—\s|·/)[0].trim();
  const match = start.match(/^(?:约)?(?:公元)?(前)?(\d{1,4})(世纪)?/);
  if (!match) return false;
  const value = Number(match[2]);
  const year = (match[1] ? -1 : 1) * (match[3] ? value * 100 - 50 : value);
  if (epoch === 'ancient') return year <= 650;
  if (epoch === 'early-modern') return year >= 1400 && year <= 1919;
  return year >= 1875;
}

function affinity(pack: PackDefinition, character: CharacterCardDefinition): number {
  const rule = pack.poolRule;
  const mentions = (keyword: string) =>
    character.region.includes(keyword) || character.tags.some((tag) => tag.includes(keyword));
  const region = rule.regionKeywords?.some(mentions)
    ? Math.min(4.2, Math.max(1.8, (rule.regionBoost ?? 2.4) * 0.55))
    : 1;
  const tag = rule.tagKeywords?.some((keyword) => mentions(keyword) || character.roles.includes(keyword))
    ? Math.min(2.6, Math.max(1.4, (rule.tagBoost ?? 2) * 0.6))
    : 1;
  const era = rule.eraEpoch && matchesEpoch(character.era, rule.eraEpoch)
    ? Math.min(3.5, Math.max(1.8, (rule.eraBoost ?? 3) * 0.45))
    : 1;
  return Math.max(0.08, (rule.seriesWeights[character.domain] ?? 1) * region * tag * era);
}

function weighted<T>(choices: T[], weight: (choice: T) => number, random: () => number): T {
  const weights = choices.map(weight);
  let roll = random() * weights.reduce((total, amount) => total + amount, 0);
  for (let i = 0; i < choices.length; i++) {
    if (roll < weights[i]) return choices[i];
    roll -= weights[i];
  }
  return choices[choices.length - 1];
}

function rollFinish(
  pack: PackDefinition,
  rarity: CharacterRarity,
  minimum: CardFinish | undefined,
  random: () => number,
): CardFinish {
  if (rarity === 'EX') return 'anomaly';
  if (rarity === 'SSR') return 'gilded';
  const rates = pack.poolRule.finishRateOverride ?? FINISH_WEIGHTS;
  const minRank = minimum ? FINISHES.indexOf(minimum) : 0;
  const choices = FINISHES.filter((finish, index) => index >= minRank && (rates[finish] ?? 0) > 0);
  const rolled = choices.length ? weighted(choices, (finish) => rates[finish] ?? 0, random) : minimum ?? 'standard';
  return rolled === 'anomaly' ? 'gilded' : rolled;
}

export function drawFromPack(
  pack: PackDefinition,
  pool: CollectionPool,
  plan: PackDrawPlan,
  random = Math.random,
): PackPull[] {
  const available = Object.fromEntries(RARITIES.map((rarity) => [rarity, [...pool[rarity]]])) as CollectionPool;
  const cards: PackPull[] = [];

  for (let i = 0; i < plan.count; i++) {
    const slot: Guarantee | undefined = plan.guarantees[i];
    const choices = eligibleRarities(plan.rarityWeights, slot).filter((rarity) => available[rarity].length > 0);
    const rarity = slot?.exactRarity ?? weighted(choices, (tier) => plan.rarityWeights[tier], random);
    const bucket = available[rarity];
    const character = weighted(bucket, (figure) => affinity(pack, figure), random);
    bucket.splice(bucket.indexOf(character), 1);
    cards.push({ character, finish: rollFinish(pack, rarity, slot?.minFinish, random) });
  }

  return cards.sort((a, b) =>
    rarityRank(a.character.rarity) - rarityRank(b.character.rarity) ||
    FINISHES.indexOf(a.finish) - FINISHES.indexOf(b.finish)
  );
}
