import React, { useMemo, useState } from 'react';
import {
  Download,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Lock,
  Sparkles,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { FINISH_META, FINISH_ORDER, RARITY_META } from '../config/probabilities';
import { EXHIBITION_THEMES, renderExhibitionShareCanvas } from '../engine/galleryExport';
import { soundEngine } from '../engine/soundEngine';
import type {
  CardCollectionEntry,
  CardDefinition,
  CardFinish,
  ExhibitionSlot,
  ExhibitionState,
  ExhibitionThemeId,
} from '../types/game';
import { CollectorCard3D } from './CollectorCard3D';

interface ExhibitionGalleryViewProps {
  allCards: CardDefinition[];
  cardMap: Record<string, CardDefinition>;
  collection: Record<string, CardCollectionEntry>;
  exhibition: ExhibitionState;
  unlockedThemes: ExhibitionThemeId[];
  unlockedBondsCount: number;
  reducedMotion: boolean;
  onUpdateExhibition: (next: ExhibitionState) => void;
  onInspectCard: (card: CardDefinition) => void;
}

const THEME_IDS: ExhibitionThemeId[] = [
  'obsidian-vault',
  'parchment-cabinet',
  'royal-velvet',
  'celestial-observatory',
  'marble-gallery',
  'classified-wall',
];

export const ExhibitionGalleryView: React.FC<ExhibitionGalleryViewProps> = ({
  allCards,
  cardMap,
  collection,
  exhibition,
  unlockedThemes,
  unlockedBondsCount,
  reducedMotion,
  onUpdateExhibition,
  onInspectCard,
}) => {
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [dragPayload, setDragPayload] = useState<
    { type: 'tray'; cardId: string; finish: CardFinish } | { type: 'slot'; fromIndex: number } | null
  >(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [exportPreviewUrl, setExportPreviewUrl] = useState<string | null>(null);
  const [trayQuery, setTrayQuery] = useState('');

  const ownedCards = useMemo(() => {
    const q = trayQuery.trim().toLowerCase();
    return allCards.filter((c) => {
      if (!collection[c.id]) return false;
      if (!q) return true;
      return `${c.name} ${c.englishName} ${c.id}`.toLowerCase().includes(q);
    });
  }, [allCards, collection, trayQuery]);

  const theme = EXHIBITION_THEMES[exhibition.theme] || EXHIBITION_THEMES['obsidian-vault'];

  const bestFinishForCard = (cardId: string): CardFinish => {
    const entry = collection[cardId];
    if (!entry) return 'standard';
    if (entry.finishes.anomaly > 0) return 'anomaly';
    if (entry.finishes.gilded > 0) return 'gilded';
    if (entry.finishes.holo > 0) return 'holo';
    return 'standard';
  };

  const assignCardToSlot = (slotIdx: number, cardId: string, finish?: CardFinish) => {
    const entry = collection[cardId];
    if (!entry) return;
    const fin = finish ?? bestFinishForCard(cardId);
    const nextSlots = [...exhibition.slots];
    nextSlots[slotIdx] = {
      cardId,
      finish: fin,
      showSigned: entry.hasSigned,
      showMisprint: entry.hasMisprint,
    };
    soundEngine.playCardFlip();
    onUpdateExhibition({ ...exhibition, slots: nextSlots });
  };

  const swapSlots = (idxA: number, idxB: number) => {
    if (idxA === idxB || idxB < 0 || idxB >= exhibition.slots.length) return;
    const nextSlots = [...exhibition.slots];
    const tmp = nextSlots[idxA];
    nextSlots[idxA] = nextSlots[idxB];
    nextSlots[idxB] = tmp;
    soundEngine.playClick();
    onUpdateExhibition({ ...exhibition, slots: nextSlots });
  };

  const clearSlot = (idx: number) => {
    const nextSlots = [...exhibition.slots];
    nextSlots[idx] = null;
    soundEngine.playClick();
    onUpdateExhibition({ ...exhibition, slots: nextSlots });
  };

  const cycleSlotFinish = (idx: number) => {
    const slot = exhibition.slots[idx];
    if (!slot) return;
    const entry = collection[slot.cardId];
    if (!entry) return;
    const ownedFinishes = FINISH_ORDER.filter((f) => entry.finishes[f] > 0);
    if (ownedFinishes.length <= 1) return;
    const curPos = ownedFinishes.indexOf(slot.finish);
    const nextFin = ownedFinishes[(curPos + 1) % ownedFinishes.length];
    const nextSlots = [...exhibition.slots];
    nextSlots[idx] = { ...slot, finish: nextFin };
    soundEngine.playClick();
    onUpdateExhibition({ ...exhibition, slots: nextSlots });
  };

  const handleDropOnSlot = (targetIdx: number) => {
    setDragOverSlot(null);
    if (!dragPayload) return;
    if (dragPayload.type === 'tray') {
      assignCardToSlot(targetIdx, dragPayload.cardId, dragPayload.finish);
    } else if (dragPayload.type === 'slot') {
      swapSlots(dragPayload.fromIndex, targetIdx);
    }
    setDragPayload(null);
  };

  const handleExportShareImage = () => {
    soundEngine.playBondUnlocked();
    const dataUrl = renderExhibitionShareCanvas(exhibition, cardMap, {
      ownedCount: Object.keys(collection).length,
      totalCount: allCards.length,
      bondsCount: unlockedBondsCount,
    });
    setExportPreviewUrl(dataUrl);
  };

  const triggerDownloadPng = () => {
    if (!exportPreviewUrl) return;
    const link = document.createElement('a');
    link.download = `humanity-exhibition-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = exportPreviewUrl;
    link.click();
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#c9a45c]/20">
        <div>
          <div className="font-mono-archival text-[10.5px] tracking-[0.3em] text-[#c9a45c] uppercase">
            PRIVATE EXHIBITION HALL · 私人典藏展览馆
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f7efe0] mt-1">
            策划你的个人文明展柜
          </h2>
          <p className="text-xs text-[#9f9585] mt-1">
            从下方藏品库拖拽卡牌到五个展位（或选中展位后直接点击卡牌放入），支持拖拽互换顺序、切换展厅背景并导出高清社交分享海报。
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportShareImage}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold tracking-[0.14em] bg-gradient-to-r from-[#e2bc6b] to-[#b58a34] text-[#0c0d10] hover:brightness-110 transition cursor-pointer shadow-[0_8px_24px_rgba(201,164,92,0.28)]"
        >
          <ImageIcon className="w-4 h-4" />
          <span>生成高清分享海报 (PNG)</span>
        </button>
      </div>

      {/* Live Museum Showcase Wall */}
      <div
        className="relative rounded-2xl p-5 sm:p-8 border transition-all overflow-hidden"
        style={{
          background: `linear-gradient(150deg, ${theme.bgStart} 0%, ${theme.bgEnd} 100%)`,
          borderColor: `${theme.frameBorder}66`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
        }}
      >
        {/* Subtle inner brass gallery border */}
        <div
          className="absolute inset-3 rounded-xl pointer-events-none"
          style={{ border: `1px solid ${theme.frameBorder}2a` }}
        />

        {/* Exhibition Title Plaque (editable) */}
        <div className="relative z-10 text-center max-w-lg mx-auto mb-6">
          <div
            className="font-mono-archival text-[10px] tracking-[0.32em] uppercase"
            style={{ color: theme.accent }}
          >
            {theme.englishName} · 策展人：{exhibition.curatorTitle}
          </div>
          <input
            type="text"
            aria-label="展柜名称"
            value={exhibition.title}
            maxLength={28}
            onChange={(e) => onUpdateExhibition({ ...exhibition, title: e.target.value })}
            className="mt-1 w-full bg-transparent text-center font-display text-2xl sm:text-3xl font-bold focus:outline-none border-b border-transparent focus:border-[#c9a45c]/60 pb-1"
            style={{ color: theme.textPrimary }}
          />
        </div>

        {/* 5 Draggable Exhibit Pedestals */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 justify-items-center">
          {exhibition.slots.slice(0, 5).map((slot: ExhibitionSlot | null, idx: number) => {
            const card = slot ? cardMap[slot.cardId] : null;
            const isSelected = selectedSlotIdx === idx;
            const isDropTarget = dragOverSlot === idx;
            const entry = slot ? collection[slot.cardId] : undefined;
            const finishCount = entry
              ? FINISH_ORDER.filter((f) => entry.finishes[f] > 0).length
              : 0;

            return (
              <div
                key={idx}
                onClick={() => setSelectedSlotIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverSlot(idx);
                }}
                onDragLeave={() => setDragOverSlot((cur) => (cur === idx ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnSlot(idx);
                }}
                className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                  isDropTarget
                    ? 'border-[#5df5d8] bg-[#5df5d8]/12 scale-[1.03]'
                    : isSelected
                      ? 'border-[#e8c16b] bg-black/30'
                      : 'border-white/10 bg-black/20 hover:border-white/25'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[10px] font-mono-archival text-[#aba292] mb-2 px-1">
                  <span>PEDESTAL 0{idx + 1}</span>
                  {slot && (
                    <span style={{ color: FINISH_META[slot.finish].color }}>
                      {FINISH_META[slot.finish].shortTag}
                    </span>
                  )}
                </div>

                {card && slot ? (
                  <div
                    draggable
                    onDragStart={() => setDragPayload({ type: 'slot', fromIndex: idx })}
                    onDragEnd={() => {
                      setDragPayload(null);
                      setDragOverSlot(null);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <CollectorCard3D
                      card={card}
                      finish={slot.finish}
                      size="sm"
                      interactive={!reducedMotion}
                      isSigned={slot.showSigned}
                      isMisprint={slot.showMisprint}
                      reducedMotion={reducedMotion}
                      onClick={() => onInspectCard(card)}
                    />
                  </div>
                ) : (
                  <div className="w-[184px] h-[282px] rounded-[13px] border border-dashed border-white/20 flex flex-col items-center justify-center text-center p-4 text-[#8b8273]">
                    <Sparkles className="w-6 h-6 opacity-45 mb-2" />
                    <span className="text-xs">拖拽卡牌至此</span>
                    <span className="text-[10px] mt-1 opacity-70">或点选下方已收藏卡</span>
                  </div>
                )}

                {/* Slot Reorder / Finish Switch / Clear Controls */}
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      swapSlots(idx, idx - 1);
                    }}
                    className="p-1 rounded bg-black/45 border border-white/12 text-[#b8ae9c] hover:text-white disabled:opacity-25 cursor-pointer"
                    title="左移展位"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === 4}
                    onClick={(e) => {
                      e.stopPropagation();
                      swapSlots(idx, idx + 1);
                    }}
                    className="p-1 rounded bg-black/45 border border-white/12 text-[#b8ae9c] hover:text-white disabled:opacity-25 cursor-pointer"
                    title="右移展位"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {slot && finishCount > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        cycleSlotFinish(idx);
                      }}
                      className="px-2 py-1 rounded bg-black/45 border border-[#c9a45c]/40 text-[10px] text-[#ecd08b] hover:bg-[#c9a45c]/15 cursor-pointer"
                      title="切换该卡已拥有的其他工艺版本"
                    >
                      切工艺
                    </button>
                  )}
                  {slot && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clearSlot(idx);
                      }}
                      className="p-1 rounded bg-black/45 border border-white/12 text-[#9c9383] hover:text-[#f2577b] cursor-pointer"
                      title="撤下此展位"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Exhibition Theme Selector */}
      <div className="p-4 rounded-xl bg-[#11131b] border border-white/10 space-y-3">
        <div className="text-xs font-mono-archival tracking-wider text-[#c9a45c] uppercase">
          GALLERY BACKDROP THEME · 展厅装潢风格（完成特定隐藏羁绊可解锁更多主题）
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {THEME_IDS.map((tid) => {
            const t = EXHIBITION_THEMES[tid];
            const unlocked = unlockedThemes.includes(tid);
            const active = exhibition.theme === tid;
            return (
              <button
                key={tid}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateExhibition({ ...exhibition, theme: tid });
                }}
                className={`p-3 rounded-lg border text-left transition ${
                  active
                    ? 'border-[#e8bf68] ring-1 ring-[#e8bf68]/50'
                    : unlocked
                      ? 'border-white/12 hover:border-white/30 cursor-pointer'
                      : 'border-white/8 opacity-45 cursor-not-allowed'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgEnd})`,
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold" style={{ color: t.textPrimary }}>
                    {t.name}
                  </span>
                  {!unlocked && <Lock className="w-3 h-3 text-[#a59b8a]" />}
                </div>
                <div className="text-[10px] mt-1 line-clamp-2" style={{ color: t.textMuted }}>
                  {unlocked ? t.description : '通过隐藏羁绊解锁'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Owned Collection Picker Tray (Drag OR Click to place into selected pedestal!) */}
      <div className="p-4 rounded-xl bg-[#11131b] border border-white/10 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#f7efe0]">
              藏品陈列库（已拥有 {ownedCards.length} 张）
            </h3>
            <p className="text-[11px] text-[#9b9283]">
              拖拽卡牌至上方任意展位，或直接点击卡牌放入当前选中的 <strong className="text-[#ecd08b]">展位 0{selectedSlotIdx + 1}</strong>。
            </p>
          </div>
          <input
            type="text"
            value={trayQuery}
            onChange={(e) => setTrayQuery(e.target.value)}
            placeholder="筛选已拥有藏品…"
            className="px-3 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-white focus:outline-none focus:border-[#c9a45c] sm:w-56"
          />
        </div>

        {ownedCards.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#8d8476] border border-dashed border-white/10 rounded-lg">
            展库尚空——先前往「开包台」开启几个卡包再来布展吧！
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 max-h-[260px] overflow-y-auto pr-1">
            {ownedCards.map((card) => {
              const bestFin = bestFinishForCard(card.id);
              const rMeta = RARITY_META[card.rarity];
              return (
                <div
                  key={card.id}
                  data-exhibit-tray-card={card.id}
                  draggable
                  onDragStart={() =>
                    setDragPayload({ type: 'tray', cardId: card.id, finish: bestFin })
                  }
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOverSlot(null);
                  }}
                  onClick={() => assignCardToSlot(selectedSlotIdx, card.id, bestFin)}
                  className="p-2 rounded-lg bg-black/45 border border-white/10 hover:border-[#c9a45c] transition cursor-grab active:cursor-grabbing select-none"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-display font-bold" style={{ color: rMeta.color }}>
                      {card.rarity}
                    </span>
                    <span style={{ color: FINISH_META[bestFin].color }}>
                      {FINISH_META[bestFin].shortTag}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#f3eadb] truncate mt-1">
                    {card.name}
                  </div>
                  <div className="text-[9.5px] font-mono-archival text-[#8b8274] truncate">
                    {card.id}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Share Poster Export Modal */}
      {exportPreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82 backdrop-blur-md"
          onClick={() => setExportPreviewUrl(null)}
        >
          <div
            className="w-full max-w-4xl bg-[#11131b] border border-[#c9a45c]/45 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <div className="text-sm font-semibold text-[#f6eee0]">
                私人展柜高清分享海报 (1600 × 960 PNG)
              </div>
              <button
                type="button"
                onClick={() => setExportPreviewUrl(null)}
                className="p-1 text-[#9c9383] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-black/50">
              <img
                src={exportPreviewUrl}
                alt="私人展柜分享图预览"
                className="w-full h-auto rounded-lg border border-white/10"
              />
            </div>
            <div className="flex items-center justify-end gap-3 px-5 py-3.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => setExportPreviewUrl(null)}
                className="px-4 py-2 rounded-lg text-xs border border-white/15 text-[#c5bcab] hover:text-white cursor-pointer"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={triggerDownloadPng}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-[#d8b262] text-[#0c0d10] hover:brightness-110 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>保存 PNG 图片</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
