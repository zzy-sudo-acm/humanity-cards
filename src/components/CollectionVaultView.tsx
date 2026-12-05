import React, { useDeferredValue, useMemo, useState } from 'react';
import { SSR_FINISH_LABELS } from '../cards/ssr/ssrCraftFactory';
import {
  getStandardThumbnailStyle,
  isStandardTierRarity,
} from '../cards/standard/standardTierProfiles';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  DOMAIN_LABELS,
  RARITY_DISPLAY_META,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import type { CardFinish } from '../types/game';
import { CharacterCard3D } from './CharacterCard3D';

interface CollectionVaultViewProps {
  ownedCounts: Record<string, number>;
  ownedFinishes?: Record<string, CardFinish[]>;
  unlockedBondIds: Set<string>;
  reducedMotion?: boolean;
  onJumpToBondGraph: (characterId: string) => void;
  onJumpToDraw: () => void;
  onReplayCinematic?: (character: CharacterCardDefinition, finish?: CardFinish) => void;
}

const RARITY_FILTERS: ('all' | CharacterRarity)[] = ['all', 'UR', 'SSR', 'SR', 'R', 'N', 'EX'];
const DOMAIN_FILTERS: ('all' | CharacterCardDefinition['domain'])[] = [
  'all',
  'science',
  'math',
  'arts',
  'history',
  'anomaly',
];

export const CollectionVaultView: React.FC<CollectionVaultViewProps> = ({
  ownedCounts,
  ownedFinishes = {},
  unlockedBondIds,
  reducedMotion = false,
  onJumpToBondGraph,
  onJumpToDraw,
  onReplayCinematic,
}) => {
  const [rarityFilter, setRarityFilter] = useState<'all' | CharacterRarity>('all');
  const [domainFilter, setDomainFilter] = useState<'all' | CharacterCardDefinition['domain']>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'owned' | 'missing'>('all');
  const [inspectChar, setInspectChar] = useState<CharacterCardDefinition | null>(null);
  const [inspectFinish, setInspectFinish] = useState<CardFinish>('standard');
  const [search, setSearch] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const query = useDeferredValue(search).normalize('NFKD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
  const [inspectFlipped, setInspectFlipped] = useState(false);
  const advancedFilters = [
    rarityFilter === 'all' ? null : rarityFilter,
    domainFilter === 'all' ? null : DOMAIN_LABELS[domainFilter],
  ].filter(Boolean);
  const hasFilters = Boolean(query || statusFilter !== 'all' || advancedFilters.length);

  const clearFilters = () => {
    setSearch('');
    setRarityFilter('all');
    setDomainFilter('all');
    setStatusFilter('all');
  };

  const uniqueOwnedCount = useMemo(
    () => CHARACTER_CATALOG.filter((c) => (ownedCounts[c.id] ?? 0) > 0).length,
    [ownedCounts]
  );

  const filteredCharacters = useMemo(() => {
    return CHARACTER_CATALOG.filter((c) => {
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (domainFilter !== 'all' && c.domain !== domainFilter) return false;
      const owned = (ownedCounts[c.id] ?? 0) > 0;
      if (statusFilter === 'owned' && !owned) return false;
      if (statusFilter === 'missing' && owned) return false;
      if (!query) return true;
      const searchable = `${c.name} ${c.englishName} ${c.id} ${c.tags.join(' ')}`
        .normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase();
      return query.split(/\s+/).every((term) => searchable.includes(term));
    });
  }, [domainFilter, ownedCounts, query, rarityFilter, statusFilter]);

  const inspectBonds = useMemo(() => {
    if (!inspectChar) return [];
    return CHARACTER_BONDS.filter((b) => b.characterIds.includes(inspectChar.id));
  }, [inspectChar]);

  const getCharFinishes = (charId: string): CardFinish[] => {
    const raw = ownedFinishes[charId];
    if (raw && raw.length > 0) return raw;
    return (ownedCounts[charId] ?? 0) > 0 ? ['standard'] : [];
  };

  const getBestFinish = (charId: string): CardFinish => {
    const list = getCharFinishes(charId);
    if (list.includes('gilded')) return 'gilded';
    if (list.includes('holo')) return 'holo';
    if (list.includes('anomaly')) return 'anomaly';
    return 'standard';
  };

  const openCard = (char: CharacterCardDefinition) => {
    setInspectChar(char);
    setInspectFinish(getBestFinish(char.id));
    setInspectFlipped(false);
    soundEngine.playClick();
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
      {/* ================= COLLECTION PROGRESS & FILTER HEADER ================= */}
      <section className="rounded-[20px] bg-[#fbf9f4] border border-[#dad0bc] shadow-[0_10px_28px_rgba(48,38,22,0.07)] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="font-mono-archival text-[10.5px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              CHARACTER VAULT · 人类群星人物藏馆
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1e1913] mt-1">
              馆藏人物图鉴（{uniqueOwnedCount} / {CHARACTER_CATALOG.length}）
            </h1>
            <p className="text-xs sm:text-[13px] text-[#6a6050] mt-1">
              每位历史人物拥有唯一固定稀有度与专属五维档案。点击已收藏人物可 3D 倾斜赏玩并翻面查看五维突破图与羁绊连线。
            </p>
          </div>

          {/* Progress Bar + Rarity Mini Tally */}
          <div className="w-full md:w-80">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-[#5d5345]">图鉴收集进度</span>
              <span className="font-mono-archival text-[#8c6419]">
                {Math.round((uniqueOwnedCount / CHARACTER_CATALOG.length) * 100)}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#ebe3d3] overflow-hidden border border-[#dcd1bc]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d49b2f] via-[#f2cb68] to-[#b57b18] transition-all duration-500"
                style={{ width: `${Math.round((uniqueOwnedCount / CHARACTER_CATALOG.length) * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] font-mono-archival text-[#7a6e5b]">
              {(['UR', 'SSR', 'SR', 'R', 'N', 'EX'] as CharacterRarity[]).map((r) => {
                const total = CHARACTER_CATALOG.filter((c) => c.rarity === r).length;
                if (total === 0) return null;
                const have = CHARACTER_CATALOG.filter(
                  (c) => c.rarity === r && (ownedCounts[c.id] ?? 0) > 0
                ).length;
                return (
                  <span key={r} style={{ color: RARITY_DISPLAY_META[r].color }} className="font-bold">
                    {r} {have}/{total}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clean Multi-Axis Filter Row */}
        <div className="mt-5 pt-4 border-t border-[#e8e0cf] flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="搜索馆藏人物"
            placeholder="搜索人物姓名或档案编号"
            className="min-h-11 w-full px-3 py-1.5 rounded-full border border-[#dcd1bc] bg-[#fbf9f4] text-base text-[#4a4033] sm:min-h-0 sm:w-56 sm:text-xs"
          />
          <div role="group" aria-label="收藏状态" className="flex flex-wrap items-center gap-1.5 sm:order-2">
            {(['all', 'owned', 'missing'] as const).map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className={`min-h-11 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer sm:min-h-0 ${
                  statusFilter === st
                    ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                    : 'bg-transparent text-[#6f6454] border-[#e2d8c5] hover:border-[#c4b59a]'
                }`}
              >
                {st === 'all' ? '全部' : st === 'owned' ? '已收藏' : '未收录'}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={showAdvancedFilters}
            aria-controls="collection-advanced-filters"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="ml-auto min-h-11 shrink-0 rounded-full border border-[#bfa982] bg-[#f1ebdd] px-3 text-xs font-semibold text-[#4a4033] sm:hidden"
          >
            筛选{advancedFilters.length > 0 ? ` (${advancedFilters.length})` : ''}
          </button>
          <div
            id="collection-advanced-filters"
            className={`w-full flex-col gap-2 sm:contents ${showAdvancedFilters ? 'flex' : 'hidden'}`}
          >
            <div role="group" aria-label="稀有度" className="flex flex-wrap items-center gap-1.5 sm:order-1">
              {RARITY_FILTERS.map((r) => {
                const active = rarityFilter === r;
                const meta = r === 'all' ? null : RARITY_DISPLAY_META[r];
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRarityFilter(r)}
                    className={`min-h-11 min-w-11 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer sm:min-h-0 sm:min-w-0 ${
                      active
                        ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                        : 'bg-[#fbf9f4] text-[#5c5244] border-[#dcd1bc] hover:border-[#b58b35]'
                    }`}
                    style={
                      active && meta
                        ? { backgroundColor: meta.color, borderColor: meta.color, color: '#fff' }
                        : undefined
                    }
                  >
                    {r === 'all' ? '全部稀有度' : r}
                  </button>
                );
              })}
            </div>
            <div role="group" aria-label="领域" className="flex flex-wrap items-center gap-1.5 sm:order-1">
              {DOMAIN_FILTERS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={domainFilter === d}
                  onClick={() => setDomainFilter(d)}
                  className={`min-h-11 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer sm:min-h-0 ${
                    domainFilter === d
                      ? 'bg-[#ebe3d2] text-[#1f1912] border-[#bfa982] font-bold'
                      : 'bg-transparent text-[#6f6454] border-[#e2d8c5] hover:border-[#c4b59a]'
                  }`}
                >
                  {d === 'all' ? '全部领域' : DOMAIN_LABELS[d]}
                </button>
              ))}
            </div>
          </div>
          {hasFilters && (
            <div className="flex w-full items-center justify-between gap-2 text-xs text-[#786c5a] sm:hidden">
              <span aria-live="polite">
                {filteredCharacters.length} 位人物
                {advancedFilters.length > 0 && ` · ${advancedFilters.join(' · ')}`}
              </span>
              <button type="button" onClick={clearFilters} className="min-h-11 shrink-0 px-2 font-semibold text-[#624619] underline decoration-[#c7b699]">
                清除条件
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ================= CARD GALLERY GRID ================= */}
      <section className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        {filteredCharacters.length === 0 && (
          <p className="col-span-full p-5 text-center text-xs text-[#786c5a]" role="status">没有符合搜索或筛选条件的人物。</p>
        )}
        {filteredCharacters.map((char) => {
          const count = ownedCounts[char.id] ?? 0;
          const isOwned = count > 0;
          const rMeta = RARITY_DISPLAY_META[char.rarity];
          const charBonds = CHARACTER_BONDS.filter((b) => b.characterIds.includes(char.id));
          const activeBondCount = charBonds.filter((b) => unlockedBondIds.has(b.id)).length;

          if (!isOwned) {
            return (
              <div
                key={char.id}
                data-testid={`vault-card-${char.id}`}
                onClick={onJumpToDraw}
                className="group rounded-[16px] bg-[#f4efe4]/80 border border-dashed border-[#cfc3ac] hover:border-[#b58b35] p-3 flex flex-col justify-between transition-all cursor-pointer"
                title="前往抽卡展台收集该人物"
              >
                <div className="relative aspect-[3/4.1] rounded-[11px] overflow-hidden bg-[#e7dfd0] flex flex-col items-center justify-center">
                  <img
                    src={char.portraitUrl}
                    loading="lazy"
                    decoding="async"
                    alt="未收录档案剪影"
                    className="absolute inset-0 w-full h-full object-cover object-top grayscale brightness-[0.34] contrast-125 opacity-35 blur-[1.5px]"
                  />
                  <div className="relative z-10 text-center px-3">
                    <div className="w-10 h-10 mx-auto rounded-full bg-[#fbf9f4]/80 border border-[#cbbda2] flex items-center justify-center font-display text-lg font-bold text-[#7a6d58]">
                      ?
                    </div>
                    <div className="mt-2 font-mono-archival text-[10px] tracking-[0.2em] text-[#5e5445] font-bold">
                      NO.{String(char.number).padStart(3, '0')} · {char.rarity}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-[#786c5a]">
                      档案待启封
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] px-0.5">
                  <span className="text-[#857a68] font-medium truncate">
                    {DOMAIN_LABELS[char.domain]}
                  </span>
                  <span className="text-[#997125] font-semibold opacity-75 group-hover:opacity-100">
                    去抽取 →
                  </span>
                </div>
              </div>
            );
          }

          const stdThumb = isStandardTierRarity(char.rarity)
            ? getStandardThumbnailStyle(char.rarity)
            : null;

          return (
            <div
              key={char.id}
              data-testid={`vault-card-${char.id}`}
              onClick={() => openCard(char)}
              className="group relative rounded-[16px] bg-[#fbf9f4] border border-[#ddd3be] hover:border-[#b8892e] p-2.5 flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_rgba(48,38,22,0.16)] cursor-pointer"
            >
              {/* Miniature Portrait Foil Card Frame */}
              <div
                className="relative aspect-[3/4.1] rounded-[11px] p-[3px] overflow-hidden"
                style={{
                  background:
                    char.rarity === 'UR'
                      ? 'linear-gradient(130deg, #8a5c14, #f5d27a, #fff6cf, #c28824, #f7d982)'
                      : char.rarity === 'EX'
                        ? 'linear-gradient(130deg, #0e7d6e, #5df5d8, #ff4f8b, #9a6bff)'
                        : stdThumb
                          ? stdThumb.frameBackground
                          : `linear-gradient(135deg, ${rMeta.color}, ${rMeta.border}, ${rMeta.color})`,
                }}
              >
                <div className="relative w-full h-full rounded-[8.5px] overflow-hidden bg-[#181410]">
                  <img
                    src={char.portraitUrl}
                    loading="lazy"
                    decoding="async"
                    alt={char.name}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    style={{
                      objectPosition: char.portraitPosition || '50% 18%',
                      filter: stdThumb?.isArchivalPaper
                        ? 'contrast(1.03) saturate(0.92) sepia(0.05)'
                        : undefined,
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: stdThumb?.isArchivalPaper
                        ? 'linear-gradient(180deg, rgba(28,22,15,0.22) 0%, transparent 24%, transparent 56%, rgba(28,22,15,0.45) 100%)'
                        : 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.15) 45%, rgba(0,0,0,0.9) 100%)',
                    }}
                  />

                  {/* Subtle shimmer overlay on high-tier cards */}
                  {(char.rarity === 'UR' || char.rarity === 'SSR' || char.rarity === 'EX') && (
                    <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-45 pointer-events-none" />
                  )}

                  {/* Top badges */}
                  <div className="relative z-10 p-2 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider shadow-sm"
                        style={{
                          background: stdThumb ? stdThumb.badgeBg : rMeta.color,
                          color: stdThumb ? stdThumb.badgeText : '#ffffff',
                        }}
                      >
                        {char.rarity}
                      </span>
                      {char.rarity === 'SSR' && (() => {
                        const best = getBestFinish(char.id);
                        if (best !== 'holo' && best !== 'gilded') return null;
                        return (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-extrabold border"
                            style={{
                              background: SSR_FINISH_LABELS[best].badgeBg,
                              color: SSR_FINISH_LABELS[best].badgeText,
                              borderColor: SSR_FINISH_LABELS[best].badgeBorder,
                            }}
                          >
                            {SSR_FINISH_LABELS[best].shortCn}
                          </span>
                        );
                      })()}
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-black/55 text-[#f7eedc] font-mono-archival text-[10px] font-bold">
                      ×{count}
                    </span>
                  </div>

                  {/* Bottom Nameplate */}
                  <div
                    className={`absolute inset-x-0 bottom-0 z-10 ${
                      stdThumb?.isArchivalPaper
                        ? 'm-1.5 px-2 py-1.5 rounded-md bg-[#f7f1e5]/95 border border-[#8f7f67]/45'
                        : 'p-2.5'
                    }`}
                  >
                    <div
                      className={`text-[9.5px] font-mono-archival ${
                        stdThumb?.isArchivalPaper ? 'text-[#73644e]' : 'text-[#f0d594]/90'
                      }`}
                    >
                      NO.{String(char.number).padStart(3, '0')} · 评分 {char.score}
                    </div>
                    <div
                      className={`text-sm font-bold leading-tight mt-0.5 truncate ${
                        stdThumb?.isArchivalPaper ? 'text-[#221c15]' : 'text-[#fbf5e8]'
                      }`}
                    >
                      {char.name}
                    </div>
                    <div
                      className={`text-[10px] truncate ${
                        stdThumb?.isArchivalPaper ? 'text-[#5c5040]' : 'text-[#d6cbb6]'
                      }`}
                    >
                      {char.epithet}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card footer metadata */}
              <div className="mt-2.5 px-1 flex items-center justify-between text-[10.5px]">
                <span className="text-[#6d6252] font-medium">
                  {activeBondCount > 0 ? (
                    <span className="text-[#9e6809] font-bold">✦ {activeBondCount} 羁绊已连</span>
                  ) : (
                    `${charBonds.length} 组可连羁绊`
                  )}
                </span>
                <span className="text-[#8c6720] font-semibold">3D 赏玩 →</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* ================= BRIGHT 3D CHARACTER CARD INSPECTION MODAL ================= */}
      {inspectChar && (
        <div
          data-testid="vault-card-modal"
          onClick={() => setInspectChar(null)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/86 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl rounded-[22px] bg-[#fbf9f4] border border-[#d6cab2] shadow-[0_28px_72px_rgba(44,34,20,0.24)] overflow-hidden my-auto"
          >
            <div className="px-5 sm:px-6 py-3.5 bg-[#f4efe4] border-b border-[#e2d8c5] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    color: RARITY_DISPLAY_META[inspectChar.rarity].color,
                    backgroundColor: RARITY_DISPLAY_META[inspectChar.rarity].bg,
                  }}
                >
                  {RARITY_DISPLAY_META[inspectChar.rarity].label}
                </span>
                <span className="text-sm font-bold text-[#1f1912]">
                  {inspectChar.name} · {inspectChar.englishName}
                </span>
              </div>
              <button
                type="button"
                data-testid="close-vault-modal"
                onClick={() => setInspectChar(null)}
                className="w-8 h-8 rounded-lg bg-[#fbf9f4] hover:bg-[#ebe3d2] border border-[#d9ceb8] text-[#4a4135] font-bold flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-7 light-museum-table py-8 px-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#e2d8c5]">
                <CharacterCard3D
                  character={inspectChar}
                  finish={inspectFinish}
                  flipped={inspectFlipped}
                  onFlipChange={setInspectFlipped}
                  size="lg"
                  reducedMotion={reducedMotion}
                  entryGlint={!reducedMotion}
                />
                {(inspectChar.rarity === 'SSR' ||
                  (isStandardTierRarity(inspectChar.rarity) && getCharFinishes(inspectChar.id).length > 1)) && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                    {(['standard', 'holo', 'gilded'] as const).map((f) => {
                      const unlocked = getCharFinishes(inspectChar.id).includes(f);
                      const active = inspectFinish === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            soundEngine.playClick();
                            setInspectFinish(f);
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                            active
                              ? 'bg-[#211c15] text-[#ffefc2] border-[#c99b3c] cursor-pointer'
                              : unlocked
                                ? 'bg-[#fbf9f4] text-[#4a4033] border-[#d6cab2] hover:border-[#b58b35] cursor-pointer'
                                : 'bg-[#efeae0] text-[#a39887] border-[#e2d8c5] cursor-not-allowed'
                          }`}
                          title={unlocked ? `切换查看${SSR_FINISH_LABELS[f].cn}` : '馆藏中没有此材质版本'}
                        >
                          {unlocked ? '✦ ' : '🔒 '}
                          {SSR_FINISH_LABELS[f].cn}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCardFlip();
                      setInspectFlipped((f) => !f);
                    }}
                    className="px-5 py-2 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs font-bold shadow-sm cursor-pointer"
                  >
                    {inspectFlipped ? '翻回正面 · 肖像闪卡' : '翻到背面 · 五维突破与天赋'}
                  </button>
                  {onReplayCinematic && (() => {
                    const dir = resolveRevealDirector(inspectChar);
                    if (dir?.archetype !== 'character-exclusive' && dir?.archetype !== 'ssr-domain') {
                      return null;
                    }
                    return (
                      <button
                        type="button"
                        data-testid="btn-vault-replay-cinematic"
                        onClick={() => {
                          const target = inspectChar;
                          const targetFinish = inspectFinish;
                          soundEngine.playClick();
                          setInspectChar(null);
                          onReplayCinematic(target, targetFinish);
                        }}
                        className="px-5 py-2 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#e9c86f] hover:from-[#faeec7] hover:to-[#f0d384] border border-[#c99b3c] text-[#3a2505] text-xs font-bold shadow-xs cursor-pointer"
                      >
                        {dir.archetype === 'character-exclusive'
                          ? '▶ 重映专属出场演出'
                          : '▶ 重映 SSR 殿堂演出'}
                      </button>
                    );
                  })()}
                </div>
              </div>

              <div className="md:col-span-5 p-6 flex flex-col justify-between bg-[#fbf9f4]">
                <div>
                  <div className="font-mono-archival text-[10.5px] tracking-[0.2em] uppercase text-[#946b20] font-semibold">
                    NO.{String(inspectChar.number).padStart(3, '0')} · {DOMAIN_LABELS[inspectChar.domain]}
                  </div>
                  <h2 className="text-2xl font-bold text-[#1f1912] mt-1">{inspectChar.name}</h2>
                  <p className="text-xs text-[#755e34] font-semibold mt-0.5">{inspectChar.epithet}</p>

                  <div className="mt-4 flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-[#f4efe4] border border-[#e2d8c5] font-semibold text-[#3d3326]">
                      已收录
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f4efe4] border border-[#e2d8c5] font-semibold text-[#8c6014]">
                      综合评分：{inspectChar.score}
                    </span>
                  </div>

                  <p className="mt-4 text-[13px] text-[#4c4235] leading-relaxed">
                    {inspectChar.bio}
                  </p>

                  {/* Associated Bonds */}
                  <div className="mt-5">
                    <div className="text-[11px] font-bold text-[#6e6250] mb-2">
                      关联人物羁绊 ({inspectBonds.length})
                    </div>
                    <div className="space-y-2">
                      {inspectBonds.map((b) => {
                        const unlocked = unlockedBondIds.has(b.id);
                        return (
                          <div
                            key={b.id}
                            className="p-3 rounded-xl bg-[#f7f2e7] border border-[#e3d9c5] flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="text-xs font-bold text-[#1f1912]">{b.name}</div>
                              <div className="text-[10.5px] text-[#786c5a] line-clamp-1 mt-0.5">
                                {b.lore}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                unlocked
                                  ? 'bg-[#fff5d4] text-[#8c5d0c] border border-[#dfb85a]'
                                  : 'bg-[#ebe4d5] text-[#7a6f5e]'
                              }`}
                            >
                              {unlocked ? '✦ 已点亮' : '待集齐'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const id = inspectChar.id;
                    setInspectChar(null);
                    onJumpToBondGraph(id);
                  }}
                  className="mt-6 w-full py-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#ecd084] hover:from-[#faeec7] hover:to-[#f2d992] border border-[#c99b3c] text-[#3d2906] text-xs font-bold cursor-pointer shadow-xs"
                >
                  ☍ 在羁绊星图中定位此人物 →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
