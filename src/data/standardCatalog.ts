import type { CharacterCardDefinition } from './charactersSchema';

/**
 * Standard-Pool Benchmark Templates (SR / R / N) — Phase 3 Foundation.
 *
 * These 3 figures serve as the canonical content, copywriting, stat-calibration,
 * and visual template benchmarks for future bulk expansion of the SR / R / N pool:
 * - SR (传奇): 祖冲之 (CHAR-056, math)    — Brushed silver-amethyst foil + domain filigree
 * - R  (典藏): 王羲之 (CHAR-057, arts)    — Glazed cerulean satin exhibition frame
 * - N  (星火): 徐霞客 (CHAR-058, history) — Matte museum archival cotton-paper catalog card
 *
 * Adding future SR / R / N characters requires ONLY appending a CharacterCardDefinition
 * object here (plus a portrait image in public/portraits/) — zero bespoke craft components needed.
 */
export const STANDARD_BENCHMARK_CHARACTERS: CharacterCardDefinition[] = [
  // =========================================================================
  // SR 样板卡 · 传奇先驱 (SUPER RARE BENCHMARK)
  // =========================================================================
  {
    id: 'CHAR-056',
    number: 56,
    name: '祖冲之',
    englishName: 'Zu Chongzhi',
    rarity: 'SR',
    score: 90,
    era: '429 — 500',
    bornSummary: '公元429年生于南朝建康（祖籍范阳遒县） · 公元500年逝世 · 享年 71 岁',
    roles: '数学家 · 天文学家 · 历法家 · 机械制造家',
    epithet: '密率宗师 · 领先世界千年的圆周率精算者',
    mottoBanner: 'MILÜ 355/113 · 462 CE',
    signature: '祖文远',
    portraitUrl: './portraits/zuchongzhi.jpg',
    portraitPosition: '50% 18%',
    formulaWatermark: '3.1415926 < π < 3.1415927 · 355/113',
    bio: '承刘徽割圆术以算筹推演至正二万四千五百七十六边形，将圆周率精确至小数点后七位并确立密率 355/113，纪录领先世界逾千年；撰《大明历》首引岁差，亦精于指南车与水碓磨。',
    quote: '《宋书·律历志》载其议历名言：“愿闻显据，以窍理实；浮词虚贬，窃非所惧。”',
    milestones: [
      { label: '圆周率七位', value: '密率 355/113', highlight: true },
      { label: '《大明历》成', value: '公元462年' },
      { label: '《缀术》绝学', value: '算经十书之巅' },
    ],
    stats: [
      { label: '智识', value: 108 },
      { label: '创造', value: 98 },
      { label: '影响', value: 94 },
      { label: '名望', value: 92 },
      { label: '怪癖', value: 64 },
    ],
    talents: [
      { tier: 'SR', name: '密率精算', theme: 'violet' },
      { tier: 'SR', name: '大明历岁差', theme: 'sapphire' },
      { tier: 'R', name: '算筹割圆', theme: 'gold' },
      { tier: 'R', name: '指南车巧思', theme: 'emerald' },
    ],
    filigreeStyle: 'compass',
    domain: 'math',
    region: '中国 / 南朝',
    tags: ['中国', '南朝', '数学', '东方算学', '天文学', '历法', '东方文明'],
    graphPos: { x: 330, y: 310 },
  },

  // =========================================================================
  // R 样板卡 · 文明典藏 (RARE BENCHMARK)
  // =========================================================================
  {
    id: 'CHAR-057',
    number: 57,
    name: '王羲之',
    englishName: 'Wang Xizhi',
    rarity: 'R',
    score: 87,
    era: '303 — 361',
    bornSummary: '公元303年生于琅琊临沂（居会稽山阴） · 东晋右军将军 · 享年 58 岁',
    roles: '书法家 · 文学家 · 东晋右军将军 · 书圣',
    epithet: '书圣右军 · 天下第一行书《兰亭序》作者',
    mottoBanner: 'LANTING · 353 CE',
    signature: '王逸少',
    portraitUrl: './portraits/wangxizhi.jpg',
    portraitPosition: '50% 18%',
    formulaWatermark: '永和九年 · 岁在癸丑 · 兰亭修禊',
    bio: '博采汉魏钟张之长，破隶入楷、化质为妍，确立平和自然而遒媚劲健的晋人书风；永和九年暮春修禊会稽山阴兰亭，挥毫写就《兰亭集序》，被后世尊为“天下第一行书”。',
    quote: '仰观宇宙之大，俯察品类之盛，所以游目骋怀，足以极视听之娱，信可乐也。',
    milestones: [
      { label: '兰亭雅集', value: '公元353年', highlight: true },
      { label: '天下第一行书', value: '《兰亭集序》' },
      { label: '晋人书风', value: '楷行法度宗师' },
    ],
    stats: [
      { label: '智识', value: 84 },
      { label: '创造', value: 98 },
      { label: '影响', value: 94 },
      { label: '名望', value: 96 },
      { label: '怪癖', value: 78 },
    ],
    talents: [
      { tier: 'R', name: '天下第一行书', theme: 'sapphire' },
      { tier: 'R', name: '晋人风骨', theme: 'violet' },
      { tier: 'R', name: '楷行法度', theme: 'slate' },
      { tier: 'N', name: '书经换白鹅', theme: 'emerald' },
    ],
    filigreeStyle: 'quill',
    domain: 'arts',
    region: '中国 / 东晋',
    tags: ['中国', '东晋', '书法', '文学', '艺术', '东方文明'],
    graphPos: { x: 430, y: 445 },
  },

  // =========================================================================
  // N 样板卡 · 星火档案 (COMMON ARCHIVE BENCHMARK)
  // =========================================================================
  {
    id: 'CHAR-058',
    number: 58,
    name: '徐霞客',
    englishName: 'Xu Xiake',
    rarity: 'N',
    score: 83,
    era: '1587 — 1641',
    bornSummary: '1587年1月5日生于明代南直隶江阴 · 1641年逝世 · 享年 54 岁',
    roles: '地理学家 · 旅行家 · 文学家 · 实地考察先驱',
    epithet: '山川行旅记录者 · 《徐霞客游记》作者',
    mottoBanner: 'TRAVEL DIARIES · 1613',
    signature: '徐弘祖',
    portraitUrl: './portraits/xuxiake.jpg',
    portraitPosition: '50% 18%',
    formulaWatermark: '万历四十一年 · 宁海启程 · 溯江纪源',
    bio: '绝意科举仕途，历时三十余载徒步考察江南、华北及西南十六省山川水系；以逐日实测笔录辨明金沙江为长江正源，系统记述西南岩溶地貌，留下六十余万字《徐霞客游记》。',
    quote: '大丈夫当朝碧海而暮苍梧。',
    milestones: [
      { label: '首游天台山', value: '1613年5月', highlight: true },
      { label: '西南万里行', value: '1636—1640' },
      { label: '《溯江纪源》', value: '辨明长江正源' },
    ],
    stats: [
      { label: '智识', value: 84 },
      { label: '创造', value: 86 },
      { label: '影响', value: 82 },
      { label: '名望', value: 85 },
      { label: '怪癖', value: 80 },
    ],
    talents: [
      { tier: 'R', name: '万里实地考证', theme: 'emerald' },
      { tier: 'N', name: '喀斯特地貌志', theme: 'slate' },
      { tier: 'N', name: '溯江纪源', theme: 'sapphire' },
      { tier: 'N', name: '逐日行旅手札', theme: 'gold' },
    ],
    filigreeStyle: 'compass',
    domain: 'history',
    region: '中国 / 明朝',
    tags: ['中国', '明朝', '地理', '考察', '游记', '东方文明'],
    graphPos: { x: 1045, y: 645 },
  },
];
