import React, { useEffect, useState } from 'react';
import { preloadCharacterCardCraft } from '../cards/urCraftLoaders';
import { CHARACTER_CATALOG, CHARACTER_MAP } from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { useMuseumGameState } from '../hooks/useMuseumGameState';
import type { CardFinish } from '../types/game';
import { CelebrationOverlay } from './CelebrationOverlay';
import { CharacterCard3D } from './deferredCards';
import { deferredView } from './deferredView';
import { DrawStageView } from './DrawStageView';
import type { HonorsSubTab } from './HonorsAndBondsView';
import { MuseumSettings } from './MuseumSettings';
import { UrTheaterModal } from './UrTheaterModal';

const CollectionVaultView = deferredView(() => import('./CollectionVaultView').then(m => m.CollectionVaultView));
const HonorsAndBondsView = deferredView(() => import('./HonorsAndBondsView').then(m => m.HonorsAndBondsView));
const UrDebugStudioModal = import.meta.env.DEV
  ? deferredView(() => import('./dev/UrDebugStudioModal').then(m => m.UrDebugStudioModal))
  : null;

type PrimaryTab = 'draw' | 'vault' | 'honors';

export const HumanityApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PrimaryTab>('draw');
  const [muted, setMuted] = useState(false);
  const [saveRevision, setSaveRevision] = useState(0);
  const [saveNotice, setSaveNotice] = useState('');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [focusedBondCharId, setFocusedBondCharId] = useState<string | null>(null);
  const [honorsSubTab, setHonorsSubTab] = useState<HonorsSubTab>('achievements');
  const [honorsNavNonce, setHonorsNavNonce] = useState(0);
  const [isRevealBusy, setIsRevealBusy] = useState(false);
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
    setHonorsSubTab('bonds');
    setHonorsNavNonce((n) => n + 1);
    setActiveTab('honors');
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  };

  const handleJumpToConstellation = () => {
    setFocusedBondCharId(null);
    setHonorsSubTab('bonds');
    setHonorsNavNonce((n) => n + 1);
    setActiveTab('honors');
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  };

  const handleJumpToHonors = () => {
    setFocusedBondCharId(null);
    setHonorsSubTab('achievements');
    setHonorsNavNonce((n) => n + 1);
    setActiveTab('honors');
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  };

  const handleOpenGlobalCard = (char: CharacterCardDefinition) => {
    void preloadCharacterCardCraft(char);
    void CharacterCard3D.preload();
    setGlobalInspectChar(char);
    setGlobalInspectFlipped(false);
    soundEngine.playClick();
  };

  const handleSaveReplaced = () => {
    setSaveRevision((value) => value + 1);
    setSaveNotice('');
    setFocusedBondCharId(null);
    setGlobalInspectChar(null);
  };

  const runSaveAction = async (action: () => Promise<void> | undefined) => {
    setSaveNotice('');
    try {
      await action();
    } catch {
      setSaveNotice('馆藏进度暂时无法保存，请重试。');
    }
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
              onPointerEnter={CollectionVaultView.preload}
              onFocus={CollectionVaultView.preload}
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
              onPointerEnter={HonorsAndBondsView.preload}
              onFocus={HonorsAndBondsView.preload}
              onClick={() => {
                setFocusedBondCharId(null);
                if (activeTab !== 'honors') {
                  setHonorsSubTab('achievements');
                }
                setActiveTab('honors');
              }}
              className={`relative px-2.5 max-[359px]:px-1.5 sm:px-5 py-1.5 rounded-full text-[11.5px] sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 sm:gap-1.5 ${
                activeTab === 'honors'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-xs'
                  : 'text-[#665b4c] hover:text-[#1f1912]'
              }`}
            >
              <span>荣誉殿堂</span>
              {game.totalHonorsBadgeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-[#cf3e26] text-white font-mono-archival text-[9.5px] font-extrabold">
                  {game.totalHonorsBadgeCount}
                </span>
              )}
            </button>
          </nav>

          {/* Compact Quiet HUD */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="px-2 sm:px-2.5 py-1 rounded-full bg-[#fbf9f4]/80 border border-[#dfd5c1] font-mono-archival text-[10.5px] sm:text-[11px] font-extrabold text-[#7d540d] whitespace-nowrap">
              🪙 {game.save.coins}
            </div>
            <MuseumSettings
              muted={muted}
              reducedMotion={reducedMotion}
              onToggleSound={() => setMuted((value) => !value)}
              onToggleMotion={() => setReducedMotion((value) => !value)}
              onExportSave={game.exportSaveJson}
              onImportSave={async (raw) => {
                const ok = await game.importSaveJson(raw);
                if (ok) handleSaveReplaced();
                return ok;
              }}
              onResetSave={async () => {
                await game.resetAllSave();
                handleSaveReplaced();
              }}
              onOpenDebug={import.meta.env.DEV ? () => setUrDebugOpen(true) : undefined}
            />
          </div>
        </div>
      </header>
      {saveNotice && (
        <div role="status" className="fixed left-1/2 top-17 z-[100] w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex items-center gap-3 rounded-xl border border-[#d6c9ae] bg-[#fbf9f4] py-2 pl-4 pr-2 text-sm text-[#a04733] shadow-md">
          {saveNotice}
          <button type="button" aria-label="关闭提示" onClick={() => setSaveNotice('')} className="museum-icon-button shrink-0">×</button>
        </div>
      )}

      {/* ================= VIEW 1: MAIN DRAW STAGE ================= */}
      <DrawStageView
        key={`draw-${saveRevision}`}
        active={activeTab === 'draw'}
        coins={game.save.coins}
        rotatingShelfIds={game.save.rotatingShelfIds}
        packInventory={game.save.packInventory}
        recentInventoryPackIds={game.recentInventoryPackIds}
        reducedMotion={reducedMotion}
        canOpenPack={game.canOpenPack}
        stipendAvailable={game.stipendAvailable}
        onOpenPack={game.openPack}
        onRefreshRotating={() => void runSaveAction(game.refreshRotatingShelf)}
        onClaimStipend={() => void runSaveAction(game.claimFreeStipend)}
        onExchangeUnusablePack={(packId) =>
          void runSaveAction(() => game.exchangeUnusablePack(packId))
        }
        onAcknowledgeNewPack={game.acknowledgeNewPack}
        onRevealBusyChange={setIsRevealBusy}
        onJumpToVault={() => setActiveTab('vault')}
        onPreviewNewton={() => {
          void preloadCharacterCardCraft(CHARACTER_MAP['CHAR-001']);
          soundEngine.playClick();
          setDirectReplayChar(CHARACTER_MAP['CHAR-001']);
          setDirectReplayFinish('standard');
        }}
        onOpenUrTheater={() => setUrTheaterOpen(true)}
      />

      {/* ================= VIEW 2: CHARACTER COLLECTION VAULT ================= */}
      {activeTab === 'vault' && (
        <CollectionVaultView
          key={saveRevision}
          ownedCounts={game.save.ownedCounts}
          ownedFinishes={game.save.ownedFinishes}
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
          key={`${saveRevision}-${focusedBondCharId ?? ''}-${honorsNavNonce}`}
          xp={game.save.xp}
          levelInfo={game.levelInfo}
          metrics={game.metrics}
          ownedCounts={game.save.ownedCounts}
          unlockedBondIds={game.unlockedBondIds}
          claimedLevelRewards={game.save.claimedLevelRewards}
          claimedBondIds={game.save.claimedBondIds}
          claimedAchievementIds={game.save.claimedAchievementIds}
          focusedCharacterId={focusedBondCharId}
          initialSubTab={honorsSubTab}
          reducedMotion={reducedMotion}
          seenStarIds={game.save.seenStarIds}
          seenLitBondIds={game.save.seenLitBondIds}
          unlockedTitles={game.unlockedTitles}
          activeTitle={game.activeTitle}
          onEquipTitle={(title) => void runSaveAction(() => game.equipTitle(title))}
          onMarkConstellationSeen={(stars, bonds) =>
            void runSaveAction(() => game.markConstellationSeen(stars, bonds))
          }
          onClaimLevel={(level) => void runSaveAction(() => game.claimLevelReward(level))}
          onClaimBond={(id) => void runSaveAction(() => game.claimBondReward(id))}
          onClaimAchievement={(id) => void runSaveAction(() => game.claimAchievementReward(id))}
          onInspectCharacter={handleOpenGlobalCard}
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

      {/* Unified Achievement, Promotion, Bond & Reward Celebration Queue */}
      <CelebrationOverlay
        events={game.pendingCelebrations}
        paused={isRevealBusy || urTheaterOpen || Boolean(directReplayChar)}
        reducedMotion={reducedMotion}
        onAcknowledge={(event) => void runSaveAction(() => game.acknowledgeCelebration(event))}
        onAcknowledgeAll={() => void runSaveAction(game.acknowledgeAllCelebrations)}
        onClaimAchievement={(id) => void runSaveAction(() => game.claimAchievementReward(id))}
        onClaimBond={(id) => void runSaveAction(() => game.claimBondReward(id))}
        onClaimLevel={(level, equip) => void runSaveAction(() => game.claimLevelReward(level, equip))}
        onJumpToConstellation={handleJumpToConstellation}
        onJumpToHonors={handleJumpToHonors}
      />

      {/* Dev-Mode Exclusive UR Craft & Cinematic Debug Studio */}
      {UrDebugStudioModal && (
        <UrDebugStudioModal
          open={urDebugOpen}
          reducedMotion={reducedMotion}
          onClose={() => setUrDebugOpen(false)}
        />
      )}
    </div>
  );
};
