import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { medianRow, performanceMetrics, withPreview } from './with-preview.mjs';

const [, , distDir = 'dist', rawOutDir = '', onlyArg = ''] = process.argv;
const outDir = rawOutDir === '-' ? '' : rawOutDir;
const wanted = new Set(onlyArg ? onlyArg.split(',').filter(Boolean) : ['vault', 'cards', 'constellation', 'theater', 'snaps']);

async function buildFullSave() {
  const vite = await createServer({
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const { CHARACTER_CATALOG } = await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
    const ownedCounts = {};
    const ownedFinishes = {};
    for (const c of CHARACTER_CATALOG) {
      ownedCounts[c.id] = 1;
      ownedFinishes[c.id] = c.rarity === 'EX'
        ? ['anomaly']
        : c.rarity === 'SSR'
          ? ['standard', 'holo', 'gilded']
          : ['standard'];
    }
    return {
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
    };
  } finally {
    await vite.close();
  }
}

async function sampleWindow(page, cdp, durationMs) {
  const start = await performanceMetrics(cdp);
  const frameStats = await page.evaluate(async (ms) => {
    const frames = [];
    const t0 = performance.now();
    let last = t0;
    await new Promise((resolve) => requestAnimationFrame(function tick(now) {
      if (now > last) frames.push(now - last);
      last = now;
      if (now - t0 < ms) requestAnimationFrame(tick);
      else resolve();
    }));
    frames.sort((a, b) => a - b);
    const p50 = frames[Math.floor(frames.length * 0.5)] ?? 0;
    const p95 = frames[Math.floor(frames.length * 0.95)] ?? 0;
    const max = frames.at(-1) ?? 0;
    return { frames: frames.length, p50, p95, max };
  }, durationMs);
  const end = await performanceMetrics(cdp);
  await cdp.send('HeapProfiler.collectGarbage');
  const afterGc = await performanceMetrics(cdp);
  return {
    ...frameStats,
    scriptMs: (end.ScriptDuration - start.ScriptDuration) * 1000,
    layoutMs: (end.LayoutDuration - start.LayoutDuration) * 1000,
    styleMs: (end.RecalcStyleDuration - start.RecalcStyleDuration) * 1000,
    taskMs: (end.TaskDuration - start.TaskDuration) * 1000,
    heapMB: afterGc.JSHeapUsedSize / 1e6,
    nodes: afterGc.Nodes,
    rafCallbacks: (end.LayoutCount - start.LayoutCount),
  };
}

async function createSeededPage(browser, url, save, options = {}) {
  const page = await browser.newPage({
    viewport: options.viewport ?? { width: 1280, height: 800 },
    reducedMotion: options.reducedMotion ?? 'no-preference',
  });
  await page.addInitScript(({ saveJson, freezeSeed }) => {
    localStorage.setItem('humanity_museum_v2_save', saveJson);
    if (freezeSeed) {
      let s = 20261213;
      Math.random = () => {
        s = (Math.imul(1664525, s) + 1013904223) >>> 0;
        return s / 2 ** 32;
      };
    }
  }, { saveJson: JSON.stringify(save), freezeSeed: Boolean(options.deterministic) });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto(url);
  await page.getByTestId('nav-vault').waitFor();
  return { page, cdp };
}

const fullSave = await buildFullSave();
const result = {};

await withPreview(async (browser, url) => {
  // 1. Vault 200-card render + scroll benchmark (3 runs)
  if (wanted.has('vault')) {
  const vaultRows = [];
  for (let i = 0; i < 3; i++) {
    const { page, cdp } = await createSeededPage(browser, url, fullSave);
    const tMount = performance.now();
    await page.getByTestId('nav-vault').click();
    await page.getByTestId('collection-vault-view').waitFor();
    await page.waitForTimeout(300);
    const mountMs = performance.now() - tMount;
    await cdp.send('HeapProfiler.collectGarbage');
    const mounted = await performanceMetrics(cdp);

    // Smooth scroll across all 200 cards (UR, SSR, SR, R, N)
    const start = await performanceMetrics(cdp);
    const scrollStats = await page.evaluate(async () => {
      const frames = [];
      const maxY = Math.max(1000, document.documentElement.scrollHeight - window.innerHeight);
      const t0 = performance.now();
      let last = t0;
      const dur = 2000;
      await new Promise((resolve) => requestAnimationFrame(function tick(now) {
        if (now > last) frames.push(now - last);
        last = now;
        const p = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, Math.round(maxY * p));
        if (p < 1) requestAnimationFrame(tick);
        else resolve();
      }));
      frames.sort((a, b) => a - b);
      return {
        frames: frames.length,
        p95: frames[Math.floor(frames.length * 0.95)] ?? 0,
        max: frames.at(-1) ?? 0,
      };
    });
    const end = await performanceMetrics(cdp);
    await cdp.send('HeapProfiler.collectGarbage');
    const afterGc = await performanceMetrics(cdp);
    vaultRows.push({
      mountMs,
      mountedNodes: mounted.Nodes,
      mountedHeapMB: mounted.JSHeapUsedSize / 1e6,
      scrollFrames: scrollStats.frames,
      scrollP95: scrollStats.p95,
      scrollMax: scrollStats.max,
      scrollScriptMs: (end.ScriptDuration - start.ScriptDuration) * 1000,
      scrollLayoutMs: (end.LayoutDuration - start.LayoutDuration) * 1000,
      scrollStyleMs: (end.RecalcStyleDuration - start.RecalcStyleDuration) * 1000,
      scrollTaskMs: (end.TaskDuration - start.TaskDuration) * 1000,
      scrollEndHeapMB: afterGc.JSHeapUsedSize / 1e6,
      scrollEndNodes: afterGc.Nodes,
    });
    await page.close();
  }
  result.vault200 = { rows: vaultRows, median: medianRow(vaultRows) };
  }

  // 2. Gilded Foil Animated Card (SSR CHAR-005 & UR CHAR-001) + Chibi Card (SR CHAR-011)
  if (wanted.has('cards')) {
  const cardModes = [
    ['ssrGilded', 'CHAR-005'],
    ['urNewton', 'CHAR-001'],
    ['chibiSr', 'CHAR-011'],
  ];
  result.cardsActive = {};
  for (const [key, charId] of cardModes) {
    const rows = [];
    for (let i = 0; i < 3; i++) {
      const { page, cdp } = await createSeededPage(browser, url, fullSave);
      await page.getByTestId('nav-vault').click();
      await page.getByTestId(`vault-card-${charId}`).click();
      await page.getByTestId(`character-card-${charId}`).waitFor();
      await page.waitForTimeout(300);
      const sample = await sampleWindow(page, cdp, 2500);
      rows.push(sample);
      await page.close();
    }
    result.cardsActive[key] = { rows, median: medianRow(rows) };
  }
  }

  // 3. Constellation Graph 200-star benchmarks
  if (wanted.has('constellation')) {
  const constNormal = [];
  const constReduced = [];
  const constLowPower = [];
  const constInteract = [];
  for (let i = 0; i < 3; i++) {
    // 3a. Normal mode idle (WebGL + 2D animations)
    {
      const { page, cdp } = await createSeededPage(browser, url, fullSave);
      await page.getByTestId('nav-honors').click();
      await page.getByTestId('honors-tab-bonds').click();
      await page.getByTestId('bond-constellation-graph').waitFor();
      await page.waitForTimeout(400);
      constNormal.push(await sampleWindow(page, cdp, 2500));

      // 3d. Active interaction: switch to Timeline -> zoom in -> zoom out -> switch back to Clusters
      const start = await performanceMetrics(cdp);
      await page.evaluate(async () => {
        const frames = [];
        let running = true;
        let last = performance.now();
        function tick(now) {
          if (now > last) frames.push(now - last);
          last = now;
          if (running) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        window.__stopInteractSample = () => { running = false; return frames; };
      });
      await page.getByTestId('btn-constellation-mode-timeline').click();
      await page.waitForTimeout(700);
      await page.getByRole('button', { name: '放大星图' }).click();
      await page.waitForTimeout(400);
      await page.getByRole('button', { name: '放大星图' }).click();
      await page.waitForTimeout(400);
      await page.getByTestId('btn-constellation-mode-clusters').click();
      await page.waitForTimeout(700);
      const frames = await page.evaluate(() => window.__stopInteractSample());
      const end = await performanceMetrics(cdp);
      frames.sort((a, b) => a - b);
      constInteract.push({
        frames: frames.length,
        p95: frames[Math.floor(frames.length * 0.95)] ?? 0,
        max: frames.at(-1) ?? 0,
        scriptMs: (end.ScriptDuration - start.ScriptDuration) * 1000,
        taskMs: (end.TaskDuration - start.TaskDuration) * 1000,
      });

      // 3c. Low power mode idle (2D fallback)
      await page.getByTestId('btn-constellation-low-power').click();
      await page.waitForTimeout(400);
      constLowPower.push(await sampleWindow(page, cdp, 2500));
      await page.close();
    }

    // 3b. Reduced motion idle
    {
      const { page, cdp } = await createSeededPage(browser, url, fullSave, { reducedMotion: 'reduce' });
      await page.getByTestId('nav-honors').click();
      await page.getByTestId('honors-tab-bonds').click();
      await page.getByTestId('bond-constellation-graph').waitFor();
      await page.waitForTimeout(400);
      constReduced.push(await sampleWindow(page, cdp, 2500));
      await page.close();
    }
  }
  result.constellation200 = {
    normalIdle: { rows: constNormal, median: medianRow(constNormal) },
    reducedIdle: { rows: constReduced, median: medianRow(constReduced) },
    lowPowerIdle: { rows: constLowPower, median: medianRow(constLowPower) },
    interactMorphZoom: { rows: constInteract, median: medianRow(constInteract) },
  };
  }

  // 4. UR Theater playback benchmark (CHAR-001 Newton, CHAR-015 Darwin, CHAR-007 Turing)
  if (wanted.has('theater')) {
  result.urTheater = {};
  for (const charId of ['CHAR-001', 'CHAR-015', 'CHAR-007']) {
    const { page, cdp } = await createSeededPage(browser, url, fullSave);
    await page.getByTestId('btn-open-ur-theater').click();
    await page.getByTestId('ur-theater-play-' + charId).waitFor();
    const start = await performanceMetrics(cdp);
    await page.evaluate(() => {
      const frames = [];
      let running = true;
      let last = performance.now();
      function tick(now) {
        if (now > last) frames.push(now - last);
        last = now;
        if (running) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      window.__stopUrSample = () => { running = false; return frames; };
    });
    await page.getByTestId('ur-theater-play-' + charId).click();
    await page.locator('[data-reveal-beat="triumph"]').first().waitFor({ timeout: 25000 });
    const frames = await page.evaluate(() => window.__stopUrSample());
    const end = await performanceMetrics(cdp);
    await page.getByTestId('ur-theater-exit').click();
    await page.waitForTimeout(200);
    await cdp.send('HeapProfiler.collectGarbage');
    const afterGc = await performanceMetrics(cdp);
    frames.sort((a, b) => a - b);
    result.urTheater[charId] = {
      frames: frames.length,
      p95: frames[Math.floor(frames.length * 0.95)] ?? 0,
      max: frames.at(-1) ?? 0,
      scriptMs: (end.ScriptDuration - start.ScriptDuration) * 1000,
      taskMs: (end.TaskDuration - start.TaskDuration) * 1000,
      heapAfterExitMB: afterGc.JSHeapUsedSize / 1e6,
    };
    await page.close();
  }
  }

  // 5. Visual baselines (if outDir provided)
  if (outDir && wanted.has('snaps')) {
    const snapDir = path.join(outDir, 'snaps');
    fs.mkdirSync(snapDir, { recursive: true });
    const snapHashes = {};
    const saveSnap = async (name, locatorOrPage, opts = {}) => {
      const buf = await locatorOrPage.screenshot(opts);
      fs.writeFileSync(path.join(snapDir, `${name}.png`), buf);
      snapHashes[name] = createHash('sha256').update(buf).digest('hex').slice(0, 16);
    };

    // Desktop cards (Chibi SR/R/N, SSR Gilded static & t=1000ms sweep, UR Newton static & t=1000ms sweep)
    {
      const { page } = await createSeededPage(browser, url, fullSave, { deterministic: true });
      await page.getByTestId('nav-vault').click();
      await page.getByTestId('collection-vault-view').waitFor();

      for (const [tag, charId, withSweep] of [
        ['desktop-chibi-sr', 'CHAR-011', false],
        ['desktop-chibi-r', 'CHAR-018', false],
        ['desktop-chibi-n', 'CHAR-058', false],
        ['desktop-ssr-gilded', 'CHAR-005', true],
        ['desktop-ur-newton', 'CHAR-001', true],
      ]) {
        await page.getByTestId(`vault-card-${charId}`).click();
        const card = page.getByTestId(`character-card-${charId}`);
        await card.waitFor();
        await page.mouse.move(0, 0);
        await page.waitForTimeout(250);
        await saveSnap(`${tag}-static`, card, { animations: 'disabled' });
        if (withSweep) {
          // Deterministically freeze diagonal foil sweep at t=950ms (mid-diagonal glint!)
          await page.evaluate(() => {
            for (const anim of document.getAnimations()) {
              anim.pause();
              anim.currentTime = 950;
            }
          });
          await page.waitForTimeout(80);
          await saveSnap(`${tag}-sweep-t950`, card);
        }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(150);
      }

      // Vault chibi thumbnail grid
      const srCardThumb = page.getByTestId('vault-card-CHAR-011');
      await srCardThumb.scrollIntoViewIfNeeded();
      await saveSnap('desktop-thumb-chibi-sr', srCardThumb, { animations: 'disabled' });
      const ssrCardThumb = page.getByTestId('vault-card-CHAR-005');
      await ssrCardThumb.scrollIntoViewIfNeeded();
      await saveSnap('desktop-thumb-ssr-gilded', ssrCardThumb, { animations: 'disabled' });
      await page.close();
    }

    // Desktop constellation (reducedMotion for deterministic star twinkle & positions)
    {
      const { page } = await createSeededPage(browser, url, fullSave, {
        reducedMotion: 'reduce',
        deterministic: true,
      });
      await page.getByTestId('nav-honors').click();
      await page.getByTestId('honors-tab-bonds').click();
      const vp = page.getByTestId('constellation-viewport');
      await vp.waitFor();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(500);
      await saveSnap('desktop-constellation-clusters', vp);

      await page.getByTestId('btn-constellation-mode-timeline').click();
      await page.waitForTimeout(300);
      await saveSnap('desktop-constellation-timeline', vp);

      await page.getByTestId('btn-constellation-mode-clusters').click();
      await page.getByTestId('btn-constellation-low-power').click();
      await page.waitForTimeout(300);
      await saveSnap('desktop-constellation-lowpower', vp);
      await page.close();
    }

    // Narrow 390x844 snapshots
    {
      const { page } = await createSeededPage(browser, url, fullSave, {
        viewport: { width: 390, height: 844 },
        reducedMotion: 'reduce',
        deterministic: true,
      });
      await page.getByTestId('nav-vault').click();
      await page.getByTestId('vault-card-CHAR-011').click();
      await page.getByTestId('character-card-CHAR-011').waitFor();
      await page.waitForTimeout(200);
      await saveSnap('narrow-chibi-sr', page.getByTestId('character-card-CHAR-011'), { animations: 'disabled' });
      await page.keyboard.press('Escape');

      await page.getByTestId('nav-honors').click();
      await page.getByTestId('honors-tab-bonds').click();
      const vp = page.getByTestId('constellation-viewport');
      await vp.waitFor();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(500);
      await saveSnap('narrow-constellation-clusters', vp);
      await page.close();
    }

    result.visualHashes = snapHashes;
    fs.writeFileSync(path.join(outDir, 'bench-round2.json'), JSON.stringify(result, null, 2));
  }
});

console.log(JSON.stringify(result, null, 2));
