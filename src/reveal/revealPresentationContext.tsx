import React, { createContext, useContext } from 'react';

export interface DirectorFlipBridge {
  flipped: boolean;
  toggle: () => void;
}

export interface RevealPresentationContextValue {
  /** True when rendered inside DrawStageView's sequential pack unveiling flow */
  inSequence: boolean;
  cardIndex: number;
  totalCards: number;
  phase: 'performing' | 'inspecting' | 'exiting';
  /** Director registers its instant-skip-to-triumph callback so unified sequence HUD can invoke it */
  registerSkipHandler: (handler: (() => void) | null) => void;
  /** Director registers its active card flip state/toggler so unified quiet Hold bar stays synced */
  registerFlipBridge: (bridge: DirectorFlipBridge | null) => void;
  /** Director reports current backdrop darkness (0..1) so top corner HUD adapts contrast cleanly */
  setCinemaDarkness: (darkness: number) => void;
}

const RevealPresentationContext = createContext<RevealPresentationContextValue | null>(null);

export const RevealPresentationProvider: React.FC<{
  value: RevealPresentationContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <RevealPresentationContext.Provider value={value}>
    {children}
  </RevealPresentationContext.Provider>
);

export function useRevealPresentation(): RevealPresentationContextValue | null {
  return useContext(RevealPresentationContext);
}
