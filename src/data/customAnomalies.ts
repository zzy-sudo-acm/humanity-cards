import type { CardDefinition, CustomAnomalyInput, Rarity } from '../types/game';

/**
 * Custom Anomaly Character Interface
 * 预留接口：允许开发者在代码中或玩家在游戏内「异常录入台」添加自定义好友、头像、称号、介绍与稀有度。
 * 新增的自定义档案会自动加入「异常档案」系列，并可出现在卡包与图鉴中。
 */

const VALID_RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR', 'EX'];

export function buildCustomAnomalyCard(
  input: CustomAnomalyInput,
  existingCount: number
): CardDefinition {
  const rarity: Rarity = VALID_RARITIES.includes(input.rarity) ? input.rarity : 'SR';
  const id =
    input.id && input.id.trim().length > 0
      ? input.id.trim()
      : `CUS-${Date.now().toString(36).toUpperCase()}-${existingCount + 1}`;

  const accent = input.accent || (rarity === 'EX' ? '#5df5d8' : rarity === 'UR' ? '#f5cc72' : '#d6a4e8');

  return {
    id,
    catalogNumber: 181 + existingCount,
    series: 'anomaly',
    name: input.name.trim(),
    englishName: (input.englishName?.trim() || 'Custom Anomaly Profile'),
    title: input.title.trim(),
    era: input.era?.trim() || '当代 · 观测记录',
    region: input.region?.trim() || '私人好友群 / 自定义档案室',
    rarity,
    lore: input.lore.trim(),
    quote: input.quote?.trim() || '「该条语录由档案馆馆长亲自录入。」',
    inscription: input.inscription?.trim() || `CUSTOM ANOMALY // ${id}`,
    signature: input.signature?.trim() || input.name.trim(),
    stats: {
      impact: rarity === 'EX' || rarity === 'UR' ? 96 : rarity === 'SSR' ? 88 : 75,
      intellect: 82,
      legacy: 90,
      enigma: 95,
    },
    tags: ['异常档案', '自定义', '好友档案'],
    art: {
      motif: input.motif || 'glitch-terminal',
      primary: '#161221',
      secondary: '#2b2040',
      accent,
      glyph: `CUSTOM · ${rarity}`,
      customImageUrl: input.customImageUrl?.trim() || undefined,
    },
    isCustom: true,
  };
}

/**
 * 示例自定义模板（仅作文档参考，默认不注入真实人物信息）
 */
export const CUSTOM_ANOMALY_TEMPLATE: CustomAnomalyInput = {
  name: '示例好友代号',
  englishName: 'Subject Example',
  title: '总是在群里第一个发「早」的神秘人',
  era: '每日 07:00',
  region: '某神秘聊天群',
  rarity: 'SSR',
  lore: '在此填写你朋友的经典名场面、口头禅或离谱事迹。支持上传本地头像或粘贴图片链接。',
  quote: '早！今天也记得按时吃饭。',
  inscription: 'FRIEND ARCHIVE // CUSTOM',
  signature: 'Friend',
};
