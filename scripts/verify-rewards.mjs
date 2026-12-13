import assert from 'node:assert/strict';
import { withPreview } from './with-preview.mjs';

await withPreview(async (browser, url) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const click = name => page.getByTestId(name).click();
  const key = 'humanity_museum_v2_save';
  const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const waitForClaim = (field, value) => page.waitForFunction(
    ([k, f, v]) => JSON.parse(localStorage.getItem(k))?.[f].includes(v), [key, field, value]
  );
  await page.goto(url);
  await click('nav-honors');
  await click('honors-tab-levels');
  await click('btn-claim-level-2');
  await waitForClaim('claimedLevelRewards', 2);
  assert.equal((await save()).coins, 820);
  assert.equal((await save()).packInventory['level-bronze-curio'], 2);
  await click('honors-tab-bonds');
  await click('bond-chip-bond-athens-golden');
  await click('btn-replay-bond-lighting');
  await click('btn-claim-bond');
  await waitForClaim('claimedBondIds', 'bond-athens-golden');
  await click('honors-tab-achievements');
  await click('ach-card-ach-first-bond');
  await click('btn-claim-ach-ach-first-bond');
  await waitForClaim('claimedAchievementIds', 'ach-first-bond');
  const claimed = await save();
  // Reload from IndexedDB alone in this disposable browser context.
  await page.evaluate(k => localStorage.removeItem(k), key);
  await page.reload();
  await click('nav-honors');
  await click('honors-tab-levels');
  await page.getByTestId('honors-tab-bonds').waitFor();
  assert.equal(await page.getByTestId('btn-claim-level-2').count(), 0);
  await click('honors-tab-bonds');
  await click('bond-chip-bond-athens-golden');
  assert.ok(await page.getByTestId('btn-claim-bond').isDisabled());
  assert.equal(claimed.claimedAchievementIds.filter(id => id === 'ach-first-bond').length, 1);
  assert.deepEqual(errors, []);
  console.log('PASS level coins and pack, bond replay and reward, achievement, IndexedDB recovery.');
});
