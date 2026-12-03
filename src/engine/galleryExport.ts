import { FINISH_META, RARITY_META, SERIES_META } from '../config/probabilities';
import type { CardDefinition, ExhibitionState, ExhibitionThemeId } from '../types/game';

export const EXHIBITION_THEMES: Record<
  ExhibitionThemeId,
  {
    name: string;
    englishName: string;
    bgStart: string;
    bgEnd: string;
    frameBorder: string;
    textPrimary: string;
    textMuted: string;
    accent: string;
    description: string;
  }
> = {
  'obsidian-vault': {
    name: '黑曜石藏馆',
    englishName: 'OBSIDIAN VAULT',
    bgStart: '#0b0c10',
    bgEnd: '#171922',
    frameBorder: '#c9a45c',
    textPrimary: '#f2eadb',
    textMuted: '#9e9585',
    accent: '#d6b064',
    description: '深邃博物馆暗黑展厅与古铜射灯氛围。',
  },
  'parchment-cabinet': {
    name: '羊皮纸珍宝阁',
    englishName: 'ARCHIVAL CABINET',
    bgStart: '#1f1912',
    bgEnd: '#33281c',
    frameBorder: '#dfb973',
    textPrimary: '#f6ebd7',
    textMuted: '#bfb096',
    accent: '#e8c174',
    description: '温润胡桃木与牛皮纸文献陈列柜。',
  },
  'royal-velvet': {
    name: '勃艮第天鹅绒画廊',
    englishName: 'ROYAL VELVET GALLERY',
    bgStart: '#1d0d13',
    bgEnd: '#361621',
    frameBorder: '#e8be72',
    textPrimary: '#f7ece0',
    textMuted: '#bfa0a8',
    accent: '#f0c47a',
    description: '文艺复兴宫廷丝绒墙面与金箔画框。',
  },
  'celestial-observatory': {
    name: '星穹天文台',
    englishName: 'CELESTIAL OBSERVATORY',
    bgStart: '#09101d',
    bgEnd: '#142442',
    frameBorder: '#82c8f0',
    textPrimary: '#eaf2fa',
    textMuted: '#8ca8c7',
    accent: '#7cd8f5',
    description: '经纬星图与深空子午环观测展厅。',
  },
  'marble-gallery': {
    name: '雅典大理石柱廊',
    englishName: 'ATHENIAN MARBLE HALL',
    bgStart: '#1e1c1a',
    bgEnd: '#322f2a',
    frameBorder: '#e3cf9e',
    textPrimary: '#f7f2e8',
    textMuted: '#b5ada0',
    accent: '#e6cf96',
    description: '古典柱廊暖石质感与金桂礼赞。',
  },
  'classified-wall': {
    name: '第404区机密档案墙',
    englishName: 'SECTOR 404 // REDACTED',
    bgStart: '#0d0b14',
    bgEnd: '#1c152b',
    frameBorder: '#5df5d8',
    textPrimary: '#e9fbf7',
    textMuted: '#9992b0',
    accent: '#f2577b',
    description: '异常收容封条与虹彩观测坐标网格。',
  },
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/**
 * Generates a crisp 1600x960 PNG Data URL of the player's Private Exhibition Gallery
 * suitable for downloading and sharing on social media.
 */
export function renderExhibitionShareCanvas(
  exhibition: ExhibitionState,
  cardMap: Record<string, CardDefinition>,
  statsSummary: { ownedCount: number; totalCount: number; bondsCount: number }
): string {
  const width = 1600;
  const height = 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const theme = EXHIBITION_THEMES[exhibition.theme] || EXHIBITION_THEMES['obsidian-vault'];

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, theme.bgStart);
  grad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Architectural museum grid + subtle spotlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < width; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 40; gy < height; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  const spot = ctx.createRadialGradient(width / 2, 160, 40, width / 2, 420, 760);
  spot.addColorStop(0, `${theme.accent}24`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);

  // Outer brass museum hairline frame
  ctx.strokeStyle = `${theme.frameBorder}66`;
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, width - 64, height - 64);
  ctx.strokeStyle = `${theme.frameBorder}29`;
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  // 3. Header Plaque
  ctx.fillStyle = theme.accent;
  ctx.font = '600 16px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HUMANITY — 人类群星闪耀时 · PRIVATE EXHIBITION', width / 2, 92);

  ctx.fillStyle = theme.textPrimary;
  ctx.font = '700 44px "Noto Serif SC", Georgia, serif';
  ctx.fillText(exhibition.title || '我的文明群星展柜', width / 2, 150);

  ctx.fillStyle = theme.textMuted;
  ctx.font = '500 18px "Noto Serif SC", sans-serif';
  ctx.fillText(
    `策展人称号：${exhibition.curatorTitle}  ·  图鉴收藏 ${statsSummary.ownedCount}/${statsSummary.totalCount}  ·  已解锁羁绊 ${statsSummary.bondsCount}`,
    width / 2,
    188
  );

  // Divider line
  ctx.strokeStyle = `${theme.frameBorder}55`;
  ctx.beginPath();
  ctx.moveTo(320, 212);
  ctx.lineTo(width - 320, 212);
  ctx.stroke();

  // 4. Draw 5 Exhibit Slots
  const slotW = 264;
  const slotH = 440;
  const gap = 30;
  const totalW = 5 * slotW + 4 * gap;
  const startX = (width - totalW) / 2;
  const startY = 264;

  exhibition.slots.slice(0, 5).forEach((slot, idx) => {
    const x = startX + idx * (slotW + gap);
    const y = startY;

    // Soft cast shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 18;
    drawRoundRect(ctx, x, y, slotW, slotH, 14);
    ctx.fillStyle = 'rgba(15, 16, 22, 0.72)';
    ctx.fill();
    ctx.restore();

    if (!slot || !cardMap[slot.cardId]) {
      drawRoundRect(ctx, x, y, slotW, slotH, 14);
      ctx.strokeStyle = `${theme.frameBorder}44`;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = theme.textMuted;
      ctx.font = '500 16px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(`展位 0${idx + 1}`, x + slotW / 2, y + slotH / 2 - 8);
      ctx.font = '400 13px "JetBrains Mono", monospace';
      ctx.fillText('EMPTY PEDESTAL', x + slotW / 2, y + slotH / 2 + 16);
      return;
    }

    const card = cardMap[slot.cardId];
    const rMeta = RARITY_META[card.rarity];
    const fMeta = FINISH_META[slot.finish];
    const sMeta = SERIES_META[card.series];

    // Card Substrate
    const cGrad = ctx.createLinearGradient(x, y, x + slotW, y + slotH);
    cGrad.addColorStop(0, card.art.primary);
    cGrad.addColorStop(0.55, card.art.secondary);
    cGrad.addColorStop(1, '#101116');
    drawRoundRect(ctx, x, y, slotW, slotH, 14);
    ctx.fillStyle = cGrad;
    ctx.fill();

    // Finish sheen overlay
    if (slot.finish === 'holo' || slot.finish === 'anomaly') {
      const holo = ctx.createLinearGradient(x, y, x + slotW, y + slotH);
      holo.addColorStop(0, 'rgba(92,242,214,0.16)');
      holo.addColorStop(0.5, 'rgba(216,144,255,0.14)');
      holo.addColorStop(1, 'rgba(245,204,114,0.16)');
      drawRoundRect(ctx, x, y, slotW, slotH, 14);
      ctx.fillStyle = holo;
      ctx.fill();
    } else if (slot.finish === 'gilded') {
      const gold = ctx.createLinearGradient(x, y, x + slotW, y + slotH);
      gold.addColorStop(0, 'rgba(245,204,114,0.28)');
      gold.addColorStop(0.5, 'rgba(255,236,184,0.08)');
      gold.addColorStop(1, 'rgba(201,155,61,0.26)');
      drawRoundRect(ctx, x, y, slotW, slotH, 14);
      ctx.fillStyle = gold;
      ctx.fill();
    }

    // Border & Inner Hairline
    drawRoundRect(ctx, x, y, slotW, slotH, 14);
    ctx.strokeStyle = slot.finish === 'gilded' ? '#f2c768' : rMeta.border;
    ctx.lineWidth = slot.finish === 'gilded' ? 3 : 2;
    ctx.stroke();

    drawRoundRect(ctx, x + 8, y + 8, slotW - 16, slotH - 16, 9);
    ctx.strokeStyle = `${card.art.accent}55`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Top metadata bar
    ctx.textAlign = 'left';
    ctx.fillStyle = rMeta.color;
    ctx.font = '700 18px "Cinzel", serif';
    ctx.fillText(card.rarity, x + 20, y + 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = fMeta.color;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(fMeta.name, x + slotW - 20, y + 34);

    // Artwork emblem chamber
    const artX = x + 20;
    const artY = y + 52;
    const artW = slotW - 40;
    const artH = 196;
    drawRoundRect(ctx, artX, artY, artW, artH, 8);
    ctx.fillStyle = 'rgba(8, 9, 13, 0.56)';
    ctx.fill();
    ctx.strokeStyle = `${card.art.accent}55`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Engraved concentric rings & astrolabe geometry inside artwork box
    const cx = artX + artW / 2;
    const cy = artY + artH / 2 - 8;
    ctx.strokeStyle = `${card.art.accent}66`;
    ctx.lineWidth = 1.2;
    [58, 42, 24].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    });
    // 8-point star
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? 48 : 20;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = card.art.accent;
    ctx.stroke();

    // Glyph watermark
    ctx.textAlign = 'center';
    ctx.fillStyle = card.art.accent;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(card.art.glyph || card.id, cx, artY + artH - 16);

    // Card Name & Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f6efe0';
    ctx.font = '700 22px "Noto Serif SC", Georgia, serif';
    ctx.fillText(card.name, x + slotW / 2, y + 284, slotW - 32);

    ctx.fillStyle = card.art.accent;
    ctx.font = '500 12px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(card.englishName, x + slotW / 2, y + 306, slotW - 32);

    ctx.fillStyle = '#cfc5b4';
    ctx.font = '400 13px "Noto Serif SC", sans-serif';
    const titleLines = wrapLines(ctx, card.title, slotW - 36, 2);
    titleLines.forEach((ln, li) => {
      ctx.fillText(ln, x + slotW / 2, y + 332 + li * 18);
    });

    // Signed or Misprint indicator
    if (slot.showSigned) {
      ctx.fillStyle = '#f2cc72';
      ctx.font = 'italic 600 16px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(`✎ ${card.signature} (仿制签名)`, x + slotW / 2, y + 382);
    } else if (slot.showMisprint) {
      ctx.fillStyle = '#e05b4d';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText('■ CMYK MISPRINT · 错版检定', x + slotW / 2, y + 382);
    }

    // Bottom catalog bar
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.moveTo(x + 20, y + slotH - 36);
    ctx.lineTo(x + slotW - 20, y + slotH - 36);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9e9585';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(`${card.id} · ${sMeta.shortName}`, x + 20, y + slotH - 16);

    ctx.textAlign = 'right';
    ctx.fillText(card.era, x + slotW - 20, y + slotH - 16);
  });

  // 5. Footer museum watermark
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.textMuted;
  ctx.font = '500 14px "JetBrains Mono", monospace';
  const dateStr = new Date().toISOString().slice(0, 10);
  ctx.fillText(`ARCHIVED ON ${dateStr} · LOCAL COLLECTION EDITION`, 62, height - 62);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.accent;
  ctx.font = '600 15px "Cinzel", Georgia, serif';
  ctx.fillText('HUMANITY — 人类群星闪耀时', width - 62, height - 62);

  return canvas.toDataURL('image/png');
}
