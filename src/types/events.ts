import type { PackId } from './game';

export type CelebrationKind =
  | 'achievement_minor'
  | 'achievement_major'
  | 'achievement_grand'
  | 'level_promotion'
  | 'bond_lit'
  | 'reward_claimed';

export interface MuseumCelebrationEvent {
  uid: string;
  kind: CelebrationKind;
  priority: number;
  title: string;
  subtitle?: string;
  description: string;
  badgeIcon?: string;
  accentColor?: string;
  /** Entity identifiers for direct actions & acknowledgment */
  achievementId?: string;
  bondId?: string;
  levelNum?: number;
  /** Rewards preview or granted summary */
  rewardCoins?: number;
  rewardXp?: number;
  rewardPackId?: PackId;
  rewardTitle?: string;
  rewardBadgeName?: string;
  /** True if a pack reward was automatically converted to archival coins due to pool completion */
  convertedFromPackName?: string;
  /** Member IDs for bond celebration portraits */
  memberIds?: string[];
  /** Whether the reward is still unclaimed and can be claimed directly inside the ceremony */
  canClaimNow?: boolean;
}
