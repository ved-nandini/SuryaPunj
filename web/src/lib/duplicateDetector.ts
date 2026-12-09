import type { KarmaSubmission, MatrimonialDetails } from '../types/models';
import { isFieldMissingValue, normalizeForBilingualSearch } from './biodataCompleteness.ts';

export interface DuplicateMatchPeer {
  otherId: string;
  otherSerialNo?: string;
  otherName: string;
  otherStatus: KarmaSubmission['status'];
  percent: number;
  matchedFieldsHi: string[];
  matchedFieldsEn: string[];
}

export interface DuplicateSummary {
  bestPercent: number;
  matches: DuplicateMatchPeer[];
}

const HONORIFIC_RE =
  /\b(mr|mrs|ms|miss|dr|smt|shri|late|chi|ku|kumari|kunwar|lt|adv|prof)\b\.?/gi;
const HI_HONORIFIC_RE =
  /(कुंवर|कुमारी|सुश्री|श्रीमती|श्रीमान|श्री|स्व\.|स्वर्गीय|डॉ\.|ठाकुर|सौ\.|चि\.)/g;

function normalizeTextTokens(raw?: string): string[] {
  if (!raw || isFieldMissingValue(raw)) return [];
  const cleaned = raw
    .replace(HI_HONORIFIC_RE, ' ')
    .replace(HONORIFIC_RE, ' ')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  const roman = normalizeForBilingualSearch(cleaned)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/singh/g, 'sin')
    .replace(/sinh/g, 'sin')
    .replace(/aw/g, 'au')
    .replace(/ph/g, 'f')
    .replace(/\s+/g, ' ')
    .trim();
  return roman.split(' ').filter((t) => t.length >= 2);
}

function phoneticSkeleton(token: string): string {
  if (!token) return '';
  const first = token[0];
  const rest = token
    .slice(1)
    .replace(/[aeiouh]/g, '')
    .replace(/(.)\1+/g, '$1');
  return first + rest;
}

function tokensSimilar(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  if (a.length >= 3 && b.length >= 3) {
    const skA = phoneticSkeleton(a);
    const skB = phoneticSkeleton(b);
    if (skA.length >= 3 && (skA === skB || (skA.length >= 4 && skB.length >= 4 && (skA.startsWith(skB) || skB.startsWith(skA))))) {
      return true;
    }
  }
  return false;
}

function candidateNamesMatch(aRaw?: string, bRaw?: string): boolean {
  const aTokens = normalizeTextTokens(aRaw);
  const bTokens = normalizeTextTokens(bRaw);
  if (aTokens.length === 0 || bTokens.length === 0) return false;
  // First (given) name must match so siblings sharing "Singh Chauhan" are not conflated
  return tokensSimilar(aTokens[0], bTokens[0]);
}

function tokensMatch(aRaw?: string, bRaw?: string, minOverlapRatio = 0.6): boolean {
  const aTokens = normalizeTextTokens(aRaw);
  const bTokens = normalizeTextTokens(bRaw);
  if (aTokens.length === 0 || bTokens.length === 0) return false;

  const aJoined = aTokens.join(' ');
  const bJoined = bTokens.join(' ');
  if (aJoined === bJoined) return true;
  if (aJoined.length >= 4 && bJoined.includes(aJoined)) return true;
  if (bJoined.length >= 4 && aJoined.includes(bJoined)) return true;

  let overlap = 0;
  for (const tok of aTokens) {
    if (bTokens.some((bt) => tokensSimilar(tok, bt))) {
      overlap += 1;
    }
  }
  const denom = Math.min(aTokens.length, bTokens.length);
  return denom > 0 && overlap / denom >= minOverlapRatio;
}

function extractPhoneDigits(phone?: string): Set<string> {
  const set = new Set<string>();
  if (!phone || isFieldMissingValue(phone)) return set;
  const compact = phone.replace(/[\s\-(),]/g, '');
  const matches = compact.match(/\d{10,}/g) || [];
  for (const m of matches) {
    set.add(m.slice(-10));
  }
  return set;
}

function phonesOverlap(aPhone?: string, bPhone?: string): boolean {
  const setA = extractPhoneDigits(aPhone);
  const setB = extractPhoneDigits(bPhone);
  if (setA.size === 0 || setB.size === 0) return false;
  for (const num of setA) {
    if (setB.has(num)) return true;
  }
  return false;
}

function normalizeDobParts(dob?: string): { year?: string; dayMonth?: string; full?: string } {
  if (!dob || isFieldMissingValue(dob)) return {};
  const roman = normalizeForBilingualSearch(dob);
  const fullMatch = roman.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (fullMatch) {
    const d = fullMatch[1].padStart(2, '0');
    const m = fullMatch[2].padStart(2, '0');
    const y = fullMatch[3].length === 2 ? `19${fullMatch[3]}` : fullMatch[3];
    return { year: y, dayMonth: `${d}-${m}`, full: `${d}-${m}-${y}` };
  }
  const yearMatch = roman.match(/\b(19\d{2}|20\d{2})\b/);
  return yearMatch ? { year: yearMatch[1] } : {};
}

function dobsMatch(aDob?: string, bDob?: string): boolean {
  const a = normalizeDobParts(aDob);
  const b = normalizeDobParts(bDob);
  if (!a.year || !b.year) return false;
  if (a.full && b.full) return a.full === b.full;
  return a.year === b.year && (!a.dayMonth || !b.dayMonth || a.dayMonth === b.dayMonth);
}

interface DuplicateFieldCheck {
  key: string;
  labelHi: string;
  labelEn: string;
  weight: number;
  hasValue: (m: MatrimonialDetails) => boolean;
  matches: (a: MatrimonialDetails, b: MatrimonialDetails) => boolean;
}

const DUPLICATE_FIELD_CHECKS: DuplicateFieldCheck[] = [
  {
    key: 'candidateName',
    labelHi: 'नाम',
    labelEn: 'Name',
    weight: 25,
    hasValue: (m) => normalizeTextTokens(m.candidateName).length > 0,
    matches: (a, b) => candidateNamesMatch(a.candidateName, b.candidateName),
  },
  {
    key: 'fatherName',
    labelHi: 'पिता का नाम',
    labelEn: 'Father Name',
    weight: 20,
    hasValue: (m) => normalizeTextTokens(m.fatherName).length > 0,
    matches: (a, b) => tokensMatch(a.fatherName, b.fatherName, 0.45),
  },
  {
    key: 'contactPhone',
    labelHi: 'मोबाइल नं.',
    labelEn: 'Phone',
    weight: 20,
    hasValue: (m) => extractPhoneDigits(m.contactPhone).size > 0,
    matches: (a, b) => phonesOverlap(a.contactPhone, b.contactPhone),
  },
  {
    key: 'dobOrAge',
    labelHi: 'जन्मतिथि',
    labelEn: 'DOB',
    weight: 15,
    hasValue: (m) => Boolean(normalizeDobParts(m.dobOrAge).year),
    matches: (a, b) => dobsMatch(a.dobOrAge, b.dobOrAge),
  },
  {
    key: 'motherName',
    labelHi: 'माता का नाम',
    labelEn: 'Mother Name',
    weight: 6,
    hasValue: (m) => normalizeTextTokens(m.motherName).length > 0,
    matches: (a, b) => tokensMatch(a.motherName, b.motherName, 0.6),
  },
  {
    key: 'gotraOrKul',
    labelHi: 'गोत्र',
    labelEn: 'Gotra',
    weight: 4,
    hasValue: (m) => normalizeTextTokens(m.gotraOrKul).length > 0,
    matches: (a, b) => tokensMatch(a.gotraOrKul, b.gotraOrKul, 0.8),
  },
  {
    key: 'mamaGotra',
    labelHi: 'मामा गोत्र',
    labelEn: 'Mama Gotra',
    weight: 3,
    hasValue: (m) => normalizeTextTokens(m.mamaGotra).length > 0,
    matches: (a, b) => tokensMatch(a.mamaGotra, b.mamaGotra, 0.8),
  },
  {
    key: 'education',
    labelHi: 'शिक्षा',
    labelEn: 'Education',
    weight: 3,
    hasValue: (m) => normalizeTextTokens(m.education).length > 0,
    matches: (a, b) => tokensMatch(a.education, b.education, 0.5),
  },
  {
    key: 'cityState',
    labelHi: 'पता',
    labelEn: 'Address',
    weight: 4,
    hasValue: (m) => normalizeTextTokens(m.cityState).length > 0,
    matches: (a, b) => tokensMatch(a.cityState, b.cityState, 0.4),
  },
];

export function compareMatrimonialPair(
  a: MatrimonialDetails,
  b: MatrimonialDetails
): { percent: number; matchedFieldsHi: string[]; matchedFieldsEn: string[] } {
  if (a.gender && b.gender && a.gender !== b.gender) {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }

  let comparableWeight = 0;
  let matchedWeight = 0;
  const matchedKeys = new Set<string>();
  const matchedFieldsHi: string[] = [];
  const matchedFieldsEn: string[] = [];

  for (const check of DUPLICATE_FIELD_CHECKS) {
    if (!check.hasValue(a) || !check.hasValue(b)) continue;
    comparableWeight += check.weight;
    if (check.matches(a, b)) {
      matchedWeight += check.weight;
      matchedKeys.add(check.key);
      matchedFieldsHi.push(check.labelHi);
      matchedFieldsEn.push(check.labelEn);
    }
  }

  if (comparableWeight < 40 || matchedFieldsHi.length < 2) {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }

  const hasIdentitySignal =
    matchedKeys.has('candidateName') ||
    matchedKeys.has('contactPhone') ||
    (matchedKeys.has('fatherName') && matchedKeys.has('dobOrAge'));

  if (!hasIdentitySignal) {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }

  const percent = Math.round((matchedWeight / comparableWeight) * 100);
  return { percent, matchedFieldsHi, matchedFieldsEn };
}

/**
 * Finds all matrimonial profiles that have >= thresholdPercent (default 50%) similarity
 * with at least one other profile in the directory, along with exact matched field labels.
 */
export function computeDirectoryDuplicates(
  profiles: KarmaSubmission[],
  thresholdPercent = 50
): Map<string, DuplicateSummary> {
  const result = new Map<string, DuplicateSummary>();
  const matProfiles = profiles.filter((p) => Boolean(p.matrimonial));

  for (let i = 0; i < matProfiles.length; i += 1) {
    const a = matProfiles[i];
    const matA = a.matrimonial!;
    for (let j = i + 1; j < matProfiles.length; j += 1) {
      const b = matProfiles[j];
      const matB = b.matrimonial!;
      const comparison = compareMatrimonialPair(matA, matB);
      if (comparison.percent < thresholdPercent) continue;

      const addMatch = (
        ownerId: string,
        peer: KarmaSubmission,
        peerMat: MatrimonialDetails
      ) => {
        const current = result.get(ownerId) || { bestPercent: 0, matches: [] };
        current.matches.push({
          otherId: peer.id,
          otherSerialNo: peerMat.serialNo,
          otherName: peerMat.candidateName,
          otherStatus: peer.status,
          percent: comparison.percent,
          matchedFieldsHi: comparison.matchedFieldsHi,
          matchedFieldsEn: comparison.matchedFieldsEn,
        });
        current.matches.sort((x, y) => y.percent - x.percent);
        current.bestPercent = Math.max(current.bestPercent, comparison.percent);
        result.set(ownerId, current);
      };

      addMatch(a.id, b, matB);
      addMatch(b.id, a, matA);
    }
  }

  return result;
}
