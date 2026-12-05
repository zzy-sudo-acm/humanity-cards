import type { DrawnCharacterResult } from '../hooks/useMuseumGameState';
import type { resolveRevealDirector } from './revealRegistry';

export type PackRevealCard = DrawnCharacterResult & {
  director: ReturnType<typeof resolveRevealDirector>;
};

type RevealPhase = 'extracting' | 'performing' | 'inspecting' | 'results';
type ActivePack = {
  phase: RevealPhase;
  runId: number;
  cards: PackRevealCard[];
  index: number;
  skipRemaining: boolean;
};

export type PackRevealState = { phase: 'sealed' | 'opening'; runId: number } | ActivePack;
type CardEvent = { runId: number; index: number };

type PackRevealAction =
  | { type: 'open' | 'open-failed' | 'reset' }
  | { type: 'opened'; cards: PackRevealCard[]; reducedMotion: boolean }
  | { type: 'extracted'; runId: number; reducedMotion: boolean }
  | ({ type: 'finished' } & CardEvent)
  | ({ type: 'next'; reducedMotion: boolean } & CardEvent)
  | ({ type: 'skip'; remaining: boolean } & CardEvent);

export const initialPackReveal: PackRevealState = { phase: 'sealed', runId: 0 };

function revealPhase(state: ActivePack, reducedMotion: boolean): RevealPhase {
  // Keep the director's reduced-motion version for UR/SSR/EX. Low tiers arrive without a flip.
  return state.skipRemaining || (reducedMotion && !state.cards[state.index].director)
    ? 'inspecting'
    : 'performing';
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
      };
      return action.reducedMotion ? { ...pack, phase: revealPhase(pack, true) } : pack;
    }
    case 'extracted':
      return state.phase === 'extracting' && state.runId === action.runId
        ? { ...state, phase: revealPhase(state, action.reducedMotion) }
        : state;
    case 'finished':
      return state.phase === 'performing' && state.runId === action.runId && state.index === action.index
        ? { ...state, phase: 'inspecting' }
        : state;
    case 'skip':
      return (state.phase === 'performing' || (state.phase === 'inspecting' && action.remaining)) &&
          state.runId === action.runId && state.index === action.index
        ? { ...state, phase: 'inspecting', skipRemaining: state.skipRemaining || action.remaining }
        : state;
    case 'next': {
      if (state.phase !== 'inspecting' || state.runId !== action.runId || state.index !== action.index) return state;
      if (state.index + 1 === state.cards.length) return { ...state, phase: 'results' };
      const next = { ...state, index: state.index + 1 };
      return { ...next, phase: revealPhase(next, action.reducedMotion) };
    }
    case 'reset':
      return state.phase === 'results' ? { phase: 'sealed', runId: state.runId } : state;
  }
}
