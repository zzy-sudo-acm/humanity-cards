import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { performanceMetrics, withPreview } from './with-preview.mjs';

async function loadCatalogAndChibiChecks() {
  const vite = await createServer({
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const { CHARACTER_CATALOG } = await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
    const { getChibiProfile } = await vite.ssrLoadModule('/src/cards/chibi/chibiProfiles.ts');

    const chibiChars = CHARACTER_CATALOG.filter(
      (c) => c.rarity === 'SR' || c.rarity === 'R' || c.rarity === 'N'
    );
    assert.equal(chibiChars.length, 145, 'Expected 145 SR/R/N chibi characters');

    const signatures = new Set();
    for (const c of chibiChars) {
      const p1 = getChibiProfile(c);
      const p2 = getChibiProfile(c);
      assert.equal(p1, p2, `Profile cache should return identical reference for ${c.id}`);
      signatures.add(
        `${p1.hairStyle}|${p1.hairColor}|${p1.outfitStyle}|${p1.outfitPrimary}|${p1.hatStyle}|${p1.prop}|${p1.facialHair}|${p1.eyewear}|${p1.eyeStyle}|${p1.accentColor}`
      );
    }
    assert.ok(
      signatures.size >= 130,
      `Expected rich diversity across 145 chibi profiles, got ${signatures.size}`
    );

    const ownedCounts = {};
    const ownedFinishes = {};
    for (const c of CHARACTER_CATALOG) {
      ownedCounts[c.id] = 1;
      ownedFinishes[c.id] =
        c.rarity === 'EX'
          ? ['anomaly']
          : c.rarity === 'SSR'
            ? ['standard', 'holo', 'gilded']
            : ['standard'];
    }
    return {
      chibiCount: chibiChars.length,
      chibiDistinctSignatures: signatures.size,
      fullSave: {
        version: 2,
        coins: 9999,
        xp: 40000,
        packsOpened: 40,
        ownedCounts,
        ownedFinishes,
        packInventory: {},
        openedPackIds: ['omni-standard'],
        rotatingShelfIds: [],
        claimedLevelRewards: [],
        claimedBondIds: [],
        claimedAchievementIds: [],
      },
      nonUrSave: {
        version: 2,
        coins: 9999,
        xp: 4000,
        packsOpened: 10,
        ownedCounts: {
          'CHAR-005': 1, // SSR Galileo (24K gilded)
          'CHAR-011': 1, // SR Tesla (Chibi)
          'CHAR-018': 1, // R (Chibi)
          'CHAR-058': 1, // N (Chibi)
        },
        ownedFinishes: {
          'CHAR-005': ['gilded'],
          'CHAR-011': ['standard'],
          'CHAR-018': ['standard'],
          'CHAR-058': ['standard'],
        },
        packInventory: {},
        openedPackIds: ['omni-standard'],
        rotatingShelfIds: [],
        claimedLevelRewards: [],
        claimedBondIds: [],
        claimedAchievementIds: [],
      },
    };
  } finally {
    await vite.close();
  }
}

async function createSeededPage(browser, url, save, { viewport = { width: 1280, height: 800 }, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion });
  await context.addInitScript((s) => {
    window.localStorage.setItem('humanity_museum_v2_save', JSON.stringify(s));
  }, save);
  const page = await context.newPage();
  const errors = [];
  const fetchedJs = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`HTTP ${res.status()}: ${res.url()}`);
    if (/\.js(\?|$)/.test(res.url())) {
      fetchedJs.push(res.url().split('/').pop());
    }
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { context, page, errors, fetchedJs };
}

const { chibiCount, chibiDistinctSignatures, fullSave, nonUrSave } = await loadCatalogAndChibiChecks();
console.log(`PASS chibi profiles: ${chibiCount} SR/R/N profiles cached (${chibiDistinctSignatures} distinct visual signatures)`);

await withPreview(async (browser, url) => {
  // 1. Dynamic UR craft isolation: opening SR/R/N/SSR must fetch ZERO UR craft chunks
  {
    const { context, page, errors, fetchedJs } = await createSeededPage(browser, url, nonUrSave);
    await page.getByTestId('nav-vault').click();
    await page.getByTestId('collection-vault-view').waitFor();
    await page.waitForLoadState('networkidle');

    // Open SSR Galileo (24K Gilded) and verify gilded foil sweep & zero UR crafts loaded
    await page.getByTestId('vault-card-CHAR-005').click();
    const ssrCard = page.getByTestId('character-card-CHAR-005');
    await ssrCard.waitFor();
    await page.waitForTimeout(200);
    const hasGildedSweep = await ssrCard.locator('.foil-stamp-sweep-reveal').count();
    const hasGildedBeam = await ssrCard.locator('.diagonal-gilded-glint-ssr').count();
    assert.ok(hasGildedSweep >= 1 && hasGildedBeam >= 1, 'SSR card must render animated gilded sweep & beam in normal motion');

    // Check resting & strong foil SVG textures decoded cleanly with naturalWidth > 0
    const ssrImgsOk = await ssrCard.locator('img').evaluateAll(
      (imgs) => imgs.length >= 3 && imgs.every((img) => img.complete && img.naturalWidth > 0)
    );
    assert.equal(ssrImgsOk, true, 'SSR portrait and gilded foil SVG textures must decode cleanly');

    await page.getByTestId('close-vault-modal').click();

    // Open SR Tesla (Chibi) and verify Chibi cached SVG image decoded cleanly
    await page.getByTestId('vault-card-CHAR-011').click();
    const srCard = page.getByTestId('character-card-CHAR-011');
    await srCard.waitFor();
    await page.waitForTimeout(150);
    const chibiOk = await srCard.locator('img').first().evaluate((img) => img.complete && img.naturalWidth > 0);
    assert.equal(chibiOk, true, 'SR Chibi portrait SVG image must decode cleanly');

    const urCraftChunks = fetchedJs.filter((f) => /URCraft-/.test(f));
    assert.deepEqual(
      urCraftChunks,
      [],
      `Non-UR vault/card session must not load UR craft chunks, found: ${urCraftChunks.join(', ')}`
    );
    assert.deepEqual(errors, [], `Unexpected errors in non-UR flow: ${errors.join('; ')}`);
    await context.close();
    console.log('PASS dynamic UR craft isolation: 0 UR craft chunks fetched on SR/R/N/SSR Vault & 3D inspection');
  }

  // 2. On-demand single UR craft loading + error recovery retry
  {
    const singleUrSave = {
      ...nonUrSave,
      ownedCounts: { 'CHAR-001': 1 },
      ownedFinishes: { 'CHAR-001': ['standard'] },
    };
    const { context, page, fetchedJs } = await createSeededPage(browser, url, singleUrSave);
    // Simulate first request for NewtonURCraft failing transiently, then succeeding on retry
    let intercepted = 0;
    await page.route(/NewtonURCraft-.*\.js$/, (route) => {
      intercepted += 1;
      if (intercepted === 1) {
        return route.abort('failed');
      }
      return route.continue();
    });

    await page.getByTestId('nav-vault').click();
    await page.getByTestId('vault-card-CHAR-001').waitFor();
    await page.waitForTimeout(200);
    // Click to open 3D card modal -> triggers retry after first transient failure was cleared
    await page.getByTestId('vault-card-CHAR-001').click();
    const newtonCard = page.getByTestId('character-card-CHAR-001');
    await newtonCard.waitFor();
    await page.waitForFunction(
      () => document.querySelector('[data-testid="character-card-CHAR-001"]')?.getAttribute('data-card-craft') === 'newton-principia-ur',
      null,
      { timeout: 5000 }
    );

    const urCraftChunks = [...new Set(fetchedJs.filter((f) => /URCraft-/.test(f)))];
    assert.equal(urCraftChunks.length, 1, `Expected exactly 1 UR craft chunk (Newton), got: ${urCraftChunks.join(', ')}`);
    assert.match(urCraftChunks[0], /^NewtonURCraft-/, `Expected NewtonURCraft chunk, got ${urCraftChunks[0]}`);
    assert.ok(intercepted >= 2, `Expected retry after transient abort (intercepted=${intercepted})`);
    await context.close();
    console.log(`PASS single UR craft on-demand load + error recovery: fetched only ${urCraftChunks[0]} (retried cleanly after transient failure)`);
  }

  // 3. Reduced motion gilded foil sweep suppression + Constellation true-idle (0 rAF CPU)
  {
    const { context, page, errors } = await createSeededPage(browser, url, fullSave, {
      reducedMotion: 'reduce',
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');

    // Verify SSR gilded foil sweep animation is omitted in reducedMotion
    await page.getByTestId('nav-vault').click();
    await page.getByTestId('vault-card-CHAR-005').click();
    const ssrCard = page.getByTestId('character-card-CHAR-005');
    await ssrCard.waitFor();
    assert.equal(
      await ssrCard.locator('.foil-stamp-sweep-reveal, .diagonal-gilded-glint').count(),
      0,
      'Reduced motion must suppress animated gilded foil sweep layers'
    );
    await page.getByTestId('close-vault-modal').click();

    // Open Constellation in reducedMotion -> verify true idle (near-zero script CPU)
    await page.getByTestId('nav-honors').click();
    await page.getByTestId('honors-tab-bonds').click();
    await page.getByTestId('bond-constellation-graph').waitFor();
    await page.waitForTimeout(800);
    const m0 = await performanceMetrics(cdp);
    await page.waitForTimeout(1500);
    const m1 = await performanceMetrics(cdp);
    const idleScriptMs = (m1.ScriptDuration - m0.ScriptDuration) * 1000;
    assert.ok(
      idleScriptMs < 15,
      `Constellation reduced-motion idle should consume ~0ms script CPU, got ${idleScriptMs.toFixed(2)}ms`
    );

    // Switch Clusters -> Timeline -> LowPower -> verify interactive responsiveness & zero errors
    await page.getByTestId('btn-constellation-mode-timeline').click();
    await page.waitForTimeout(200);
    await page.getByTestId('btn-constellation-mode-clusters').click();
    await page.getByTestId('btn-constellation-low-power').click();
    await page.waitForTimeout(400);
    const l0 = await performanceMetrics(cdp);
    await page.waitForTimeout(1500);
    const l1 = await performanceMetrics(cdp);
    const lowPowerIdleScriptMs = (l1.ScriptDuration - l0.ScriptDuration) * 1000;
    assert.ok(
      lowPowerIdleScriptMs < 15,
      `Constellation low-power idle should consume ~0ms script CPU, got ${lowPowerIdleScriptMs.toFixed(2)}ms`
    );
    assert.deepEqual(errors, [], `Unexpected errors in reduced/constellation check: ${errors.join('; ')}`);
    await context.close();
    console.log(
      `PASS reduced-motion foil suppression & Constellation true-idle (reduced=${idleScriptMs.toFixed(2)}ms, lowPower=${lowPowerIdleScriptMs.toFixed(2)}ms)`
    );
  }

  // 4. Narrow 390x844 mobile viewport check (Chibi card + Constellation Graph)
  {
    const { context, page, errors } = await createSeededPage(browser, url, fullSave, {
      viewport: { width: 390, height: 844 },
    });
    await page.getByTestId('nav-vault').click();
    await page.getByTestId('vault-card-CHAR-011').click();
    await page.getByTestId('character-card-CHAR-011').waitFor();
    await page.getByTestId('close-vault-modal').click();

    await page.getByTestId('nav-honors').click();
    await page.getByTestId('honors-tab-bonds').click();
    await page.getByTestId('constellation-viewport').waitFor();
    await page.getByTestId('btn-constellation-mode-timeline').click();
    await page.waitForTimeout(250);
    assert.deepEqual(errors, [], `Unexpected errors on 390x844 mobile check: ${errors.join('; ')}`);
    await context.close();
    console.log('PASS narrow 390x844 mobile Vault Chibi + Constellation Orrery check');
  }
});
