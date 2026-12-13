import assert from 'node:assert/strict';
import { withPreview } from './with-preview.mjs';

await withPreview(async (browser, url) => {
  const page = await browser.newPage({viewport:{width:960,height:720}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if(r.status() >= 400) errors.push(r.url()); });
  page.setDefaultTimeout(16000);
  await page.goto(url);
  const id = name => page.getByTestId(name);
  const click = name => id(name).click();
  await click('nav-vault');
  await id('collection-vault-view').waitFor();
  await click('nav-honors');
  await click('honors-tab-bonds');
  await id('bond-constellation-graph').waitFor();
  await click('cluster-jump-all');
  await click('nav-draw');
  await click('btn-open-ur-theater');
  const plays = page.locator('[data-testid^="ur-theater-play-"]');
  await plays.first().waitFor();
  const ids = await plays.evaluateAll(nodes => nodes.map(n=>n.dataset.testid.slice(16)));
  assert.equal(new Set(ids).size,18);
  const modes = process.argv.slice(3);
  for (const mode of modes.length ? modes : ['skip','reduced','full']) {
    await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'});
    for (const char of ids) {
      await click('ur-theater-play-'+char);
      await page.locator('[data-reveal-beat]').first().waitFor();
      if(mode==='skip') await click('btn-skip-reveal');
      await page.locator('[data-reveal-beat="triumph"]').first().waitFor();
      await id('character-card-'+char).first().waitFor();
      await click('ur-theater-exit');
      await id('ur-theater-modal').waitFor();
      assert.deepEqual(errors,[],char+' '+errors);
      console.log('PASS',mode,char);
    }
  }
  await click('theater-tab-SSR');
  assert.equal(await plays.count(),35);
  await plays.first().click();
  await page.locator('[data-reveal-beat="triumph"]').first().waitFor();
  await click('ur-theater-exit');
  assert.deepEqual(errors,[]);
  console.log('PASS vault, constellation, 35 SSR entries and SSR playback');
});
