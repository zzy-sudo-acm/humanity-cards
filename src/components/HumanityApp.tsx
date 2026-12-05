import React, { useEffect, useState } from 'react';
import { CHARACTER_CATALOG, CHARACTER_MAP } from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { useMuseumGameState } from '../hooks/useMuseumGameState';
import type { CardFinish } from '../types/game';
import { CharacterCard3D } from './CharacterCard3D';
import { CollectionVaultView } from './CollectionVaultView';
import { UrDebugStudioModal } from './dev/UrDebugStudioModal';
import { DrawStageView } from './DrawStageView';
import { HonorsAndBondsView } from './HonorsAndBondsView';
import { UrTheaterModal } from './UrTheaterModal';

type PrimaryTab = 'draw' | 'vault' | 'honors';

/**
 * HUMANITY — 人类群星闪耀时
 * Clean, Sunlit 3-Tab Museum Collectible Game UI:
 * 1. 抽卡展台 (Main Draw Screen — 25 Sculpted 3D Packs, Bidirectional Tear, Seamless Extraction & 6.5s UR Supernova)
 * 2. 人物藏馆 (Collection Vault — 20 Iconic Characters, 3D Inspection & Limit-Break Pentagon Radar)
 * 3. 荣誉与星图 (Curator Level, Achievements Ledger & Interactive Connected-Graph Bond Constellation Map)
 */
export const HumanityApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PrimaryTab>('draw');
  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [focusedBondCharId, setFocusedBondCharId] = useState<string | null>(null);
  const [globalInspectChar, setGlobalInspectChar] = useState<CharacterCardDefinition | null>(null);
  const [globalInspectFlipped, setGlobalInspectFlipped] = useState(false);
  const [urDebugOpen, setUrDebugOpen] = useState(false);
  const [urTheaterOpen, setUrTheaterOpen] = useState(false);
  const [directReplayChar, setDirectReplayChar] = useState<CharacterCardDefinition | null>(null);
  const [directReplayFinish, setDirectReplayFinish] = useState<CardFinish>('standard');

  const game = useMuseumGameState();

  useEffect(() => {
    soundEngine.configure(muted, 0.72);
  }, [muted]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const handleJumpToBondGraph = (characterId: string) => {
    setFocusedBondCharId(characterId);
    setActiveTab('honors');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGlobalCard = (char: CharacterCardDefinition) => {
    setGlobalInspectChar(char);
    setGlobalInspectFlipped(false);
    soundEngine.playClick();
  };

  return (
    <div className="light-museum-table min-h-screen w-full text-[#1e1b17] flex flex-col">
      {/* ================= FLOATING AIRY MUSEUM HEADER (NO HEAVY BOX BORDER ON DRAW TABLE!) ================= */}
      <header
        className={`sticky top-0 z-40 transition-colors ${
          activeTab === 'draw'
            ? 'bg-transparent'
            : 'bg-[#f6f2e9]/92 backdrop-blur-md border-b border-[#dfd6c4]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 max-[359px]:px-2 sm:px-6 h-16 flex items-center justify-between gap-2 max-[359px]:gap-1 sm:gap-3">
          {/* Quiet Brand Mark */}
          <div
            onClick={() => setActiveTab('draw')}
            className="flex items-center gap-2 shrink-0 cursor-pointer opacity-85 hover:opacity-100 transition-opacity"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e7c368] to-[#9c6e1b] flex items-center justify-center text-[#fff9e8] font-display text-xs font-bold shadow-xs shrink-0">
              H
            </div>
            <span className="hidden sm:inline font-display text-xs font-bold tracking-[0.18em] text-[#4d4336]">
              HUMANITY
            </span>
          </div>

          {/* EXACTLY 3 MINIMAL NAVIGATION PILLS (single-line safe down to 360px mobile) */}
          <nav className="flex items-center gap-0.5 sm:gap-1 bg-[#fbf9f4]/82 backdrop-blur-md p-1 rounded-full border border-[#dfd5c1] shadow-[0_4px_16px_rgba(48,38,22,0.06)] shrink-0">
            <button
              type="button"
              data-testid="nav-draw"
              onClick={() => setActiveTab('draw')}
              className={`px-2.5 max-[359px]:px-1.5 sm:px-5 py-1.5 rounded-full text-[11.5px] sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'draw'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-xs'
                  : 'text-[#665b4c] hover:text-[#1f1912]'
              }`}
            >
              抽卡
            </button>
            <button
              type="button"
              data-testid="nav-vault"
              onClick={() => setActiveTab('vault')}
              className={`px-2.5 max-[359px]:px-1.5 sm:px-5 py-1.5 rounded-full text-[11.5px] sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 sm:gap-1.5 ${
                activeTab === 'vault'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-xs'
                  : 'text-[#665b4c] hover:text-[#1f1912]'
              }`}
            >
              <span>藏馆</span>
              <span
                className={`hidden xs:inline sm:inline font-mono-archival text-[10px] ${
                  activeTab === 'vault' ? 'text-[#ffebb3]' : 'text-[#8c7f6c]'
                }`}
              >
                {game.metrics.uniqueOwned}/{CHARACTER_CATALOG.length}
              </span>
            </button>
            <button
              type="button"
              data-testid="nav-honors"
              onClick={() => setActiveTab('honors')}
              className={`relative px-2.5 max-[359px]:px-1.5 sm:px-5 py-1.5 rounded-full text-[11.5px] sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 sm:gap-1.5 ${
                activeTab === 'honors'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-xs'
                  : 'text-[#665b4c] hover:text-[#1f1912]'
              }`}
            >
              <span>星图与成就</span>
              {game.totalHonorsBadgeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-[#cf3e26] text-white font-mono-archival text-[9.5px] font-extrabold">
                  {game.totalHonorsBadgeCount}
                </span>
              )}
            </button>
          </nav>

          {/* Compact Quiet HUD */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {import.meta.env.DEV && (
              <button
                type="button"
                data-testid="btn-open-ur-debug-studio"
                onClick={() => {
                  soundEngine.playClick();
                  setUrDebugOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] border border-[#c99b3c] font-mono-archival text-[10.5px] font-bold text-[#ffebb3] cursor-pointer shadow-xs whitespace-nowrap"
                title="打开开发模式 UR/SSR 卡牌材质与演出调试工坊"
              >
                <span>✦ 卡牌调试</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('honors')}
              className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#fbf9f4]/80 hover:bg-[#fbf9f4] border border-[#dfd5c1] font-mono-archival text-[11px] font-bold text-[#8c6114] cursor-pointer"
              title="查看馆长等级"
            >
              Lv.{game.levelInfo.current.level}
            </button>

            <div className="px-2 sm:px-2.5 py-1 rounded-full bg-[#fbf9f4]/80 border border-[#dfd5c1] font-mono-archival text-[10.5px] sm:text-[11px] font-extrabold text-[#7d540d] whitespace-nowrap">
              🪙 {game.save.coins}
            </div>

            <button
              type="button"
              data-testid="btn-toggle-reduced-motion"
              onClick={() => setReducedMotion((r) => !r)}
              className={`hidden sm:flex w-7 h-7 rounded-full border text-xs items-center justify-center cursor-pointer transition-colors ${
                reducedMotion
                  ? 'bg-[#1f1a14] border-[#1f1a14] text-[#faf5ea]'
                  : 'bg-[#fbf9f4]/80 hover:bg-[#fbf9f4] border-[#dfd5c1] text-[#6d614f]'
              }`}
              title={reducedMotion ? '已开启减少动态效果（点击恢复完整演出）' : '切换减少动态效果'}
              aria-label="切换减少动态效果"
            >
              {reducedMotion ? '◎' : '✦'}
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="w-7 h-7 rounded-full bg-[#fbf9f4]/80 hover:bg-[#fbf9f4] border border-[#dfd5c1] text-xs flex items-center justify-center cursor-pointer shrink-0"
              title={muted ? '开启音效' : '静音'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
      </header>

      {/* ================= VIEW 1: MAIN DRAW STAGE ================= */}
      {activeTab === 'draw' && (
        <DrawStageView
          coins={game.save.coins}
          rotatingShelfIds={game.save.rotatingShelfIds}
          packInventory={game.save.packInventory}
          reducedMotion={reducedMotion}
          canOpenPack={game.canOpenPack}
          stipendAvailable={game.stipendAvailable}
          onOpenPack={game.openPack}
          onRefreshRotating={game.refreshRotatingShelf}
          onClaimStipend={game.claimFreeStipend}
          onJumpToVault={() => setActiveTab('vault')}
          onPreviewNewton={() => {
            soundEngine.playClick();
            setDirectReplayChar(CHARACTER_MAP['CHAR-001']);
            setDirectReplayFinish('standard');
          }}
          onOpenUrTheater={() => setUrTheaterOpen(true)}
        />
      )}

      {/* ================= VIEW 2: CHARACTER COLLECTION VAULT ================= */}
      {activeTab === 'vault' && (
        <CollectionVaultView
          ownedCounts={game.save.ownedCounts}
          ownedFinishes={game.save.ownedFinishes}
          unlockedBondIds={game.unlockedBondIds}
          reducedMotion={reducedMotion}
          onJumpToBondGraph={handleJumpToBondGraph}
          onJumpToDraw={() => setActiveTab('draw')}
          onReplayCinematic={(char, finish) => {
            setDirectReplayChar(char);
            setDirectReplayFinish(finish ?? 'standard');
          }}
        />
      )}

      {/* ================= VIEW 3: HONORS, LEVEL & CONNECTED BOND CONSTELLATION ================= */}
      {activeTab === 'honors' && (
        <HonorsAndBondsView
          xp={game.save.xp}
          levelInfo={game.levelInfo}
          metrics={game.metrics}
          ownedCounts={game.save.ownedCounts}
          unlockedBondIds={game.unlockedBondIds}
          claimedLevelRewards={game.save.claimedLevelRewards}
          claimedBondIds={game.save.claimedBondIds}
          claimedAchievementIds={game.save.claimedAchievementIds}
          focusedCharacterId={focusedBondCharId}
          onClaimLevel={game.claimLevelReward}
          onClaimBond={game.claimBondReward}
          onClaimAchievement={game.claimAchievementReward}
          onInspectCharacter={handleOpenGlobalCard}
          onExportSave={game.exportSaveJson}
          onImportSave={game.importSaveJson}
          onResetSave={game.resetAllSave}
        />
      )}

      {/* Shared 3D Character Inspection Modal (triggered from Bond Constellation Graph) */}
      {globalInspectChar && (
        <div
          onClick={() => setGlobalInspectChar(null)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/86 backdrop-blur-md flex flex-col items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center">
            <CharacterCard3D
              character={globalInspectChar}
              flipped={globalInspectFlipped}
              onFlipChange={setGlobalInspectFlipped}
              size="lg"
              reducedMotion={reducedMotion}
              entryGlint={!reducedMotion}
            />
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setGlobalInspectFlipped((f) => !f);
                }}
                className="px-5 py-2 rounded-full bg-[#1f1a14] text-[#faf5ea] text-xs font-bold cursor-pointer"
              >
                {globalInspectFlipped ? '翻回正面 · 闪卡' : '翻看背面 · 五维突破'}
              </button>
              <button
                type="button"
                onClick={() => setGlobalInspectChar(null)}
                className="px-5 py-2 rounded-full bg-[#fbf9f4] border border-[#d6cab2] text-[#42382b] text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Public Museum UR & SSR Theater + Vault Cinematic Replay (works on GitHub Pages too!) */}
      <UrTheaterModal
        open={urTheaterOpen}
        directPlayCharacter={directReplayChar}
        directPlayFinish={directReplayFinish}
        reducedMotion={reducedMotion}
        onClose={() => {
          setUrTheaterOpen(false);
          setDirectReplayChar(null);
          setDirectReplayFinish('standard');
        }}
      />

      {/* Dev-Mode Exclusive UR Craft & Cinematic Debug Studio */}
      {import.meta.env.DEV && (
        <UrDebugStudioModal
          open={urDebugOpen}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((r) => !r)}
          onClose={() => setUrDebugOpen(false)}
        />
      )}
    </div>
  );
};
