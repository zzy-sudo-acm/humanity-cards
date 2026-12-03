import React, { useMemo, useState } from 'react';
import { BookOpen, Package, Search, SlidersHorizontal, Star } from 'lucide-react';
import { PACKS } from '../config/packs';
import {
  FINISH_META,
  FINISH_ORDER,
  RARITY_META,
  RARITY_ORDER,
  SERIES_META,
} from '../config/probabilities';
import { rarityRank } from '../engine/gachaEngine';
import type {
  CardCollectionEntry,
  CardDefinition,
  CardFinish,
  CardSeries,
  PackCodexEntry,
  PackDefinition,
  PackId,
  Rarity,
} from '../types/game';
import { CollectorCard3D } from './CollectorCard3D';
import { PackCodexView } from './PackCodexView';

interface CodexViewProps {
  allCards: CardDefinition[];
  collection: Record<string, CardCollectionEntry>;
  packCodex: Record<PackId, PackCodexEntry>;
  packInventory: Record<PackId, number>;
  reducedMotion: boolean;
  onInspectCard: (card: CardDefinition) => void;
  onJumpToOpenPack: (pack: PackDefinition) => void;
}

const SERIES_LIST: CardSeries[] = [
  'math',
  'science',
  'arts',
  'history',
  'relics',
  'moments',
  'anomaly',
];

export const CodexView: React.FC<CodexViewProps> = ({
  allCards,
  collection,
  packCodex,
  packInventory,
  reducedMotion,
  onInspectCard,
  onJumpToOpenPack,
}) => {
  const [codexMode, setCodexMode] = useState<'cards' | 'packs'>('cards');
  const [seriesFilter, setSeriesFilter] = useState<CardSeries | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'all'>('all');
  const [finishFilter, setFinishFilter] = useState<CardFinish | 'all'>('all');
  const [ownedFilter, setOwnedFilter] = useState<'all' | 'owned' | 'missing' | 'favorite'>('all');
  const [sortBy, setSortBy] = useState<'catalog' | 'rarity' | 'count'>('catalog');
  const [query, setQuery] = useState('');

  const ownedUniqueCount = useMemo(
    () => allCards.filter((c) => Boolean(collection[c.id])).length,
    [allCards, collection]
  );
  const discoveredPackCount = useMemo(
    () => PACKS.filter((p) => Boolean(packCodex[p.id])).length,
    [packCodex]
  );

  const seriesProgress = useMemo(() => {
    return SERIES_LIST.map((s) => {
      const cards = allCards.filter((c) => c.series === s);
      const owned = cards.filter((c) => Boolean(collection[c.id])).length;
      return { series: s, owned, total: cards.length };
    });
  }, [allCards, collection]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allCards.filter((card) => {
      const entry = collection[card.id];
      if (seriesFilter !== 'all' && card.series !== seriesFilter) return false;
      if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return false;
      if (ownedFilter === 'owned' && !entry) return false;
      if (ownedFilter === 'missing' && entry) return false;
      if (ownedFilter === 'favorite' && !entry?.favorite) return false;
      if (finishFilter !== 'all') {
        if (!entry || entry.finishes[finishFilter] === 0) return false;
      }
      if (q) {
        const hay = `${card.name} ${card.englishName} ${card.id} ${card.title} ${card.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'rarity') {
        const diff = rarityRank(b.rarity) - rarityRank(a.rarity);
        return diff !== 0 ? diff : a.catalogNumber - b.catalogNumber;
      }
      if (sortBy === 'count') {
        const ca = collection[a.id]?.totalCount ?? 0;
        const cb = collection[b.id]?.totalCount ?? 0;
        return cb !== ca ? cb - ca : a.catalogNumber - b.catalogNumber;
      }
      return a.catalogNumber - b.catalogNumber;
    });
    return list;
  }, [allCards, collection, finishFilter, ownedFilter, query, rarityFilter, seriesFilter, sortBy]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Overall Mastery Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#c9a45c]/20">
        <div>
          <div className="font-mono-archival text-[10.5px] tracking-[0.3em] text-[#c9a45c] uppercase">
            CIVILIZATION CODEX · 人类群星典藏总目
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f7efe0] mt-1">
            文明图鉴档案室
          </h2>
          <p className="text-xs text-[#9f9585] mt-1">
            收录七大展厅 {allCards.length} 张档案，独立追踪普通、全息、鎏金与异象四种卡面工艺。点击任意卡牌进入 3D 鉴赏与碎片兑换。
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Mode Switch: Card Codex vs Pack Codex */}
          <div className="inline-flex rounded-xl bg-[#11131b] border border-white/10 p-1 gap-1">
            <button
              type="button"
              onClick={() => setCodexMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition ${
                codexMode === 'cards'
                  ? 'bg-[#c9a45c]/22 text-[#f6da90] border border-[#c9a45c]/50'
                  : 'text-[#a59b8a] hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>卡牌图鉴 ({ownedUniqueCount}/{allCards.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCodexMode('packs')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition ${
                codexMode === 'packs'
                  ? 'bg-[#6ec4d9]/20 text-[#9ce8fa] border border-[#6ec4d9]/50'
                  : 'text-[#a59b8a] hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>卡包图鉴 ({discoveredPackCount}/{PACKS.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-4 bg-[#12141c] border border-[#c9a45c]/25 rounded-lg px-4 py-2.5">
            <div>
              <div className="text-[10px] font-mono-archival text-[#9c9383] uppercase">
                {codexMode === 'cards' ? 'CARD ARCHIVE' : 'PACK ARCHIVE'}
              </div>
              <div className="font-display text-xl font-bold text-[#f4d282]">
                {codexMode === 'cards' ? ownedUniqueCount : discoveredPackCount}
                <span className="text-sm text-[#8a8274] font-normal">
                  {' '}
                  / {codexMode === 'cards' ? allCards.length : PACKS.length}
                </span>
              </div>
            </div>
            <div className="w-24">
              <div className="text-right text-[11px] font-mono-archival text-[#c9a45c] mb-1">
                {Math.round(
                  ((codexMode === 'cards' ? ownedUniqueCount : discoveredPackCount) /
                    Math.max(1, codexMode === 'cards' ? allCards.length : PACKS.length)) *
                    100
                )}
                %
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#c9a45c] to-[#f2d488]"
                  style={{
                    width: `${
                      ((codexMode === 'cards' ? ownedUniqueCount : discoveredPackCount) /
                        Math.max(1, codexMode === 'cards' ? allCards.length : PACKS.length)) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {codexMode === 'packs' ? (
        <PackCodexView
          packCodex={packCodex}
          packInventory={packInventory}
          reducedMotion={reducedMotion}
          onJumpToOpenPack={onJumpToOpenPack}
        />
      ) : (
        <>

      {/* Per-Series Progress Strip (also acts as quick series filter!) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        <button
          type="button"
          onClick={() => setSeriesFilter('all')}
          className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
            seriesFilter === 'all'
              ? 'bg-[#1a1d28] border-[#c9a45c]'
              : 'bg-[#101218] border-white/10 hover:border-white/25'
          }`}
        >
          <div className="text-xs font-semibold text-[#f3eadb]">全部展厅</div>
          <div className="text-[10.5px] font-mono-archival text-[#c9a45c] mt-1">
            {ownedUniqueCount} / {allCards.length}
          </div>
        </button>

        {seriesProgress.map(({ series, owned, total }) => {
          const meta = SERIES_META[series];
          const active = seriesFilter === series;
          const pct = Math.round((owned / Math.max(1, total)) * 100);
          return (
            <button
              key={series}
              type="button"
              onClick={() => setSeriesFilter(active ? 'all' : series)}
              className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                active
                  ? 'bg-[#1a1d28] border-[#c9a45c]'
                  : 'bg-[#101218] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[#f3eadb] truncate">{meta.name}</span>
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: meta.color }} />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono-archival text-[#9c9383] mt-1">
                <span>{owned}/{total}</span>
                <span>{pct}%</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden mt-1">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta.color }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Controls Bar */}
      <div className="p-3.5 rounded-xl bg-[#11131a] border border-white/10 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#8c8374] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索人物、遗物、编号或标签…"
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-[#f2eadb] placeholder-[#726a5e] focus:outline-none focus:border-[#c9a45c]"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Ownership filter */}
          <div className="inline-flex rounded-lg bg-black/40 border border-white/10 p-0.5 text-[11px]">
            {(
              [
                ['all', '全部'],
                ['owned', '已收录'],
                ['missing', '未收录'],
                ['favorite', '星标'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setOwnedFilter(val)}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  ownedFilter === val
                    ? 'bg-[#c9a45c]/25 text-[#f4d78f]'
                    : 'text-[#9c9383] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Rarity selector */}
          <select
            aria-label="按稀有度筛选"
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as Rarity | 'all')}
            className="px-2.5 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-[#e5dccb] focus:outline-none focus:border-[#c9a45c]"
          >
            <option value="all">全部稀有度</option>
            {RARITY_ORDER.map((r) => (
              <option key={r} value={r}>
                {r} · {RARITY_META[r].cnLabel}
              </option>
            ))}
          </select>

          {/* Finish selector */}
          <select
            aria-label="按工艺筛选"
            value={finishFilter}
            onChange={(e) => setFinishFilter(e.target.value as CardFinish | 'all')}
            className="px-2.5 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-[#e5dccb] focus:outline-none focus:border-[#c9a45c]"
          >
            <option value="all">全部工艺</option>
            {FINISH_ORDER.map((f) => (
              <option key={f} value={f}>
                仅含 {FINISH_META[f].name}
              </option>
            ))}
          </select>

          {/* Sort */}
          <div className="inline-flex items-center gap-1 text-xs text-[#9c9383]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <select
              aria-label="排序方式"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'catalog' | 'rarity' | 'count')}
              className="px-2 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-[#e5dccb] focus:outline-none focus:border-[#c9a45c]"
            >
              <option value="catalog">按馆藏编号</option>
              <option value="rarity">按稀有度降序</option>
              <option value="count">按持有数量</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs font-mono-archival text-[#8f8678]">
        当前显示 {filteredCards.length} 条档案记录
      </div>

      {/* Card Grid */}
      {filteredCards.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-white/12 rounded-xl bg-black/20">
          <div className="text-sm text-[#a69d8d]">没有符合当前筛选条件的档案</div>
          <button
            type="button"
            onClick={() => {
              setSeriesFilter('all');
              setRarityFilter('all');
              setFinishFilter('all');
              setOwnedFilter('all');
              setQuery('');
            }}
            className="mt-3 px-4 py-1.5 rounded-full text-xs border border-[#c9a45c]/50 text-[#ecd08b] hover:bg-[#c9a45c]/15 cursor-pointer"
          >
            重置筛选
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-6 justify-items-center">
          {filteredCards.map((card) => {
            const entry = collection[card.id];
            const owned = Boolean(entry);
            const displayFinish: CardFinish =
              finishFilter !== 'all' && entry && entry.finishes[finishFilter] > 0
                ? finishFilter
                : entry
                  ? entry.finishes.anomaly > 0
                    ? 'anomaly'
                    : entry.finishes.gilded > 0
                      ? 'gilded'
                      : entry.finishes.holo > 0
                        ? 'holo'
                        : 'standard'
                  : 'standard';

            return (
              <div key={card.id} className="flex flex-col items-center gap-1.5">
                <div className="relative">
                  <CollectorCard3D
                    card={card}
                    finish={displayFinish}
                    size="xs"
                    interactive={!reducedMotion}
                    locked={!owned}
                    isSigned={entry?.hasSigned}
                    isMisprint={entry?.hasMisprint}
                    count={entry?.totalCount}
                    reducedMotion={reducedMotion}
                    onClick={() => onInspectCard(card)}
                  />
                  {entry?.favorite && (
                    <span className="absolute -top-1.5 -right-1.5 z-30 w-5 h-5 rounded-full bg-[#1a1812] border border-[#e8bf68] flex items-center justify-center text-[#f5d078]">
                      <Star className="w-3 h-3" fill="currentColor" />
                    </span>
                  )}
                </div>

                {/* 4-Finish Ownership Mastery Dots */}
                <div className="flex items-center gap-1.5" title="普通 / 全息 / 鎏金 / 异象 拥有状态">
                  {FINISH_ORDER.map((fin) => {
                    const has = (entry?.finishes[fin] ?? 0) > 0;
                    return (
                      <span
                        key={fin}
                        className="w-2 h-2 rounded-full border transition"
                        style={{
                          backgroundColor: has ? FINISH_META[fin].color : 'transparent',
                          borderColor: has ? FINISH_META[fin].color : 'rgba(255,255,255,0.2)',
                          opacity: has ? 1 : 0.45,
                        }}
                        title={`${FINISH_META[fin].name}：${entry?.finishes[fin] ?? 0}张`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
};
