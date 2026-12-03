import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACKS, PACK_MAP, PACK_SHELF_CATEGORY_META, PACK_TIER_META } from '../config/packs';
import { NEWTON_CHARACTER } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import type { PackDefinition, PackId, PackMaterialStyle, PackShelfCategory } from '../types/game';
import { CharacterCard3D } from './CharacterCard3D';
import { NewtonRevealCinematic } from './NewtonRevealCinematic';
import {
  getPackShimmerMeta,
  TactilePack3D,
  type TearDirection,
  type TearStatusSnapshot,
} from './TactilePack3D';

type ShowcaseTab = 'reveal' | 'packs' | 'newton';
type CategoryFilter = 'all' | PackShelfCategory;

const MATERIAL_LABELS: Record<PackMaterialStyle, string> = {
  'foil-obsidian': '金属压纹铝箔',
  'kraft-vellum': '牛皮宣纸 · 火漆封',
  'velvet-box': '丝绒烫金硬匣',
  'brushed-gold': '24K 拉丝金砖壳',
  'prismatic-holo': '铂金全息衍射箔',
  'static-bag-404': '404 防静电警示袋',
  'marble-stone': '古典石碑柱纹套',
  'singularity-void': '黑洞奇点暗物质匣',
};

const CATEGORY_ORDER: PackShelfCategory[] = [
  'permanent',
  'rotating',
  'level',
  'achievement',
  'mystery',
];

const FEATURED_REVEAL_PACK_IDS: PackId[] = [
  'domain-math-science',
  'craft-holo-prism',
  'craft-gilded-atelier',
  'mystery-singularity',
];

export const DesignShowcaseApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('reveal');
  const [muted, setMuted] = useState(false);

  // Reveal Studio state (tear pack -> Newton UR 4-act cinematic!)
  const [revealPackId, setRevealPackId] = useState<PackId>('domain-math-science');
  const [revealPhase, setRevealPhase] = useState<'pack' | 'cinematic'>('pack');
  const [revealResetKey, setRevealResetKey] = useState(0);
  const [revealDemoRip, setRevealDemoRip] = useState<{ id: number; direction: TearDirection } | null>(null);
  const [revealTearStatus, setRevealTearStatus] = useState<TearStatusSnapshot>({
    progress: 0,
    direction: null,
    tornOff: false,
    isTearing: false,
  });
  const launchTimerRef = useRef<number | null>(null);

  // 25-Pack Gallery & Modal Inspector state
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [newtonFlipped, setNewtonFlipped] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [demoRip, setDemoRip] = useState<{ id: number; direction: TearDirection } | null>(null);
  const [tearStatus, setTearStatus] = useState<TearStatusSnapshot>({
    progress: 0,
    direction: null,
    tornOff: false,
    isTearing: false,
  });

  useEffect(() => {
    soundEngine.configure(muted, 0.72);
  }, [muted]);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  const sortedPacks = useMemo(
    () => [...PACKS].sort((a, b) => a.catalogOrder - b.catalogOrder),
    []
  );

  const visiblePacks = useMemo(
    () =>
      categoryFilter === 'all'
        ? sortedPacks
        : sortedPacks.filter((p) => p.shelfCategory === categoryFilter),
    [categoryFilter, sortedPacks]
  );

  const selectedPack = useMemo(
    () => sortedPacks.find((p) => p.id === selectedPackId) ?? null,
    [selectedPackId, sortedPacks]
  );

  const featuredRevealPack = PACK_MAP[revealPackId] ?? sortedPacks[0];

  const handleRevealPackTorn = useCallback(() => {
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
    }
    // Brief 440ms beat letting player see the golden card edge peek out of the torn foil before launch!
    launchTimerRef.current = window.setTimeout(() => {
      setRevealPhase('cinematic');
      launchTimerRef.current = null;
    }, 440);
  }, []);

  const resetRevealToPack = useCallback(() => {
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    setRevealPhase('pack');
    setRevealDemoRip(null);
    setRevealResetKey((k) => k + 1);
    setRevealTearStatus({ progress: 0, direction: null, tornOff: false, isTearing: false });
  }, []);

  const switchRevealPack = (id: PackId) => {
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    setRevealPackId(id);
    setRevealPhase('pack');
    setRevealDemoRip(null);
    setRevealResetKey((k) => k + 1);
  };

  const openInspector = useCallback((pack: PackDefinition) => {
    setSelectedPackId(pack.id);
    setDemoRip(null);
    setResetKey((k) => k + 1);
    setTearStatus({ progress: 0, direction: null, tornOff: false, isTearing: false });
  }, []);

  const closeInspector = useCallback(() => {
    setSelectedPackId(null);
    setDemoRip(null);
  }, []);

  const launchNewtonFromModal = () => {
    if (!selectedPack) return;
    setRevealPackId(selectedPack.id);
    closeInspector();
    setActiveTab('reveal');
    setRevealPhase('cinematic');
  };

  const stepPack = useCallback(
    (delta: number) => {
      if (!selectedPack) return;
      const idx = sortedPacks.findIndex((p) => p.id === selectedPack.id);
      if (idx < 0) return;
      const next = sortedPacks[(idx + delta + sortedPacks.length) % sortedPacks.length];
      openInspector(next);
    },
    [openInspector, selectedPack, sortedPacks]
  );

  useEffect(() => {
    if (!selectedPack) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeInspector();
      else if (e.key === 'ArrowLeft') stepPack(-1);
      else if (e.key === 'ArrowRight') stepPack(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeInspector, selectedPack, stepPack]);

  const triggerDemoRip = (direction: TearDirection) => {
    setDemoRip((prev) => ({ id: (prev?.id ?? 0) + 1, direction }));
  };

  const handleReseal = () => {
    setDemoRip(null);
    setResetKey((k) => k + 1);
  };

  const getGuaranteeSummary = (pack: PackDefinition): string[] => {
    const notes: string[] = [];
    const slots = pack.poolRule.guaranteedSlots ?? [];
    for (const slot of slots) {
      if (slot.minRarity) {
        notes.push(`保底 ${slot.count} 位 ${slot.minRarity}+ 人物`);
      }
    }
    if (pack.poolRule.isMysteryWrapper) {
      notes.push('撕开后揭晓隐藏卡池');
    }
    if (pack.poolRule.favoredEvent === 'historical_echo') {
      notes.push('高概率触发历史人物羁绊同包重逢');
    } else if (pack.poolRule.favoredEvent === 'archive_leak') {
      notes.push('高概率触发异常档案彩蛋');
    }
    if (notes.length === 0) {
      notes.push('全池均衡随机抽取');
    }
    return notes;
  };

  const renderPackTile = (pack: PackDefinition) => {
    const tierMeta = PACK_TIER_META[pack.tier];
    const catMeta = PACK_SHELF_CATEGORY_META[pack.shelfCategory];
    const shimmerMeta = getPackShimmerMeta(pack);

    return (
      <div
        key={pack.id}
        data-testid={`pack-card-${pack.id}`}
        onClick={() => openInspector(pack)}
        className="group relative rounded-[16px] bg-[#fbf9f3]/92 border border-[#dfd6c3] hover:border-[#b88a34] p-4 flex flex-col items-center transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(58,44,24,0.14)] cursor-pointer"
      >
        <div className="w-full flex items-center justify-between text-[10px] font-mono-archival mb-3">
          <span className="text-[#8a7f6d] font-semibold">
            #{String(pack.catalogOrder).padStart(2, '0')} · {pack.visual.serialCode}
          </span>
          <span
            className="px-2 py-0.5 rounded-full font-semibold"
            style={{
              color: tierMeta.color,
              backgroundColor: `${tierMeta.color}14`,
              border: `1px solid ${tierMeta.color}38`,
            }}
          >
            {pack.cardsPerPack}张 · {tierMeta.label}
          </span>
        </div>

        <div className="py-1.5">
          <TactilePack3D
            pack={pack}
            size="sm"
            displayOnly
            onClickDisplay={() => openInspector(pack)}
          />
        </div>

        <div className="w-full mt-4 pt-3 border-t border-[#e8e0cf] text-center">
          <h3 className="text-[14px] font-bold text-[#1f1a14] tracking-[0.02em] line-clamp-1">
            {pack.name}
          </h3>
          <p className="text-[11px] text-[#6d6355] mt-1 line-clamp-1">{pack.tagline}</p>

          <div className="mt-2.5 flex items-center justify-between gap-1 text-[10px]">
            {shimmerMeta.badgeLabel ? (
              <span
                className="px-2 py-0.5 rounded font-semibold truncate"
                style={{
                  color: shimmerMeta.badgeColor,
                  backgroundColor: `${shimmerMeta.badgeColor}14`,
                  border: `1px solid ${shimmerMeta.badgeColor}38`,
                }}
              >
                {shimmerMeta.badgeLabel}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-[#f1ebdc] text-[#5c5040] border border-[#e0d6c2] truncate">
                {MATERIAL_LABELS[pack.visual.material]}
              </span>
            )}
            <span
              className="shrink-0 font-mono-archival font-semibold"
              style={{ color: catMeta.color }}
            >
              {pack.cost > 0 ? `${pack.cost} 币` : '限定获赠'}
            </span>
          </div>
        </div>

        <div className="mt-2.5 text-[10.5px] font-medium text-[#997125] opacity-75 group-hover:opacity-100 transition-opacity">
          点击放大 · 左右双向试撕 →
        </div>
      </div>
    );
  };

  return (
    <div className="light-museum-table min-h-screen w-full text-[#1e1b17] flex flex-col">
      {/* ================= CLEAN LIGHT EDITORIAL TOP BAR ================= */}
      <header className="sticky top-0 z-40 bg-[#f6f2e9]/92 backdrop-blur-md border-b border-[#dfd6c4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#e7c368] to-[#9c6e1b] flex items-center justify-center text-[#fff9e8] font-display text-sm font-bold shadow-sm shrink-0">
              H
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm sm:text-base font-bold tracking-[0.16em] text-[#1e1913]">
                  HUMANITY
                </span>
                <span className="hidden md:inline text-xs text-[#8a7d68]">·</span>
                <span className="hidden md:inline text-xs sm:text-sm font-semibold text-[#544a3c] truncate">
                  人类群星闪耀时
                </span>
              </div>
              <p className="hidden sm:block text-[10.5px] text-[#7a6f5e] tracking-[0.04em] truncate">
                纯人物典藏美学展陈 · UR 出卡演出 · 3D 浮雕卡包
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Clean 3-Tab Museum Switcher */}
            <nav className="flex items-center gap-1 bg-[#ebe4d4] p-1 rounded-full border border-[#d9ceb8]">
              <button
                type="button"
                data-testid="tab-reveal"
                onClick={() => setActiveTab('reveal')}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  activeTab === 'reveal'
                    ? 'bg-[#1f1a14] text-[#faf5ea] shadow-sm'
                    : 'text-[#5e5446] hover:text-[#1f1912]'
                }`}
              >
                ✦ 抽出牛顿演出
              </button>
              <button
                type="button"
                data-testid="tab-packs"
                onClick={() => setActiveTab('packs')}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  activeTab === 'packs'
                    ? 'bg-[#fbf9f4] text-[#1f1912] shadow-sm border border-[#d6c9ae]'
                    : 'text-[#5e5446] hover:text-[#1f1912]'
                }`}
              >
                全套卡包 (25)
              </button>
              <button
                type="button"
                data-testid="tab-newton"
                onClick={() => setActiveTab('newton')}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  activeTab === 'newton'
                    ? 'bg-[#fbf9f4] text-[#1f1912] shadow-sm border border-[#d6c9ae]'
                    : 'text-[#5e5446] hover:text-[#1f1912]'
                }`}
              >
                牛顿样卡
              </button>
            </nav>

            {/* Compact Sound Toggle */}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="px-2.5 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d9ceb8] text-xs font-medium text-[#52483b] cursor-pointer"
              title={muted ? '开启音效' : '静音'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
      </header>

      {/* ================= TAB 1 (DEFAULT): NEWTON UR REVEAL STUDIO ================= */}
      {activeTab === 'reveal' && (
        revealPhase === 'cinematic' ? (
          <NewtonRevealCinematic
            sourcePackName={featuredRevealPack.name}
            onBackToPack={resetRevealToPack}
          />
        ) : (
          <main className="flex-1 flex flex-col items-center justify-center px-4 py-7 sm:py-9">
            <div className="text-center max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#efe7d4] border border-[#d9c8a0] font-mono-archival text-[10.5px] tracking-[0.2em] uppercase text-[#8f661d] font-semibold">
                UR CINEMATIC PREVIEW · PRINCIPIA 1687
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1f1912] mt-2 tracking-[0.03em]">
                撕开卡包 · 体验抽出牛顿 (UR) 专属演出
              </h1>
              <p className="text-xs sm:text-[13.5px] text-[#665c4e] mt-1.5 leading-relaxed">
                按住顶部封条<strong className="text-[#1f1912]">向左或向右撕开</strong>，即可无缝进入四幕牛顿 UR 降临动画（引力坍缩 → 三棱镜七色分光 → 群星爆裂 3D 翻入 → 博物馆殿堂定格），也可点击下方按钮直接播放。
              </p>
            </div>

            {/* Featured 4-Pack Quick Switcher */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              {FEATURED_REVEAL_PACK_IDS.map((pid) => {
                const p = PACK_MAP[pid];
                if (!p) return null;
                const active = revealPackId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => switchRevealPack(pid)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15] shadow-xs'
                        : 'bg-[#fbf9f4] text-[#5e5446] border-[#d8ceb8] hover:border-[#b58c38]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            {/* Live Tear Prompt Pill with generous headroom */}
            <div
              data-testid="reveal-tear-banner"
              className={`mt-5 mb-11 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                revealTearStatus.tornOff
                  ? 'bg-[#fef6e4] text-[#9c6311] border-[#e6c47a]'
                  : revealTearStatus.progress > 0.01
                    ? 'bg-[#fef6e4] text-[#9c6311] border-[#e6c47a]'
                    : 'bg-[#fbf9f4] text-[#5c5244] border-[#ddd2bc]'
              }`}
            >
              {revealTearStatus.tornOff
                ? '✦ 检测到 UR 群星波动，正在降临……'
                : revealTearStatus.progress > 0.01
                  ? revealTearStatus.direction === 'rtl'
                    ? `右 → 左 撕开中 ${Math.round(revealTearStatus.progress * 100)}%`
                    : `左 → 右 撕开中 ${Math.round(revealTearStatus.progress * 100)}%`
                  : '按住卡包顶部封条，向左或向右撕开抽出牛顿'}
            </div>

            {/* 3D Sculpted Interactive Pack Ready to Rip into Newton UR! */}
            <div className="py-1">
              <TactilePack3D
                pack={featuredRevealPack}
                size="md"
                leakRarity="UR"
                resetKey={revealResetKey}
                demoRipCommand={revealDemoRip}
                onTearStateChange={setRevealTearStatus}
                onTearComplete={handleRevealPackTorn}
              />
            </div>

            {/* Direct Launch & Quick-Rip Controls */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-testid="btn-play-newton-reveal"
                onClick={() => setRevealPhase('cinematic')}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#241d14] via-[#362814] to-[#241d14] hover:from-[#332718] hover:to-[#332718] text-[#ffefc2] border border-[#c99b3c] text-sm font-bold tracking-[0.04em] shadow-[0_12px_28px_rgba(44,32,14,0.24)] transition-all cursor-pointer"
              >
                ✦ 直接播放：抽出牛顿 UR 演出
              </button>

              <button
                type="button"
                data-testid="btn-rip-into-newton"
                onClick={() =>
                  setRevealDemoRip((prev) => ({
                    id: (prev?.id ?? 0) + 1,
                    direction: (prev?.id ?? 0) % 2 === 0 ? 'ltr' : 'rtl',
                  }))
                }
                className="px-4 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#f0e9da] border border-[#d6cab2] text-xs sm:text-[13px] font-semibold text-[#3f3629] transition-colors cursor-pointer"
              >
                自动撕包 → 抽出牛顿
              </button>
            </div>
          </main>
        )
      )}

      {/* ================= TAB 2: ALL 25 PACKS GALLERY ================= */}
      {activeTab === 'packs' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
          <div className="pb-6 border-b border-[#dfd6c4]">
            <div>
              <div className="font-mono-archival text-[11px] tracking-[0.22em] uppercase text-[#997125] font-semibold">
                PACK ARCHIVE · 25 COLLECTIBLE EDITIONS
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-[0.03em] text-[#1e1913] mt-1">
                25 款人物卡包全览与撕包工坊
              </h1>
              <p className="text-xs sm:text-[13.5px] text-[#665c4e] mt-1.5 max-w-3xl leading-relaxed">
                每款卡包均采用<strong className="text-[#1f1912]">真 3D 多层挤出立体浮雕徽章</strong>与 8 种实体封装材质，高阶、全息、鎏金、404 异常及奇点卡包附带
                <strong className="text-[#1f1912]">闪卡级动态流光与悬空星芒</strong>。点击任意卡包即可放大试撕并触发牛顿 UR 演出。
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-[#211c15] text-[#faf6ec] border-[#211c15] shadow-sm'
                    : 'bg-[#fbf9f4] text-[#5e5446] border-[#d8ceb8] hover:border-[#b58c38]'
                }`}
              >
                全部 ({PACKS.length})
              </button>
              {CATEGORY_ORDER.map((cat) => {
                const meta = PACK_SHELF_CATEGORY_META[cat];
                const count = PACKS.filter((p) => p.shelfCategory === cat).length;
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'text-white shadow-sm'
                        : 'bg-[#fbf9f4] text-[#5e5446] border-[#d8ceb8] hover:border-[#b58c38]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: meta.color, borderColor: meta.color }
                        : undefined
                    }
                  >
                    {meta.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {categoryFilter === 'all' ? (
            <div className="space-y-10 mt-7">
              {CATEGORY_ORDER.map((cat) => {
                const meta = PACK_SHELF_CATEGORY_META[cat];
                const groupPacks = sortedPacks.filter((p) => p.shelfCategory === cat);
                return (
                  <section key={cat}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        <h2 className="text-lg font-bold text-[#1f1a14] tracking-[0.03em]">
                          {meta.name}
                        </h2>
                        <span className="font-mono-archival text-[10.5px] tracking-[0.16em] uppercase text-[#8b7f6c]">
                          {meta.englishName} · {groupPacks.length} 款
                        </span>
                      </div>
                      <p className="text-xs text-[#6f6557]">{meta.description}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                      {groupPacks.map(renderPackTile)}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {visiblePacks.map(renderPackTile)}
            </div>
          )}
        </main>
      )}

      {/* ================= TAB 3: LOCKED-IN NEWTON UR BENCHMARK CARD ================= */}
      {activeTab === 'newton' && (
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-10">
          <div className="text-center mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-[#efe7d4] border border-[#d9c8a0] font-mono-archival text-[10.5px] tracking-[0.2em] uppercase text-[#8f661d] font-semibold">
              LOCKED CHARACTER AESTHETIC · UR BENCHMARK
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1f1912] mt-2">
              人物卡定调标准 · 艾萨克·牛顿 (UR)
            </h1>
            <p className="text-xs sm:text-[13px] text-[#6a6052] mt-1">
              已封装为可复用组件与数据结构，后续新增人物将统一沿用此光效、五维突破雷达与流光天赋规格。
            </p>
          </div>

          <CharacterCard3D
            character={NEWTON_CHARACTER}
            flipped={newtonFlipped}
            onFlipChange={setNewtonFlipped}
            size="lg"
          />

          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playCardFlip();
                setNewtonFlipped((f) => !f);
              }}
              className="px-6 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#332a1f] text-[#faf5ea] text-sm font-semibold tracking-[0.04em] shadow-[0_10px_24px_rgba(31,26,20,0.2)] transition-all cursor-pointer"
            >
              {newtonFlipped ? '翻回正面 · 肖像与流光闪卡' : '翻到背面 · 档案与五维属性图'}
            </button>
          </div>
        </main>
      )}

      {/* ================= BRIGHT-MODE PACK INSPECTOR & BIDIRECTIONAL TEAR MODAL ================= */}
      {selectedPack && (
        <div
          data-testid="pack-inspector-modal"
          onClick={closeInspector}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/84 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl rounded-[22px] bg-[#fbf9f4] border border-[#d6cab2] shadow-[0_28px_72px_rgba(44,34,20,0.24)] overflow-hidden my-auto"
          >
            <div className="px-5 sm:px-6 py-3.5 bg-[#f4efe4] border-b border-[#e2d8c5] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono-archival text-xs font-bold text-[#8c6722]">
                  #{String(selectedPack.catalogOrder).padStart(2, '0')} / 25
                </span>
                <span className="text-[#c9bda6]">|</span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                  style={{
                    color: PACK_SHELF_CATEGORY_META[selectedPack.shelfCategory].color,
                    backgroundColor: `${PACK_SHELF_CATEGORY_META[selectedPack.shelfCategory].color}15`,
                  }}
                >
                  {PACK_SHELF_CATEGORY_META[selectedPack.shelfCategory].name}
                </span>
                <span className="text-sm font-bold text-[#1f1912] truncate">
                  {selectedPack.name}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => stepPack(-1)}
                  className="px-2.5 py-1 rounded-lg bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d9ceb8] text-xs font-medium text-[#4a4135] cursor-pointer"
                  title="上一款卡包 (←)"
                >
                  ← 上一款
                </button>
                <button
                  type="button"
                  onClick={() => stepPack(1)}
                  className="px-2.5 py-1 rounded-lg bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d9ceb8] text-xs font-medium text-[#4a4135] cursor-pointer"
                  title="下一款卡包 (→)"
                >
                  下一款 →
                </button>
                <button
                  type="button"
                  data-testid="close-pack-modal"
                  onClick={closeInspector}
                  className="ml-1 w-8 h-8 rounded-lg bg-[#fbf9f4] hover:bg-[#ebe3d2] border border-[#d9ceb8] text-[#4a4135] font-bold flex items-center justify-center cursor-pointer"
                  aria-label="关闭"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-7 light-museum-table px-5 py-7 sm:py-8 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#e2d8c5]">
                <div
                  data-testid="tear-status-banner"
                  className={`mb-12 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    tearStatus.tornOff
                      ? 'bg-[#edf7f2] text-[#176b54] border-[#a8dec8]'
                      : tearStatus.progress > 0.01
                        ? 'bg-[#fef6e4] text-[#9c6311] border-[#e6c47a]'
                        : 'bg-[#fbf9f4] text-[#5c5244] border-[#ddd2bc]'
                  }`}
                >
                  {tearStatus.tornOff
                    ? `✦ 已完全撕开（${tearStatus.direction === 'rtl' ? '右 → 左' : '左 → 右'}）`
                    : tearStatus.progress > 0.01
                      ? tearStatus.direction === 'rtl'
                        ? `右 → 左 渐进裂开 ${Math.round(tearStatus.progress * 100)}%（左侧保持合好）`
                        : `左 → 右 渐进裂开 ${Math.round(tearStatus.progress * 100)}%（右侧保持合好）`
                      : '按住顶部封条，向右或向左拖拽测试渐进裂开'}
                </div>

                <div className="pt-3 pb-2">
                  <TactilePack3D
                    pack={selectedPack}
                    size="md"
                    resetKey={resetKey}
                    demoRipCommand={demoRip}
                    onTearStateChange={setTearStatus}
                  />
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  {tearStatus.tornOff ? (
                    <>
                      <button
                        type="button"
                        onClick={launchNewtonFromModal}
                        className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#241d14] to-[#3a2a12] text-[#ffefc2] border border-[#c99b3c] text-xs font-bold shadow-sm cursor-pointer"
                      >
                        ✦ 抽出卡牌 · 触发牛顿 UR 演出
                      </button>
                      <button
                        type="button"
                        data-testid="btn-reseal"
                        onClick={handleReseal}
                        className="px-4 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d6c9ae] text-xs font-semibold text-[#3a3125] cursor-pointer"
                      >
                        重新封口
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-testid="btn-demo-ltr"
                        onClick={() => triggerDemoRip('ltr')}
                        className="px-3.5 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#f2ead8] border border-[#d6c9ae] text-xs font-semibold text-[#3a3125] shadow-xs transition-colors cursor-pointer"
                      >
                        演示：左 → 右撕开
                      </button>
                      <button
                        type="button"
                        data-testid="btn-demo-rtl"
                        onClick={() => triggerDemoRip('rtl')}
                        className="px-3.5 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#f2ead8] border border-[#d6c9ae] text-xs font-semibold text-[#3a3125] shadow-xs transition-colors cursor-pointer"
                      >
                        演示：右 → 左撕开
                      </button>
                      <button
                        type="button"
                        data-testid="btn-reseal"
                        onClick={handleReseal}
                        disabled={tearStatus.progress === 0}
                        className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          tearStatus.progress > 0
                            ? 'bg-[#1f1a14] hover:bg-[#362d22] text-[#faf5ea] cursor-pointer shadow-sm'
                            : 'bg-[#e8e1d2] text-[#9b907e] cursor-not-allowed'
                        }`}
                      >
                        重新封口
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="md:col-span-5 p-5 sm:p-6 flex flex-col justify-between bg-[#fbf9f4]">
                <div>
                  <div className="font-mono-archival text-[10.5px] tracking-[0.18em] uppercase text-[#997125] font-semibold">
                    {selectedPack.englishName}
                  </div>
                  <h2 className="text-2xl font-bold text-[#1e1913] mt-1">
                    {selectedPack.name}
                  </h2>
                  <p className="text-xs font-semibold text-[#755a28] mt-1">
                    {selectedPack.tagline}
                  </p>

                  <p className="mt-4 text-[13px] text-[#4a4135] leading-relaxed">
                    {selectedPack.description}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#f4efe4] border border-[#e3dac7] p-3">
                      <div className="text-[10px] font-mono-archival text-[#8a7d69] uppercase">
                        单包人物数
                      </div>
                      <div className="text-base font-bold text-[#1e1913] mt-0.5">
                        {selectedPack.cardsPerPack} 位人物
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f4efe4] border border-[#e3dac7] p-3">
                      <div className="text-[10px] font-mono-archival text-[#8a7d69] uppercase">
                        封装材质
                      </div>
                      <div className="text-xs font-bold text-[#1e1913] mt-1">
                        {MATERIAL_LABELS[selectedPack.visual.material]}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f4efe4] border border-[#e3dac7] p-3">
                      <div className="text-[10px] font-mono-archival text-[#8a7d69] uppercase">
                        规格档位
                      </div>
                      <div className="text-xs font-bold text-[#1e1913] mt-1">
                        {PACK_TIER_META[selectedPack.tier].label} · {selectedPack.visual.serialCode}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f4efe4] border border-[#e3dac7] p-3">
                      <div className="text-[10px] font-mono-archival text-[#8a7d69] uppercase">
                        定价 / 获取
                      </div>
                      <div className="text-xs font-bold text-[#946818] mt-1">
                        {selectedPack.cost > 0 ? `${selectedPack.cost} 馆藏币` : '升级 / 成就免费获赠'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-[#f7f3ea] border border-[#e5dcc9] p-3.5 space-y-2">
                    <div className="text-[11px] font-bold text-[#594b36]">卡池保底与特色</div>
                    <div className="flex flex-wrap gap-1.5">
                      {getGuaranteeSummary(selectedPack).map((note) => (
                        <span
                          key={note}
                          className="px-2.5 py-0.5 rounded-full bg-[#fffdf8] border border-[#ded3bc] text-[11px] text-[#3f3629] font-medium"
                        >
                          ✦ {note}
                        </span>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-[#e8e0cf] text-[11.5px] text-[#6d6253]">
                      获取途径：<span className="text-[#292219] font-medium">{selectedPack.obtainHint}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#e7dfd0] text-[11px] text-[#857a68] flex items-center justify-between">
                  <span>支持键盘 ← / → 切换卡包</span>
                  <span>ESC 关闭</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
