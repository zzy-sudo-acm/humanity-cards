import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false } });

try {
  const { initialPackReveal, packRevealReducer } = await vite.ssrLoadModule('/src/reveal/packRevealFlow.ts');
  const { resolveRevealDirector } = await vite.ssrLoadModule('/src/reveal/revealRegistry.ts');
  const { CHARACTER_CATALOG } = await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
  const cards = ['N', 'SSR', 'SSR', 'UR', 'EX'].map((rarity, index) => {
    const character = CHARACTER_CATALOG.filter((item) => item.rarity === rarity)[index === 2 ? 1 : 0];
    return { character, finish: 'standard', xpGained: 0, director: resolveRevealDirector(character) };
  });
  const transition = packRevealReducer;
  const open = (state, cards, reducedMotion = false) =>
    transition(transition(state, { type: 'open' }), { type: 'opened', cards, reducedMotion });
  const cardEvent = (state, type, extra = {}) =>
    transition(state, { type, runId: state.runId, index: state.index, ...extra });

  let state = open(initialPackReveal, cards);
  assert.equal(state.phase, 'extracting');
  assert.strictEqual(transition(state, { type: 'extracted', runId: 0 }), state);
  state = transition(state, { type: 'extracted', runId: state.runId, reducedMotion: false });
  assert.equal(state.phase, 'performing');
  assert.strictEqual(cardEvent(state, 'next'), state);
  state = cardEvent(state, 'finished');
  const staleNext = { type: 'next', runId: state.runId, index: state.index, reducedMotion: false };
  state = transition(state, staleNext);
  assert.equal(state.index, 1);
  assert.strictEqual(transition(state, staleNext), state);
  assert.equal(state.cards[state.index].director.archetype, 'ssr-domain');
  state = cardEvent(state, 'skip', { remaining: false });
  state = cardEvent(state, 'next');
  assert.equal(state.index, 2);
  assert.equal(state.phase, 'performing');
  assert.equal(state.cards[state.index].director.archetype, 'ssr-domain');
  assert.strictEqual(transition(state, { type: 'finished', runId: state.runId, index: 1 }), state);
  state = cardEvent(state, 'skip', { remaining: true });
  for (const expectedIndex of [3, 4]) {
    state = cardEvent(state, 'next');
    assert.equal(state.index, expectedIndex);
    assert.equal(state.phase, 'inspecting');
  }
  assert.equal(cardEvent(state, 'next').phase, 'results');

  state = transition(cardEvent(state, 'next'), { type: 'reset' });
  const single = open(state, cards.slice(0, 1), true);
  assert.equal(single.phase, 'inspecting');
  assert.equal(single.index, 0);
  assert.equal(cardEvent(single, 'next', { reducedMotion: true }).phase, 'results');
  const reducedUr = open(state, cards.slice(3, 4), true);
  assert.equal(reducedUr.phase, 'performing');
  assert.strictEqual(transition(reducedUr, { type: 'finished', runId: 1, index: 0 }), reducedUr);
  assert.equal(cardEvent(reducedUr, 'finished').phase, 'inspecting');

  console.log('PASS per-card directors, stale events, rapid next, both skips, reduced motion and single-card results.');
} finally {
  await vite.close();
}
