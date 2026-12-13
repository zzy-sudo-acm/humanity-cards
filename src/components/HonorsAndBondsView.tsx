import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Circle,
  Crown,
  Diamond,
  HelpCircle,
  Lock,
  Network,
  PackageOpen,
  Scissors,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { PACK_MAP } from '../config/packs';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  CURATOR_LEVELS,
  MUSEUM_ACHIEVEMENTS,
  type AchievementCategory,
  type AchievementMetrics,
  type CuratorLevelDef,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { BondConstellationGraph } from './BondConstellationGraph';
import { MuseumDialog } from './MuseumDialog';
import { PackThumbnail } from './PackThumbnail';

export type HonorsSubTab = 'achievements' | 'bonds' | 'levels';

interface HonorsAndBondsViewProps {
  xp: number;
  levelInfo: {
    current: CuratorLevelDef;
    next: CuratorLevelDef | null;
    progressRatio: number;
  };
  metrics: AchievementMetrics;
  ownedCounts: Record<string, number>;
  unlockedBondIds: Set<string>;
  claimedLevelRewards: number[];
  claimedBondIds: string[];
  claimedAchievementIds: string[];
  focusedCharacterId?: string | null;
  initialSubTab?: HonorsSubTab;
  reducedMotion?: boolean;
  seenStarIds?: string[];
  seenLitBondIds?: string[];
  unlockedTitles?: string[];
  activeTitle?: string;
  onEquipTitle?: (title: string) => void;
  onMarkConstellationSeen?: (starIds: string[], bondIds: string[]) => void;
  onClaimLevel: (levelNum: number) => void;
  onClaimBond: (bondId: string) => void;
  onClaimAchievement: (achId: string) => void;
  onInspectCharacter: (char: CharacterCardDefinition) => void;
}

const TABS: readonly [HonorsSubTab, string][] = [
  ['achievements', '成就'],
  ['bonds', '文明星图'],
  ['levels', '馆长晋升'],
];

const ACHIEVEMENT_CATEGORIES: readonly ('all' | AchievementCategory)[] = [
  'all',
  'collection',
  'domain',
  'rarity',
  'bonds',
  'packs',
  'hidden',
];

const BADGE_ICONS = {
  '✂': Scissors,
  '✦': Sparkles,
  '★': Star,
  '◈': Diamond,
  '♛': Crown,
  '☍': Network,
  '✧': Sparkles,
  '❖': PackageOpen,
  '⚡': Zap,
};

type Achievement = (typeof MUSEUM_ACHIEVEMENTS)[number];

function AchievementBadge({
  achievement,
  unlocked,
  shrouded,
}: {
  achievement: Achievement;
  unlocked: boolean;
  shrouded: boolean;
}) {
  if (shrouded) {
    return (
      <span aria-hidden="true" className="honors-medal honors-medal-hidden">
        <HelpCircle size={26} strokeWidth={1.6} />
      </span>
    );
  }
  const Icon = BADGE_ICONS[achievement.badgeIcon as keyof typeof BADGE_ICONS] ?? Star;
  const medalClass = !unlocked
    ? 'honors-medal'
    : achievement.celebrationTier === 'grand'
      ? 'honors-medal honors-medal-unlocked honors-medal-grand'
      : 'honors-medal honors-medal-unlocked';
  return (
    <span aria-hidden="true" className={medalClass}>
      <Icon size={28} strokeWidth={1.55} />
    </span>
  );
}

export function HonorsAndBondsView({
  xp,
  levelInfo,
  metrics,
  ownedCounts,
  unlockedBondIds,
  claimedLevelRewards,
  claimedBondIds,
  claimedAchievementIds,
  focusedCharacterId,
  initialSubTab,
  reducedMotion = false,
  seenStarIds,
  seenLitBondIds,
  unlockedTitles = [],
  activeTitle,
  onEquipTitle,
  onMarkConstellationSeen,
  onClaimLevel,
  onClaimBond,
  onClaimAchievement,
  onInspectCharacter,
}: HonorsAndBondsViewProps) {
  const [tab, setTab] = useState<HonorsSubTab>(
    focusedCharacterId ? 'bonds' : (initialSubTab ?? 'achievements'),
  );
  const [category, setCategory] = useState<'all' | AchievementCategory>('all');
  const [achievement, setAchievement] = useState<Achievement | null>(null);
  const [titleDialogOpen, setTitleDialogOpen] = useState(false);

  const achievementStates = useMemo(() => {
    return MUSEUM_ACHIEVEMENTS.map((item) => {
      const val = Math.min(item.target, item.getValue(metrics));
      const done = val >= item.target;
      const claimed = claimedAchievementIds.includes(item.id);
      const ready = done && !claimed;
      const shrouded = Boolean(item.hidden && !done);
      return { item, val, done, claimed, ready, shrouded };
    });
  }, [claimedAchievementIds, metrics]);

  const completedCount = useMemo(
    () => achievementStates.filter((s) => s.done).length,
    [achievementStates],
  );
  const unclaimedAchCount = useMemo(
    () => achievementStates.filter((s) => s.ready).length,
    [achievementStates],
  );
  const unclaimedBondCount = useMemo(
    () => Array.from(unlockedBondIds).filter((id) => !claimedBondIds.includes(id)).length,
    [claimedBondIds, unlockedBondIds],
  );
  const unclaimedLevelCount = useMemo(
    () =>
      CURATOR_LEVELS.filter(
        (l) =>
          l.level > 1 &&
          l.level <= levelInfo.current.level &&
          !claimedLevelRewards.includes(l.level),
      ).length,
    [claimedLevelRewards, levelInfo.current.level],
  );

  const earnedBadges = useMemo(() => {
    const badges: { name: string; source: string }[] = [];
    for (const lvl of CURATOR_LEVELS) {
      if (lvl.rewardBadgeName && lvl.level <= levelInfo.current.level) {
        badges.push({ name: lvl.rewardBadgeName, source: `馆长 ${lvl.level} 级` });
      }
    }
    for (const st of achievementStates) {
      if (st.done && st.item.rewardBadgeName) {
        badges.push({ name: st.item.rewardBadgeName, source: st.item.title });
      }
    }
    return badges;
  }, [achievementStates, levelInfo.current.level]);

  const filteredAchievements = useMemo(() => {
    const list =
      category === 'all'
        ? achievementStates
        : achievementStates.filter((s) => s.item.category === category);
    // Keep claimable items prominent while preserving curated ledger ordering within states
    return [...list].sort((a, b) => Number(b.ready) - Number(a.ready));
  }, [achievementStates, category]);

  const tabBadgeCount: Record<HonorsSubTab, number> = {
    achievements: unclaimedAchCount,
    bonds: unclaimedBondCount,
    levels: unclaimedLevelCount,
  };

  const selectedState = achievement
    ? achievementStates.find((s) => s.item.id === achievement.id) ?? null
    : null;

  const displayTitle = activeTitle ?? levelInfo.current.title;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">荣誉殿堂</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-[#65543b]">
            <strong className="tabular-nums text-[#79551e]">
              馆长 {levelInfo.current.level} 级
            </strong>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#dccaa6] bg-[#f7f0e0] px-2.5 py-0.5 text-xs font-semibold text-[#5b4118]">
              <Award size={12} aria-hidden="true" />
              {displayTitle}
            </span>
            {unlockedTitles.length > 0 && (
              <button
                type="button"
                data-testid="btn-open-titles"
                onClick={() => setTitleDialogOpen(true)}
                className="text-xs font-semibold text-[#7d571e] underline decoration-[#c7aa72] underline-offset-4 hover:text-[#4e330c] cursor-pointer"
              >
                称号与徽章 ({unlockedTitles.length}
                {earnedBadges.length > 0 ? ` · ${earnedBadges.length}枚` : ''})
              </button>
            )}
          </div>
        </div>
        <div className="w-full max-w-xs">
          <p className="mb-2 flex flex-wrap justify-between gap-x-3 text-xs text-[#65543b]">
            <span>{levelInfo.next ? `下一级 · ${levelInfo.next.title}` : '已达至高馆长荣衔'}</span>
            <span className="tabular-nums">
              {xp}
              {levelInfo.next ? ` / ${levelInfo.next.xpRequired}` : ''} XP
            </span>
          </p>
          <progress
            className="museum-progress"
            aria-label="馆长经验进度"
            value={levelInfo.progressRatio}
            max={1}
          />
        </div>
      </header>

      <div
        role="tablist"
        aria-label="荣誉殿堂分类"
        className="mt-4 flex gap-3 border-b border-[#ded4c0] sm:mt-6"
      >
        {TABS.map(([value, label], index) => {
          const badge = tabBadgeCount[value];
          return (
            <button
              key={value}
              id={`honors-tab-${value}`}
              data-testid={`honors-tab-${value}`}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls={`honors-panel-${value}`}
              tabIndex={tab === value ? 0 : -1}
              className="museum-tab inline-flex items-center gap-1.5"
              onClick={() => setTab(value)}
              onKeyDown={(event) => {
                const last = TABS.length - 1;
                const target = {
                  ArrowLeft: (index + last) % TABS.length,
                  ArrowRight: (index + 1) % TABS.length,
                  Home: 0,
                  End: last,
                }[event.key];
                if (target === undefined) return;
                event.preventDefault();
                const next = TABS[target][0];
                setTab(next);
                document.getElementById(`honors-tab-${next}`)?.focus();
              }}
            >
              <span>{label}</span>
              {badge > 0 && (
                <span className="inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#c93e24] px-1 font-mono-archival text-[9.5px] font-bold text-white">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================= PANEL 1: ACHIEVEMENTS (34 Milestones across 6 categories) ================= */}
      <section
        id="honors-panel-achievements"
        role="tabpanel"
        aria-labelledby="honors-tab-achievements"
        hidden={tab !== 'achievements'}
        className="pt-5"
      >
        {tab === 'achievements' && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="成就分类筛选">
                {ACHIEVEMENT_CATEGORIES.map((cat) => {
                  const catStates =
                    cat === 'all'
                      ? achievementStates
                      : achievementStates.filter((s) => s.item.category === cat);
                  const catDone = catStates.filter((s) => s.done).length;
                  const catReady = catStates.some((s) => s.ready);
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`ach-cat-${cat}`}
                      aria-pressed={active}
                      onClick={() => setCategory(cat)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#282119] bg-[#282119] text-[#fff7e7]'
                          : 'border-[#dfd5c1] bg-[#faf6ed] text-[#5c4f3d] hover:border-[#bfa574] hover:text-[#2c2216]'
                      }`}
                    >
                      <span>{ACHIEVEMENT_CATEGORY_LABELS[cat]}</span>
                      <span
                        className={`font-mono-archival text-[10.5px] tabular-nums ${
                          active ? 'text-[#e9cf96]' : 'text-[#877861]'
                        }`}
                      >
                        {catDone}/{catStates.length}
                      </span>
                      {catReady && (
                        <span
                          aria-label="有可领取奖励"
                          className="h-1.5 w-1.5 rounded-full bg-[#cf4528]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#65543b] tabular-nums">
                总计已解锁 <strong className="text-[#302519]">{completedCount}</strong> /{' '}
                {MUSEUM_ACHIEVEMENTS.length}
                {unclaimedAchCount > 0 && (
                  <span className="ml-2 font-semibold text-[#9e5d14]">
                    · {unclaimedAchCount} 项待领取
                  </span>
                )}
              </p>
            </div>

            <ul className="grid grid-cols-3 gap-x-3 gap-y-4 min-[500px]:grid-cols-4 sm:gap-y-6 lg:grid-cols-6">
              {filteredAchievements.map(({ item, done, ready, shrouded }) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-testid={`ach-card-${item.id}`}
                    className={`honors-badge relative flex h-full w-full cursor-pointer flex-col items-center gap-2 rounded-xl px-1.5 py-2.5 text-center transition-colors ${
                      ready ? 'bg-[#f8eed6]/80 ring-1 ring-[#d7b56b]' : ''
                    }`}
                    onClick={() => setAchievement(item)}
                  >
                    <AchievementBadge achievement={item} unlocked={done} shrouded={shrouded} />
                    <span
                      className={`text-xs font-bold leading-snug sm:text-[13px] ${
                        shrouded
                          ? 'text-[#7c705f]'
                          : done
                            ? 'text-[#302519]'
                            : 'text-[#655c50]'
                      }`}
                    >
                      {shrouded ? '未知秘藏' : item.title}
                    </span>
                    {ready ? (
                      <span className="rounded-full bg-[#8f5e16] px-2 py-0.5 text-[10px] font-bold text-[#fff8e8]">
                        可领取
                      </span>
                    ) : item.celebrationTier === 'grand' ? (
                      <span className="text-[10px] font-semibold text-[#966617]">至高纪念</span>
                    ) : shrouded ? (
                      <span className="text-[10px] text-[#8a7c69]">隐藏成就</span>
                    ) : null}
                    {!done && <span className="sr-only">未解锁</span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* ================= PANEL 2: PROGRESSIVE CIVILIZATION BOND CONSTELLATION ================= */}
      <section
        id="honors-panel-bonds"
        role="tabpanel"
        aria-labelledby="honors-tab-bonds"
        hidden={tab !== 'bonds'}
        className="pt-5"
      >
        {tab === 'bonds' && (
          <BondConstellationGraph
            ownedCounts={ownedCounts}
            unlockedBondIds={unlockedBondIds}
            claimedBondIds={claimedBondIds}
            focusedCharacterId={focusedCharacterId}
            reducedMotion={reducedMotion}
            seenStarIds={seenStarIds}
            seenLitBondIds={seenLitBondIds}
            onMarkConstellationSeen={onMarkConstellationSeen}
            onClaimBond={onClaimBond}
            onInspectCharacter={onInspectCharacter}
          />
        )}
      </section>

      {/* ================= PANEL 3: CURATOR LEVEL PROMOTIONS (Lv.1 -> Lv.18) ================= */}
      <section
        id="honors-panel-levels"
        role="tabpanel"
        aria-labelledby="honors-tab-levels"
        hidden={tab !== 'levels'}
        className="pt-4"
      >
        {tab === 'levels' && (
          <ol className="mx-auto w-full max-w-3xl divide-y divide-[#e2d9c7]">
            {CURATOR_LEVELS.map((level) => {
              const reached = levelInfo.current.level >= level.level;
              const received = claimedLevelRewards.includes(level.level);
              const ready = reached && !received && level.level > 1;
              const Icon =
                level.level === 1 ? Circle : received ? Check : ready ? Sparkles : Lock;
              const rewardPack = level.rewardPackId ? PACK_MAP[level.rewardPackId] : null;
              return (
                <li
                  key={level.level}
                  className={`flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap sm:gap-4 ${
                    ready ? 'rounded-xl bg-[#faf3e2]/80 px-3 -mx-3' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Icon
                      size={18}
                      className={`shrink-0 ${
                        ready
                          ? 'text-[#8d601a]'
                          : reached
                            ? 'text-[#6a573d]'
                            : 'text-[#9c8f7b]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-[#2b2218]">
                          {level.level} 级 · {level.title}
                        </h2>
                        {level.certificateTier === 'grand' && (
                          <span className="rounded-full bg-[#2b2013] px-2 py-0.5 text-[10px] font-bold text-[#f7d889]">
                            永恒荣衔
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-[#65543b]">
                        <span className="font-mono-archival tabular-nums">
                          {level.xpRequired} XP
                        </span>
                        {level.rewardCoins > 0 && (
                          <span>· {level.rewardCoins} 馆藏币</span>
                        )}
                        {rewardPack && <span>· {rewardPack.name} ×1</span>}
                        {level.rewardTitle && (
                          <span className="rounded bg-[#efe6d3] px-1.5 py-0.5 text-[11px] font-medium text-[#5f4318]">
                            称号「{level.rewardTitle}」
                          </span>
                        )}
                        {level.rewardBadgeName && (
                          <span className="rounded bg-[#ebe3d4] px-1.5 py-0.5 text-[11px] font-medium text-[#544634]">
                            徽章「{level.rewardBadgeName}」
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {rewardPack && (
                      <div className="hidden sm:block" aria-hidden="true">
                        <PackThumbnail pack={rewardPack} size="sm" quantity={1} />
                      </div>
                    )}
                    {ready ? (
                      <button
                        type="button"
                        className="museum-button museum-button-primary"
                        data-testid={`btn-claim-level-${level.level}`}
                        onClick={() => onClaimLevel(level.level)}
                      >
                        领取
                      </button>
                    ) : (
                      <span className="min-w-[4rem] text-right text-xs text-[#695d4b]">
                        {level.level === 1 ? '初始身份' : received ? '已领取' : '未解锁'}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* ================= ACHIEVEMENT DETAIL DIALOG ================= */}
      {achievement && selectedState && (
        <MuseumDialog
          label={selectedState.shrouded ? '未知隐藏成就' : achievement.title}
          onClose={() => setAchievement(null)}
          className="w-[24rem]"
        >
          <div className="px-6 pb-6 pt-8 text-center">
            <AchievementBadge
              achievement={achievement}
              unlocked={selectedState.done}
              shrouded={selectedState.shrouded}
            />
            <h2 className="mt-3 text-xl font-bold">
              {selectedState.shrouded ? '未知秘藏' : achievement.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#65543b]">
              {selectedState.shrouded
                ? (achievement.hint ?? '达成特殊收藏组合后，此秘藏将自动显现。')
                : achievement.description}
            </p>
            <div className="mb-5 mt-5">
              <p className="mb-2 flex justify-between text-xs text-[#65543b]">
                <span>
                  {selectedState.claimed
                    ? '已领取'
                    : selectedState.done
                      ? '已解锁'
                      : '未解锁'}
                </span>
                <span className="tabular-nums">
                  {selectedState.val} / {achievement.target}
                </span>
              </p>
              <progress
                className="museum-progress"
                aria-label="成就进度"
                value={selectedState.val}
                max={achievement.target}
              />
            </div>

            {!selectedState.shrouded && (
              <div className="rounded-xl border border-[#e3d9c6] bg-[#f7f2e7] p-3.5 text-sm text-[#584833]">
                <p className="font-semibold tabular-nums">
                  {achievement.rewardCoins} 馆藏币 · {achievement.rewardXp} XP
                </p>
                {(achievement.rewardTitle || achievement.rewardBadgeName) && (
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-xs">
                    {achievement.rewardTitle && (
                      <span className="rounded-full bg-[#ece0c7] px-2.5 py-0.5 font-semibold text-[#5a3d14]">
                        称号「{achievement.rewardTitle}」
                      </span>
                    )}
                    {achievement.rewardBadgeName && (
                      <span className="rounded-full bg-[#e6dfd0] px-2.5 py-0.5 font-semibold text-[#4c3e2c]">
                        徽章「{achievement.rewardBadgeName}」
                      </span>
                    )}
                  </div>
                )}
                {achievement.rewardPackId && PACK_MAP[achievement.rewardPackId] && (
                  <div className="mt-3 flex items-center justify-center gap-3 border-t border-[#e3d9c6] pt-3">
                    <PackThumbnail
                      pack={PACK_MAP[achievement.rewardPackId]}
                      size="sm"
                      quantity={1}
                    />
                    <div className="text-left">
                      <p className="text-xs font-bold text-[#302519]">
                        {PACK_MAP[achievement.rewardPackId].name} ×1
                      </p>
                      <p className="text-[11px] text-[#786852]">
                        满图鉴或保底耗尽时自动折换馆藏币
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedState.done && !selectedState.claimed && (
              <button
                type="button"
                className="museum-button museum-button-primary mt-4 w-full"
                data-testid={`btn-claim-ach-${achievement.id}`}
                onClick={() => onClaimAchievement(achievement.id)}
              >
                领取成就奖励
              </button>
            )}
          </div>
        </MuseumDialog>
      )}

      {/* ================= TITLES & BADGES CURATOR CABINET DIALOG ================= */}
      {titleDialogOpen && (
        <MuseumDialog
          label="馆长称号与纪念徽章"
          onClose={() => setTitleDialogOpen(false)}
          className="w-[28rem]"
        >
          <div className="px-6 pb-6 pt-7">
            <h2 className="text-lg font-bold text-[#2b2218]">馆长称号与纪念徽章</h2>
            <p className="mt-1 text-xs text-[#695a44]">
              已解锁 {unlockedTitles.length} 项荣衔称号 · {earnedBadges.length} 枚纪念徽章
            </p>

            <div className="mt-4">
              <h3 className="text-xs font-bold text-[#6e5d45]">佩戴称号</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {unlockedTitles.map((t) => {
                  const equipped = t === displayTitle;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onEquipTitle?.(t)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        equipped
                          ? 'border-[#2b2116] bg-[#2b2116] text-[#fff6e2]'
                          : 'border-[#ddd2bc] bg-[#f8f3e8] text-[#4e3f2b] hover:border-[#b99552]'
                      }`}
                    >
                      {equipped && <Check size={12} aria-hidden="true" />}
                      <span>{t}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {earnedBadges.length > 0 && (
              <div className="mt-5 border-t border-[#e5dcc9] pt-4">
                <h3 className="text-xs font-bold text-[#6e5d45]">典藏纪念徽章</h3>
                <ul className="mt-2.5 grid grid-cols-2 gap-2">
                  {earnedBadges.map((b) => (
                    <li
                      key={b.name}
                      className="flex items-center gap-2 rounded-lg border border-[#e3d9c5] bg-[#f8f3e8] px-2.5 py-2"
                    >
                      <Award size={16} className="shrink-0 text-[#9c6b1c]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#2f2418]">{b.name}</p>
                        <p className="truncate text-[10.5px] text-[#75644e]">{b.source}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </MuseumDialog>
      )}
    </main>
  );
}
