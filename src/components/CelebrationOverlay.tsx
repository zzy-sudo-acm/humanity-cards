import React, { useEffect, useRef } from 'react';
import {
  Award,
  Check,
  Crown,
  Diamond,
  Network,
  PackageOpen,
  Scissors,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { PACK_MAP } from '../config/packs';
import { CHARACTER_MAP } from '../data/charactersCatalog';
import { soundEngine } from '../engine/soundEngine';
import type { MuseumCelebrationEvent } from '../types/events';
import { PackThumbnail } from './PackThumbnail';

interface CelebrationOverlayProps {
  events: MuseumCelebrationEvent[];
  paused: boolean;
  reducedMotion?: boolean;
  onAcknowledge: (event: MuseumCelebrationEvent) => void;
  onAcknowledgeAll: () => void;
  onClaimAchievement: (id: string) => void;
  onClaimBond: (id: string) => void;
  onClaimLevel: (level: number, equip: boolean) => void;
  onJumpToConstellation?: () => void;
  onJumpToHonors?: () => void;
}

const ICON_MAP = {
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

function isModalEvent(event: MuseumCelebrationEvent): boolean {
  return (
    event.kind === 'achievement_major' ||
    event.kind === 'achievement_grand' ||
    event.kind === 'level_promotion' ||
    event.kind === 'bond_lit'
  );
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  events,
  paused,
  reducedMotion = false,
  onAcknowledge,
  onAcknowledgeAll,
  onClaimAchievement,
  onClaimBond,
  onClaimLevel,
  onJumpToConstellation,
  onJumpToHonors,
}) => {
  const active = paused ? null : events[0] ?? null;
  const remainingCount = Math.max(0, events.length - 1);
  const lastPlayedUidRef = useRef<string | null>(null);
  const hoverPauseRef = useRef<string | null>(null);

  // Trigger appropriate synthesized audio cue once per surfaced celebration event
  useEffect(() => {
    if (!active) return;
    if (lastPlayedUidRef.current === active.uid) return;
    lastPlayedUidRef.current = active.uid;

    if (active.kind === 'achievement_grand') {
      soundEngine.playGrandMonumentFanfare();
    } else if (active.kind === 'level_promotion') {
      soundEngine.playPromotionFanfare();
    } else if (active.kind === 'bond_lit') {
      soundEngine.playBondLitChord();
    } else if (active.kind === 'achievement_major') {
      soundEngine.playAchievementChime('major');
    } else if (active.kind === 'achievement_minor') {
      soundEngine.playAchievementChime('minor');
    }
  }, [active]);

  // Auto-dismiss lightweight toasts gracefully after 4.4s (unless hovered)
  useEffect(() => {
    if (!active || isModalEvent(active)) return;
    const timer = window.setInterval(() => {
      if (hoverPauseRef.current !== active.uid) {
        onAcknowledge(active);
      }
    }, 4400);
    return () => window.clearInterval(timer);
  }, [active, onAcknowledge]);

  // Escape key dismissal for ceremonial modals
  useEffect(() => {
    if (!active || !isModalEvent(active)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onAcknowledge(active);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onAcknowledge]);

  if (!active) return null;

  const rewardPack = active.rewardPackId ? PACK_MAP[active.rewardPackId] : undefined;
  const BadgeIcon =
    (active.badgeIcon && ICON_MAP[active.badgeIcon as keyof typeof ICON_MAP]) || Award;

  const handleDirectClaim = () => {
    soundEngine.playClick();
    if (active.achievementId) onClaimAchievement(active.achievementId);
    else if (active.bondId) onClaimBond(active.bondId);
    else if (active.levelNum !== undefined) onClaimLevel(active.levelNum, active.kind === 'level_promotion');
  };

  // =========================================================================
  // 1. LIGHTWEIGHT RIBBON TOAST (Minor Achievement / Reward Claimed)
  // =========================================================================
  if (!isModalEvent(active)) {
    const isMinorAch = active.kind === 'achievement_minor';
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid={`celebration-toast-${active.kind}`}
        onMouseEnter={() => {
          hoverPauseRef.current = active.uid;
        }}
        onMouseLeave={() => {
          hoverPauseRef.current = null;
        }}
        className="fixed top-[4.5rem] right-3 left-3 sm:left-auto sm:right-5 z-[85] sm:w-[23.5rem] rounded-2xl border border-[#d9c496] bg-[#fdfaf2]/96 px-4 py-3 shadow-[0_14px_34px_rgba(48,36,16,0.18)] backdrop-blur-md flex items-start gap-3"
      >
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#cfa854] bg-[#fff5d6] text-[#8a5d0c]"
        >
          {isMinorAch ? <BadgeIcon size={17} strokeWidth={1.8} /> : <Check size={17} strokeWidth={2.2} />}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8c6014]">
              {isMinorAch ? '成就解锁' : '奖励入藏'}
            </span>
            {remainingCount > 0 && (
              <span className="font-mono-archival text-[10px] text-[#8a7a60]">
                +{remainingCount}
              </span>
            )}
          </div>
          <div className="text-sm font-bold text-[#1e1913] truncate">{active.title}</div>
          <p className="mt-0.5 text-xs text-[#665843] leading-snug line-clamp-2">
            {active.description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            {active.rewardCoins ? (
              <span className="rounded bg-[#f6efe0] px-1.5 py-0.5 text-[#7c530c]">
                +{active.rewardCoins} 币
              </span>
            ) : null}
            {active.rewardXp ? (
              <span className="rounded bg-[#f6efe0] px-1.5 py-0.5 text-[#5c4b34]">
                +{active.rewardXp} XP
              </span>
            ) : null}
            {rewardPack && (
              <span className="rounded bg-[#fff3cc] px-1.5 py-0.5 text-[#85570a]">
                赠「{rewardPack.name}」
              </span>
            )}
            {isMinorAch && active.canClaimNow && (
              <button
                type="button"
                data-testid="btn-toast-claim"
                onClick={handleDirectClaim}
                className="ml-auto rounded-full bg-[#1f1a14] px-2.5 py-0.5 text-[11px] font-bold text-[#fff4d6] hover:bg-[#362b1c] cursor-pointer"
              >
                领取
              </button>
            )}
            {!isMinorAch && onJumpToHonors && active.rewardTitle && (
              <button
                type="button"
                onClick={() => {
                  onAcknowledge(active);
                  onJumpToHonors();
                }}
                className="ml-auto text-[11px] font-bold text-[#8a5d0c] underline cursor-pointer"
              >
                查看称号
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          aria-label="关闭通知"
          onClick={() => onAcknowledge(active)}
          className="shrink-0 rounded-full p-1 text-[#7a6b55] hover:bg-[#efe6d4] hover:text-[#1f1912] cursor-pointer"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    );
  }

  // =========================================================================
  // 2. GRAND MONUMENT COMMEMORATIVE CEREMONY (Supreme Achievements / Lv.18)
  // =========================================================================
  if (active.kind === 'achievement_grand') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={active.title}
        data-testid="celebration-modal-grand"
        className="fixed inset-0 z-[95] flex items-center-safe overflow-y-auto overscroll-contain justify-center bg-[#090c14]/90 p-4 backdrop-blur-md"
      >
        <div className="relative w-full max-w-lg overflow-hidden rounded-[26px] border border-[#e3be68]/75 bg-gradient-to-b from-[#171c29] via-[#121622] to-[#0c0f18] p-7 sm:p-9 text-center text-[#fbf3df] shadow-[0_32px_90px_rgba(0,0,0,0.68)]">
          {/* Subtle Astrolabe Crest Backdrop */}
          <svg
            viewBox="0 0 320 320"
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 opacity-[0.16] ${
              reducedMotion ? '' : 'ur-astrolabe-cw'
            }`}
            fill="none"
          >
            <circle cx="160" cy="160" r="142" stroke="#f0ca72" strokeWidth="1.2" strokeDasharray="5 7" />
            <circle cx="160" cy="160" r="106" stroke="#f0ca72" strokeWidth="0.9" />
            <ellipse cx="160" cy="160" rx="142" ry="52" stroke="#f0ca72" strokeWidth="0.8" />
            <ellipse cx="160" cy="160" rx="52" ry="142" stroke="#f0ca72" strokeWidth="0.8" />
          </svg>

          <div className="relative z-10 flex flex-col items-center">
            <span className="inline-flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#f2cb72] bg-gradient-to-br from-[#f8dfa0] via-[#cc9834] to-[#7a5310] text-[#221504] shadow-[0_0_36px_rgba(242,203,114,0.42)]">
              <Crown size={36} strokeWidth={1.65} aria-hidden="true" />
            </span>

            <p className="mt-5 font-mono-archival text-[11px] tracking-[0.26em] text-[#e8c673]">
              {active.subtitle ?? '至高纪念荣衔'}
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-[0.06em] text-[#fff6dc]">
              {active.title}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#d9ccb0]">
              {active.description}
            </p>

            {/* Commemorative Title & Badge Plaque */}
            {(active.rewardTitle || active.rewardBadgeName) && (
              <div className="mt-5 w-full rounded-2xl border border-[#e3be68]/40 bg-white/[0.04] px-4 py-3.5">
                {active.rewardTitle && (
                  <div className="text-xs text-[#cbb88d]">
                    永恒称号：
                    <strong className="ml-1 text-sm text-[#ffebb3]">「{active.rewardTitle}」</strong>
                  </div>
                )}
                {active.rewardBadgeName && (
                  <div className="mt-1 text-xs text-[#cbb88d]">
                    纪念徽章：
                    <strong className="ml-1 text-[#f2cf7c]">{active.rewardBadgeName}</strong>
                  </div>
                )}
              </div>
            )}

            {/* Honorary Coins / XP */}
            {(active.rewardCoins || active.rewardXp) && (
              <div className="mt-4 flex flex-wrap justify-center gap-2 font-mono-archival text-xs font-bold text-[#ffebb3]">
                {active.rewardCoins ? (
                  <span className="rounded-full border border-[#e3be68]/45 bg-[#2a2113] px-3 py-1">
                    +{active.rewardCoins} 馆藏币
                  </span>
                ) : null}
                {active.rewardXp ? (
                  <span className="rounded-full border border-[#e3be68]/45 bg-[#2a2113] px-3 py-1">
                    +{active.rewardXp} XP
                  </span>
                ) : null}
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              {active.canClaimNow ? (
                <button
                  type="button"
                  data-testid="btn-ceremony-claim"
                  onClick={handleDirectClaim}
                  className="rounded-full bg-gradient-to-r from-[#e5bc5b] to-[#c48c24] px-6 py-2.5 text-sm font-extrabold text-[#1e1406] shadow-md hover:brightness-105 cursor-pointer"
                >
                  领取至高荣衔并铭刻
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAcknowledge(active)}
                  className="rounded-full bg-[#e5bc5b] px-6 py-2.5 text-sm font-extrabold text-[#1e1406] cursor-pointer"
                >
                  铭刻此纪念
                </button>
              )}
              {remainingCount > 0 && (
                <button
                  type="button"
                  onClick={onAcknowledgeAll}
                  className="rounded-full border border-white/25 px-4 py-2 text-xs font-semibold text-[#dfd3b8] hover:bg-white/10 cursor-pointer"
                >
                  收起其余 ({remainingCount})
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. CURATOR PROMOTION CERTIFICATE (Lv.2 -> Lv.17)
  // =========================================================================
  if (active.kind === 'level_promotion') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={active.title}
        data-testid="celebration-modal-promotion"
        onClick={() => onAcknowledge(active)}
        className="fixed inset-0 z-[92] flex items-center-safe overflow-y-auto overscroll-contain justify-center bg-[#281e12]/65 p-4 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md rounded-[22px] border-2 border-[#c8a252] bg-[#fbf7eb] p-6 sm:p-7 text-center text-[#1f1912] shadow-[0_28px_72px_rgba(32,22,10,0.34)]"
        >
          {/* Inner certificate frame rule */}
          <div className="pointer-events-none absolute inset-2.5 rounded-[14px] border border-[#dfc58a]" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#a83b28] bg-gradient-to-br from-[#c94a34] to-[#872416] font-display text-base font-extrabold text-[#fff4dc] shadow-md">
              Lv.{active.levelNum}
            </div>

            <div className="mt-3 font-mono-archival text-[10.5px] tracking-[0.22em] text-[#8c6419] font-semibold">
              馆长晋升委任证书
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-[0.04em] text-[#1e1913]">
              {active.rewardTitle ?? active.title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#5c4f3d]">
              {active.description}
            </p>

            {/* Rewards showcase with authentic PackThumbnail if a pack is awarded */}
            <div className="mt-4 w-full rounded-2xl border border-[#e3d4b4] bg-[#f4ede0] p-3.5 flex items-center justify-center gap-4">
              {rewardPack && (
                <PackThumbnail
                  pack={rewardPack}
                  size="sm"
                  reducedMotion={reducedMotion}
                />
              )}
              <div className="text-left text-xs space-y-1">
                {active.rewardCoins ? (
                  <div className="font-bold text-[#7c530c]">+{active.rewardCoins} 馆藏币</div>
                ) : null}
                {rewardPack && (
                  <div className="font-bold text-[#2b2217]">赠「{rewardPack.name}」×1</div>
                )}
                {active.rewardBadgeName && (
                  <div className="font-semibold text-[#5a3c16]">
                    纪念徽章：{active.rewardBadgeName}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {active.canClaimNow ? (
                <button
                  type="button"
                  data-testid="btn-ceremony-claim"
                  onClick={handleDirectClaim}
                  className="rounded-full bg-[#1f1a14] hover:bg-[#352a1d] px-5 py-2.5 text-xs font-bold text-[#ffefc2] cursor-pointer"
                >
                  领取晋升礼并佩戴称号
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAcknowledge(active)}
                  className="rounded-full bg-[#1f1a14] px-5 py-2.5 text-xs font-bold text-[#ffefc2] cursor-pointer"
                >
                  收下委任证书
                </button>
              )}
              {remainingCount > 0 ? (
                <button
                  type="button"
                  onClick={onAcknowledgeAll}
                  className="rounded-full border border-[#d6c8ad] bg-[#fbf9f4] px-3.5 py-2 text-xs font-semibold text-[#5a4e3d] hover:bg-[#efe7d7] cursor-pointer"
                >
                  收起其余 ({remainingCount})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAcknowledge(active)}
                  className="rounded-full border border-[#d6c8ad] bg-[#fbf9f4] px-3.5 py-2 text-xs font-semibold text-[#5a4e3d] hover:bg-[#efe7d7] cursor-pointer"
                >
                  稍后处理
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. BOND LIT OBSERVATORY CEREMONY
  // =========================================================================
  if (active.kind === 'bond_lit') {
    const members = (active.memberIds ?? []).map((id) => CHARACTER_MAP[id]).filter(Boolean);
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`羁绊点亮：${active.title}`}
        data-testid="celebration-modal-bond"
        onClick={() => onAcknowledge(active)}
        className="fixed inset-0 z-[92] flex items-center-safe overflow-y-auto overscroll-contain justify-center bg-[#0c1220]/75 p-4 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md rounded-[22px] border border-[#d9b86c]/65 bg-gradient-to-b from-[#131b2c] to-[#0d121f] p-6 sm:p-7 text-center text-[#f7eedb] shadow-[0_26px_70px_rgba(0,0,0,0.5)]"
        >
          <div className="font-mono-archival text-[10.5px] tracking-[0.22em] text-[#e8c673]">
            文明星链已点亮
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-[0.04em] text-[#fff6df]">
            {active.title}
          </h2>

          {/* Connected member stars portrait strip */}
          <div className="relative mt-5 flex items-center justify-center gap-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-12 right-12 top-1/2 h-[1.5px] -translate-y-1/2"
              style={{
                background: `linear-gradient(90deg, transparent, ${active.accentColor ?? '#f2c866'}, transparent)`,
              }}
            />
            {members.map((m) => (
              <div key={m.id} className="relative z-10 flex flex-col items-center">
                <img
                  src={m.portraitUrl}
                  alt={m.name}
                  className="h-12 w-12 rounded-full border-2 border-[#f2cb72] object-cover object-top shadow-md"
                />
                <span className="mt-1 text-[10.5px] font-semibold text-[#e6dac0]">
                  {m.name.split('·').pop()}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#c6d0e2] line-clamp-3">
            {active.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-[#ffebb3]">
            {active.rewardCoins ? (
              <span className="rounded-full border border-[#e3be68]/40 bg-white/[0.06] px-2.5 py-0.5">
                +{active.rewardCoins} 馆藏币
              </span>
            ) : null}
            {active.rewardXp ? (
              <span className="rounded-full border border-[#e3be68]/40 bg-white/[0.06] px-2.5 py-0.5">
                +{active.rewardXp} XP
              </span>
            ) : null}
            {rewardPack && (
              <span className="rounded-full border border-[#e3be68]/50 bg-[#2c2212] px-2.5 py-0.5">
                赠「{rewardPack.name}」
              </span>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {active.canClaimNow && (
              <button
                type="button"
                data-testid="btn-ceremony-claim"
                onClick={handleDirectClaim}
                className="rounded-full bg-[#e5bc5b] hover:bg-[#f0cc75] px-5 py-2 text-xs font-extrabold text-[#1e1406] cursor-pointer"
              >
                立即领取羁绊奖励
              </button>
            )}
            {onJumpToConstellation && (
              <button
                type="button"
                onClick={() => {
                  onAcknowledge(active);
                  onJumpToConstellation();
                }}
                className="rounded-full border border-[#e3be68]/55 px-4 py-2 text-xs font-bold text-[#ffebb3] hover:bg-white/10 cursor-pointer"
              >
                前往星图观赏
              </button>
            )}
            {remainingCount > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold text-[#c5cedd] hover:bg-white/10 cursor-pointer"
              >
                收起其余 ({remainingCount})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. MAJOR / HIDDEN ACHIEVEMENT MEDALLION CEREMONY
  // =========================================================================
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`成就达成：${active.title}`}
      data-testid="celebration-modal-major"
      onClick={() => onAcknowledge(active)}
      className="fixed inset-0 z-[92] flex items-center-safe overflow-y-auto overscroll-contain justify-center bg-[#281e12]/62 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[22px] border border-[#d6b66d] bg-[#fbf8f0] p-6 sm:p-7 text-center text-[#1f1912] shadow-[0_26px_68px_rgba(40,28,12,0.28)]"
      >
        <div className="flex flex-col items-center">
          <span className="honors-medal honors-medal-unlocked" aria-hidden="true">
            <BadgeIcon size={32} strokeWidth={1.6} />
          </span>

          <div className="mt-3.5 font-mono-archival text-[10.5px] tracking-[0.2em] text-[#8f6416] font-semibold">
            {active.subtitle ?? '重要馆藏荣誉达成'}
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#1f1912]">{active.title}</h2>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#5c4f3d]">
            {active.description}
          </p>

          <div className="mt-4 w-full rounded-2xl border border-[#e3d5b7] bg-[#f5efe2] p-3.5 flex items-center justify-center gap-4">
            {rewardPack && (
              <PackThumbnail pack={rewardPack} size="sm" reducedMotion={reducedMotion} />
            )}
            <div className="text-left text-xs space-y-1">
              <div className="font-bold text-[#7c530c]">
                +{active.rewardCoins ?? 0} 馆藏币 · +{active.rewardXp ?? 0} XP
              </div>
              {rewardPack && (
                <div className="font-bold text-[#2b2217]">赠「{rewardPack.name}」×1</div>
              )}
              {active.rewardTitle && (
                <div className="font-semibold text-[#5a3c16]">
                  解锁称号：「{active.rewardTitle}」
                </div>
              )}
              {active.rewardBadgeName && (
                <div className="font-semibold text-[#5a3c16]">
                  专属徽章：{active.rewardBadgeName}
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {active.canClaimNow ? (
              <button
                type="button"
                data-testid="btn-ceremony-claim"
                onClick={handleDirectClaim}
                className="rounded-full bg-[#1f1a14] hover:bg-[#352a1d] px-5 py-2.5 text-xs font-bold text-[#ffefc2] cursor-pointer"
              >
                立即领取成就奖励
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onAcknowledge(active)}
                className="rounded-full bg-[#1f1a14] px-5 py-2.5 text-xs font-bold text-[#ffefc2] cursor-pointer"
              >
                收下徽章
              </button>
            )}
            {remainingCount > 0 ? (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="rounded-full border border-[#d6c8ad] bg-[#fbf9f4] px-3.5 py-2 text-xs font-semibold text-[#5a4e3d] hover:bg-[#efe7d7] cursor-pointer"
              >
                收起其余 ({remainingCount})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onAcknowledge(active)}
                className="rounded-full border border-[#d6c8ad] bg-[#fbf9f4] px-3.5 py-2 text-xs font-semibold text-[#5a4e3d] hover:bg-[#efe7d7] cursor-pointer"
              >
                继续
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
