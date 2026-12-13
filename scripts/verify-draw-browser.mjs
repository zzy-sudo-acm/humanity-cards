import assert from 'node:assert/strict';
import { withPreview } from './with-preview.mjs';

await withPreview(async (browser, url) => {
  for (const width of [1280,390]) {
    const page = await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    const id = name => page.getByTestId(name);
    const click = name => id(name).click();
    const saved = () => page.evaluate(()=>JSON.parse(localStorage.getItem('humanity_museum_v2_save')));
    await page.goto(url);
    await click('btn-open-selected-pack');
    await id('btn-next-reveal').waitFor();
    const first = await saved();
    assert.equal(first.packsOpened,1);
    const count = Object.keys(first.ownedCounts).length - 4;
    assert.ok(count > 0);
    await click('btn-flip-reveal-card');
    const card = page.locator('[data-testid^="character-card-"]').first();
    await card.waitFor();
    const current = await card.getAttribute('data-testid');
    await click('nav-vault');
    await id('collection-vault-view').waitFor();
    await click('nav-draw');
    await id(current).first().waitFor();
    assert.equal(await id(current).first().getAttribute('data-flipped'), 'true');
    for (let i=0;i<count;i++) {
      await card.waitFor();
      await click('btn-next-reveal');
    }
    await id('pack-results-tray').waitFor();
    await page.waitForFunction(n=>document.querySelectorAll('[data-testid^="result-card-"] .card-thumbnail').length===n,count);
    const before = await saved();
    assert.equal(before.packsOpened,1);
    const dbSave = await page.evaluate(async () => new Promise((resolve,reject)=>{
      const db = indexedDB.open('humanity_museum');
      db.onerror=reject;
      db.onsuccess=()=>{
        const req=db.result.transaction('saves').objectStore('saves').get('humanity_museum_v2_save');
        req.onsuccess=()=>resolve(req.result);
        req.onerror=reject;
      };
    }));
    assert.deepEqual(dbSave.ownedCounts,before.ownedCounts);
    await page.reload();
    await id('nav-vault').waitFor();
    assert.deepEqual((await saved()).ownedFinishes,before.ownedFinishes);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'draw, flip, tab resume,',count,'cards, results, IndexedDB and localStorage');
    await page.close();
  }
});
