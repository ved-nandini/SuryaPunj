import type { KarmaSubmission, MatrimonialDetails, SubmissionType } from '../types/models';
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

export interface DuplicateCheckHit {
  existingId: string;
  refCode: string;
  status: KarmaSubmission['status'];
  percent: number;
  matchedFieldsHi: string[];
  matchedFieldsEn: string[];
}

export interface DuplicateFingerprintDoc {
  submissionId: string;
  refCode: string;
  formType: SubmissionType;
  status: KarmaSubmission['status'];
  createdAt: string;
  lookupKeys: string[];
  phoneHashes: string[];
  nameHashes: string[];
  fatherHashes: string[];
  motherHashes: string[];
  dobHash: string | null;
  gotraHashes: string[];
  mamaGotraHashes: string[];
  educationHashes: string[];
  addressHashes: string[];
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
    // Split common compound Hindi suffixes like सुरेन्द्रसिंह -> surendra sin, राजेन्द्रकुमार -> rajendra kumar
    .replace(/([a-z]{3,})(singh|sinh|kumar|kumari|devi|bai|kunwar|kanwar)\b/g, '$1 $2')
    .replace(/\bsingh\b|\bsinh\b|singh|sinh/g, 'sin')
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
    if (
      skA.length >= 3 &&
      (skA === skB ||
        (skA.length >= 4 && skB.length >= 4 && (skA.startsWith(skB) || skB.startsWith(skA))))
    ) {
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
  b: MatrimonialDetails,
  options?: { ignoreGenderMismatch?: boolean }
): { percent: number; matchedFieldsHi: string[]; matchedFieldsEn: string[] } {
  if (!options?.ignoreGenderMismatch && a.gender && b.gender && a.gender !== b.gender) {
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

interface GenericWeightedField {
  key: string;
  labelHi: string;
  labelEn: string;
  weight: number;
  kind: 'name' | 'tokens' | 'phone';
  minRatio?: number;
  getValue: (sub: Pick<KarmaSubmission, 'formType' | 'studentAward' | 'samajGaurav' | 'enquiry'>) => string | undefined;
}

const GENERIC_FORM_CHECKS: Record<Exclude<SubmissionType, 'matrimonial'>, GenericWeightedField[]> = {
  meritorious_student: [
    { key: 'name', labelHi: 'विद्यार्थी नाम', labelEn: 'Student Name', weight: 35, kind: 'name', getValue: (s) => s.studentAward?.studentName },
    { key: 'phone', labelHi: 'मोबाइल नं.', labelEn: 'Phone', weight: 30, kind: 'phone', getValue: (s) => s.studentAward?.contactPhone },
    { key: 'parent', labelHi: 'अभिभावक नाम', labelEn: 'Parent Name', weight: 20, kind: 'tokens', minRatio: 0.5, getValue: (s) => s.studentAward?.parentName },
    { key: 'place', labelHi: 'विद्यालय / जिला', labelEn: 'School / District', weight: 15, kind: 'tokens', minRatio: 0.4, getValue: (s) => [s.studentAward?.schoolName, s.studentAward?.district].filter(Boolean).join(' ') },
  ],
  samaj_gaurav: [
    { key: 'name', labelHi: 'नामांकित नाम', labelEn: 'Nominee Name', weight: 35, kind: 'name', getValue: (s) => s.samajGaurav?.nomineeName },
    { key: 'phone', labelHi: 'मोबाइल नं.', labelEn: 'Phone', weight: 30, kind: 'phone', getValue: (s) => s.samajGaurav?.contactPhone },
    { key: 'field', labelHi: 'कार्य क्षेत्र', labelEn: 'Field', weight: 15, kind: 'tokens', minRatio: 0.5, getValue: (s) => s.samajGaurav?.field },
    { key: 'place', labelHi: 'जिला / क्षेत्र', labelEn: 'District', weight: 20, kind: 'tokens', minRatio: 0.5, getValue: (s) => s.samajGaurav?.district },
  ],
  enquiry: [
    { key: 'name', labelHi: 'नाम', labelEn: 'Name', weight: 35, kind: 'name', getValue: (s) => s.enquiry?.fullName },
    { key: 'phone', labelHi: 'मोबाइल नं.', labelEn: 'Phone', weight: 40, kind: 'phone', getValue: (s) => s.enquiry?.phone },
    { key: 'place', labelHi: 'पता / शहर', labelEn: 'City / Address', weight: 25, kind: 'tokens', minRatio: 0.5, getValue: (s) => s.enquiry?.city },
  ],
};

function compareGenericSubmissionPair(
  a: Pick<KarmaSubmission, 'formType' | 'studentAward' | 'samajGaurav' | 'enquiry'>,
  b: Pick<KarmaSubmission, 'formType' | 'studentAward' | 'samajGaurav' | 'enquiry'>
): { percent: number; matchedFieldsHi: string[]; matchedFieldsEn: string[] } {
  if (a.formType !== b.formType || a.formType === 'matrimonial') {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }
  const checks = GENERIC_FORM_CHECKS[a.formType];
  let comparableWeight = 0;
  let matchedWeight = 0;
  const matchedKeys = new Set<string>();
  const matchedFieldsHi: string[] = [];
  const matchedFieldsEn: string[] = [];

  for (const chk of checks) {
    const valA = chk.getValue(a);
    const valB = chk.getValue(b);
    const hasA = chk.kind === 'phone' ? extractPhoneDigits(valA).size > 0 : normalizeTextTokens(valA).length > 0;
    const hasB = chk.kind === 'phone' ? extractPhoneDigits(valB).size > 0 : normalizeTextTokens(valB).length > 0;
    if (!hasA || !hasB) continue;

    comparableWeight += chk.weight;
    const isMatch =
      chk.kind === 'phone'
        ? phonesOverlap(valA, valB)
        : chk.kind === 'name'
          ? candidateNamesMatch(valA, valB)
          : tokensMatch(valA, valB, chk.minRatio ?? 0.5);
    if (isMatch) {
      matchedWeight += chk.weight;
      matchedKeys.add(chk.key);
      matchedFieldsHi.push(chk.labelHi);
      matchedFieldsEn.push(chk.labelEn);
    }
  }

  if (comparableWeight < 50 || matchedFieldsHi.length < 2) {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }
  if (!matchedKeys.has('name') && !matchedKeys.has('phone')) {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }

  return {
    percent: Math.round((matchedWeight / comparableWeight) * 100),
    matchedFieldsHi,
    matchedFieldsEn,
  };
}

/**
 * Checks a candidate submission payload against a pool of existing submissions
 * (blocking >= 60% cross-script Hindi/English matches even if gender differs).
 */
export function checkSubmissionAgainstPool(
  candidate: Pick<KarmaSubmission, 'formType' | 'matrimonial' | 'studentAward' | 'samajGaurav' | 'enquiry'>,
  existingPool: KarmaSubmission[],
  thresholdPercent = 60
): DuplicateCheckHit | null {
  let bestHit: DuplicateCheckHit | null = null;

  for (const existing of existingPool) {
    if (existing.status === 'rejected') continue;
    if (existing.formType !== candidate.formType) continue;

    const comparison =
      candidate.formType === 'matrimonial' && candidate.matrimonial && existing.matrimonial
        ? compareMatrimonialPair(candidate.matrimonial, existing.matrimonial, {
            ignoreGenderMismatch: true,
          })
        : compareGenericSubmissionPair(candidate, existing);

    if (comparison.percent < thresholdPercent) continue;

    if (!bestHit || comparison.percent > bestHit.percent) {
      bestHit = {
        existingId: existing.id,
        refCode: existing.refCode,
        status: existing.status,
        percent: comparison.percent,
        matchedFieldsHi: comparison.matchedFieldsHi,
        matchedFieldsEn: comparison.matchedFieldsEn,
      };
    }
  }

  return bestHit;
}

async function sha256Hex16(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function hashTextTokens(raw?: string, includeFirstPrefix = false): Promise<string[]> {
  const tokens = normalizeTextTokens(raw);
  if (tokens.length === 0) return [];
  const rawKeys = new Set<string>();
  tokens.forEach((tok, idx) => {
    rawKeys.add(`t:${tok}`);
    const sk = phoneticSkeleton(tok);
    if (sk.length >= 3) rawKeys.add(`sk:${sk}`);
    if (tok.length >= 4) rawKeys.add(`p4:${tok.slice(0, 4)}`);
    if (includeFirstPrefix && idx === 0 && tok.length >= 3) {
      rawKeys.add(`fn:${sk.length >= 3 ? sk : tok}`);
    }
  });
  return Promise.all([...rawKeys].map((k) => sha256Hex16(k)));
}

async function hashPhoneDigits(phone?: string): Promise<string[]> {
  const digits = extractPhoneDigits(phone);
  if (digits.size === 0) return [];
  return Promise.all([...digits].map((d) => sha256Hex16(`ph:${d}`)));
}

async function hashDob(dob?: string): Promise<string | null> {
  const parts = normalizeDobParts(dob);
  const key = parts.full || parts.year;
  if (!key) return null;
  return sha256Hex16(`dob:${key}`);
}

export async function buildDuplicateFingerprint(
  submission: Pick<
    KarmaSubmission,
    'id' | 'refCode' | 'formType' | 'status' | 'createdAt' | 'matrimonial' | 'studentAward' | 'samajGaurav' | 'enquiry'
  >
): Promise<DuplicateFingerprintDoc> {
  let nameRaw: string | undefined;
  let fatherRaw: string | undefined;
  let motherRaw: string | undefined;
  let dobRaw: string | undefined;
  let gotraRaw: string | undefined;
  let mamaGotraRaw: string | undefined;
  let educationRaw: string | undefined;
  let addressRaw: string | undefined;
  let phoneRaw: string | undefined;

  if (submission.formType === 'matrimonial' && submission.matrimonial) {
    const m = submission.matrimonial;
    nameRaw = m.candidateName;
    fatherRaw = m.fatherName;
    motherRaw = m.motherName;
    dobRaw = m.dobOrAge;
    gotraRaw = m.gotraOrKul;
    mamaGotraRaw = m.mamaGotra;
    educationRaw = m.education;
    addressRaw = m.cityState;
    phoneRaw = m.contactPhone;
  } else if (submission.formType === 'meritorious_student' && submission.studentAward) {
    const s = submission.studentAward;
    nameRaw = s.studentName;
    fatherRaw = s.parentName;
    addressRaw = [s.schoolName, s.district].filter(Boolean).join(' ');
    phoneRaw = s.contactPhone;
  } else if (submission.formType === 'samaj_gaurav' && submission.samajGaurav) {
    const g = submission.samajGaurav;
    nameRaw = g.nomineeName;
    educationRaw = g.field;
    addressRaw = g.district;
    phoneRaw = g.contactPhone;
  } else if (submission.enquiry) {
    const e = submission.enquiry;
    nameRaw = e.fullName;
    addressRaw = e.city;
    phoneRaw = e.phone;
  }

  const [
    phoneHashes,
    nameHashes,
    fatherHashes,
    motherHashes,
    dobHash,
    gotraHashes,
    mamaGotraHashes,
    educationHashes,
    addressHashes,
  ] = await Promise.all([
    hashPhoneDigits(phoneRaw),
    hashTextTokens(nameRaw, true),
    hashTextTokens(fatherRaw),
    hashTextTokens(motherRaw),
    hashDob(dobRaw),
    hashTextTokens(gotraRaw),
    hashTextTokens(mamaGotraRaw),
    hashTextTokens(educationRaw),
    hashTextTokens(addressRaw),
  ]);

  const lookupKeys = Array.from(
    new Set([
      ...phoneHashes,
      ...nameHashes.slice(0, 4),
      ...(dobHash ? [dobHash] : []),
    ])
  ).slice(0, 10);

  return {
    submissionId: submission.id,
    refCode: submission.refCode,
    formType: submission.formType,
    status: submission.status,
    createdAt: submission.createdAt,
    lookupKeys,
    phoneHashes,
    nameHashes,
    fatherHashes,
    motherHashes,
    dobHash,
    gotraHashes,
    mamaGotraHashes,
    educationHashes,
    addressHashes,
  };
}

function hashOverlapRatio(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setB = new Set(b);
  let hits = 0;
  for (const h of a) {
    if (setB.has(h)) hits += 1;
  }
  // Because each token produces ~2-3 hash variants, divide by min array length
  return hits / Math.min(a.length, b.length);
}

export function compareDuplicateFingerprints(
  candidate: DuplicateFingerprintDoc,
  existing: DuplicateFingerprintDoc
): { percent: number; matchedFieldsHi: string[]; matchedFieldsEn: string[] } {
  if (candidate.formType !== existing.formType) {
    return { percent: 0, matchedFieldsHi: [], matchedFieldsEn: [] };
  }

  const specs: {
    key: string;
    labelHi: string;
    labelEn: string;
    weight: number;
    hasA: boolean;
    hasB: boolean;
    isMatch: boolean;
  }[] =
    candidate.formType === 'matrimonial'
      ? [
          {
            key: 'candidateName',
            labelHi: 'नाम',
            labelEn: 'Name',
            weight: 25,
            hasA: candidate.nameHashes.length > 0,
            hasB: existing.nameHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.nameHashes, existing.nameHashes) >= 0.34,
          },
          {
            key: 'fatherName',
            labelHi: 'पिता का नाम',
            labelEn: 'Father Name',
            weight: 20,
            hasA: candidate.fatherHashes.length > 0,
            hasB: existing.fatherHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.fatherHashes, existing.fatherHashes) >= 0.3,
          },
          {
            key: 'contactPhone',
            labelHi: 'मोबाइल नं.',
            labelEn: 'Phone',
            weight: 20,
            hasA: candidate.phoneHashes.length > 0,
            hasB: existing.phoneHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.phoneHashes, existing.phoneHashes) > 0,
          },
          {
            key: 'dobOrAge',
            labelHi: 'जन्मतिथि',
            labelEn: 'DOB',
            weight: 15,
            hasA: Boolean(candidate.dobHash),
            hasB: Boolean(existing.dobHash),
            isMatch: Boolean(candidate.dobHash && existing.dobHash && candidate.dobHash === existing.dobHash),
          },
          {
            key: 'motherName',
            labelHi: 'माता का नाम',
            labelEn: 'Mother Name',
            weight: 6,
            hasA: candidate.motherHashes.length > 0,
            hasB: existing.motherHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.motherHashes, existing.motherHashes) >= 0.35,
          },
          {
            key: 'gotraOrKul',
            labelHi: 'गोत्र',
            labelEn: 'Gotra',
            weight: 4,
            hasA: candidate.gotraHashes.length > 0,
            hasB: existing.gotraHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.gotraHashes, existing.gotraHashes) >= 0.5,
          },
          {
            key: 'mamaGotra',
            labelHi: 'मामा गोत्र',
            labelEn: 'Mama Gotra',
            weight: 3,
            hasA: candidate.mamaGotraHashes.length > 0,
            hasB: existing.mamaGotraHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.mamaGotraHashes, existing.mamaGotraHashes) >= 0.5,
          },
          {
            key: 'education',
            labelHi: 'शिक्षा',
            labelEn: 'Education',
            weight: 3,
            hasA: candidate.educationHashes.length > 0,
            hasB: existing.educationHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.educationHashes, existing.educationHashes) >= 0.35,
          },
          {
            key: 'cityState',
            labelHi: 'पता',
            labelEn: 'Address',
            weight: 4,
            hasA: candidate.addressHashes.length > 0,
            hasB: existing.addressHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.addressHashes, existing.addressHashes) >= 0.25,
          },
        ]
      : [
          {
            key: 'candidateName',
            labelHi: 'नाम',
            labelEn: 'Name',
            weight: 35,
            hasA: candidate.nameHashes.length > 0,
            hasB: existing.nameHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.nameHashes, existing.nameHashes) >= 0.34,
          },
          {
            key: 'contactPhone',
            labelHi: 'मोबाइल नं.',
            labelEn: 'Phone',
            weight: 35,
            hasA: candidate.phoneHashes.length > 0,
            hasB: existing.phoneHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.phoneHashes, existing.phoneHashes) > 0,
          },
          {
            key: 'fatherName',
            labelHi: 'अभिभावक / क्षेत्र',
            labelEn: 'Parent / Field',
            weight: 15,
            hasA: candidate.fatherHashes.length > 0 || candidate.educationHashes.length > 0,
            hasB: existing.fatherHashes.length > 0 || existing.educationHashes.length > 0,
            isMatch:
              hashOverlapRatio(candidate.fatherHashes, existing.fatherHashes) >= 0.3 ||
              hashOverlapRatio(candidate.educationHashes, existing.educationHashes) >= 0.35,
          },
          {
            key: 'cityState',
            labelHi: 'पता / जिला',
            labelEn: 'Address / District',
            weight: 15,
            hasA: candidate.addressHashes.length > 0,
            hasB: existing.addressHashes.length > 0,
            isMatch: hashOverlapRatio(candidate.addressHashes, existing.addressHashes) >= 0.3,
          },
        ];

  let comparableWeight = 0;
  let matchedWeight = 0;
  const matchedKeys = new Set<string>();
  const matchedFieldsHi: string[] = [];
  const matchedFieldsEn: string[] = [];

  for (const sp of specs) {
    if (!sp.hasA || !sp.hasB) continue;
    comparableWeight += sp.weight;
    if (sp.isMatch) {
      matchedWeight += sp.weight;
      matchedKeys.add(sp.key);
      matchedFieldsHi.push(sp.labelHi);
      matchedFieldsEn.push(sp.labelEn);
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

  return {
    percent: Math.round((matchedWeight / comparableWeight) * 100),
    matchedFieldsHi,
    matchedFieldsEn,
  };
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
