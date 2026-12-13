import React, { useMemo, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { preloadCharacterCardCraft } from '../../cards/urCraftLoaders';
import { CharacterCard3D } from '../deferredCards';
import { PACK_MAP } from '../../config/packs';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  CHARACTER_MAP,
  DOMAIN_LABELS,
  RARITY_DISPLAY_META,
  type CharacterBondDefinition,
} from '../../data/charactersCatalog';
import type { CharacterCardDefinition } from '../../data/charactersSchema';
import { CharacterMiniAvatar } from './CharacterMiniAvatar';

type SidebarMode = 'lit' | 'clues' | 'all';

const BOND_CATEGORY_LABELS: Record<'all' | CharacterBondDefinition['category'], string> = {
  all: '全部',
  science: '科学探索',
  lineage: '文明谱系',
  philosophy: '思想哲学',
  arts: '文学艺术',
  rivalry: '宿敌交锋',
  anomaly: '异常档案',
};

export interface ConstellationDossierSidebarProps {
  inspectorRef: React.RefObject<HTMLDivElement | null>;
  atlasMode: 'clusters' | 'timeline';
  ownedStarCount: number;
  ownedIdSet: Set<string>;
  unlockedBondIds: Set<string>;
  claimedBondIds: string[];
  completedBonds: CharacterBondDefinition[];
  explorationClueBonds: CharacterBondDefinition[];
  selectedBond: CharacterBondDefinition | null;
  selectedChar: CharacterCardDefinition | null;
  relatedBondsForSelectedChar: CharacterBondDefinition[];
  onClearSelection: () => void;
  onClearSelectedChar: () => void;
  onTriggerBondLighting: (bond: CharacterBondDefinition) => void;
  onFocusBond: (bond: CharacterBondDefinition, playLighting?: boolean) => void;
  onClaimBond: (bondId: string) => void;
  onInspectCharacter: (character: CharacterCardDefinition) => void;
}

export const ConstellationDossierSidebar: React.FC<ConstellationDossierSidebarProps> = React.memo(({
  inspectorRef,
  atlasMode,
  ownedStarCount,
  ownedIdSet,
  unlockedBondIds,
  claimedBondIds,
  completedBonds,
  explorationClueBonds,
  selectedBond,
  selectedChar,
  relatedBondsForSelectedChar,
  onClearSelection,
  onClearSelectedChar,
  onTriggerBondLighting,
  onFocusBond,
  onClaimBond,
  onInspectCharacter,
}) => {
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('lit');
  const [bondCategoryFilter, setBondCategoryFilter] = useState<'all' | CharacterBondDefinition['category']>('all');

  const claimedBondSet = useMemo(() => new Set(claimedBondIds), [claimedBondIds]);

  const visibleSidebarBonds = useMemo(() => {
    const baseList =
      sidebarMode === 'lit'
        ? completedBonds
        : sidebarMode === 'clues'
          ? explorationClueBonds
          : CHARACTER_BONDS;
    return baseList.filter((b) => bondCategoryFilter === 'all' || b.category === bondCategoryFilter);
  }, [bondCategoryFilter, completedBonds, explorationClueBonds, sidebarMode]);

  return (
    <div
      ref={inspectorRef}
      className="lg:col-span-4 scroll-mt-20 p-5 bg-[#fbf9f4] text-[#1f1912] flex flex-col justify-between min-h-[440px]"
    >
      {selectedBond ? (
        <div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs font-semibold text-[#7d5816] hover:underline cursor-pointer"
            >
              ← 返回星图总览
            </button>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                unlockedBondIds.has(selectedBond.id)
                  ? 'bg-[#fff5d4] text-[#8c5e0a] border border-[#dfba5c]'
                  : 'bg-[#f1ebdc] text-[#6d6252] border border-[#dcd2be]'
              }`}
            >
              {unlockedBondIds.has(selectedBond.id) ? '✦ 羁绊已点亮' : '星雾探索中'}
            </span>
          </div>

          <h3 className="text-xl font-bold text-[#1f1912] mt-2">{selectedBond.name}</h3>
          <div className="font-mono-archival text-[10px] tracking-[0.16em] text-[#8a7657] mt-0.5">
            {selectedBond.englishName}
          </div>

          <p className="mt-3 text-[13px] text-[#4c4235] leading-relaxed bg-[#f5f0e5] rounded-xl p-3.5 border border-[#e5dcc9]">
            {unlockedBondIds.has(selectedBond.id)
              ? selectedBond.lore
              : `集齐全部 ${selectedBond.characterIds.length} 位连线星辰后，将在天球仪中点亮此组星链并解锁完整典故。`}
          </p>

          {unlockedBondIds.has(selectedBond.id) && (
            <button
              type="button"
              data-testid="btn-replay-bond-lighting"
              onClick={() => onTriggerBondLighting(selectedBond)}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-[#d6b365] bg-[#fff8e4] hover:bg-[#ffefc4] py-2 text-xs font-bold text-[#82550a] transition-colors cursor-pointer"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>重播星链点亮演出</span>
            </button>
          )}

          <div className="mt-4">
            <div className="text-[11px] font-bold text-[#6e6250] mb-2">
              羁绊星辰成员（{selectedBond.characterIds.filter((id) => ownedIdSet.has(id)).length}/
              {selectedBond.characterIds.length}）
            </div>
            <div className="space-y-2">
              {selectedBond.characterIds.map((cid) => {
                const c = CHARACTER_MAP[cid];
                if (!c) return null;
                const owned = ownedIdSet.has(cid);
                const rMeta = RARITY_DISPLAY_META[c.rarity];
                return owned ? (
                  <button
                    key={cid}
                    type="button"
                    onPointerEnter={() => {
                      void preloadCharacterCardCraft(c);
                      void CharacterCard3D.preload();
                    }}
                    onFocus={() => {
                      void preloadCharacterCardCraft(c);
                      void CharacterCard3D.preload();
                    }}
                    onClick={() => onInspectCharacter(c)}
                    className="w-full text-left flex items-center justify-between gap-2.5 p-2 rounded-xl border bg-[#fffdf8] border-[#dfd4be] hover:border-[#b8892e] transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CharacterMiniAvatar
                        char={c}
                        sizeClass="w-9 h-9"
                        borderColor={rMeta.color}
                        idPrefix="bond"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1912] truncate">{c.name}</div>
                        <div className="text-[10px] text-[#7a6f5e] truncate">{c.era}</div>
                      </div>
                    </div>
                    <span
                      className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold"
                      style={{ color: rMeta.color, backgroundColor: rMeta.bg }}
                    >
                      {c.rarity} · 检视
                    </span>
                  </button>
                ) : (
                  <div
                    key={cid}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-dashed border-[#d9ceb8] bg-[#f5f0e5]/70"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#cfc2a8] bg-[#ebe3d3] font-display text-xs font-bold text-[#7c6d56]"
                      >
                        ?
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#5c5040]">未观测星辰</div>
                        <div className="text-[10.5px] text-[#7d6f5b] truncate">
                          线索：{DOMAIN_LABELS[c.domain]} · {c.region.split('/')[0].trim()} · {c.era}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#e8e0cf] px-2 py-0.5 text-[10px] font-bold text-[#786b58]">
                      {c.rarity}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 p-3.5 rounded-xl bg-[#f7f2e6] border border-[#e3d7be]">
            <div className="text-[11px] font-bold text-[#6b5529]">羁绊点亮奖励</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#3d3326]">
              <span className="px-2 py-0.5 rounded bg-[#fffdf8] border border-[#e0d4bc]">
                +{selectedBond.rewardCoins} 馆藏币
              </span>
              <span className="px-2 py-0.5 rounded bg-[#fffdf8] border border-[#e0d4bc]">
                +{selectedBond.rewardXp} XP
              </span>
              {selectedBond.rewardPackId && PACK_MAP[selectedBond.rewardPackId] && (
                <span className="px-2 py-0.5 rounded bg-[#fff6d6] border border-[#dfb85a] text-[#85580a]">
                  赠「{PACK_MAP[selectedBond.rewardPackId].name}」
                </span>
              )}
            </div>

            <button
              type="button"
              data-testid="btn-claim-bond"
              disabled={!unlockedBondIds.has(selectedBond.id) || claimedBondSet.has(selectedBond.id)}
              onClick={() => onClaimBond(selectedBond.id)}
              className={`mt-3 w-full py-2.5 rounded-full text-xs font-bold transition-all ${
                claimedBondSet.has(selectedBond.id)
                  ? 'bg-[#e6efe9] text-[#286e4c] border border-[#b8dac6] cursor-default'
                  : unlockedBondIds.has(selectedBond.id)
                    ? 'bg-[#1f1a14] hover:bg-[#362b1c] text-[#ffefc2] shadow-sm cursor-pointer'
                    : 'bg-[#e7e0d2] text-[#968b7a] cursor-not-allowed'
              }`}
            >
              {claimedBondSet.has(selectedBond.id)
                ? '✓ 已领取该羁绊奖励'
                : unlockedBondIds.has(selectedBond.id)
                  ? '✦ 立即领取羁绊奖励'
                  : '集齐全部连线星辰后可领取'}
            </button>
          </div>
        </div>
      ) : selectedChar ? (
        <div>
          <div className="mb-2">
            <button
              type="button"
              onClick={onClearSelectedChar}
              className="text-xs font-semibold text-[#7d5816] hover:underline cursor-pointer"
            >
              ← 返回星图总览
            </button>
          </div>
          <div className="flex items-center gap-3">
            <CharacterMiniAvatar
              char={selectedChar}
              sizeClass="w-14 h-14"
              borderColor={RARITY_DISPLAY_META[selectedChar.rarity].color}
              idPrefix="sel"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block px-2 py-0.5 rounded text-[10px] font-bold"
                  style={{
                    color: RARITY_DISPLAY_META[selectedChar.rarity].color,
                    backgroundColor: RARITY_DISPLAY_META[selectedChar.rarity].bg,
                  }}
                >
                  {RARITY_DISPLAY_META[selectedChar.rarity].label}
                </span>
                <span className="text-[10.5px] text-[#7c6d56]">{DOMAIN_LABELS[selectedChar.domain]}</span>
              </div>
              <h3 className="text-lg font-bold text-[#1f1912] mt-0.5 truncate">{selectedChar.name}</h3>
              <div className="text-[11px] text-[#7a6f5e] truncate">{selectedChar.epithet}</div>
            </div>
          </div>

          <p className="mt-3.5 text-xs text-[#4f4538] leading-relaxed bg-[#f5f0e5] rounded-xl p-3 border border-[#e5dcc9]">
            {selectedChar.bio}
          </p>

          <div className="mt-4">
            <div className="text-[11px] font-bold text-[#6e6250] mb-2">
              关联星图羁绊（{relatedBondsForSelectedChar.length}）
            </div>
            {relatedBondsForSelectedChar.length === 0 ? (
              <p className="rounded-xl border border-[#e8e0cf] bg-[#faf7f0] p-3 text-xs text-[#7a6d5a]">
                此星辰为独立文明坐标，在{DOMAIN_LABELS[selectedChar.domain]}星团中独立闪耀。
              </p>
            ) : (
              <div className="space-y-2">
                {relatedBondsForSelectedChar.map((b) => {
                  const unlocked = unlockedBondIds.has(b.id);
                  const have = b.characterIds.filter((id) => ownedIdSet.has(id)).length;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onFocusBond(b, false)}
                      className="w-full text-left p-2.5 rounded-xl bg-[#fffdf8] hover:bg-[#faf3e2] border border-[#e0d6c2] transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1912] truncate">{b.name}</div>
                        <div className="text-[10.5px] text-[#7a6f5e] truncate">
                          进度 {have}/{b.characterIds.length}
                        </div>
                      </div>
                      <span className={`shrink-0 text-[10.5px] font-bold ${unlocked ? 'text-[#9e690c]' : 'text-[#7d6f5b]'}`}>
                        {unlocked ? '✦ 已点亮' : '查看线索'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onPointerEnter={() => {
              void preloadCharacterCardCraft(selectedChar);
              void CharacterCard3D.preload();
            }}
            onFocus={() => {
              void preloadCharacterCardCraft(selectedChar);
              void CharacterCard3D.preload();
            }}
            onClick={() => onInspectCharacter(selectedChar)}
            className="mt-5 w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs font-bold cursor-pointer shadow-sm"
          >
            <Eye size={14} aria-hidden="true" />
            <span>打开 3D 人物闪卡详情</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col h-full">
          <div>
            <h3 className="text-base font-bold text-[#1f1912]">观测台星链典籍</h3>
            <p className="text-xs text-[#6e6250] mt-1 leading-relaxed">
              可切换「五大星团 / 时空星轨」，点击星辰或双击直看 3D 卡，也可开启「星海巡游」自动赏析。
            </p>

            <div role="tablist" aria-label="羁绊日志筛选" className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#efe9dc] p-1">
              {[
                { id: 'lit' as const, label: `已点亮 (${completedBonds.length})` },
                { id: 'clues' as const, label: `探索线索 (${explorationClueBonds.length})` },
                { id: 'all' as const, label: `全部 (${CHARACTER_BONDS.length})` },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={sidebarMode === item.id}
                  onClick={() => setSidebarMode(item.id)}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    sidebarMode === item.id ? 'bg-[#1f1a14] text-[#fff6e2]' : 'text-[#5e5242] hover:text-[#1f1912]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1">
              {(Object.entries(BOND_CATEGORY_LABELS) as [keyof typeof BOND_CATEGORY_LABELS, string][]).map(
                ([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBondCategoryFilter(cat)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border transition-colors cursor-pointer ${
                      bondCategoryFilter === cat
                        ? 'bg-[#8c6014] text-[#fffaf0] border-[#8c6014]'
                        : 'bg-[#fbf9f4] text-[#6d6252] border-[#dfd6c4] hover:border-[#b89756]'
                    }`}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>

            {/* Bond Cards with Visual Mini-Avatar Constellation Chains */}
            <div className="mt-3 space-y-2 max-h-[410px] overflow-y-auto pr-1">
              {visibleSidebarBonds.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#dfd6c4] bg-[#faf7f0] p-4 text-center text-xs text-[#7a6d5a]">
                  {sidebarMode === 'lit'
                    ? '该分类下暂未点亮完整星链，可切至「探索线索」追踪即将成型的文明羁绊。'
                    : '当前分类暂无条目。'}
                </p>
              ) : (
                visibleSidebarBonds.map((b) => {
                  const unlocked = unlockedBondIds.has(b.id);
                  const claimed = claimedBondSet.has(b.id);
                  const ownedMembersCount = b.characterIds.reduce((n, id) => n + (ownedIdSet.has(id) ? 1 : 0), 0);
                  return (
                    <div
                      key={b.id}
                      data-testid={`bond-chip-${b.id}`}
                      onClick={() => onFocusBond(b, unlocked)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer [content-visibility:auto] ${
                        unlocked && !claimed
                          ? 'bg-[#fff7dc] border-[#ddb34e] shadow-xs'
                          : unlocked
                            ? 'bg-[#f7f2e7] border-[#dfd3bc] hover:border-[#b88b34]'
                            : 'bg-[#faf7f0]/80 border-[#e8e0cf] hover:border-[#cbbca0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: unlocked ? b.color : '#bfb39c' }}
                          />
                          <span className="text-xs font-bold text-[#1f1912] truncate">{b.name}</span>
                          <span className="font-mono-archival text-[10px] tabular-nums text-[#7a6f5e]">
                            {ownedMembersCount}/{b.characterIds.length}
                          </span>
                        </div>

                        {unlocked && !claimed ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onClaimBond(b.id);
                            }}
                            className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#1f1a14] text-[#ffefc2] text-[10.5px] font-bold cursor-pointer"
                          >
                            领取
                          </button>
                        ) : unlocked ? (
                          <span className="shrink-0 text-[10.5px] font-bold text-[#2b7350]">✓ 已领</span>
                        ) : (
                          <span className="shrink-0 text-[10.5px] text-[#8c7f6c]">线索</span>
                        )}
                      </div>

                      {/* Visual Connected Member Avatar Chain */}
                      <div className="mt-2 flex items-center gap-1 overflow-x-auto">
                        {b.characterIds.map((cid, idx) => {
                          const c = CHARACTER_MAP[cid];
                          const owned = ownedIdSet.has(cid);
                          return (
                            <React.Fragment key={cid}>
                              {idx > 0 && (
                                <span
                                  className="h-[1.5px] w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: unlocked ? b.color : '#d2c7b2' }}
                                />
                              )}
                              {owned && c ? (
                                <div className="flex items-center gap-1 rounded-full bg-white/85 border border-[#e0d6c2] pr-2 pl-0.5 py-0.5 shrink-0">
                                  <CharacterMiniAvatar
                                    char={c}
                                    sizeClass="w-5 h-5"
                                    borderColor={RARITY_DISPLAY_META[c.rarity].color}
                                    idPrefix={`chip-${b.id}`}
                                  />
                                  <span className="text-[10px] font-semibold text-[#2d2419]">{c.name}</span>
                                </div>
                              ) : (
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-[#c7bba4] bg-[#efe8da] text-[10px] font-bold text-[#857864]">
                                  ?
                                </span>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#e8e0cf] text-[10.5px] text-[#8a7e6c] flex items-center justify-between gap-2">
        <span>{atlasMode === 'timeline' ? '时空年表星轨 · 按年代排列' : '五大文明星团 · 天球仪坐标'}</span>
        <span className="font-mono-archival tabular-nums">
          {ownedStarCount}/{CHARACTER_CATALOG.length} 星辰
        </span>
      </div>
    </div>
  );
});
