import type React from 'react';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { CardFinish, PackDefinition } from '../types/game';

export type RevealArchetype = 'character-exclusive' | 'generic-ur' | 'ssr-domain' | 'anomaly-ex';

export interface RevealStageProps {
  character: CharacterCardDefinition;
  isNew: boolean;
  /** Rolled or previewed card material finish (standard / holo / gilded / anomaly) */
  finish?: CardFinish;
  pack: PackDefinition;
  totalCards: number;
  runId: number;
  reducedMotion: boolean;
  /** Called once the reveal finishes and reaches quiet gallery inspection */
  onReachedTriumph: () => void;
  /** Called when user wants to view all cards pulled in this pack */
  onViewAllResults: () => void;
  /** Called when user wants to return to sealed pack tabletop */
  onDrawAgain: () => void;
}

export type RevealDirectorComponent = React.FC<RevealStageProps>;

export interface CameraTransformState {
  scale: number;
  tx: number;
  ty: number;
  impulseX: number;
  impulseY: number;
}
