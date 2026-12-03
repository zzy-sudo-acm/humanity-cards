import React, { useEffect, useState } from 'react';
import {
  X,
  RotateCw,
  Sparkles,
  Star,
  Hammer,
  Frame,
  Sun,
  Lock,
} from 'lucide-react';
import {
  ECONOMY_CONFIG,
  FINISH_META,
  FINISH_ORDER,
  RARITY_META,
  SERIES_META,
} from '../config/probabilities';
import { soundEngine } from '../engine/soundEngine';
import type {
  CardCollectionEntry,
  CardDefinition,
  CardFinish,
} from '../types/game';
import { CollectorCard3D } from './CollectorCard3D';

interface CardInspectorModalProps {
  card: CardDefinition;
  entry?: CardCollectionEntry;
  initialFinish?: CardFinish;
  initialSigned?: boolean;
  initialMisprint?: boolean;
  shards: number;
  reducedMotion: boolean;
  onClose: () => void;
  onToggleFavorite: (cardId: string) => void;
  onRedeemCard: (card: CardDefinition) => void;
  onUpgradeFinish: (card: CardDefinition, targetFinish: 'holo' | 'gilded') => void;
  onPinToExhibition: (cardId: string, finish: CardFinish, opts?: { signed?: boolean; misprint?: boolean }) => void;
}

export const CardInspectorModal: React.FC<CardInspectorModalProps> = ({
  card,
  entry,
  initialFinish,
  initialSigned,
  initialMisprint,
  shards,
  reducedMotion,
  onClose,
  onToggleFavorite,
  onRedeemCard,
  onUpgradeFinish,
  onPinToExhibition,
}) => {
  const bestOwnedFinish: CardFinish = entry
    ? entry.finishes.anomaly > 0
      ? 'anomaly'
      : entry.finishes.gilded > 0
        ? 'gilded'
        : entry.finishes.holo > 0
          ? 'holo'
          : 'standard'
    : 'standard';

  const [selectedFinish, setSelectedFinish] = useState<CardFinish>(
    initialFinish || bestOwnedFinish
  );
  const [flipped, setFlipped] = useState(false);
  const [autoSweep, setAutoSweep] = useState(!reducedMotion);
  const [showSigned, setShowSigned] = useState(Boolean(initialSigned || entry?.hasSigned));
  const [showMisprint, setShowMisprint] = useState(Boolean(initialMisprint || entry?.hasMisprint));
  const [pinnedFeedback, setPinnedFeedback] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const owned = Boolean(entry);
  const ownsSelectedFinish = owned && (entry?.finishes[selectedFinish] ?? 0) > 0;
  const rMeta = RARITY_META[card.rarity];
  const sMeta = SERIES_META[card.series];
  const redeemCost = ECONOMY_CONFIG.redeemCostByRarity[card.rarity];
  const holoUpgradeCost = ECONOMY_CONFIG.upgradeFinishCost.holo[card.rarity];
  const gildedUpgradeCost = ECONOMY_CONFIG.upgradeFinishCost.gilded[card.rarity];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/82 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`卡牌鉴赏：${card.name}`}
    >
      <div
        className="relative w-full max-w-4xl bg-[#101218] border border-[#c9a45c]/35 rounded-xl shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#141720]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="font-display font-bold text-xs px-2 py-0.5 rounded border"
              style={{
                color: rMeta.color,
                borderColor: rMeta.border,
                backgroundColor: rMeta.bgBadge,
              }}
            >
              {card.rarity}
            </span>
            <span className="font-mono-archival text-xs text-[#a59b8a]">{card.id}</span>
            <span className="text-xs text-[#6d665b]">·</span>
            <span className="text-xs" style={{ color: sMeta.color }}>
              {sMeta.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {owned && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleFavorite(card.id);
                }}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  entry?.favorite
                    ? 'border-[#e8bf68] bg-[#e8bf68]/20 text-[#f5d078]'
                    : 'border-white/12 text-[#9c9383] hover:text-white'
                }`}
                title="收藏星标"
              >
                <Star className="w-4 h-4" fill={entry?.favorite ? 'currentColor' : 'none'} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-white/12 text-[#9c9383] hover:text-white hover:border-white/30 transition cursor-pointer"
              aria-label="关闭鉴赏窗口"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-5 sm:p-7">
          {/* LEFT: 3D Interactive Stage */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div className="relative py-2">
              <CollectorCard3D
                card={card}
                finish={selectedFinish}
                size="lg"
                interactive
                flippable
                initialFlipped={flipped}
                onFlipChange={(f) => {
                  soundEngine.playCardFlip();
                  setFlipped(f);
                }}
                locked={!owned}
                autoSweep={autoSweep}
                reducedMotion={reducedMotion}
                isSigned={owned && showSigned && Boolean(entry?.hasSigned || initialSigned)}
                isMisprint={owned && showMisprint && Boolean(entry?.hasMisprint || initialMisprint)}
              />
            </div>

            {/* Interactive Controls */}
            <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setFlipped((f) => !f);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border border-[#c9a45c]/45 bg-[#181b25] text-[#f0dec0] hover:bg-[#c9a45c]/15 transition cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{flipped ? '翻回卡面' : '翻转查看背面'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoSweep((a) => !a)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                  autoSweep
                    ? 'border-[#c9a45c] bg-[#c9a45c]/20 text-[#f5d78c]'
                    : 'border-white/15 bg-black/30 text-[#9c9383]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>自动光影巡礼</span>
              </button>
            </div>
            <div className="mt-2 text-[10.5px] font-mono-archival text-[#8b8273] text-center">
              鼠标/触屏拖拽可自由旋转卡牌，大幅横向滑动亦可翻面
            </div>
          </div>

          {/* RIGHT: Museum Plaque & Craftsmanship Controls */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#faf2e3] leading-tight">
                {owned ? card.name : '未收录档案'}
              </h2>
              <div className="font-editorial italic text-base mt-0.5" style={{ color: card.art.accent }}>
                {owned ? card.englishName : `Catalog #${String(card.catalogNumber).padStart(3, '0')}`}
              </div>
              <div className="mt-1.5 flex items-center gap-3 text-xs font-mono-archival text-[#9f9585]">
                <span>{card.era}</span>
                <span>·</span>
                <span>{card.region}</span>
              </div>

              {owned ? (
                <>
                  <p className="mt-3 text-sm text-[#e0d7c7] leading-relaxed">{card.lore}</p>
                  <blockquote className="mt-3 pl-3 border-l-2 border-[#c9a45c]/65 italic text-sm text-[#e9d5a8]">
                    “{card.quote}”
                  </blockquote>
                  <div className="mt-2.5 text-[11px] font-mono-archival text-[#8c8374]">
                    铭文录：{card.inscription}
                  </div>
                </>
              ) : (
                <div className="mt-4 p-4 rounded-lg border border-dashed border-white/15 bg-black/30 text-sm text-[#9c9383] space-y-2">
                  <div className="flex items-center gap-2 text-[#d9cfb9]">
                    <Lock className="w-4 h-4 text-[#c9a45c]" />
                    <span>尚未在卡包中观测到此档案</span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    可通过开启对应主题卡包获取，或直接使用文明碎片在下方兑换标准典藏版。
                  </p>
                </div>
              )}
            </div>

            {/* Finish Craftsmanship Switcher & Upgrade Panel */}
            <div className="p-4 rounded-lg border border-white/10 bg-[#141720]/90 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-archival tracking-wider text-[#c9a45c] uppercase">
                  CRAFT FINISHES · 卡面工艺收藏状态
                </span>
                {owned && (
                  <span className="text-[11px] font-mono-archival text-[#9c9383]">
                    累计获得 {entry?.totalCount ?? 0} 次
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FINISH_ORDER.map((fin) => {
                  const meta = FINISH_META[fin];
                  const qty = entry?.finishes[fin] ?? 0;
                  const active = selectedFinish === fin;
                  return (
                    <button
                      key={fin}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedFinish(fin);
                      }}
                      className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#1f2330] border-[#c9a45c]'
                          : 'bg-black/35 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold" style={{ color: meta.color }}>
                          {meta.name}
                        </span>
                        <span className="text-[10px] font-mono-archival text-[#b9ae9c]">
                          {qty > 0 ? `×${qty}` : '未拥有'}
                        </span>
                      </div>
                      <div className="text-[9.5px] text-[#837b6d] mt-0.5 truncate">
                        {meta.englishName}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#9b9283]">
                {FINISH_META[selectedFinish].description}
                {!ownsSelectedFinish && owned && (
                  <span className="text-[#c9a45c] ml-1">（当前为未拥有工艺预览）</span>
                )}
              </p>

              {/* Variant toggles if player owns signed or misprint editions */}
              {owned && (entry?.hasSigned || entry?.hasMisprint) && (
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  {entry.hasSigned && (
                    <button
                      type="button"
                      onClick={() => setShowSigned((s) => !s)}
                      className={`text-[11px] px-2.5 py-1 rounded border cursor-pointer ${
                        showSigned
                          ? 'border-[#e8c474] bg-[#e8c474]/18 text-[#f7db94]'
                          : 'border-white/15 text-[#9c9383]'
                      }`}
                    >
                      ✦ 显示虚拟仿制签名
                    </button>
                  )}
                  {entry.hasMisprint && (
                    <button
                      type="button"
                      onClick={() => setShowMisprint((m) => !m)}
                      className={`text-[11px] px-2.5 py-1 rounded border cursor-pointer ${
                        showMisprint
                          ? 'border-[#e05b4d] bg-[#e05b4d]/18 text-[#f79e92]'
                          : 'border-white/15 text-[#9c9383]'
                      }`}
                    >
                      ■ 显示印刷错版检定
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons: Redeem / Craft Upgrade / Pin to Exhibition */}
            <div className="flex items-center gap-2.5 flex-wrap pt-1">
              {!owned ? (
                <button
                  type="button"
                  disabled={shards < redeemCost}
                  onClick={() => {
                    soundEngine.playBondUnlocked();
                    onRedeemCard(card);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#dfb96a] to-[#b58a34] text-[#0c0d10] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition hover:brightness-110"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>消耗 {redeemCost} 文明碎片兑换（当前 {shards}）</span>
                </button>
              ) : (
                <>
                  {entry && entry.finishes.holo === 0 && (
                    <button
                      type="button"
                      disabled={shards < holoUpgradeCost}
                      onClick={() => {
                        soundEngine.playBondUnlocked();
                        onUpgradeFinish(card, 'holo');
                        setSelectedFinish('holo');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[#7cd8e6]/60 bg-[#7cd8e6]/12 text-[#9be8f5] hover:bg-[#7cd8e6]/22 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>升级全息版 ({holoUpgradeCost} 碎片)</span>
                    </button>
                  )}

                  {entry && entry.finishes.holo > 0 && entry.finishes.gilded === 0 && (
                    <button
                      type="button"
                      disabled={shards < gildedUpgradeCost}
                      onClick={() => {
                        soundEngine.playBondUnlocked();
                        onUpgradeFinish(card, 'gilded');
                        setSelectedFinish('gilded');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[#e7bd62]/70 bg-[#e7bd62]/14 text-[#f5d588] hover:bg-[#e7bd62]/24 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>升级鎏金版 ({gildedUpgradeCost} 碎片)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!ownsSelectedFinish}
                    onClick={() => {
                      soundEngine.playClick();
                      onPinToExhibition(card.id, selectedFinish, {
                        signed: showSigned && Boolean(entry?.hasSigned),
                        misprint: showMisprint && Boolean(entry?.hasMisprint),
                      });
                      setPinnedFeedback(true);
                      window.setTimeout(() => setPinnedFeedback(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[#c9a45c]/55 bg-[#c9a45c]/14 text-[#f2dfba] hover:bg-[#c9a45c]/24 disabled:opacity-35 cursor-pointer transition"
                  >
                    <Frame className="w-3.5 h-3.5" />
                    <span>{pinnedFeedback ? '已陈列至私人展柜 ✓' : '陈列至私人展柜'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
