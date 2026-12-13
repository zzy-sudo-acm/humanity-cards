export type CharacterRarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR' | 'EX';

export interface CharacterStatAxis {
  label: string;
  value: number;
}

export interface CharacterTalent {
  tier: 'N' | 'R' | 'SR' | 'SSR' | 'UR' | 'EX';
  name: string;
  theme?: 'gold' | 'sapphire' | 'violet' | 'emerald' | 'crimson' | 'slate';
}

export interface CharacterMilestone {
  label: string;
  value: string;
  highlight?: boolean;
}

/**
 * Locked-in reusable Character Card Definition.
 * Every historical figure has ONE fixed rarity, one iconic portrait, 5-axis stats
 * (allowing >100 limit-break values!), 3 milestones, and signature talents.
 * Adding a new character requires ONLY adding an object matching this interface + a portrait image.
 */
export interface CharacterCardDefinition {
  id: string;
  number: number;
  name: string;
  englishName: string;
  rarity: CharacterRarity;
  score: number;
  era: string;
  bornSummary: string;
  roles: string;
  epithet: string;
  mottoBanner: string;
  signature: string;
  portraitUrl: string;
  portraitPosition?: string;
  portraitHeight?: string;
  portraitCaption?: string;
  formulaWatermark?: string;
  bio: string;
  quote: string;
  quoteIsSourceNote?: boolean;
  milestones: [CharacterMilestone, CharacterMilestone, CharacterMilestone];
  stats: [
    CharacterStatAxis,
    CharacterStatAxis,
    CharacterStatAxis,
    CharacterStatAxis,
    CharacterStatAxis,
  ];
  talents: CharacterTalent[];
  /** Visual flavor accent for etched front filigree */
  filigreeStyle: 'prism-orbit' | 'celestial' | 'laurel' | 'quill' | 'compass' | 'quantum';
  /** Optional dedicated master craft profile ID (extensible for future flagship UR cards) */
  cardCraftId?: string;
  /** Optional dedicated cinematic reveal director ID (extensible for future flagship UR cards) */
  revealCinematicId?: string;
  /** Official exclusive showcase theme title for flagship UR figures (e.g. 万物的秩序) */
  urTheme?: string;
  /** Domain / region / era tags used by config-driven pack pools */
  domain: 'math' | 'science' | 'arts' | 'history' | 'anomaly';
  region: string;
  tags: string[];
  /** Curated initial coordinates (0..1000 x 0..640) in the Bond Constellation Graph */
  graphPos?: { x: number; y: number };
}

export const NEWTON_CHARACTER: CharacterCardDefinition = {
  id: 'CHAR-001',
  number: 1,
  name: '艾萨克·牛顿',
  englishName: 'Sir Isaac Newton',
  rarity: 'UR',
  score: 99,
  era: '1643 — 1727',
  bornSummary: '1643年1月4日生于英格兰 · 1727年逝世 · 享年 84 岁',
  roles: '物理学家 · 数学家 · 天文学家 · 英国皇家学会会长',
  epithet: '万有引力与微积分之父 · 近代物理学奠基人',
  mottoBanner: 'PRINCIPIA · 1687',
  signature: 'Is. Newton',
  portraitUrl: './portraits/newton.jpg',
  portraitPosition: '50% 18%',
  formulaWatermark: 'F = G·m₁m₂ / r²',
  bio: '在剑桥避疫的十八个月里，他顺手发明微积分、以三棱镜分解白光并提出万有引力定律；晚年执掌皇家铸币厂，以铁腕整顿币制。',
  quote: '如果我看得比别人更远，是因为我站在巨人的肩膀上。',
  milestones: [
    { label: '奇迹之年', value: '1666年' },
    { label: '《原理》问世', value: '1687年' },
    { label: '文明排名', value: 'TOP 0.001%', highlight: true },
  ],
  stats: [
    { label: '智识', value: 128 },
    { label: '创造', value: 118 },
    { label: '影响', value: 132 },
    { label: '名望', value: 114 },
    { label: '怪癖', value: 88 },
  ],
  talents: [
    { tier: 'UR', name: '奇迹之年', theme: 'gold' },
    { tier: 'UR', name: '万有引力', theme: 'sapphire' },
    { tier: 'SSR', name: '流数术先驱', theme: 'violet' },
    { tier: 'SR', name: '铸币厂铁腕', theme: 'emerald' },
  ],
  filigreeStyle: 'prism-orbit',
  cardCraftId: 'newton-principia-ur',
  revealCinematicId: 'newton-ur-cinematic',
  urTheme: '万物的秩序',
  domain: 'science',
  region: '英格兰',
  tags: ['数学', '物理学', '科学革命', '欧洲'],
};
