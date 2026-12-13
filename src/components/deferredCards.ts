import { deferredView } from './deferredView';

const loadCards = () => import('./CharacterCard3D');
export const CharacterCard3D = deferredView(() => loadCards().then(m => m.CharacterCard3D));
export const CharacterCardThumbnail = deferredView(() => loadCards().then(m => m.CharacterCardThumbnail));
