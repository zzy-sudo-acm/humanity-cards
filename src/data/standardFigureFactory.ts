import type { CharacterCardDefinition, CharacterMilestone } from './charactersSchema';

type StandardRarity = 'SR' | 'R' | 'N';
type StandardDomain = Exclude<CharacterCardDefinition['domain'], 'anomaly'>;

interface StandardFigure {
  number: number;
  name: string;
  englishName: string;
  era: string;
  region: string;
  roles: string[];
  epithet: string;
  emblem: string;
  bio: string;
  sourceNote: string;
  milestones: [CharacterMilestone, CharacterMilestone, CharacterMilestone];
  stats: [number, number, number, number, number];
  talent: string;
  portraitPosition?: string;
}

const STAT_AXES = ['智识', '创造', '影响', '名望', '怪癖'] as const;
const NAME_MARKS: Readonly<Record<number, string>> = {
  79: '张平子', 80: '沈存中', 81: '李太白', 82: '杜子美', 83: '曹梦阮', 93: '李世民',
  94: '太史公', 100: '秦道古', 121: '郭若思', 131: '苏东坡', 132: '周树人', 133: '王守仁',
  134: '朱元晦', 135: '孟轲', 136: '荀况', 137: '孙武', 138: '刘彻', 140: '郑和',
  156: '杨谦光', 157: '朱松庭', 172: '王摩诘', 174: '高达夫', 175: '李长吉', 176: '晏同叔',
  177: '黄山谷', 178: '文衡山', 179: '歌川広重', 187: '班孟坚', 191: '宋长庚',
};
const ORIGINAL_ILLUSTRATIONS = new Set([
  79, 80, 83, 95, 96, 99, 100, 121, 140, 141, 145, 146, 156, 157, 188, 189, 191, 192, 193, 194,
]);
const PORTRAIT_CAPTIONS: Readonly<Record<number, string>> = {
  81: '后世传统画像', 82: '后世传统画像',
  85: '传统归属有争议', 93: '明代传世立像', 94: '后世传统画像',
  124: '传统归属有争议', 125: '后世绘制肖像', 127: '传统归属画像',
  131: '后世传统画像', 133: '后世传统画像', 134: '传为对镜自画像',
  135: '后世传统画像', 136: '后世传统画像', 137: '后世传统画像', 138: '古籍后世画像',
  139: '清宫旧藏后世画像',
  142: '十七世纪后世版画', 143: '十六世纪乌菲齐油画',
  168: '后世温度实验插图',
  172: '后世传统画像', 173: '后世传统画像', 174: '后世诗人画卷', 175: '后世传统画像',
  176: '明代后世画像', 177: '后世传统画像', 179: '歌川国贞所绘纪念像',
  186: '后世传统画像', 187: '后世传统画像',
  195: '1493 年后世木刻',
  196: '阿拉伯出版物后世插画', 197: '后世传统画像', 198: '1477 年后世木刻',
};
const PORTRAIT_POSITIONS: Readonly<Record<number, string>> = {
  59: '46% 19%', 62: '50% 15%', 72: '53% 16%', 77: '50% 15%', 78: '65% 16%',
  79: '50% 18%', 80: '50% 18%', 81: '47% 16%', 82: '50% 90%', 83: '50% 18%', 90: '50% 18%',
  93: '50% 90%', 94: '50% 14%', 95: '50% 18%', 96: '50% 18%', 99: '50% 18%',
  100: '50% 27%', 101: '50% 8%', 106: '52% 16%', 108: '42% 14%', 114: '49% 13%',
  117: '50% 10%', 121: '50% 18%', 124: '50% 60%', 125: '55% 20%', 131: '50% 14%',
  135: '50% 100%', 136: '0% 60%', 138: '49% 19%',
  139: '50% 18%', 140: '50% 18%', 143: '50% 18%', 146: '50% 18%', 156: '50% 27%',
  168: '58% 13%', 170: '45% 12%', 172: '54% 18%', 173: '50% 24%', 174: '50% 22%',
  175: '50% 0%', 176: '50% 98%', 178: '50% 100%', 179: '54% 28%', 186: '50% 15%',
  189: '50% 18%', 193: '50% 18%', 194: '50% 18%',
  195: '50% 14%', 196: '51% 16%',
};
// Leave the lower nameplate clear on portraits whose faces sit low in the source.
const PORTRAIT_HEIGHTS: Readonly<Record<number, string>> = {
  82: '78%', 93: '78%', 124: '84%', 135: '79%', 136: '81%', 139: '80%', 176: '81%', 178: '76%',
};
const TIER_SCORES = { SR: [89, 93], R: [85, 88], N: [79, 84] } as const;
const DOMAIN_STYLE = {
  math: { filigree: 'prism-orbit', theme: 'violet', tags: ['数学', '计算'] },
  science: { filigree: 'quantum', theme: 'sapphire', tags: ['自然科学', '科学技术'] },
  arts: { filigree: 'quill', theme: 'crimson', tags: ['文学艺术', '艺术'] },
  history: { filigree: 'compass', theme: 'emerald', tags: ['历史', '文明'] },
} as const;

export function defineStandardFigures(
  rarity: StandardRarity,
  domain: StandardDomain,
  entries: StandardFigure[],
): CharacterCardDefinition[] {
  const style = DOMAIN_STYLE[domain];
  const [minScore, maxScore] = TIER_SCORES[rarity];
  return entries.map((entry) => {
    const serial = String(entry.number).padStart(3, '0');
    const average = entry.stats.slice(0, 4).reduce((sum, value) => sum + value, 0) / 4;
    return {
      id: `CHAR-${serial}`,
      number: entry.number,
      name: entry.name,
      englishName: entry.englishName,
      rarity,
      score: Math.max(minScore, Math.min(maxScore, Math.round(average))),
      era: entry.era,
      bornSummary: `${entry.era} · ${entry.region}`,
      roles: entry.roles.join(' · '),
      epithet: entry.epithet,
      mottoBanner: entry.emblem,
      signature: NAME_MARKS[entry.number] ?? entry.englishName,
      portraitUrl: `./portraits/phase3/char-${serial}.webp`,
      portraitPosition: entry.portraitPosition ?? PORTRAIT_POSITIONS[entry.number] ?? '50% 22%',
      portraitHeight: PORTRAIT_HEIGHTS[entry.number],
      portraitCaption: ORIGINAL_ILLUSTRATIONS.has(entry.number)
        ? '后世想象｜非历史肖像'
        : PORTRAIT_CAPTIONS[entry.number],
      formulaWatermark: entry.emblem,
      bio: entry.bio,
      quote: entry.sourceNote,
      quoteIsSourceNote: true,
      milestones: entry.milestones,
      stats: STAT_AXES.map((label, index) => ({ label, value: entry.stats[index] })) as CharacterCardDefinition['stats'],
      talents: [{ tier: rarity, name: entry.talent, theme: style.theme }],
      filigreeStyle: style.filigree,
      domain,
      region: entry.region,
      tags: [...new Set([...entry.region.split(' / '), ...entry.roles, ...style.tags])],
    };
  });
}
