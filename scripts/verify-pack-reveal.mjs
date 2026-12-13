import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false } });

try {
  const { initialPackReveal, packRevealReducer } = await vite.ssrLoadModule('/src/reveal/packRevealFlow.ts');
  const { resolveRevealDirector } = await vite.ssrLoadModule('/src/reveal/revealRegistry.ts');
  const { CHARACTER_CATALOG } = await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
  const exclusive = new Set();
  for (const character of CHARACTER_CATALOG) {
    const director = resolveRevealDirector(character);
    const expected = { UR: 'character-exclusive', SSR: 'ssr-domain', EX: 'anomaly-ex' }[character.rarity];
    assert.equal(director?.archetype, expected, character.id);
    if (!director) continue;
    const component = await director.load();
    assert.equal(typeof component, 'function', character.id);
    assert.equal(await director.load(), component);
    if (character.rarity === 'UR') exclusive.add(component);
  }
  assert.equal(exclusive.size, 18);
  console.log('PASS 200 director mappings, 18 distinct UR stages and SSR/EX imports.');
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
  assert.equal(reducedUr.usedDirector, true);
  assert.strictEqual(transition(reducedUr, { type: 'finished', runId: 1, index: 0 }), reducedUr);
  const reducedUrDone = cardEvent(reducedUr, 'finished');
  assert.equal(reducedUrDone.phase, 'inspecting');
  assert.equal(reducedUrDone.usedDirector, true);
  // Under reducedMotion, begin-exit advances immediately to results without stalling in exiting
  assert.equal(cardEvent(reducedUrDone, 'begin-exit', { reducedMotion: true }).phase, 'results');

  // Verify full Entrance -> Hold -> Exit -> Next lifecycle, rapid-click guard, stale exit guard, and usedDirector continuity
  let seq = open(initialPackReveal, cards, false);
  assert.equal(seq.phase, 'extracting');
  seq = transition(seq, { type: 'extracted', runId: seq.runId, reducedMotion: false });
  assert.equal(seq.phase, 'performing');
  assert.equal(seq.usedDirector, false); // N card
  // Clicking advance during performing is ignored
  assert.strictEqual(cardEvent(seq, 'begin-exit', { reducedMotion: false }), seq);
  seq = cardEvent(seq, 'finished');
  assert.equal(seq.phase, 'inspecting');
  seq = cardEvent(seq, 'begin-exit', { reducedMotion: false });
  assert.equal(seq.phase, 'exiting');
  // Rapid duplicate clicks during exiting must NOT double-skip
  assert.strictEqual(cardEvent(seq, 'begin-exit', { reducedMotion: false }), seq);
  assert.strictEqual(cardEvent(seq, 'next', { reducedMotion: false }), seq);
  // Stale exited event with wrong runId/index is ignored
  assert.strictEqual(transition(seq, { type: 'exited', runId: 999, index: 0, reducedMotion: false }), seq);
  assert.strictEqual(transition(seq, { type: 'exited', runId: seq.runId, index: 1, reducedMotion: false }), seq);
  // Valid exit advances to card 1 (SSR with Director)
  seq = cardEvent(seq, 'exited', { reducedMotion: false });
  assert.equal(seq.index, 1);
  assert.equal(seq.phase, 'performing');
  assert.equal(seq.usedDirector, true);
  // Skipping remaining while Director is active keeps usedDirector=true for current card so no jump-cut unmount!
  seq = cardEvent(seq, 'skip', { remaining: true });
  assert.equal(seq.phase, 'inspecting');
  assert.equal(seq.usedDirector, true);
  assert.equal(seq.skipRemaining, true);
  // Returning from another tab can show the settled card without replaying its director.
  assert.strictEqual(cardEvent(seq, 'use-standard', { index: 0 }), seq);
  const resumed = cardEvent(seq, 'use-standard');
  assert.equal(resumed.phase, 'inspecting');
  assert.equal(resumed.index, seq.index);
  assert.equal(resumed.usedDirector, false);
  // Exiting card 1 moves to card 2 with usedDirector=false (skipRemaining respected)
  seq = cardEvent(seq, 'begin-exit', { reducedMotion: false });
  assert.equal(seq.phase, 'exiting');
  seq = cardEvent(seq, 'exited', { reducedMotion: false });
  assert.equal(seq.index, 2);
  assert.equal(seq.phase, 'inspecting');
  assert.equal(seq.usedDirector, false);

  console.log('PASS per-card directors, exit choreography, stale events, rapid clicks, both skips, reduced motion and single-card results.');
} finally {
  await vite.close();
}
