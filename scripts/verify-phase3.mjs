import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false } });

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

try {
  const { CHARACTER_BONDS, CHARACTER_CATALOG, CHARACTER_MAP, RARITY_DISPLAY_META } =
    await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
  const { PACKS, PACK_MAP } = await vite.ssrLoadModule('/src/config/packs.ts');
  const { buildCollectionPool, drawFromPack, planPackDraw } = await vite.ssrLoadModule('/src/engine/packDraw.ts');
  const { normalizeOwnedCounts } = await vite.ssrLoadModule('/src/hooks/useMuseumGameState.ts');
  const { buildDefaultPositions } = await vite.ssrLoadModule('/src/components/BondConstellationGraph.tsx');

  const distribution = {};
  for (const character of CHARACTER_CATALOG) {
    distribution[character.rarity] = (distribution[character.rarity] ?? 0) + 1;
    assert.equal(character.stats.length, 5, character.id);
    assert.equal(character.milestones.length, 3, character.id);
    await readFile(new URL('../public/' + character.portraitUrl.slice(2), import.meta.url));
  }
  assert.deepEqual(distribution, { UR: 18, SSR: 35, SR: 40, R: 50, N: 55, EX: 2 });
  assert.equal(new Set(CHARACTER_CATALOG.map((c) => c.id)).size, 200);
  assert.equal(new Set(CHARACTER_CATALOG.map((c) => c.number)).size, 200);
  assert.equal(new Set(CHARACTER_CATALOG.map((c) => c.name)).size, 200);
  assert.equal(CHARACTER_MAP['CHAR-018'].rarity, 'R');

  const credits = JSON.parse(await readFile(new URL('../public/portraits/phase3/credits.json', import.meta.url), 'utf8'));
  assert.equal(credits.length, 140);
  const hashes = new Set();
  for (const credit of credits) {
    assert.equal(CHARACTER_MAP[credit.id].portraitUrl, './' + credit.localPath);
    assert.match(credit.historicalReference, /^https:\/\//);
    if (credit.createdWith) {
      assert.equal(CHARACTER_MAP[credit.id].portraitCaption, '后世想象｜非历史肖像');
    } else {
      assert.ok(credit.license && credit.artist);
      assert.match(credit.filePage, /^https:\/\/commons\.wikimedia\.org\//);
    }
    const bytes = await readFile(new URL('../public/' + credit.localPath, import.meta.url));
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', credit.id);
    hashes.add(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(hashes.size, credits.length);
  for (const bond of CHARACTER_BONDS) {
    const members = new Set(bond.characterIds);
    assert.equal(members.size, bond.characterIds.length, bond.id);
    assert.ok(bond.characterIds.every((id) => CHARACTER_MAP[id]), bond.id);
    assert.ok(bond.edges.every(([a,b]) => a !== b && members.has(a) && members.has(b)), bond.id);
  }
  assert.equal(new Set(CHARACTER_BONDS.map((bond) => [...bond.characterIds].sort().join(','))).size, CHARACTER_BONDS.length);
  const positions = buildDefaultPositions();
  assert.equal(Object.keys(positions).length, 200);
  assert.equal(new Set(Object.values(positions).map(({ x, y }) => x + ',' + y)).size, 200);
  console.log('PASS 200 characters, all portrait paths and 140 credits, bond references and star-map positions.');

  const mini = PACK_MAP['omni-mini'];
  const oneCard = { ...mini, cardsPerPack: 1 };
  const full = buildCollectionPool({});
  const tiers = ['N', 'R', 'SR', 'SSR', 'UR', 'EX'];
  const finishes = ['standard', 'holo', 'gilded', 'anomaly'];
  // rollFinish reserves anomaly for EX. A non-EX anomaly roll becomes gilded.
  function minimumFinish(slot, rarity) {
    return slot.minFinish === 'anomaly' && rarity !== 'EX' ? 'gilded' : slot.minFinish;
  }
  // Results are sorted. A slot may have several candidates but each card can satisfy only one slot.
  function matchesGuarantees(cards, [slot, ...rest]) {
    if (!slot) return true;
    return cards.some(({ character, finish }, index) =>
      (!slot.exactRarity || character.rarity === slot.exactRarity) &&
      (!slot.minRarity || tiers.indexOf(character.rarity) >= tiers.indexOf(slot.minRarity)) &&
      (!slot.minFinish || finishes.indexOf(finish) >= finishes.indexOf(minimumFinish(slot, character.rarity))) &&
      matchesGuarantees(cards.filter((_, i) => i !== index), rest));
  }
  const rng = randomFrom(20261213);
  for (const pack of PACKS) {
    const drawPlan = planPackDraw(pack, full);
    assert.equal(drawPlan.count, pack.cardsPerPack, pack.id);
    for (let trial = 0; trial < 50; trial++) {
      const cards = drawFromPack(pack, full, drawPlan, rng);
      assert.equal(new Set(cards.map(c => c.character.id)).size, pack.cardsPerPack, pack.id);
      assert.ok(cards.every(({ character, finish }) => (character.rarity === 'EX') === (finish === 'anomaly')));
      assert.ok(matchesGuarantees(cards, drawPlan.guarantees), pack.id);
    }
  }
  console.log('PASS', PACKS.length, 'packs x 50 full-pool draws, uniqueness and guarantees.');
  const plan = planPackDraw(oneCard, full);
  assert.equal(plan.count, 1);
  const random = randomFrom(1348134);
  const frequency = {};
  for (let i = 0; i < 20000; i++) {
    const [{ character }] = drawFromPack(oneCard, full, plan, random);
    frequency[character.rarity] = (frequency[character.rarity] ?? 0) + 1;
  }
  for (const [rarity, meta] of Object.entries(RARITY_DISPLAY_META)) {
    assert.ok(Math.abs(frequency[rarity] / 20000 - meta.weight / 100) < 0.012, rarity);
  }

  const rp = buildCollectionPool(Object.fromEntries(CHARACTER_CATALOG
    .filter((c) => c.rarity !== 'R' && c.rarity !== 'SSR').map((c) => [c.id, 1])));
  const reducedPlan = planPackDraw(oneCard, rp);
  let rare = 0;
  for (let i = 0; i < 10000; i++) {
    const [{ character }] = drawFromPack(oneCard, rp, reducedPlan, random);
    assert.ok(character.rarity === 'R' || character.rarity === 'SSR');
    if (character.rarity === 'R') rare++;
  }
  assert.ok(Math.abs(rare / 10000 - 30 / 37) < 0.016);
  console.log('PASS 30,000 rarity draws: configured distribution and renormalization.');

  const collection = {};
  let packsOpened = 0;
  while (Object.keys(collection).length < 200) {
    const pool = buildCollectionPool(collection);
    const drawPlan = planPackDraw(mini, pool);
    assert.equal(drawPlan.count, Math.min(3, 200 - Object.keys(collection).length));
    const cards = drawFromPack(mini, pool, drawPlan, random);
    assert.equal(cards.length, drawPlan.count);
    const ids = cards.map((card) => card.character.id);
    assert.equal(ids.length, new Set(ids).size);
    for (const id of ids) {
      assert.equal(collection[id], undefined);
      collection[id] = 1;
    }
    packsOpened++;
  }
  assert.equal(packsOpened, 67);
  assert.equal(planPackDraw(mini, buildCollectionPool(collection)), 'complete');

  const crown = PACK_MAP['level-gold-sovereign'];
  const unowned = ['CHAR-001', 'CHAR-404A', 'CHAR-018'];
  const reserved = buildCollectionPool(Object.fromEntries(CHARACTER_CATALOG
    .filter((c) => !unowned.includes(c.id)).map((c) => [c.id, 1])));
  const crownPlan = planPackDraw(crown, reserved);
  assert.equal(crownPlan.count, 3);
  const crownCards = drawFromPack(crown, reserved, crownPlan, () => 0.99999);
  assert.deepEqual(new Set(crownCards.map((c) => c.character.id)), new Set(unowned));
  assert.equal(crownCards.find((c) => c.character.id === 'CHAR-001').finish, 'gilded');
  assert.equal(planPackDraw(crown, { ...reserved, UR: [] }), 'guarantee');

  const exactEx = PACK_MAP['ach-404-breach'];
  assert.equal(planPackDraw(exactEx, { ...full, EX: [] }), 'guarantee');
  const singularity = PACK_MAP['mystery-singularity'];
  const withoutOrdinary = { ...full, SR: [], SSR: [], UR: [], EX: [] };
  assert.equal(planPackDraw(singularity, withoutOrdinary), 'guarantee');
  console.log('PASS unique collection through exhaustion, partial capacity, exact UR and EX guarantees.');

  const legacy = {
    version: 2,
    xp: 471,
    coins: 731,
    packsOpened: 22,
    ownedCounts: { 'CHAR-018': 8, 'CHAR-056': 2, 'CHAR-001': 1 },
    ownedFinishes: { 'CHAR-018': ['standard', 'holo', 'gilded'], 'CHAR-056': ['gilded'] },
    claimedAchievementIds: ['collection-10'],
  };
  const upgraded = normalizeOwnedCounts(legacy);
  assert.deepEqual(upgraded.ownedCounts, { 'CHAR-018': 1, 'CHAR-056': 1, 'CHAR-001': 1 });
  assert.equal(legacy.ownedCounts['CHAR-018'], 8);
  assert.deepEqual(upgraded, { ...legacy, ownedCounts: upgraded.ownedCounts });
  assert.strictEqual(normalizeOwnedCounts(upgraded), upgraded);
  console.log('PASS legacy v2 duplicate migration preserves IDs, finishes, balances and rewards.');
} finally {
  await vite.close();
}
