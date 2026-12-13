/// <reference types="vite/client" />

declare module 'virtual:ur-craft-bootstrap' {
  import type { CharacterCardCraftSpec } from './cards/cardCraftRegistry';
  export const INITIAL_UR_CRAFTS: Record<string, CharacterCardCraftSpec>;
}
