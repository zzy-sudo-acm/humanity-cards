import React from 'react';
import { ChibiPortraitArt } from '../../cards/chibi/ChibiPortraitArt';
import type { CharacterCardDefinition } from '../../data/charactersSchema';

function isChibiChar(char: CharacterCardDefinition): boolean {
  return char.rarity === 'SR' || char.rarity === 'R' || char.rarity === 'N';
}

export const CharacterMiniAvatar: React.FC<{
  char: CharacterCardDefinition;
  sizeClass: string;
  borderColor: string;
  idPrefix: string;
}> = React.memo(({ char, sizeClass, borderColor, idPrefix }) =>
  isChibiChar(char) ? (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 shrink-0 bg-[#f6f1e4]`}
      style={{ borderColor }}
    >
      <ChibiPortraitArt character={char} idSuffix={`${idPrefix}-${char.id}`} variant="avatar" className="w-full h-full" />
    </div>
  ) : (
    <img
      src={char.portraitUrl}
      alt={char.name}
      loading="lazy"
      decoding="async"
      className={`${sizeClass} rounded-full object-cover object-top border-2 shrink-0`}
      style={{ borderColor }}
    />
  ),
);
