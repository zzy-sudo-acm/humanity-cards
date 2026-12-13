import React, { useId } from 'react';
import { useCharacterCardCraft } from '../cards/cardCraftRegistry';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { CardFinish } from '../types/game';
import { CharacterCardFront } from './CharacterCardFront';

export interface CharacterCardThumbnailProps {
  character: CharacterCardDefinition;
  finish: CardFinish;
}

/**
 * Lightweight, non-interactive collectible card thumbnail renderer.
 * Shares the exact `CharacterCardFront` visual primitive without initializing
 * 3D spring physics, rAF loops, IntersectionObserver, pointer handlers,
 * 3D edge slices, or the back dossier face.
 */
export const CharacterCardThumbnail = React.memo(function CharacterCardThumbnail({
  character,
  finish,
}: CharacterCardThumbnailProps) {
  const craft = useCharacterCardCraft(character, finish);
  const idSuffix = useId().replace(/[^a-zA-Z0-9]/g, '');
  const isChibiTier =
    character.rarity === 'SR' || character.rarity === 'R' || character.rarity === 'N';

  return (
    <div className="card-thumbnail" aria-hidden="true" inert>
      <div className="card-thumbnail-face">
        <div
          data-card-craft={craft?.id ?? 'standard'}
          data-card-finish={finish}
          data-portrait-archive={isChibiTier ? character.portraitUrl : undefined}
          className="relative w-[356px] h-[518px]"
        >
          <CharacterCardFront
            character={character}
            craft={craft}
            idSuffix={idSuffix}
            thumbnail
          />
        </div>
      </div>
    </div>
  );
});
