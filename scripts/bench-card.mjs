import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { withPreview, medianRow, performanceMetrics } from './with-preview.mjs';

await withPreview(async (browser, url) => {
  const rows = [];
  for (let i=0;i<5;i++) {
    const page = await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const metrics = () => performanceMetrics(cdp);
    await page.goto(url);
    await page.getByTestId('btn-open-ur-theater').click();
    const portrait = page.getByTestId('ur-theater-card-CHAR-001').locator('img');
    await portrait.click();
    await page.mouse.move(0,0);
    const card = page.getByTestId('character-card-CHAR-001');
    await card.waitFor();
    await card.locator('img').first().evaluate(img=>img.decode());
    const screenshot = async () => createHash('sha256').update(await card.screenshot({animations:'disabled'})).digest('hex');
    const front = await screenshot();
    await card.press('Enter');
    await page.locator('[data-flipped="true"]').first().waitFor();
    const back = await screenshot();
    assert.notEqual(front,back);
    const start = await metrics();
    await card.evaluate(async node => {
      for (let k=0;k<30;k++) {
        await new Promise(requestAnimationFrame);
        const last = node.dataset.flipped;
        node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
        await Promise.resolve();
        if (node.dataset.flipped===last) throw Error('missing flip');
      }
    });
    const end = await metrics();
    await cdp.send('HeapProfiler.collectGarbage');
    rows.push({front,back,scriptMs:1000*(end.ScriptDuration-start.ScriptDuration),
      taskMs:1000*(end.TaskDuration-start.TaskDuration),heapMB:(await metrics()).JSHeapUsedSize/1e6});
    await page.close();
  }
  const median = medianRow(rows, ['scriptMs', 'taskMs', 'heapMB']);
  console.log(JSON.stringify({rows,median},null,2));
});
