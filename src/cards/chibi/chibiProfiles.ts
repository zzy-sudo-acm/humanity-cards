import type { CharacterCardDefinition } from '../../data/charactersSchema';

export type ChibiSkin = 'ivory' | 'fair' | 'warm' | 'olive' | 'brown';
export type ChibiHairStyle =
  | 'scholar-bun'
  | 'noble-bun'
  | 'victorian-ringlets'
  | 'tudor-curls'
  | 'bob-waves'
  | 'baroque-wig'
  | 'romantic-waves'
  | 'short-parted'
  | 'slick-neat'
  | 'curly-fluffy'
  | 'roman-crop'
  | 'long-flowing'
  | 'monk-shaved';

export type ChibiBeard =
  | 'none'
  | 'long-sage'
  | 'goatee'
  | 'handlebar'
  | 'walrus'
  | 'chin-curtain'
  | 'full-fluffy'
  | 'van-dyke'
  | 'short-neat'
  | 'sideburns';

export type ChibiHat =
  | 'none'
  | 'emperor-crown'
  | 'empress-phoenix'
  | 'tudor-crown'
  | 'laurel'
  | 'han-guan'
  | 'tang-futou'
  | 'song-futou'
  | 'ming-guan'
  | 'straw-hat'
  | 'lincoln-hat'
  | 'beret'
  | 'turban'
  | 'persian-crown'
  | 'navy-cap'
  | 'tricorn'
  | 'bonnet'
  | 'war-helm';

export type ChibiEyes = 'sparkle' | 'starry' | 'wise' | 'determined' | 'dreamy' | 'wink';
export type ChibiMouth = 'smile' | 'cat' | 'joy' | 'serene' | 'smirk';
export type ChibiGlasses = 'none' | 'round' | 'pince-nez';

export type ChibiOutfit =
  | 'hanfu-scholar'
  | 'imperial-robe'
  | 'tang-robe'
  | 'monk-robe'
  | 'roman-toga'
  | 'baroque-coat'
  | 'victorian-suit'
  | 'victorian-dress'
  | 'modern-suit'
  | 'navy-uniform'
  | 'arab-robe'
  | 'indian-robe'
  | 'kimono'
  | 'armor-cloak';

export type ChibiProp =
  | 'tesla-coil'
  | 'schrodinger-cat'
  | 'bongo-drum'
  | 'wine-gourd'
  | 'brush-scroll'
  | 'pi-wheel'
  | 'seismoscope'
  | 'compass-map'
  | 'travel-staff'
  | 'gear-card'
  | 'moth-terminal'
  | 'rocket'
  | 'palette-brush'
  | 'violin'
  | 'fossil-hammer'
  | 'lightning-kite'
  | 'battery-bolt'
  | 'thermometer'
  | 'flask'
  | 'atom-orbit'
  | 'telescope'
  | 'pendulum'
  | 'bamboo-slip'
  | 'movable-type'
  | 'quill-book'
  | 'math-cube'
  | 'sword-scepter'
  | 'royal-orb'
  | 'dharma-wheel'
  | 'lotus-bead'
  | 'sculpt-bust'
  | 'water-wheel'
  | 'stethoscope'
  | 'speech-scroll';

export interface ChibiProfile {
  skin: ChibiSkin;
  hairStyle: ChibiHairStyle;
  hairColor: string;
  beard: ChibiBeard;
  hat: ChibiHat;
  glasses: ChibiGlasses;
  eyes: ChibiEyes;
  mouth: ChibiMouth;
  outfit: ChibiOutfit;
  outfitPrimary: string;
  outfitSecondary: string;
  prop: ChibiProp;
  isFemale?: boolean;
  /** Two or three cute tiny floating symbols around the chibi */
  doodles: [string, string, string];
}

export const CHIBI_SKIN_PALETTES: Record<
  ChibiSkin,
  { base: string; shade: string; blush: string; ear: string }
> = {
  ivory: { base: '#fff1e4', shade: '#f6d8c3', blush: '#f79c94', ear: '#f3cfb9' },
  fair: { base: '#ffe7d4', shade: '#f0c6ab', blush: '#f48f85', ear: '#ebbfa4' },
  warm: { base: '#fad9bc', shade: '#e5b592', blush: '#ec8578', ear: '#e0af8c' },
  olive: { base: '#edc29c', shade: '#d49d74', blush: '#e07a6c', ear: '#cf9870' },
  brown: { base: '#d99e72', shade: '#b87a50', blush: '#d66f62', ear: '#b0734a' },
};

type SpecTuple = [
  skin: ChibiSkin,
  hairStyle: ChibiHairStyle,
  hairColor: string,
  beard: ChibiBeard,
  hat: ChibiHat,
  glasses: ChibiGlasses,
  eyes: ChibiEyes,
  mouth: ChibiMouth,
  outfit: ChibiOutfit,
  outfitPrimary: string,
  outfitSecondary: string,
  prop: ChibiProp,
  doodles: [string, string, string],
  isFemale?: boolean,
];

/**
 * Curated per-character chibi designs covering ALL 145 SR / R / N historical figures.
 * Each figure has historically-grounded attire, headgear, hair/beard, expression & iconic prop!
 */
const CHIBI_SPECS: Record<string, SpecTuple> = {
  // ===== Core Benchmarks & Early Entries =====
  'CHAR-011': ['ivory', 'slick-neat', '#2a2422', 'handlebar', 'none', 'none', 'determined', 'smirk', 'victorian-suit', '#373258', '#80d8ff', 'tesla-coil', ['⚡', '∿', '✦']],
  'CHAR-018': ['ivory', 'victorian-ringlets', '#4a3126', 'none', 'none', 'none', 'starry', 'smile', 'victorian-dress', '#4b7fa8', '#f6e7c8', 'gear-card', ['01', '⚙', '✦'], true],
  'CHAR-056': ['warm', 'scholar-bun', '#2c2725', 'long-sage', 'han-guan', 'none', 'wise', 'smile', 'hanfu-scholar', '#584b8a', '#dfd6f7', 'pi-wheel', ['π', '算', '★']],
  'CHAR-057': ['warm', 'scholar-bun', '#2d2825', 'goatee', 'han-guan', 'none', 'dreamy', 'serene', 'hanfu-scholar', '#3a7a99', '#e5f3fa', 'brush-scroll', ['墨', '兰', '❀']],
  'CHAR-058': ['warm', 'scholar-bun', '#322b26', 'goatee', 'straw-hat', 'none', 'sparkle', 'joy', 'hanfu-scholar', '#7b6852', '#e8dec8', 'travel-staff', ['山', '川', '👣']],

  // ===== SR Math (13) =====
  'CHAR-059': ['ivory', 'romantic-waves', '#3a2c24', 'van-dyke', 'none', 'none', 'determined', 'smirk', 'baroque-coat', '#3e4268', '#ece6f8', 'quill-book', ['x,y', '∴', '✦']],
  'CHAR-060': ['ivory', 'romantic-waves', '#4b382a', 'van-dyke', 'none', 'none', 'wink', 'smirk', 'baroque-coat', '#6b3650', '#f5dce6', 'quill-book', ['xⁿ', '?', '★']],
  'CHAR-061': ['ivory', 'baroque-wig', '#e6dfd4', 'none', 'none', 'none', 'wise', 'smile', 'baroque-coat', '#3d4f7c', '#e6c884', 'math-cube', ['ℒ', 'δ', '✦']],
  'CHAR-062': ['ivory', 'baroque-wig', '#ebe4d8', 'none', 'none', 'none', 'determined', 'serene', 'baroque-coat', '#2f4b70', '#f0cf7b', 'telescope', ['∇²', 'P', '★']],
  'CHAR-063': ['fair', 'short-parted', '#594a3f', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#4d5d82', '#f2cf84', 'math-cube', ['∿', 'Σ', '🔥']],
  'CHAR-064': ['fair', 'short-parted', '#6e5c4d', 'sideburns', 'none', 'none', 'determined', 'serene', 'victorian-suit', '#41496e', '#d6d4ec', 'math-cube', ['ε,δ', '∮', '✦']],
  'CHAR-065': ['fair', 'short-parted', '#5e4c3f', 'full-fluffy', 'none', 'none', 'starry', 'smile', 'victorian-suit', '#4a3d73', '#d4c8f5', 'math-cube', ['ℵ₀', '∞', '✦']],
  'CHAR-066': ['fair', 'short-parted', '#7a6c5e', 'goatee', 'none', 'round', 'sparkle', 'smile', 'victorian-suit', '#3c4c6b', '#d9e3f5', 'math-cube', ['23', '⊢', '★']],
  'CHAR-067': ['fair', 'short-parted', '#6b5748', 'full-fluffy', 'none', 'pince-nez', 'dreamy', 'serene', 'victorian-suit', '#444666', '#e3d6f5', 'math-cube', ['◎', '∞', '✦']],
  'CHAR-068': ['ivory', 'slick-neat', '#3b332e', 'none', 'none', 'round', 'wise', 'serene', 'modern-suit', '#4a4f66', '#d8ddf0', 'math-cube', ['¬P', '⊢', '◈']],
  'CHAR-069': ['ivory', 'curly-fluffy', '#402e24', 'none', 'none', 'none', 'wink', 'smirk', 'victorian-suit', '#5c345e', '#f0d8f2', 'math-cube', ['G', '★', '⚡']],
  'CHAR-070': ['brown', 'slick-neat', '#1e1b1a', 'none', 'none', 'none', 'starry', 'smile', 'indian-robe', '#6d458a', '#f7df9d', 'math-cube', ['1729', 'π', '✦']],
  'CHAR-071': ['ivory', 'bob-waves', '#523f35', 'none', 'none', 'round', 'sparkle', 'smile', 'victorian-dress', '#594a87', '#ebe3fa', 'math-cube', ['⚖', '∂', '✦'], true],

  // ===== SR Science (9) =====
  'CHAR-072': ['fair', 'curly-fluffy', '#6b4d37', 'van-dyke', 'none', 'none', 'starry', 'smile', 'baroque-coat', '#3e5478', '#f2cf7c', 'telescope', ['🪐', '★', '◎']],
  'CHAR-073': ['fair', 'short-parted', '#7c624d', 'handlebar', 'none', 'none', 'determined', 'joy', 'victorian-suit', '#3c5b75', '#bde8f5', 'atom-orbit', ['α', '⚛', '✦']],
  'CHAR-074': ['ivory', 'short-parted', '#8c7253', 'none', 'none', 'none', 'determined', 'serene', 'modern-suit', '#375878', '#cfe8fa', 'atom-orbit', ['Δx', 'ℏ', '✦']],
  'CHAR-075': ['ivory', 'curly-fluffy', '#7a6352', 'none', 'none', 'round', 'wink', 'cat', 'modern-suit', '#4e487a', '#e3dcfa', 'schrodinger-cat', ['🐱', '|ψ⟩', '?']],
  'CHAR-076': ['ivory', 'slick-neat', '#52443a', 'none', 'none', 'none', 'wise', 'serene', 'modern-suit', '#384c66', '#d1e4f5', 'atom-orbit', ['ψ', 'e⁺', '✦']],
  'CHAR-077': ['fair', 'romantic-waves', '#4d3c32', 'none', 'none', 'none', 'starry', 'joy', 'modern-suit', '#3c6e80', '#ffdf9e', 'bongo-drum', ['♪', '∿', '★']],
  'CHAR-078': ['fair', 'slick-neat', '#57463a', 'none', 'none', 'none', 'starry', 'smirk', 'modern-suit', '#2f456b', '#f2d488', 'telescope', ['🌌', 'H₀', '✦']],
  'CHAR-079': ['warm', 'scholar-bun', '#2c2624', 'long-sage', 'han-guan', 'none', 'wise', 'smile', 'hanfu-scholar', '#3c6b6e', '#e8d8b0', 'seismoscope', ['龙', '星', '◎']],
  'CHAR-080': ['warm', 'scholar-bun', '#2e2825', 'goatee', 'song-futou', 'none', 'sparkle', 'smile', 'hanfu-scholar', '#3d637d', '#e5eef5', 'compass-map', ['磁', '梦', '✦']],

  // ===== SR Arts (8) =====
  'CHAR-081': ['warm', 'scholar-bun', '#2b2624', 'goatee', 'tang-futou', 'none', 'starry', 'joy', 'tang-robe', '#eef2f7', '#7aa4d4', 'wine-gourd', ['月', '酒', '✦']],
  'CHAR-082': ['warm', 'scholar-bun', '#4d4642', 'long-sage', 'tang-futou', 'none', 'wise', 'serene', 'tang-robe', '#695c52', '#e3d8c8', 'brush-scroll', ['诗', '秋', '❀']],
  'CHAR-083': ['warm', 'scholar-bun', '#2f2825', 'none', 'ming-guan', 'none', 'dreamy', 'serene', 'hanfu-scholar', '#824658', '#f5dce4', 'quill-book', ['梦', '❀', '✦']],
  'CHAR-084': ['ivory', 'romantic-waves', '#6e5b4b', 'none', 'none', 'none', 'dreamy', 'smile', 'baroque-coat', '#5e3c6b', '#f2e0ba', 'quill-book', ['❦', '★', '✦']],
  'CHAR-085': ['olive', 'short-parted', '#59473a', 'van-dyke', 'none', 'none', 'wink', 'smile', 'baroque-coat', '#78423a', '#f2dec2', 'quill-book', ['⚔', '风', '✦']],
  'CHAR-086': ['ivory', 'short-parted', '#6e5746', 'full-fluffy', 'none', 'none', 'dreamy', 'serene', 'victorian-suit', '#483e54', '#ded6e8', 'quill-book', ['✎', '◈', '✦']],
  'CHAR-087': ['fair', 'short-parted', '#ded8ce', 'full-fluffy', 'beret', 'none', 'dreamy', 'smile', 'victorian-suit', '#4a6b8c', '#f5d4e2', 'palette-brush', ['🎨', '🪷', '☀']],
  'CHAR-088': ['ivory', 'short-parted', '#dad3c8', 'full-fluffy', 'none', 'none', 'dreamy', 'serene', 'victorian-suit', '#3c3b66', '#f2d999', 'violin', ['♪', '🦢', '♫']],

  // ===== SR History (8) =====
  'CHAR-089': ['olive', 'roman-crop', '#5e4b3c', 'none', 'laurel', 'none', 'determined', 'smirk', 'roman-toga', '#f7f2e8', '#b03434', 'sword-scepter', ['🏛', 'V', '★']],
  'CHAR-090': ['olive', 'roman-crop', '#6b533e', 'none', 'laurel', 'none', 'wise', 'serene', 'roman-toga', '#faf5eb', '#7d3b68', 'sword-scepter', ['PAX', '✦', '🏛']],
  'CHAR-091': ['ivory', 'baroque-wig', '#ece7df', 'none', 'tricorn', 'none', 'determined', 'serene', 'armor-cloak', '#2e4670', '#f0d284', 'sword-scepter', ['★', '⚖', '✦']],
  'CHAR-092': ['fair', 'short-parted', '#2e2724', 'chin-curtain', 'lincoln-hat', 'none', 'wise', 'smile', 'victorian-suit', '#2f323d', '#e8e4dc', 'speech-scroll', ['🎩', '⚖', '✦']],
  'CHAR-093': ['warm', 'scholar-bun', '#292321', 'goatee', 'emperor-crown', 'none', 'determined', 'smile', 'imperial-robe', '#b04832', '#f5d072', 'sword-scepter', ['唐', '龙', '★']],
  'CHAR-094': ['warm', 'scholar-bun', '#332c28', 'long-sage', 'han-guan', 'none', 'determined', 'serene', 'hanfu-scholar', '#5c493c', '#e8d8ba', 'bamboo-slip', ['史', '竹', '✦']],
  'CHAR-095': ['brown', 'curly-fluffy', '#241e1c', 'short-neat', 'persian-crown', 'none', 'wise', 'smile', 'indian-robe', '#a65032', '#f7d47c', 'dharma-wheel', ['☸', '✦', '🕊']],
  'CHAR-096': ['olive', 'short-parted', '#2e2622', 'short-neat', 'turban', 'none', 'wise', 'serene', 'arab-robe', '#36695e', '#f0d48c', 'quill-book', ['◈', '史', '✦']],

  // ===== R Math (12) =====
  'CHAR-097': ['ivory', 'short-parted', '#5e4a3b', 'none', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#35607d', '#d8eefc', 'math-cube', ['0/1', '∧', '∨']],
  'CHAR-098': ['ivory', 'short-parted', '#6e5c4e', 'sideburns', 'none', 'none', 'determined', 'serene', 'victorian-suit', '#415b75', '#f2cf84', 'gear-card', ['⚙', '∑', '✦']],
  'CHAR-099': ['warm', 'scholar-bun', '#2e2826', 'goatee', 'han-guan', 'none', 'wise', 'smile', 'hanfu-scholar', '#3a6e82', '#dcf0fa', 'pi-wheel', ['割', 'π', '◈']],
  'CHAR-100': ['warm', 'scholar-bun', '#2c2624', 'goatee', 'song-futou', 'none', 'determined', 'smirk', 'hanfu-scholar', '#346380', '#e3f2fa', 'pi-wheel', ['九', '算', '✦']],
  'CHAR-101': ['ivory', 'baroque-wig', '#d8cfc2', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#3e6282', '#f0dec0', 'math-cube', ['e', 'P', '🌀']],
  'CHAR-102': ['fair', 'short-parted', '#635142', 'full-fluffy', 'none', 'none', 'wise', 'smile', 'victorian-suit', '#3a5d75', '#d9ebf7', 'math-cube', ['Tₙ', '≤', '✦']],
  'CHAR-103': ['ivory', 'victorian-ringlets', '#543c2e', 'none', 'none', 'none', 'sparkle', 'smile', 'victorian-dress', '#44749c', '#f5e8d6', 'math-cube', ['2p+1', '✦', '❀'], true],
  'CHAR-104': ['ivory', 'slick-neat', '#5c493b', 'none', 'none', 'none', 'dreamy', 'serene', 'modern-suit', '#3a5f7d', '#d6ecfa', 'math-cube', ['⚖', '♟', '✦']],
  'CHAR-105': ['fair', 'short-parted', '#a69d92', 'goatee', 'none', 'round', 'sparkle', 'smile', 'modern-suit', '#3a6278', '#d4f0f5', 'gear-card', ['⟲', '∿', '✦']],
  'CHAR-106': ['fair', 'curly-fluffy', '#dbd6ce', 'full-fluffy', 'none', 'none', 'sparkle', 'joy', 'modern-suit', '#2f6585', '#c8ecfa', 'moth-terminal', ['AI', '()', '✦']],
  'CHAR-107': ['ivory', 'bob-waves', '#d6cfc4', 'none', 'navy-cap', 'none', 'determined', 'smile', 'navy-uniform', '#244166', '#f2d37e', 'moth-terminal', ['🦋', '</>', '★'], true],
  'CHAR-108': ['fair', 'short-parted', '#59473a', 'full-fluffy', 'none', 'none', 'wise', 'serene', 'baroque-coat', '#3c586e', '#e8dec8', 'math-cube', ['log', '骨', '✦']],

  // ===== R Science (13) =====
  'CHAR-109': ['fair', 'long-flowing', '#c9c2b8', 'none', 'none', 'round', 'wink', 'smile', 'baroque-coat', '#5c483c', '#f2e0b6', 'lightning-kite', ['🪁', '⚡', '🔑']],
  'CHAR-110': ['olive', 'baroque-wig', '#dfd8ce', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#326d7a', '#f2d588', 'battery-bolt', ['V', '⚡', '✦']],
  'CHAR-111': ['fair', 'romantic-waves', '#57463b', 'none', 'none', 'none', 'determined', 'serene', 'baroque-coat', '#346380', '#d8eefc', 'battery-bolt', ['A', '🧲', '✦']],
  'CHAR-112': ['fair', 'short-parted', '#6e5c4d', 'none', 'none', 'round', 'wise', 'smile', 'victorian-suit', '#376175', '#dceef7', 'battery-bolt', ['Ω', 'V=IR', '✦']],
  'CHAR-113': ['fair', 'short-parted', '#574234', 'full-fluffy', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#3b6673', '#f2d9a0', 'thermometer', ['J', '🔥', '✦']],
  'CHAR-114': ['fair', 'short-parted', '#dcd7ce', 'full-fluffy', 'none', 'none', 'wise', 'serene', 'victorian-suit', '#2f5c78', '#c8e8fa', 'thermometer', ['K', '0°', '❄']],
  'CHAR-115': ['ivory', 'short-parted', '#4f3d32', 'full-fluffy', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#2f6b7a', '#c9f2f7', 'battery-bolt', ['Hz', '∿', '⚡']],
  'CHAR-116': ['ivory', 'baroque-wig', '#634936', 'none', 'none', 'none', 'wise', 'serene', 'baroque-coat', '#3a6670', '#f0e2c4', 'flask', ['PV', '⚗', '✦']],
  'CHAR-117': ['ivory', 'baroque-wig', '#cfc8bc', 'none', 'none', 'none', 'dreamy', 'serene', 'baroque-coat', '#416375', '#e2eff5', 'flask', ['H₂', '⚖', '◎']],
  'CHAR-118': ['fair', 'romantic-waves', '#5c4b3f', 'none', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#34736c', '#d5f2ea', 'flask', ['⚗', '🌱', '✦']],
  'CHAR-119': ['ivory', 'bob-waves', '#4d3e37', 'none', 'none', 'none', 'determined', 'smile', 'victorian-dress', '#386b82', '#dcf2fa', 'atom-orbit', ['⚛', 'Mt', '✦'], true],
  'CHAR-120': ['warm', 'slick-neat', '#2a2625', 'none', 'none', 'round', 'determined', 'smile', 'modern-suit', '#2f5878', '#f5d27a', 'rocket', ['🚀', '★', '✦']],
  'CHAR-121': ['warm', 'scholar-bun', '#36302c', 'long-sage', 'song-futou', 'none', 'wise', 'smile', 'hanfu-scholar', '#386b7d', '#e5f2f7', 'telescope', ['仪', '历', '★']],

  // ===== R Arts (11) =====
  'CHAR-122': ['olive', 'long-flowing', '#5c3c28', 'none', 'beret', 'none', 'dreamy', 'smile', 'baroque-coat', '#447096', '#f7deb0', 'palette-brush', ['🎨', '🏛', '✦']],
  'CHAR-123': ['fair', 'curly-fluffy', '#6b4d36', 'handlebar', 'beret', 'none', 'wise', 'smirk', 'baroque-coat', '#5c4534', '#f2cf84', 'palette-brush', ['🎨', '☀', '✦']],
  'CHAR-124': ['fair', 'long-flowing', '#5c4330', 'none', 'beret', 'none', 'dreamy', 'serene', 'baroque-coat', '#2d628c', '#f5da82', 'palette-brush', ['💎', '🎨', '✦']],
  'CHAR-125': ['ivory', 'curly-fluffy', '#4d392d', 'none', 'none', 'round', 'dreamy', 'smile', 'victorian-suit', '#416382', '#e8eef5', 'violin', ['♪', '♫', '✦']],
  'CHAR-126': ['ivory', 'romantic-waves', '#574234', 'none', 'none', 'none', 'dreamy', 'serene', 'victorian-suit', '#375878', '#f0e2c8', 'violin', ['🎹', '♪', '🌙']],
  'CHAR-127': ['olive', 'baroque-wig', '#a84c32', 'none', 'none', 'none', 'starry', 'joy', 'baroque-coat', '#783c48', '#f5d896', 'violin', ['🎻', '四季', '♪']],
  'CHAR-128': ['fair', 'romantic-waves', '#5e4738', 'full-fluffy', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#435e75', '#ebdcb8', 'quill-book', ['✎', '📖', '✦']],
  'CHAR-129': ['fair', 'short-parted', '#dcd6cc', 'full-fluffy', 'none', 'none', 'determined', 'serene', 'victorian-suit', '#3d546e', '#e8dfcf', 'quill-book', ['📖', '🔔', '✦']],
  'CHAR-130': ['olive', 'curly-fluffy', '#3d2c24', 'sideburns', 'none', 'none', 'wink', 'smirk', 'victorian-suit', '#445e80', '#f2dcac', 'quill-book', ['❦', '✎', '★']],
  'CHAR-131': ['warm', 'scholar-bun', '#2f2926', 'goatee', 'song-futou', 'none', 'wink', 'joy', 'hanfu-scholar', '#3b7382', '#e8f4f5', 'brush-scroll', ['月', '词', '🎋']],
  'CHAR-132': ['warm', 'slick-neat', '#221f1e', 'walrus', 'none', 'none', 'determined', 'serene', 'hanfu-scholar', '#4a5562', '#e5e0d5', 'quill-book', ['笔', '呐', '✦']],

  // ===== R History (12) =====
  'CHAR-133': ['warm', 'scholar-bun', '#322b28', 'long-sage', 'ming-guan', 'none', 'wise', 'smile', 'hanfu-scholar', '#3a6678', '#ebe2ce', 'quill-book', ['心', '行', '✦']],
  'CHAR-134': ['warm', 'scholar-bun', '#423a35', 'long-sage', 'song-futou', 'none', 'wise', 'serene', 'hanfu-scholar', '#456075', '#e8e2d5', 'quill-book', ['理', '书', '◈']],
  'CHAR-135': ['warm', 'scholar-bun', '#3b332e', 'long-sage', 'han-guan', 'none', 'wise', 'smile', 'hanfu-scholar', '#466b75', '#ede3ce', 'bamboo-slip', ['仁', '义', '✦']],
  'CHAR-136': ['warm', 'scholar-bun', '#473e38', 'long-sage', 'han-guan', 'none', 'determined', 'serene', 'hanfu-scholar', '#3c5b6e', '#e3dccb', 'bamboo-slip', ['礼', '学', '◈']],
  'CHAR-137': ['warm', 'scholar-bun', '#2d2624', 'goatee', 'war-helm', 'none', 'determined', 'smirk', 'armor-cloak', '#345870', '#e8c474', 'bamboo-slip', ['兵', '谋', '⚔']],
  'CHAR-138': ['warm', 'scholar-bun', '#282220', 'goatee', 'emperor-crown', 'none', 'determined', 'smirk', 'imperial-robe', '#7a3336', '#f2cf78', 'sword-scepter', ['汉', '武', '★']],
  'CHAR-139': ['ivory', 'noble-bun', '#241e1d', 'none', 'empress-phoenix', 'none', 'determined', 'smirk', 'imperial-robe', '#a63846', '#f7d67e', 'sword-scepter', ['周', '凤', '★'], true],
  'CHAR-140': ['warm', 'scholar-bun', '#2e2825', 'none', 'ming-guan', 'none', 'sparkle', 'smile', 'armor-cloak', '#2c6282', '#f2cf7c', 'compass-map', ['⚓', '帆', '🌊']],
  'CHAR-141': ['warm', 'scholar-bun', '#3a322c', 'goatee', 'song-futou', 'none', 'sparkle', 'joy', 'hanfu-scholar', '#526875', '#e8dfc8', 'movable-type', ['印', '字', '✦']],
  'CHAR-142': ['olive', 'curly-fluffy', '#332620', 'full-fluffy', 'persian-crown', 'none', 'determined', 'smile', 'arab-robe', '#36607a', '#f2cf78', 'sword-scepter', ['👑', '柱', '★']],
  'CHAR-143': ['olive', 'short-parted', '#2b231e', 'short-neat', 'turban', 'none', 'determined', 'serene', 'armor-cloak', '#2f6e62', '#f2cf78', 'sword-scepter', ['☾', '⚔', '✦']],
  'CHAR-144': ['ivory', 'tudor-curls', '#b8502e', 'none', 'tudor-crown', 'none', 'determined', 'smirk', 'victorian-dress', '#873348', '#f7e5b4', 'royal-orb', ['👑', '🌹', '★'], true],

  // ===== N Math (13) =====
  'CHAR-145': ['olive', 'roman-crop', '#524236', 'short-neat', 'none', 'none', 'wise', 'smile', 'roman-toga', '#efe6d5', '#786852', 'math-cube', ['△', '○', '✦']],
  'CHAR-146': ['olive', 'roman-crop', '#47392e', 'short-neat', 'none', 'none', 'sparkle', 'joy', 'roman-toga', '#f0e7d6', '#5e7378', 'water-wheel', ['⚙', '△', '💨']],
  'CHAR-147': ['fair', 'monk-shaved', '#5e4c3f', 'none', 'none', 'none', 'wise', 'smile', 'monk-robe', '#635346', '#e6dbc8', 'math-cube', ['2ᵖ-1', '♪', '✦']],
  'CHAR-148': ['ivory', 'baroque-wig', '#dfd7ca', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#665c4e', '#ede2cb', 'math-cube', ['∑', 'f⁽ⁿ⁾', '✦']],
  'CHAR-149': ['fair', 'baroque-wig', '#dcd3c4', 'none', 'none', 'none', 'wise', 'smile', 'baroque-coat', '#5c6659', '#ede4d2', 'math-cube', ['xⁿ', '∫', '✦']],
  'CHAR-150': ['fair', 'short-parted', '#8c7e70', 'sideburns', 'none', 'round', 'wink', 'smile', 'victorian-suit', '#61564a', '#e8dfd0', 'math-cube', ['¬', '∨', '∧']],
  'CHAR-151': ['fair', 'short-parted', '#706052', 'full-fluffy', 'none', 'none', 'wise', 'serene', 'victorian-suit', '#575e66', '#e5dfd2', 'math-cube', ['[M]', '◈', '✦']],
  'CHAR-152': ['fair', 'curly-fluffy', '#cfc7bc', 'full-fluffy', 'none', 'none', 'sparkle', 'joy', 'victorian-suit', '#6b5a4b', '#ede2cf', 'math-cube', ['det', '★', '✦']],
  'CHAR-153': ['fair', 'short-parted', '#6b5b4e', 'none', 'none', 'none', 'wise', 'serene', 'victorian-suit', '#5b616b', '#e6ded0', 'math-cube', ['∫', 'z', '✦']],
  'CHAR-154': ['fair', 'short-parted', '#6e5e50', 'none', 'none', 'none', 'starry', 'smile', 'victorian-suit', '#525f6e', '#e8dfc8', 'telescope', ['Jₙ', '★', '◎']],
  'CHAR-155': ['fair', 'short-parted', '#7a6c5e', 'full-fluffy', 'none', 'round', 'sparkle', 'smile', 'victorian-suit', '#5d6658', '#eae2d0', 'math-cube', ['◯◯', '∩', '∪']],
  'CHAR-156': ['warm', 'scholar-bun', '#332c28', 'goatee', 'song-futou', 'none', 'sparkle', 'smile', 'hanfu-scholar', '#6e604e', '#eee4cf', 'pi-wheel', ['△', '算', '✦']],
  'CHAR-157': ['warm', 'scholar-bun', '#362f2b', 'long-sage', 'song-futou', 'none', 'wise', 'serene', 'hanfu-scholar', '#5e665c', '#ece3d0', 'pi-wheel', ['四', '元', '✦']],

  // ===== N Science (14) =====
  'CHAR-158': ['olive', 'romantic-waves', '#4d3a2c', 'van-dyke', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#5c665e', '#ebe2ce', 'thermometer', ['Torr', '↓', '✦']],
  'CHAR-159': ['fair', 'romantic-waves', '#665242', 'van-dyke', 'none', 'none', 'determined', 'joy', 'baroque-coat', '#665648', '#ece0c8', 'water-wheel', ['◉', '⚡', '✦']],
  'CHAR-160': ['ivory', 'baroque-wig', '#dfd8cc', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#566b70', '#ede5d5', 'flask', ['∿', 'P+½ρv²', '✦']],
  'CHAR-161': ['fair', 'baroque-wig', '#d6cec2', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#5c695c', '#ede4d2', 'flask', ['O₂', '🫧', '✦']],
  'CHAR-162': ['ivory', 'short-parted', '#7a634b', 'none', 'none', 'none', 'wise', 'smile', 'baroque-coat', '#526b62', '#e8e2d2', 'flask', ['Cl', '⚗', '✦']],
  'CHAR-163': ['fair', 'short-parted', '#59483b', 'full-fluffy', 'none', 'none', 'starry', 'smile', 'victorian-suit', '#5a6354', '#e8e0c8', 'flask', ['Bq', '☢', '✦']],
  'CHAR-164': ['fair', 'short-parted', '#6e5c4e', 'full-fluffy', 'none', 'round', 'wise', 'serene', 'victorian-suit', '#545e69', '#e8dfcf', 'battery-bolt', ['🌈', '∑I', '✦']],
  'CHAR-165': ['fair', 'short-parted', '#5e4c3f', 'none', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#596966', '#eae3d2', 'violin', ['∿', '🔊', '✦']],
  'CHAR-166': ['fair', 'short-parted', '#4a3b32', 'full-fluffy', 'none', 'none', 'wise', 'smile', 'victorian-suit', '#5c5866', '#ebe2ce', 'pendulum', ['⏱', '⟳', '✦']],
  'CHAR-167': ['ivory', 'baroque-wig', '#e0d8cb', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#546b73', '#eef4f5', 'thermometer', ['°C', '❄', '☀']],
  'CHAR-168': ['fair', 'baroque-wig', '#c9baa6', 'none', 'none', 'none', 'sparkle', 'smile', 'baroque-coat', '#665b4c', '#efe5d2', 'thermometer', ['°F', '🌡', '✦']],
  'CHAR-169': ['fair', 'baroque-wig', '#cfc7ba', 'none', 'none', 'none', 'wise', 'smile', 'baroque-coat', '#6e5c49', '#ede2cc', 'fossil-hammer', ['🪨', '⛰', '✦']],
  'CHAR-170': ['ivory', 'victorian-ringlets', '#5e4232', 'none', 'bonnet', 'none', 'starry', 'joy', 'victorian-dress', '#6e604f', '#f2e6cf', 'fossil-hammer', ['🐚', '🔨', '✦'], true],
  'CHAR-171': ['fair', 'short-parted', '#524136', 'sideburns', 'none', 'none', 'determined', 'serene', 'victorian-suit', '#52635e', '#e8e3d5', 'stethoscope', ['🩺', '💧', '✦']],

  // ===== N Arts (14) =====
  'CHAR-172': ['warm', 'scholar-bun', '#332c28', 'goatee', 'tang-futou', 'none', 'wise', 'serene', 'tang-robe', '#6d7868', '#f0eadb', 'brush-scroll', ['竹', '禅', '❀']],
  'CHAR-173': ['warm', 'scholar-bun', '#3b332e', 'goatee', 'tang-futou', 'none', 'dreamy', 'smile', 'tang-robe', '#697363', '#eee7d6', 'brush-scroll', ['春', '眠', '🌸']],
  'CHAR-174': ['warm', 'scholar-bun', '#2e2825', 'goatee', 'tang-futou', 'none', 'determined', 'smile', 'tang-robe', '#785e4c', '#ede0c8', 'sword-scepter', ['塞', '风', '✦']],
  'CHAR-175': ['ivory', 'scholar-bun', '#262120', 'none', 'tang-futou', 'none', 'dreamy', 'serene', 'tang-robe', '#6b5663', '#ede2e8', 'brush-scroll', ['鬼', '月', '✦']],
  'CHAR-176': ['warm', 'scholar-bun', '#38312c', 'goatee', 'song-futou', 'none', 'dreamy', 'smile', 'hanfu-scholar', '#7a6052', '#f2e6d5', 'brush-scroll', ['燕', '词', '❀']],
  'CHAR-177': ['warm', 'scholar-bun', '#332c28', 'goatee', 'song-futou', 'none', 'wise', 'smile', 'hanfu-scholar', '#6b5d4e', '#efe5d2', 'brush-scroll', ['书', '松', '✦']],
  'CHAR-178': ['warm', 'scholar-bun', '#544b45', 'long-sage', 'ming-guan', 'none', 'wise', 'serene', 'hanfu-scholar', '#666b5e', '#eee7d5', 'brush-scroll', ['吴', '画', '❀']],
  'CHAR-179': ['warm', 'scholar-bun', '#2b2624', 'none', 'straw-hat', 'none', 'dreamy', 'smile', 'kimono', '#566b78', '#f0e2c6', 'palette-brush', ['富士', '波', '🌸']],
  'CHAR-180': ['fair', 'short-parted', '#59473a', 'sideburns', 'none', 'none', 'dreamy', 'smile', 'victorian-suit', '#66624e', '#efe6d0', 'palette-brush', ['☁', '🌳', '🎨']],
  'CHAR-181': ['fair', 'short-parted', '#cfc7bc', 'none', 'beret', 'none', 'wise', 'smile', 'victorian-suit', '#6b6352', '#ede5d2', 'palette-brush', ['🌿', '🎨', '✦']],
  'CHAR-182': ['fair', 'short-parted', '#635246', 'full-fluffy', 'none', 'round', 'dreamy', 'smile', 'victorian-suit', '#63565e', '#ede2d8', 'violin', ['♪', '河', '♫']],
  'CHAR-183': ['ivory', 'romantic-waves', '#c9c1b4', 'walrus', 'none', 'none', 'sparkle', 'smile', 'victorian-suit', '#576470', '#ece6d8', 'violin', ['🏔', '♪', '✦']],
  'CHAR-184': ['fair', 'curly-fluffy', '#735842', 'none', 'none', 'none', 'starry', 'serene', 'baroque-coat', '#735449', '#f2e0c4', 'quill-book', ['🐯', '🔥', '✦']],
  'CHAR-185': ['fair', 'short-parted', '#d4cdc2', 'full-fluffy', 'none', 'none', 'determined', 'serene', 'victorian-suit', '#695c50', '#ebe2d0', 'sculpt-bust', ['🗿', '✦', '🔨']],

  // ===== N History (13) =====
  'CHAR-186': ['warm', 'scholar-bun', '#2d2624', 'goatee', 'war-helm', 'none', 'determined', 'smirk', 'armor-cloak', '#735443', '#ebd6ac', 'sword-scepter', ['西', '域', '⚔']],
  'CHAR-187': ['warm', 'scholar-bun', '#332c28', 'goatee', 'han-guan', 'none', 'wise', 'serene', 'hanfu-scholar', '#6e5c4a', '#eee4cf', 'bamboo-slip', ['汉', '书', '✦']],
  'CHAR-188': ['warm', 'scholar-bun', '#38302b', 'goatee', 'han-guan', 'none', 'sparkle', 'smile', 'hanfu-scholar', '#586b66', '#eae5d5', 'travel-staff', ['水', '经', '🌊']],
  'CHAR-189': ['warm', 'scholar-bun', '#3b332d', 'long-sage', 'han-guan', 'none', 'wise', 'smile', 'hanfu-scholar', '#696e4f', '#eee7cf', 'bamboo-slip', ['🌾', '农', '☀']],
  'CHAR-190': ['warm', 'monk-shaved', '#3b332e', 'none', 'none', 'none', 'wise', 'serene', 'monk-robe', '#995b38', '#f2dcb0', 'lotus-bead', ['🪷', '渡', '✦']],
  'CHAR-191': ['warm', 'scholar-bun', '#362e29', 'goatee', 'ming-guan', 'none', 'sparkle', 'smile', 'hanfu-scholar', '#665b4c', '#eee4cf', 'water-wheel', ['工', '物', '⚙']],
  'CHAR-192': ['warm', 'scholar-bun', '#332c27', 'goatee', 'han-guan', 'none', 'determined', 'smile', 'hanfu-scholar', '#546b68', '#e8e3d2', 'water-wheel', ['渠', '水', '✦']],
  'CHAR-193': ['warm', 'monk-shaved', '#3b332e', 'none', 'none', 'none', 'wise', 'smile', 'monk-robe', '#8c5a3c', '#efe0c0', 'lotus-bead', ['🪷', '行', '📜']],
  'CHAR-194': ['olive', 'roman-crop', '#524236', 'short-neat', 'none', 'none', 'determined', 'serene', 'roman-toga', '#efe6d4', '#7a5c46', 'quill-book', ['🏛', '史', '✦']],
  'CHAR-195': ['olive', 'roman-crop', '#635345', 'full-fluffy', 'none', 'none', 'wise', 'smile', 'roman-toga', '#f0e7d6', '#6b5e4c', 'quill-book', ['📜', '哲', '✦']],
  'CHAR-196': ['olive', 'short-parted', '#2e2520', 'short-neat', 'turban', 'none', 'sparkle', 'joy', 'arab-robe', '#6e5c45', '#f0dfb8', 'compass-map', ['🧭', '🐪', '★']],
  'CHAR-197': ['olive', 'roman-crop', '#5e4f42', 'full-fluffy', 'none', 'none', 'wise', 'smile', 'roman-toga', '#eee5d3', '#5c6b63', 'travel-staff', ['🗺', '地', '✦']],
  'CHAR-198': ['olive', 'curly-fluffy', '#4f3a2c', 'goatee', 'tricorn', 'none', 'wink', 'joy', 'baroque-coat', '#785544', '#f2dfb8', 'compass-map', ['🧭', '丝', '★']],
};

const profileCache = new Map<string, ChibiProfile>();

export function getChibiProfile(character: CharacterCardDefinition): ChibiProfile {
  const cached = profileCache.get(character.id);
  if (cached) return cached;

  const tuple = CHIBI_SPECS[character.id];
  const profile: ChibiProfile = tuple
    ? {
        skin: tuple[0],
        hairStyle: tuple[1],
        hairColor: tuple[2],
        beard: tuple[3],
        hat: tuple[4],
        glasses: tuple[5],
        eyes: tuple[6],
        mouth: tuple[7],
        outfit: tuple[8],
        outfitPrimary: tuple[9],
        outfitSecondary: tuple[10],
        prop: tuple[11],
        doodles: tuple[12],
        isFemale: tuple[13],
      }
    : (() => {
        // Fallback for any future SR/R/N character added to the catalog
        const isEastAsia = character.region.includes('中国') || character.region.includes('日本');
        return {
          skin: isEastAsia ? 'warm' : 'fair',
          hairStyle: isEastAsia ? 'scholar-bun' : 'short-parted',
          hairColor: isEastAsia ? '#2e2825' : '#57463a',
          beard: 'none',
          hat: isEastAsia ? 'han-guan' : 'none',
          glasses: 'none',
          eyes: 'sparkle',
          mouth: 'smile',
          outfit: isEastAsia ? 'hanfu-scholar' : 'victorian-suit',
          outfitPrimary: '#52657a',
          outfitSecondary: '#efe4cc',
          prop: character.domain === 'math' ? 'math-cube' : character.domain === 'science' ? 'flask' : 'quill-book',
          doodles: ['✦', '★', '◈'],
        };
      })();

  profileCache.set(character.id, profile);
  return profile;
}
