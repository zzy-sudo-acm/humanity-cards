import { deferredView } from './deferredView';

export const CharacterCard3D = deferredView(() =>
  import('./CharacterCard3D').then((m) => m.CharacterCard3D)
);
export const CharacterCardThumbnail = deferredView(() =>
  import('./CharacterCardThumbnail').then((m) => m.CharacterCardThumbnail)
);
