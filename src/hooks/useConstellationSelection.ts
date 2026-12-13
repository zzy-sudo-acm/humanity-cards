import { useMemo } from 'react';
import { CHARACTER_BONDS, CHARACTER_CATALOG, CHARACTER_MAP } from '../data/charactersCatalog';
import {
  CONSTELLATION_NODES, DOMAIN_CLUSTER_LIST, type ConstellationDomain, type StarNode3D,
} from '../engine/constellationLayout';

export const DOMAIN_TOTALS: Record<ConstellationDomain, number> = DOMAIN_CLUSTER_LIST.reduce(
  (acc, c) => {
    acc[c.id] = CHARACTER_CATALOG.filter((ch) => ch.domain === c.id).length;
    return acc;
  },
  {} as Record<ConstellationDomain, number>,
);

export function useConstellationSelection(
  ownedCounts: Record<string, number>,
  unlockedBondIds: Set<string>,
  selectedBondId: string | null,
  selectedCharId: string | null,
) {
  // Compute owned stars & completed bonds (strictly progressive!)
  const ownedStarNodes = useMemo<StarNode3D[]>(() => {
    const list: StarNode3D[] = [];
    for (const c of CHARACTER_CATALOG) {
      if ((ownedCounts[c.id] ?? 0) > 0) {
        const node = CONSTELLATION_NODES[c.id];
        if (node) list.push(node);
      }
    }
    return list;
  }, [ownedCounts]);

  const ownedIdSet = useMemo(() => new Set(ownedStarNodes.map((n) => n.id)), [ownedStarNodes]);

  const domainOwnedCounts = useMemo(() => {
    const counts: Record<ConstellationDomain, number> = {
      math: 0,
      science: 0,
      arts: 0,
      history: 0,
      anomaly: 0,
    };
    for (const n of ownedStarNodes) counts[n.domain] += 1;
    return counts;
  }, [ownedStarNodes]);

  const domainActivityVec = useMemo(() => {
    const arr = new Float32Array(5);
    DOMAIN_CLUSTER_LIST.forEach((c, i) => {
      const total = Math.max(1, DOMAIN_TOTALS[c.id]);
      arr[i] = domainOwnedCounts[c.id] / total;
    });
    return arr;
  }, [domainOwnedCounts]);

  const completedBonds = useMemo(
    () => CHARACTER_BONDS.filter((b) => unlockedBondIds.has(b.id)),
    [unlockedBondIds],
  );

  // Exploration hints: incomplete bonds where player already owns at least 1 member!
  const explorationClueBonds = useMemo(() => {
    return CHARACTER_BONDS.filter((b) => {
      if (unlockedBondIds.has(b.id)) return false;
      return b.characterIds.some((id) => ownedIdSet.has(id));
    }).sort((a, b) => {
      const aHave = a.characterIds.filter((id) => ownedIdSet.has(id)).length;
      const bHave = b.characterIds.filter((id) => ownedIdSet.has(id)).length;
      const aRem = a.characterIds.length - aHave;
      const bRem = b.characterIds.length - bHave;
      return aRem - bRem || bHave - aHave;
    });
  }, [ownedIdSet, unlockedBondIds]);

  const selectedBond = useMemo(
    () => (selectedBondId ? CHARACTER_BONDS.find((b) => b.id === selectedBondId) ?? null : null),
    [selectedBondId],
  );

  const selectedChar = useMemo(
    () => (selectedCharId && ownedIdSet.has(selectedCharId) ? CHARACTER_MAP[selectedCharId] ?? null : null),
    [ownedIdSet, selectedCharId],
  );

  const relatedBondsForSelectedChar = useMemo(() => {
    if (!selectedCharId) return [];
    return CHARACTER_BONDS.filter((b) => b.characterIds.includes(selectedCharId));
  }, [selectedCharId]);

  const highlightedCharSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedBond) {
      selectedBond.characterIds.forEach((id) => {
        if (ownedIdSet.has(id)) set.add(id);
      });
    } else if (selectedCharId && ownedIdSet.has(selectedCharId)) {
      set.add(selectedCharId);
      for (const b of relatedBondsForSelectedChar) {
        if (unlockedBondIds.has(b.id)) {
          b.characterIds.forEach((id) => set.add(id));
        }
      }
    }
    return set;
  }, [ownedIdSet, relatedBondsForSelectedChar, selectedBond, selectedCharId, unlockedBondIds]);

  const highlightedBondSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedBond && unlockedBondIds.has(selectedBond.id)) {
      set.add(selectedBond.id);
    } else if (selectedCharId) {
      for (const b of relatedBondsForSelectedChar) {
        if (unlockedBondIds.has(b.id)) set.add(b.id);
      }
    }
    return set;
  }, [relatedBondsForSelectedChar, selectedBond, selectedCharId, unlockedBondIds]);

  const hasSelection = Boolean(selectedBond || selectedChar);

  return {
    ownedStarNodes, ownedIdSet, domainOwnedCounts, domainActivityVec, completedBonds,
    explorationClueBonds, selectedBond, selectedChar, relatedBondsForSelectedChar,
    highlightedCharSet, highlightedBondSet, hasSelection,
  };
}
