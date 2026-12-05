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
const ORIGINAL_ILLUSTRATIONS = new Set([100, 141, 145, 156, 157, 188, 191, 192]);
const PORTRAIT_CAPTIONS: Readonly<Record<number, string>> = {
  79: '张衡墓纪念雕像', 80: '古观象台展览塑像', 81: '后世传统画像', 82: '后世传统画像',
  83: '曹雪芹纪念雕像', 85: '传统归属有争议', 93: '明代传世立像', 94: '后世传统画像',
  95: '卡纳加纳哈利佛塔后世浮雕', 96: '贝贾亚纪念胸像', 99: '刘徽后世造像',
  121: '郭守敬纪念雕像', 124: '传统归属有争议', 125: '后世绘制肖像', 127: '传统归属画像',
  131: '后世传统画像', 133: '后世传统画像', 134: '传为对镜自画像',
  135: '后世传统画像', 136: '后世传统画像', 137: '后世传统画像', 138: '古籍后世画像',
  139: '《唐后行从图》传世形象', 140: '马六甲纪念雕像',
  142: '十七世纪后世版画', 143: '萨拉丁时期钱币形象', 146: '后世抄本形象',
  168: '后世温度实验插图',
  172: '后世传统画像', 173: '后世传统画像', 174: '后世诗人画卷', 175: '后世传统画像',
  176: '明代后世画像', 177: '后世传统画像', 179: '歌川国贞所绘纪念像',
  186: '后世传统画像', 187: '后世传统画像', 189: '贾思勰纪念雕像',
  193: '法显纪念雕像', 194: '古代浮雕传统归属有争议', 195: '1493 年后世木刻',
  196: '阿拉伯出版物后世插画', 197: '后世传统画像', 198: '1477 年后世木刻',
};
const PORTRAIT_POSITIONS: Readonly<Record<number, string>> = {
  59: '46% 19%', 72: '53% 16%', 78: '65% 16%', 79: '50% 12%', 81: '47% 16%',
  83: '42% 17%', 90: '62% 15%', 93: '51% 9%', 95: '26% 10%', 100: '50% 27%',
  108: '42% 14%', 114: '49% 13%', 117: '50% 9%', 121: '50% 18%', 125: '55% 20%',
  131: '53% 10%', 138: '49% 19%', 140: '48% 13%', 156: '50% 27%', 168: '58% 13%',
  170: '45% 12%', 172: '47% 31%', 173: '45% 49%', 174: '50% 46%', 179: '54% 28%',
  186: '50% 15%', 189: '49% 15%', 193: '50% 15%', 195: '50% 14%', 196: '51% 16%',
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
