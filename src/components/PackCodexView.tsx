import React, { useMemo, useState } from 'react';
import { PackageOpen, Sparkles, X } from 'lucide-react';
import {
  PACKS,
  PACK_SHELF_CATEGORY_META,
  PACK_TIER_META,
} from '../config/packs';
import { FINISH_META, RARITY_META } from '../config/probabilities';
import { soundEngine } from '../engine/soundEngine';
import type {
  PackCodexEntry,
  PackDefinition,
  PackId,
  PackShelfCategory,
} from '../types/game';
import { FoilPack3D } from './FoilPack3D';

interface PackCodexViewProps {
  packCodex: Record<PackId, PackCodexEntry>;
  packInventory: Record<PackId, number>;
  reducedMotion: boolean;
  onJumpToOpenPack: (pack: PackDefinition) => void;
}

const CATEGORIES: PackShelfCategory[] = [
  'permanent',
  'rotating',
  'level',
  'achievement',
  'mystery',
];

export const PackCodexView: React.FC<PackCodexViewProps> = ({
  packCodex,
  packInventory,
  reducedMotion,
  onJumpToOpenPack,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<PackShelfCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'discovered' | 'undiscovered'>('all');
  const [inspectPack, setInspectPack] = useState<PackDefinition | null>(null);

  const discoveredCount = useMemo(
    () => PACKS.filter((p) => Boolean(packCodex[p.id])).length,
    [packCodex]
  );

  const filteredPacks = useMemo(() => {
    return PACKS.filter((p) => {
      const discovered = Boolean(packCodex[p.id]);
      if (categoryFilter !== 'all' && p.shelfCategory !== categoryFilter) return false;
      if (statusFilter === 'discovered' && !discovered) return false;
      if (statusFilter === 'undiscovered' && discovered) return false;
      return true;
    }).sort((a, b) => a.catalogOrder - b.catalogOrder);
  }, [categoryFilter, packCodex, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Progress Summary & Category Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`p-3 rounded-xl border text-left transition cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#1a1d28] border-[#c9a45c]'
              : 'bg-[#101218] border-white/10 hover:border-white/25'
          }`}
        >
          <div className="text-xs font-semibold text-[#f3eadb]">全部卡包规格</div>
          <div className="text-xs font-mono-archival text-[#f2d282] mt-1">
            {discoveredCount} / {PACKS.length}
          </div>
        </button>

        {CATEGORIES.map((cat) => {
          const meta = PACK_SHELF_CATEGORY_META[cat];
          const items = PACKS.filter((p) => p.shelfCategory === cat);
          const got = items.filter((p) => Boolean(packCodex[p.id])).length;
          const active = categoryFilter === cat;
          const pct = Math.round((got / Math.max(1, items.length)) * 100);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(active ? 'all' : cat)}
              className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                active
                  ? 'bg-[#1a1d28] border-[#c9a45c]'
                  : 'bg-[#101218] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[#f3eadb]">{meta.name}</span>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.color }} />
              </div>
              <div className="flex items-center justify-between text-[10.5px] font-mono-archival text-[#9c9383] mt-1">
                <span>{got}/{items.length}</span>
                <span>{pct}%</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden mt-1">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta.color }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Status Filter Row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-xs font-mono-archival text-[#9c9383]">
          卡包图鉴共收录 {PACKS.length} 种包装规格 · 当前显示 {filteredPacks.length} 种
        </div>
        <div className="inline-flex rounded-lg bg-[#11131b] border border-white/10 p-0.5 text-xs">
          {(
            [
              ['all', '全部'],
              ['discovered', '已点亮'],
              ['undiscovered', '未发现'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1 rounded-md transition cursor-pointer ${
                statusFilter === val
                  ? 'bg-[#c9a45c]/22 text-[#f6da90]'
                  : 'text-[#9c9383] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Pack Codex Showcase Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-7 justify-items-center">
        {filteredPacks.map((pack) => {
          const entry = packCodex[pack.id];
          const discovered = Boolean(entry);
          const isSecretLocked = Boolean(pack.secretInCodex && !discovered);
          const ownedQty = packInventory[pack.id] ?? 0;
          const catMeta = PACK_SHELF_CATEGORY_META[pack.shelfCategory];

          return (
            <div key={pack.id} className="flex flex-col items-center gap-2">
              <div className={`relative transition ${!discovered && !isSecretLocked ? 'opacity-60 hover:opacity-90' : ''}`}>
                <FoilPack3D
                  pack={pack}
                  displayOnly
                  size="sm"
                  locked={isSecretLocked}
                  reducedMotion={reducedMotion}
                  onClickDisplay={() => {
                    soundEngine.playClick();
                    setInspectPack(pack);
                  }}
                />
                {ownedQty > 0 && (
                  <span className="absolute -top-2 -right-2 z-30 px-2 py-0.5 rounded-full text-[10px] font-mono-archival font-bold bg-[#5df5d8] text-[#081412] shadow">
                    库×{ownedQty}
                  </span>
                )}
              </div>

              <div className="text-center space-y-0.5 max-w-[172px]">
                <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono-archival">
                  <span style={{ color: catMeta.color }}>{catMeta.name}</span>
                  <span className="text-[#665f54]">·</span>
                  <span style={{ color: PACK_TIER_META[pack.tier].color }}>
                    {pack.cardsPerPack}张
                  </span>
                </div>
                {entry ? (
                  <div className="text-[10.5px] font-mono-archival text-[#b9ae9c]">
                    已拆 {entry.openedCount} 次
                    {entry.bestRarityPulled && (
                      <span
                        className="ml-1.5 font-bold"
                        style={{ color: RARITY_META[entry.bestRarityPulled].color }}
                      >
                        最高 {entry.bestRarityPulled}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="text-[10px] text-[#7a7266]">尚未收录</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3D Pack Inspector Modal */}
      {inspectPack && (() => {
        const entry = packCodex[inspectPack.id];
        const discovered = Boolean(entry);
        const secretLocked = Boolean(inspectPack.secretInCodex && !discovered);
        const ownedQty = packInventory[inspectPack.id] ?? 0;
        const catMeta = PACK_SHELF_CATEGORY_META[inspectPack.shelfCategory];

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82 backdrop-blur-md"
            onClick={() => setInspectPack(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`卡包鉴赏：${inspectPack.name}`}
          >
            <div
              className="w-full max-w-3xl bg-[#101218] border border-[#c9a45c]/40 rounded-xl shadow-[0_30px_90px_rgba(0,0,0,0.88)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#141720]">
                <div className="flex items-center gap-2 text-xs font-mono-archival">
                  <span style={{ color: catMeta.color }}>{catMeta.name}</span>
                  <span className="text-[#665f54]">·</span>
                  <span className="text-[#c9a45c]">{inspectPack.visual.serialCode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectPack(null)}
                  className="p-1.5 rounded-lg border border-white/12 text-[#9c9383] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 items-center">
                <div className="md:col-span-5 flex justify-center">
                  <FoilPack3D
                    pack={inspectPack}
                    displayOnly
                    size="md"
                    locked={secretLocked}
                    reducedMotion={reducedMotion}
                  />
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-[10.5px] font-mono-archival px-2 py-0.5 rounded border"
                        style={{
                          color: PACK_TIER_META[inspectPack.tier].color,
                          borderColor: `${PACK_TIER_META[inspectPack.tier].color}66`,
                        }}
                      >
                        {inspectPack.visual.tierLabel} · 单包 {inspectPack.cardsPerPack} 张
                      </span>
                      {inspectPack.cost > 0 && (
                        <span className="text-xs font-mono-archival text-[#f2d282]">
                          标准定价 {inspectPack.cost} 星尘币
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-bold text-[#faf2e3] mt-2">
                      {secretLocked ? '未发现的神秘限定卡包' : inspectPack.name}
                    </h3>
                    <div className="font-editorial italic text-sm text-[#c9a45c]">
                      {secretLocked ? 'UNDISCOVERED ARCHIVE PACKAGING' : inspectPack.englishName}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#d8cfbf] leading-relaxed">
                    {secretLocked
                      ? '此卡包属于档案室高度保密的限定或极稀包装规格，首次获得或开启后即可永久点亮其3D外包装与详细规则。'
                      : inspectPack.description}
                  </p>

                  {/* Rules & Guarantees Box */}
                  <div className="p-3.5 rounded-lg bg-black/40 border border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#9b9283]">获取途径</span>
                      <span className="text-[#f2deaf] font-medium">{inspectPack.obtainHint}</span>
                    </div>

                    {!secretLocked && inspectPack.poolRule.guaranteedSlots?.length ? (
                      <div className="flex items-start justify-between gap-3 pt-1.5 border-t border-white/8">
                        <span className="text-[#9b9283] shrink-0">保底规格</span>
                        <div className="text-right space-y-0.5 text-[#8ef0dd]">
                          {inspectPack.poolRule.guaranteedSlots.map((g, i) => (
                            <div key={i}>
                              至少 {g.count} 张
                              {g.minRarity ? ` ${g.minRarity}+` : ''}
                              {g.minFinish ? ` · ${FINISH_META[g.minFinish].name}+` : ''}
                              {g.forceSigned ? ' · 虚拟仿制签名' : ''}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between pt-1.5 border-t border-white/8">
                      <span className="text-[#9b9283]">我的收藏记录</span>
                      <span className="font-mono-archival text-[#ded5c4]">
                        {entry
                          ? `获得 ${entry.obtainedCount} · 开启 ${entry.openedCount}${
                              entry.bestRarityPulled ? ` · 最高 ${entry.bestRarityPulled}` : ''
                            }`
                          : '尚未获得'}
                      </span>
                    </div>
                  </div>

                  {/* Quick jump action */}
                  <div className="flex items-center gap-2.5 pt-1">
                    {(ownedQty > 0 || inspectPack.shelfCategory === 'permanent') && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setInspectPack(null);
                          onJumpToOpenPack(inspectPack);
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold bg-gradient-to-r from-[#dfb96a] to-[#b58a34] text-[#0c0d10] hover:brightness-110 cursor-pointer"
                      >
                        <PackageOpen className="w-4 h-4" />
                        <span>
                          {ownedQty > 0
                            ? `立即拆封库存 (余 ×${ownedQty})`
                            : '前往开包台拆封'}
                        </span>
                      </button>
                    )}
                    {inspectPack.shelfCategory === 'rotating' && ownedQty === 0 && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#7ed6eb]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>可在「开包台 → 随机货架」刷新购得</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
