import type { DrawnCharacterResult } from '../hooks/useMuseumGameState';
import type { resolveRevealDirector } from './revealRegistry';

export type PackRevealCard = DrawnCharacterResult & {
  director: ReturnType<typeof resolveRevealDirector>;
};

export type RevealPhase = 'extracting' | 'performing' | 'inspecting' | 'exiting' | 'results';

export type ActivePack = {
  phase: RevealPhase;
  runId: number;
  cards: PackRevealCard[];
  index: number;
  skipRemaining: boolean;
  /** Whether the current card mounted its dedicated fullscreen Director (kept alive through Hold & Exit) */
  usedDirector: boolean;
};

export type PackRevealState = { phase: 'sealed' | 'opening'; runId: number } | ActivePack;
export type CardEvent = { runId: number; index: number };

export type PackRevealAction =
  | { type: 'open' | 'open-failed' | 'reset' }
  | { type: 'opened'; cards: PackRevealCard[]; reducedMotion: boolean }
  | { type: 'extracted'; runId: number; reducedMotion: boolean }
  | ({ type: 'finished' } & CardEvent)
  | ({ type: 'begin-exit'; reducedMotion: boolean } & CardEvent)
  | ({ type: 'exited'; reducedMotion: boolean } & CardEvent)
  | ({ type: 'next'; reducedMotion: boolean } & CardEvent)
  | ({ type: 'use-standard' } & CardEvent)
  | ({ type: 'skip'; remaining: boolean } & CardEvent);

export const initialPackReveal: PackRevealState = { phase: 'sealed', runId: 0 };

function enterCardState(
  state: ActivePack,
  nextIndex: number,
  reducedMotion: boolean
): ActivePack {
  const card = state.cards[nextIndex];
  const usedDirector = Boolean(card.director) && !state.skipRemaining;
  // Keep the director's reduced-motion version for UR/SSR/EX. Low tiers arrive without animation under reducedMotion.
  const phase: RevealPhase =
    state.skipRemaining || (reducedMotion && !card.director) ? 'inspecting' : 'performing';
  return {
    ...state,
    index: nextIndex,
    phase,
    usedDirector,
  };
}

function advanceAfterCard(state: ActivePack, reducedMotion: boolean): ActivePack {
  if (state.index + 1 >= state.cards.length) {
    return { ...state, phase: 'results', usedDirector: false };
  }
  return enterCardState(state, state.index + 1, reducedMotion);
}

export function packRevealReducer(state: PackRevealState, action: PackRevealAction): PackRevealState {
  switch (action.type) {
    case 'open':
      return state.phase === 'sealed' ? { phase: 'opening', runId: state.runId + 1 } : state;
    case 'open-failed':
      return state.phase === 'opening' ? { phase: 'sealed', runId: state.runId } : state;
    case 'opened': {
      if (state.phase !== 'opening') return state;
      if (!action.cards.length) return { phase: 'sealed', runId: state.runId };
      const pack: ActivePack = {
        phase: 'extracting',
        runId: state.runId,
        cards: action.cards,
        index: 0,
        skipRemaining: false,
        usedDirector: false,
      };
      return action.reducedMotion ? enterCardState(pack, 0, true) : pack;
    }
    case 'extracted':
      return state.phase === 'extracting' && state.runId === action.runId
        ? enterCardState(state, 0, action.reducedMotion)
        : state;
    case 'finished':
      return state.phase === 'performing' && state.runId === action.runId && state.index === action.index
        ? { ...state, phase: 'inspecting' }
        : state;
    case 'use-standard':
      return 'index' in state && state.usedDirector && state.runId === action.runId && state.index === action.index
        ? { ...state, usedDirector: false }
        : state;
    case 'skip':
      return (state.phase === 'performing' || (state.phase === 'inspecting' && action.remaining)) &&
        state.runId === action.runId &&
        state.index === action.index
        ? { ...state, phase: 'inspecting', skipRemaining: state.skipRemaining || action.remaining }
        : state;
    case 'begin-exit': {
      if (state.phase !== 'inspecting' || state.runId !== action.runId || state.index !== action.index) {
        return state;
      }
      if (action.reducedMotion) {
        return advanceAfterCard(state, true);
      }
      return { ...state, phase: 'exiting' };
    }
    case 'exited': {
      if (state.phase !== 'exiting' || state.runId !== action.runId || state.index !== action.index) {
        return state;
      }
      return advanceAfterCard(state, action.reducedMotion);
    }
    case 'next': {
      if (state.phase !== 'inspecting' || state.runId !== action.runId || state.index !== action.index) {
        return state;
      }
      return advanceAfterCard(state, action.reducedMotion);
    }
    case 'reset':
      return state.phase === 'results' ? { phase: 'sealed', runId: state.runId } : state;
  }
}
