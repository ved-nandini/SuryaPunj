import { formatCandidateDisplayName } from './biodataCompleteness.ts';
import type { KarmaSubmission } from '../types/models.ts';

export type DirectorySortMode =
  | 'shuffled'
  | 'newest_first'
  | 'oldest_first'
  | 'name_asc'
  | 'name_desc'
  | 'serial';

export function buildShuffleOrderMap(ids: string[], rng: () => number = Math.random): Record<string, number> {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const rankMap: Record<string, number> = {};
  copy.forEach((id, idx) => {
    rankMap[id] = idx;
  });
  return rankMap;
}

function compareSerialNumbers(a: KarmaSubmission, b: KarmaSubmission): number {
  const sa = Number.parseInt(a.matrimonial?.serialNo || '', 10);
  const sb = Number.parseInt(b.matrimonial?.serialNo || '', 10);
  const hasA = Number.isFinite(sa);
  const hasB = Number.isFinite(sb);
  if (hasA && hasB && sa !== sb) return sa - sb;
  if (hasA && !hasB) return -1;
  if (!hasA && hasB) return 1;
  return b.createdAt.localeCompare(a.createdAt);
}

export function sortDirectorySubmissions(
  items: KarmaSubmission[],
  mode: DirectorySortMode,
  shuffleRankMap: Record<string, number> = {}
): KarmaSubmission[] {
  const list = [...items];
  switch (mode) {
    case 'newest_first':
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'oldest_first':
      return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    case 'name_asc':
      return list.sort((a, b) => {
        const na = formatCandidateDisplayName(a.matrimonial?.candidateName) || a.matrimonial?.candidateName || '';
        const nb = formatCandidateDisplayName(b.matrimonial?.candidateName) || b.matrimonial?.candidateName || '';
        return na.localeCompare(nb, 'hi', { sensitivity: 'base' });
      });
    case 'name_desc':
      return list.sort((a, b) => {
        const na = formatCandidateDisplayName(a.matrimonial?.candidateName) || a.matrimonial?.candidateName || '';
        const nb = formatCandidateDisplayName(b.matrimonial?.candidateName) || b.matrimonial?.candidateName || '';
        return nb.localeCompare(na, 'hi', { sensitivity: 'base' });
      });
    case 'serial':
      return list.sort(compareSerialNumbers);
    case 'shuffled':
    default:
      return list.sort((a, b) => {
        const ra = shuffleRankMap[a.id];
        const rb = shuffleRankMap[b.id];
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return 1;
        if (rb !== undefined) return -1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }
}

export function sortByManualPositions<T extends { id: string }>(
  items: T[],
  manualPosMap: Record<string, number>
): T[] {
  const entries = Object.entries(manualPosMap).filter(
    ([, pos]) => Number.isFinite(pos) && pos >= 1
  );
  if (entries.length === 0) return items;
  const posById = new Map<string, number>(entries);
  return [...items].sort((a, b) => {
    const pa = posById.get(a.id);
    const pb = posById.get(b.id);
    if (pa !== undefined && pb !== undefined) return pa - pb;
    if (pa !== undefined) return -1;
    if (pb !== undefined) return 1;
    return 0;
  });
}
