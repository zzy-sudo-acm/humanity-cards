import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false } });

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

try {
  const {
    CHARACTER_BONDS,
    CHARACTER_CATALOG,
    CURATOR_LEVELS,
    MUSEUM_ACHIEVEMENTS,
    RARITY_DISPLAY_META,
    computeCuratorLevel,
  } = await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
  const { PACKS, PACK_MAP } = await vite.ssrLoadModule('/src/config/packs.ts');
  const { buildCollectionPool, drawFromPack, planPackDraw } = await vite.ssrLoadModule(
    '/src/engine/packDraw.ts',
  );
  const {
    collectPendingCelebrations,
    computePackExchangeValue,
    createInitialSave,
    getAchievementMetrics,
    getUnlockedBondIds,
    packPrice,
    parseSave,
    seedAcknowledgementBaseline,
  } = await vite.ssrLoadModule('/src/hooks/useMuseumGameState.ts');

  // =========================================================================
  // 1. STATIC REWARD INTEGRITY CHECKS
  // =========================================================================
  assert.equal(CURATOR_LEVELS.length, 18, 'Curator levels should span Lv.1..Lv.18');
  assert.equal(MUSEUM_ACHIEVEMENTS.length, 34, 'Should have 34 achievements');

  // Verify Lv.1..Lv.10 XP thresholds remain identical to v2 legacy saves
  const legacyXpThresholds = [0, 220, 520, 900, 1380, 1960, 2650, 3500, 4550, 5800];
  for (let i = 0; i < legacyXpThresholds.length; i++) {
    assert.equal(
      CURATOR_LEVELS[i].xpRequired,
      legacyXpThresholds[i],
      `Lv.${i + 1} XP threshold must remain backward compatible`,
    );
  }

  // Verify endgame pinnacles NEVER hand out dead packs
  for (const id of ['ach-collect-all', 'ach-ur-all', 'ach-bonds-all']) {
    const ach = MUSEUM_ACHIEVEMENTS.find((a) => a.id === id);
    assert.ok(ach, `Missing pinnacle achievement ${id}`);
    assert.equal(ach.rewardPackId, undefined, `${id} must not grant unusable pack`);
    assert.equal(ach.celebrationTier, 'grand', `${id} should be grand tier`);
    assert.ok(ach.rewardTitle && ach.rewardBadgeName, `${id} should award title + badge`);
  }
  for (const lvlNum of [16, 17, 18]) {
    const lvl = CURATOR_LEVELS.find((l) => l.level === lvlNum);
    assert.equal(lvl.rewardPackId, undefined, `Lv.${lvlNum} must not grant unusable pack`);
    assert.ok(lvl.rewardTitle && lvl.rewardBadgeName, `Lv.${lvlNum} should award title + badge`);
  }
  const bond404 = CHARACTER_BONDS.find((b) => b.id === 'bond-sector-404');
  assert.notEqual(
    bond404.rewardPackId,
    'ach-404-breach',
    'bond-sector-404 must not grant impossible-to-open ach-404-breach pack',
  );
  console.log('PASS static reward integrity (Lv.1-18, 34 achievements, 0 dead endgame packs).');

  // =========================================================================
  // 2. LEGACY V2 SAVE MIGRATION & ZERO HISTORICAL REPLAY CHECK
  // =========================================================================
  const legacyRaw = JSON.stringify({
    version: 2,
    coins: 2450,
    xp: 6100, // Lv.10 under legacy & new
    packsOpened: 18,
    ownedCounts: {
      'CHAR-001': 3,
      'CHAR-005': 2,
      'CHAR-013': 1,
      'CHAR-016': 1,
      'CHAR-017': 1,
      'CHAR-002': 1,
      'CHAR-006': 1,
      'CHAR-009': 1,
      'CHAR-040': 1,
      'CHAR-074': 1,
      'CHAR-075': 1,
      'CHAR-020': 1,
      'CHAR-022': 1,
    },
    ownedFinishes: { 'CHAR-001': ['gilded'], 'CHAR-005': ['holo'] },
    packInventory: { 'level-gold-sovereign': 1, 'omni-standard': 2 },
    openedPackIds: ['omni-standard', 'omni-mini', 'level-bronze-curio', 'craft-holo-prism', 'domain-math-science'],
    rotatingShelfIds: ['region-east-asia', 'craft-holo-prism', 'craft-gilded-atelier', 'spec-anomaly-404'],
    claimedLevelRewards: [1, 2, 3, 4, 5],
    claimedBondIds: ['bond-athens-golden'],
    claimedAchievementIds: ['ach-first-rip', 'ach-collect-5'],
    // Note: NO Phase 4 fields at all!
  });

  const migrated = parseSave(legacyRaw);
  assert.ok(migrated, 'Legacy v2 save must parse cleanly');
  assert.equal(migrated.coins, 2450);
  assert.equal(migrated.xp, 6100);
  assert.equal(migrated.ownedCounts['CHAR-001'], 1, 'Duplicate counts clamped to 1');
  assert.deepEqual(migrated.ownedFinishes['CHAR-001'], ['gilded'], 'Finishes preserved');
  assert.deepEqual(migrated.packInventory, { 'level-gold-sovereign': 1, 'omni-standard': 2 });
  assert.deepEqual(migrated.claimedAchievementIds, ['ach-first-rip', 'ach-collect-5']);
  // CRITICAL: Zero historical achievements/bonds/levels replay upon upgrading!
  const legacyPending = collectPendingCelebrations(migrated);
  assert.equal(
    legacyPending.length,
    0,
    `Legacy v2 save must produce 0 celebration replays on upgrade, got ${legacyPending.length}`,
  );
  // Yet unclaimed achievements (like ach-collect-12 or ach-newton-summon) remain claimable!
  assert.equal(migrated.claimedAchievementIds.includes('ach-newton-summon'), false);
  console.log('PASS legacy v2 migration: preserves inventory/finishes/claims with 0 historical popup replay.');

  // =========================================================================
  // 3. REFRESH RECOVERY CHECK (unacknowledged event persists across reload)
  // =========================================================================
  const fresh = createInitialSave();
  assert.equal(collectPendingCelebrations(fresh).length, 0, 'Fresh initial save starts quiet');
  const afterFirstDraw = {
    ...fresh,
    packsOpened: 1,
    ownedCounts: { ...fresh.ownedCounts, 'CHAR-001': 1 },
    xp: fresh.xp + 300,
  };
  const pendingBeforeReload = collectPendingCelebrations(afterFirstDraw);
  assert.ok(pendingBeforeReload.some((e) => e.achievementId === 'ach-first-rip'));
  assert.ok(pendingBeforeReload.some((e) => e.achievementId === 'ach-newton-summon'));
  assert.ok(pendingBeforeReload.some((e) => e.levelNum === 3));

  const reloaded = parseSave(JSON.stringify(afterFirstDraw));
  const pendingAfterReload = collectPendingCelebrations(reloaded);
  assert.deepEqual(
    pendingAfterReload.map((e) => e.uid),
    pendingBeforeReload.map((e) => e.uid),
    'Unacknowledged celebrations must survive browser refresh identically',
  );
  console.log('PASS refresh recovery: unacknowledged celebrations survive save/reload intact.');

  // =========================================================================
  // 4. FULL-LIFECYCLE 0 -> 200 ECONOMY SIMULATION (3 PLAYER STRATEGIES)
  // =========================================================================
  function grantPackOrConvert(save, rewardPackId, stats) {
    if (!rewardPackId) return;
    const pack = PACK_MAP[rewardPackId];
    const plan = planPackDraw(pack, buildCollectionPool(save.ownedCounts));
    if (typeof plan === 'string' || plan.count < pack.cardsPerPack) {
      const coins = computePackExchangeValue(pack);
      save.coins += coins;
      stats.autoConvertedPacks += 1;
      stats.autoConvertedCoins += coins;
      return;
    }
    save.packInventory[rewardPackId] = (save.packInventory[rewardPackId] ?? 0) + 1;
    stats.rewardPacksGranted += 1;
  }

  function claimAllAvailableRewards(save, stats) {
    let changed = true;
    while (changed) {
      changed = false;
      const lvl = computeCuratorLevel(save.xp).current.level;
      const bonds = getUnlockedBondIds(save.ownedCounts);
      const metrics = getAchievementMetrics(save, lvl, bonds.size);

      for (const l of CURATOR_LEVELS) {
        if (l.level > 1 && l.level <= lvl && !save.claimedLevelRewards.includes(l.level)) {
          save.claimedLevelRewards.push(l.level);
          save.coins += l.rewardCoins;
          stats.levelCoins += l.rewardCoins;
          grantPackOrConvert(save, l.rewardPackId, stats);
          changed = true;
        }
      }
      for (const b of CHARACTER_BONDS) {
        if (bonds.has(b.id) && !save.claimedBondIds.includes(b.id)) {
          save.claimedBondIds.push(b.id);
          save.coins += b.rewardCoins;
          save.xp += b.rewardXp;
          stats.bondCoins += b.rewardCoins;
          grantPackOrConvert(save, b.rewardPackId, stats);
          changed = true;
        }
      }
      for (const a of MUSEUM_ACHIEVEMENTS) {
        if (a.getValue(metrics) >= a.target && !save.claimedAchievementIds.includes(a.id)) {
          save.claimedAchievementIds.push(a.id);
          save.coins += a.rewardCoins;
          save.xp += a.rewardXp;
          stats.achCoins += a.rewardCoins;
          grantPackOrConvert(save, a.rewardPackId, stats);
          changed = true;
        }
      }
    }
  }

  function simulateRun(name, seed, pickPurchasedPack) {
    const rand = randomFrom(seed);
    const save = seedAcknowledgementBaseline(createInitialSave());
    const stats = {
      stipends: 0,
      rewardPacksGranted: 0,
      autoConvertedPacks: 0,
      autoConvertedCoins: 0,
      manualExchangedPacks: 0,
      levelCoins: 0,
      bondCoins: 0,
      achCoins: 0,
      spentCoins: 0,
      minCoins: save.coins,
      maxCoins: save.coins,
      checkpoints: {},
    };

    const recordCheckpoint = (n) => {
      for (const target of [25, 50, 100, 150, 200]) {
        if (n >= target && !stats.checkpoints[target]) {
          stats.checkpoints[target] = {
            owned: n,
            packs: save.packsOpened,
            lvl: computeCuratorLevel(save.xp).current.level,
            xp: save.xp,
            coins: save.coins,
            bonds: getUnlockedBondIds(save.ownedCounts).size,
            achs: save.claimedAchievementIds.length,
            stipends: stats.stipends,
          };
        }
      }
    };

    claimAllAvailableRewards(save, stats);
    let guard = 0;

    while (Object.keys(save.ownedCounts).length < 200) {
      guard += 1;
      assert.ok(guard < 500, `${name} exceeded loop guard — possible economy deadlock`);

      const pool = buildCollectionPool(save.ownedCounts);
      let chosenPackId = null;
      let usesInventory = false;
      let plan = null;

      // 1. Exchange any inventory packs that have become unopenable due to exhaustion/partial capacity
      for (const [pid, qty] of Object.entries({ ...save.packInventory })) {
        if (!qty || qty <= 0) continue;
        const p = PACK_MAP[pid];
        const pl = planPackDraw(p, pool);
        if (typeof pl === 'string' || pl.count < p.cardsPerPack) {
          save.coins += computePackExchangeValue(p) * qty;
          delete save.packInventory[pid];
          stats.manualExchangedPacks += qty;
        }
      }

      // 2. Open valid inventory reward packs first
      for (const [pid, qty] of Object.entries(save.packInventory)) {
        if (!qty || qty <= 0) continue;
        const p = PACK_MAP[pid];
        const pl = planPackDraw(p, pool);
        if (typeof pl !== 'string' && pl.count === p.cardsPerPack) {
          chosenPackId = pid;
          usesInventory = true;
          plan = pl;
          break;
        }
      }

      // 3. Otherwise buy a pack per player strategy (or claim stipend if broke)
      if (!chosenPackId) {
        const candidateId = pickPurchasedPack(save, pool, rand);
        const pack = PACK_MAP[candidateId];
        const pl = planPackDraw(pack, pool);
        if (typeof pl !== 'string') {
          const cost = packPrice(pack, pl.count);
          if (save.coins >= cost) {
            chosenPackId = candidateId;
            plan = pl;
          }
        }
        // Fallback to omni-standard or omni-mini if preferred pack is unaffordable/exhausted
        if (!chosenPackId) {
          for (const fallbackId of ['omni-standard', 'omni-mini']) {
            const p = PACK_MAP[fallbackId];
            const pl2 = planPackDraw(p, pool);
            if (typeof pl2 !== 'string') {
              const cost = packPrice(p, pl2.count);
              if (save.coins >= cost) {
                chosenPackId = fallbackId;
                plan = pl2;
                break;
              }
            }
          }
        }
        // Still cannot afford omni-mini -> claim free museum stipend (+600 coins)
        if (!chosenPackId) {
          save.coins += 600;
          stats.stipends += 1;
          continue;
        }
      }

      const pack = PACK_MAP[chosenPackId];
      const cost = usesInventory ? 0 : packPrice(pack, plan.count);
      save.coins -= cost;
      stats.spentCoins += cost;
      if (usesInventory) {
        const q = save.packInventory[chosenPackId] ?? 0;
        if (q <= 1) delete save.packInventory[chosenPackId];
        else save.packInventory[chosenPackId] = q - 1;
      }

      const drawn = drawFromPack(pack, pool, plan, rand);
      for (const { character, finish } of drawn) {
        assert.equal(save.ownedCounts[character.id], undefined, 'No duplicate cards allowed');
        save.ownedCounts[character.id] = 1;
        save.ownedFinishes[character.id] = [finish];
        save.xp += RARITY_DISPLAY_META[character.rarity].newXp;
      }
      save.xp += Math.floor((35 * drawn.length) / pack.cardsPerPack);
      save.packsOpened += 1;
      if (!save.openedPackIds.includes(chosenPackId)) {
        save.openedPackIds.push(chosenPackId);
      }

      claimAllAvailableRewards(save, stats);
      stats.minCoins = Math.min(stats.minCoins, save.coins);
      stats.maxCoins = Math.max(stats.maxCoins, save.coins);
      recordCheckpoint(Object.keys(save.ownedCounts).length);
    }

    // Final sweep: exchange any leftover dead inventory packs at 200/200
    const finalPool = buildCollectionPool(save.ownedCounts);
    for (const [pid, qty] of Object.entries({ ...save.packInventory })) {
      if (!qty) continue;
      const p = PACK_MAP[pid];
      assert.equal(planPackDraw(p, finalPool), 'complete');
      save.coins += computePackExchangeValue(p) * qty;
      delete save.packInventory[pid];
      stats.manualExchangedPacks += qty;
    }
    claimAllAvailableRewards(save, stats);
    recordCheckpoint(200);

    // At 200/200, ZERO inventory packs should remain unopenable
    assert.equal(Object.keys(save.packInventory).length, 0, `${name}: leftover dead packs at 200/200`);
    const finalLevel = computeCuratorLevel(save.xp).current.level;
    const finalBonds = getUnlockedBondIds(save.ownedCounts).size;
    assert.equal(finalBonds, CHARACTER_BONDS.length, `${name}: all 39 bonds unlocked at 200/200`);

    console.log(`\n=== Strategy: ${name} ===`);
    console.log(
      `Final: 200/200 | Packs=${save.packsOpened} | Lv.${finalLevel} (${save.xp} XP) | Coins=${save.coins} (min=${stats.minCoins}, max=${stats.maxCoins}) | Stipends=${stats.stipends}`,
    );
    console.log(
      `Income: Levels=${stats.levelCoins}, Bonds=${stats.bondCoins}, Achs=${stats.achCoins}, AutoConv=${stats.autoConvertedCoins} (${stats.autoConvertedPacks}p), ManualExch=${stats.manualExchangedPacks}p | Spent=${stats.spentCoins}`,
    );
    for (const cp of [25, 50, 100, 150, 200]) {
      const c = stats.checkpoints[cp];
      console.log(
        `  @${String(cp).padStart(3)} cards: packs=${String(c.packs).padStart(2)}, Lv.${String(c.lvl).padStart(2)} (${String(c.xp).padStart(5)} XP), coins=${String(c.coins).padStart(4)}, bonds=${String(c.bonds).padStart(2)}/39, achs=${String(c.achs).padStart(2)}/34, stipends=${c.stipends}`,
      );
    }

    return { save, stats, finalLevel };
  }

  // Strategy A: Standard/Pocket collector
  const runA = simulateRun('A. Standard Collector (omni-standard)', 20260401, () => 'omni-standard');

  // Strategy B: Balanced Themed Explorer (rotates domain/era/region + standard)
  const themedPool = PACKS.filter(
    (p) => p.cost > 0 && p.cost <= 360 && p.id !== 'omni-mini',
  ).map((p) => p.id);
  const runB = simulateRun('B. Balanced Explorer (themed/domain/standard)', 20260402, (save, pool, rand) => {
    const valid = themedPool.filter((id) => typeof planPackDraw(PACK_MAP[id], pool) !== 'string');
    if (valid.length === 0) return 'omni-standard';
    return valid[Math.floor(rand() * valid.length)];
  });

  // Strategy C: Luxury / Gilded Collector (omni-deluxe, prestige SSR, gilded atelier)
  const luxuryOrder = ['craft-gilded-atelier', 'tier-prestige-ssr', 'omni-deluxe', 'craft-holo-prism'];
  const runC = simulateRun('C. Luxury Gilded Collector (high-cost packs)', 20260403, (save, pool, rand) => {
    const valid = luxuryOrder.filter((id) => {
      const p = PACK_MAP[id];
      const pl = planPackDraw(p, pool);
      return typeof pl !== 'string' && save.coins >= packPrice(p, pl.count);
    });
    if (valid.length === 0) return 'omni-standard';
    return valid[Math.floor(rand() * valid.length)];
  });

  // Verify reasonable progression bounds across all 3 runs
  for (const [label, run] of [
    ['A', runA],
    ['B', runB],
    ['C', runC],
  ]) {
    assert.ok(run.finalLevel >= 16, `Strategy ${label} should reach at least Lv.16 by 200/200 (got ${run.finalLevel})`);
    assert.ok(run.stats.checkpoints[50].lvl <= 11, `Strategy ${label} shouldn't hit max level at 50 cards`);
    assert.ok(run.stats.checkpoints[100].lvl <= 15, `Strategy ${label} shouldn't hit max level at 100 cards`);
  }

  console.log('\nPASS full-lifecycle 0->200 economy simulation across all 3 strategies.');
} finally {
  await vite.close();
}
