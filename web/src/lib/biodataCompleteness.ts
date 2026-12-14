import type { MatrimonialDetails } from '../types/models';

export const NOT_AVAILABLE_TEXT = 'उपलब्ध नहीं है';

const EMPTY_VALUE_PATTERN =
  /^(|—|-|--|\.\.\.+|na|n\/a|nil|none|not applicable|not fixed|not know|nahi|nahin|नहीं|नहि|उपलब्ध नहीं है|उपलब्ध नहीं|no answer|sensitive info|ghhh|ghh|gggh|hghh)$/i;

export function isFieldMissingValue(val?: string | null): boolean {
  const clean = (val || '').trim();
  if (!clean) return true;
  return EMPTY_VALUE_PATTERN.test(clean);
}

function normalizeIdentityText(value?: string): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .replace(/\b(mr|mrs|ms|miss|dr|smt|shri|late|chi|ku|kumari|kunwar|lt)\b\.?/gi, ' ')
    .replace(/(कुंवर|कुमारी|सुश्री|श्रीमती|श्री|स्व\.|स्वर्गीय|डॉ\.|ठाकुर)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPhoneDigitsSet(phone?: string): Set<string> {
  const digits = new Set<string>();
  if (!phone) return digits;
  const matches = phone.match(/\d{10,}/g) || [];
  for (const m of matches) {
    digits.add(m.slice(-10));
  }
  return digits;
}

export function isSameMatrimonialIdentity(
  a?: Partial<MatrimonialDetails>,
  b?: Partial<MatrimonialDetails>
): boolean {
  if (!a || !b) return false;
  if (a.gender && b.gender && a.gender !== b.gender) return false;

  const nameA = normalizeIdentityText(a.candidateName);
  const nameB = normalizeIdentityText(b.candidateName);
  if (!nameA || !nameB) return false;

  const firstA = nameA.split(' ')[0];
  const firstB = nameB.split(' ')[0];
  const nameMatches = nameA === nameB || (firstA.length >= 3 && firstA === firstB);

  const fatherA = normalizeIdentityText(a.fatherName);
  const fatherB = normalizeIdentityText(b.fatherName);
  if (nameA === nameB && fatherA && fatherB && fatherA === fatherB) {
    return true;
  }

  const phonesA = extractPhoneDigitsSet(a.contactPhone);
  const phonesB = extractPhoneDigitsSet(b.contactPhone);
  const phoneOverlap = [...phonesA].some((p) => phonesB.has(p));
  const bilingualNameMatch =
    nameMatches ||
    (firstA.length >= 3 && matchesBilingualSearch([b.candidateName || ''], firstA)) ||
    (firstB.length >= 3 && matchesBilingualSearch([a.candidateName || ''], firstB));
  if (phoneOverlap && bilingualNameMatch) {
    return true;
  }

  return false;
}

export interface BiodataCompletenessSummary {
  filled: number;
  total: number;
  percent: number;
  isComplete: boolean;
  missingLabelsHi: string[];
  missingLabelsEn: string[];
}

interface CheckedField {
  key: string;
  labelHi: string;
  labelEn: string;
  getValue: (m: MatrimonialDetails) => string | undefined;
}

const CHECKED_FIELDS: CheckedField[] = [
  { key: 'candidateName', labelHi: 'नाम', labelEn: 'Name', getValue: (m) => m.candidateName },
  { key: 'fatherName', labelHi: 'पिता का नाम', labelEn: 'Father Name', getValue: (m) => m.fatherName },
  { key: 'dobOrAge', labelHi: 'जन्म तिथि', labelEn: 'DOB', getValue: (m) => m.dobOrAge },
  { key: 'height', labelHi: 'कद', labelEn: 'Height', getValue: (m) => m.height },
  { key: 'education', labelHi: 'शिक्षा', labelEn: 'Education', getValue: (m) => m.education },
  { key: 'gotraOrKul', labelHi: 'गोत्र', labelEn: 'Gotra', getValue: (m) => m.gotraOrKul },
  { key: 'mamaGotra', labelHi: 'मामा का गोत्र', labelEn: 'Mama Gotra', getValue: (m) => m.mamaGotra },
  { key: 'occupation', labelHi: 'व्यवसाय', labelEn: 'Occupation', getValue: (m) => m.occupation },
  { key: 'monthlyIncome', labelHi: 'मासिक आय', labelEn: 'Income', getValue: (m) => m.monthlyIncome },
  { key: 'cityState', labelHi: 'घर का पता', labelEn: 'Address', getValue: (m) => m.cityState },
  { key: 'contactPhone', labelHi: 'अभिभावक नं.', labelEn: 'Guardian Phone', getValue: (m) => m.contactPhone },
  { key: 'photoUrl', labelHi: 'फ़ोटो', labelEn: 'Photo', getValue: (m) => m.photoUrl },
];

export function computeBiodataCompleteness(
  m?: MatrimonialDetails | null
): BiodataCompletenessSummary {
  const total = CHECKED_FIELDS.length;
  if (!m) {
    return {
      filled: 0,
      total,
      percent: 0,
      isComplete: false,
      missingLabelsHi: CHECKED_FIELDS.map((f) => f.labelHi),
      missingLabelsEn: CHECKED_FIELDS.map((f) => f.labelEn),
    };
  }

  let filled = 0;
  const missingLabelsHi: string[] = [];
  const missingLabelsEn: string[] = [];

  for (const field of CHECKED_FIELDS) {
    const val = field.getValue(m);
    if (isFieldMissingValue(val)) {
      missingLabelsHi.push(field.labelHi);
      missingLabelsEn.push(field.labelEn);
    } else {
      filled += 1;
    }
  }

  const percent = Math.round((filled / total) * 100);
  return {
    filled,
    total,
    percent,
    isComplete: filled === total,
    missingLabelsHi,
    missingLabelsEn,
  };
}

export function extractCallableTenDigitPhone(contactPhone?: string): string | null {
  if (!contactPhone || isFieldMissingValue(contactPhone)) return null;
  const match = contactPhone.replace(/\s+/g, '').match(/(?:\+?91)?([6-9]\d{9})/);
  return match ? match[1] : null;
}

/**
 * Keeps at most 2 contact phone numbers formatted as "first, second"
 * (matching the two-field signup form) and drops any 3rd+ number.
 */
export function normalizeMaxTwoPhones(rawPhone?: string | null): string {
  const trimmed = (rawPhone || '').trim();
  if (!trimmed || isFieldMissingValue(trimmed)) return trimmed || NOT_AVAILABLE_TEXT;
  const parts = trimmed
    .split(/[,/|\n;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    const digits = trimmed.match(/(?:\+?91[\s-]*)?[6-9]\d{9}/g);
    if (digits && digits.length >= 2) {
      return digits
        .slice(0, 2)
        .map((d) => d.trim())
        .join(', ');
    }
    return trimmed;
  }
  return parts.slice(0, 2).join(', ');
}

const LEADING_CANDIDATE_PREFIX_RE =
  /^(?:(?:श्रीमान|श्रीमती|सुश्री|श्री|कुंवर|कुमारी|कु\.?|श्री\.?|shri|smt\.?|kumari|ku\.?|kunwar|mr\.?|ms\.?|miss)\s+)+/i;

const LEADING_FATHER_PREFIX_RE =
  /^(?:श्रीमान|श्रीमती|श्री|स्व\.?|डॉ\.?|ठाकुर|कुं\.?|प्रो\.?|shri|late|dr\.?|mr\.?|thakur)(?=\s|$|\.)/i;

/**
 * Removes honorific prefixes (श्री, कुंवर, कुमारी, etc.) from a candidate's name
 * so the directory always renders the direct plain name.
 */
export function formatCandidateDisplayName(rawName?: string | null): string {
  const clean = (rawName || '').trim().replace(/\s+/g, ' ');
  if (!clean || isFieldMissingValue(clean)) return '';
  return clean.replace(LEADING_CANDIDATE_PREFIX_RE, '').trim() || clean;
}

/**
 * Ensures the father's name carries the respectful "श्री " prefix unless it already
 * starts with an honorific (श्री, स्व., डॉ., ठाकुर, कुं.) or is missing.
 */
export function formatFatherDisplayName(rawName?: string | null): string {
  const clean = (rawName || '').trim().replace(/\s+/g, ' ');
  if (!clean || isFieldMissingValue(clean)) return NOT_AVAILABLE_TEXT;
  if (LEADING_FATHER_PREFIX_RE.test(clean)) return clean;
  return `श्री ${clean}`;
}

const RECYCLED_PREFIX = '__RECYCLED__|';
const MARRIED_PREFIX = '__MARRIED__|';
const DELETED_SEED_IDS_KEY = 'suryapunj_deleted_seed_ids_v1';

export function buildRecycledAdminNote(deletedBy?: string | null): string {
  return `${RECYCLED_PREFIX}${new Date().toISOString()}|${(deletedBy || 'admin').trim()}`;
}

export function parseRecycledAdminNote(adminNote?: string | null): {
  isRecycled: boolean;
  deletedAtIso?: string;
  deletedBy?: string;
} {
  if (!adminNote || !adminNote.startsWith(RECYCLED_PREFIX)) {
    return { isRecycled: false };
  }
  const rest = adminNote.slice(RECYCLED_PREFIX.length);
  const [deletedAtIso, deletedBy] = rest.split('|');
  return {
    isRecycled: true,
    deletedAtIso: deletedAtIso || undefined,
    deletedBy: deletedBy || undefined,
  };
}

export function buildMarriedAdminNote(
  markedBy?: string | null,
  marriedRemark?: string | null
): string {
  const cleanBy = (markedBy || 'master_admin').replace(/\|/g, ' ').trim();
  const cleanRemark = (marriedRemark || '').replace(/\|/g, ' ').trim();
  return `${MARRIED_PREFIX}${new Date().toISOString()}|${cleanBy}|${cleanRemark}`;
}

export function parseMarriedAdminNote(adminNote?: string | null): {
  isMarried: boolean;
  marriedAtIso?: string;
  markedBy?: string;
  remark?: string;
} {
  if (!adminNote || !adminNote.startsWith(MARRIED_PREFIX)) {
    return { isMarried: false };
  }
  const rest = adminNote.slice(MARRIED_PREFIX.length);
  const [marriedAtIso, markedBy, remark] = rest.split('|');
  return {
    isMarried: true,
    marriedAtIso: marriedAtIso || undefined,
    markedBy: markedBy || undefined,
    remark: remark || undefined,
  };
}

export function extractAdminSheetSerial(submission: {
  refCode?: string;
  matrimonial?: { serialNo?: string; about?: string };
}): string {
  const aboutSno = submission.matrimonial?.about?.match(/S\.NO\)\s*:\s*(\d+)/i)?.[1];
  if (aboutSno) return aboutSno;
  const refSno = submission.refCode?.match(/JSP-S0*(\d+)/i)?.[1];
  if (refSno) return refSno;
  const matSno = submission.matrimonial?.serialNo?.trim();
  if (matSno) return matSno;
  return '';
}

const LEGACY_SHEET_SERIAL_LINE_RE =
  /^\s*(?:शीट\s*क्रमांक\s*(?:\(?\s*S\.?\s*NO\.?\s*\)?|एस\.?\s*नंबर)?|Sheet\s*(?:Serial|S\.?\s*NO\.?|#))\s*[:\-–]?\s*[A-Za-z0-9/.\-]*\s*$/i;

/**
 * Strips legacy auto-generated sheet serial notes (e.g. "शीट क्रमांक (S.NO): 92")
 * from matrimonial.about ("परिवार व अतिरिक्त जानकारी") while preserving genuine family notes.
 */
export function stripLegacySheetSerialAbout(about?: string | null): string | undefined {
  if (!about) return undefined;
  const cleanedLines = about
    .split(/\r?\n/)
    .map((line) =>
      line
        .split(/\s*\|\s*/)
        .map((part) => part.trim())
        .filter((part) => part.length > 0 && !LEGACY_SHEET_SERIAL_LINE_RE.test(part))
        .join(' | ')
    )
    .filter((line) => line.length > 0);
  if (cleanedLines.length === 0) return undefined;
  return cleanedLines.join('\n').trim() || undefined;
}

export function getDeletedSeedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_SEED_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markSeedIdDeleted(id: string): void {
  try {
    const next = getDeletedSeedIds();
    next.add(id);
    localStorage.setItem(DELETED_SEED_IDS_KEY, JSON.stringify([...next]));
  } catch {
    // ignore storage errors
  }
}

const DEVANAGARI_TO_ROMAN_MAP: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'अं': 'am', 'अः': 'ah',
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h',
  '्': '',
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'ड़': 'd', 'ढ़': 'dh',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'क्ष': 'ksh', 'त्र': 'tr', 'ज्ञ': 'gy', 'श्र': 'shr',
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const CONSONANTS_RE = /[\u0915-\u0939\u0958-\u095F]/;
const MATRA_OR_HALANT_RE = /[\u093E-\u094D\u0902\u0901\u0903]/;

/**
 * Converts Devanagari text into a compact normalized phonetic Latin skeleton
 * so Hindi queries match Romanized spellings (e.g., राहुल <-> rahul, सोनू <-> sonu).
 */
export function normalizeForBilingualSearch(input: string): string {
  const lower = (input || '').toLowerCase().trim();
  if (!lower) return '';
  let out = '';
  for (let i = 0; i < lower.length; i += 1) {
    const two = lower.slice(i, i + 2);
    const three = lower.slice(i, i + 3);
    if (three === 'क्ष' || three === 'त्र' || three === 'ज्ञ' || three === 'श्र') {
      out += DEVANAGARI_TO_ROMAN_MAP[three];
      i += 2;
      continue;
    }
    if (two in DEVANAGARI_TO_ROMAN_MAP) {
      out += DEVANAGARI_TO_ROMAN_MAP[two];
      i += 1;
      continue;
    }
    const ch = lower[i];
    if (ch in DEVANAGARI_TO_ROMAN_MAP) {
      out += DEVANAGARI_TO_ROMAN_MAP[ch];
      const next = lower[i + 1] || '';
      if (CONSONANTS_RE.test(ch) && next && !MATRA_OR_HALANT_RE.test(next) && !/\s/.test(next)) {
        out += 'a';
      }
      continue;
    }
    out += ch;
  }
  return out
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/ou/g, 'au')
    .replace(/sh/g, 's')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/ph/g, 'f')
    .replace(/c(?!h)/g, 'k')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactConsonantSkeleton(roman: string): string {
  if (!roman) return '';
  return roman[0] + roman.slice(1).replace(/[aeiouh]/g, '').replace(/(.)\1+/g, '$1');
}

export function matchesBilingualSearch(fields: Array<string | undefined | null>, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const joinedRaw = fields.filter(Boolean).join(' ').toLowerCase();
  if (joinedRaw.includes(q)) return true;
  const normQuery = normalizeForBilingualSearch(q);
  if (!normQuery) return false;
  const normHaystack = normalizeForBilingualSearch(joinedRaw);
  if (normHaystack.includes(normQuery)) return true;

  const haystackWords = normHaystack.split(' ').filter(Boolean);
  const tokens = normQuery.split(' ').filter(Boolean);
  const singleTokenMatch = (tok: string) => {
    if (normHaystack.includes(tok)) return true;
    if (tok.length >= 3) {
      const skTok = compactConsonantSkeleton(tok);
      return haystackWords.some((hw) => hw.length >= 3 && compactConsonantSkeleton(hw).includes(skTok));
    }
    return false;
  };

  if (tokens.length === 1) return singleTokenMatch(tokens[0]);
  return tokens.length > 1 && tokens.every(singleTokenMatch);
}

/**
 * Checks whether an individual word in a card field matches the user's bilingual search query
 * so the UI can color-highlight the matching word (e.g. VIKAS -> विकास, SONU -> सोनू).
 */
export function doesWordMatchBilingualQuery(word: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q || !word.trim()) return false;
  const wLower = word.toLowerCase();
  const qTokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (qTokens.length === 0) return wLower.includes(q);
  if (qTokens.some((qt) => wLower.includes(qt))) return true;

  const normWord = normalizeForBilingualSearch(wLower).replace(/[^a-z0-9]/g, '');
  if (!normWord) return false;
  const skWord = compactConsonantSkeleton(normWord);

  return qTokens.some((qt) => {
    const normQt = normalizeForBilingualSearch(qt).replace(/[^a-z0-9]/g, '');
    if (normQt.length < 2) return false;
    if (normWord.includes(normQt)) return true;
    if (normQt.length >= 3 && normWord.length >= 3) {
      const skQt = compactConsonantSkeleton(normQt);
      return skQt.length >= 2 && skWord.includes(skQt);
    }
    return false;
  });
}

export type DirectorySearchMode = 'all' | 'name' | 'card_no' | 'serial_no';

export function normalizeCardCode(value?: string): string {
  return (value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function matchesDirectorySearchMode(
  submission: {
    refCode?: string;
    matrimonial?: {
      candidateName?: string;
      fatherName?: string;
      contactPhone?: string;
      serialNo?: string;
      about?: string;
      cityState?: string;
    };
  },
  rawQuery: string,
  mode: DirectorySearchMode = 'all',
  includeAdminSerials = true
): boolean {
  const q = rawQuery.trim();
  if (!q) return true;
  const m = submission.matrimonial;
  if (!m) return false;

  const tokens = q
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const normRef = normalizeCardCode(submission.refCode);
  const cardNoMatch = tokens.some((tok) => {
    const normTok = normalizeCardCode(tok);
    return normTok.length > 0 && normRef.includes(normTok);
  });

  const matSno = (m.serialNo || '').trim();
  const adminSno = includeAdminSerials ? extractAdminSheetSerial(submission) : '';
  const serialCandidates = [matSno, adminSno]
    .filter(Boolean)
    .map((s) => s.replace(/^0+/, '') || '0');
  const serialMatch = tokens.some((tok) => {
    const cleanTok = tok.replace(/^#/, '').trim();
    if (!cleanTok) return false;
    const strippedTok = cleanTok.replace(/^0+/, '') || '0';
    return serialCandidates.some((sc) => sc === strippedTok);
  });

  if (mode === 'card_no') return cardNoMatch;
  if (mode === 'serial_no') return serialMatch;
  if (mode === 'name') {
    return matchesBilingualSearch(
      [m.candidateName, formatCandidateDisplayName(m.candidateName || ''), m.fatherName],
      q
    );
  }

  // 'all' mode: matches name, father, phone, card number (JSP-MAT-2665 / JSPMAT2665 / 2665), or serial number
  if (cardNoMatch || serialMatch) return true;
  return matchesBilingualSearch(
    [
      m.candidateName,
      formatCandidateDisplayName(m.candidateName || ''),
      m.fatherName,
      m.contactPhone,
      submission.refCode,
      includeAdminSerials ? adminSno : '',
      m.serialNo,
      m.cityState,
    ],
    q
  );
}
