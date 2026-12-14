import type { KarmaProfileUpdateLink, Language, MatrimonialDetails } from '../types/models';

export const PROFILE_UPDATE_MAX_OPENS = 2;
export const PROFILE_UPDATE_MAX_PHOTOS = 3;
export const CANONICAL_PUBLIC_ORIGIN = 'https://suryapunj.org';

const TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

/**
 * Generates an unpredictable 24-character URL-safe token so each sent link
 * is unique and impossible to enumerate.
 */
export function generateUpdateToken(length = 24): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length];
  }
  return out;
}

/**
 * Normalizes any origin so shared profile links ALWAYS use HTTPS and resolve
 * local dev/preview origins (`127.0.0.1`, `localhost`, `http://`) to the live
 * `https://suryapunj.org` domain so WhatsApp and Chrome make links clickable.
 */
export function resolveShareableHttpsOrigin(explicitOrigin?: string): string {
  const candidate =
    (explicitOrigin ?? (typeof window !== 'undefined' ? window.location.origin : '')).trim();
  if (!candidate) return CANONICAL_PUBLIC_ORIGIN;

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    const isLocalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      parsed.protocol === 'file:';
    if (isLocalHost) {
      return CANONICAL_PUBLIC_ORIGIN;
    }
    parsed.protocol = 'https:';
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    const upgraded = candidate.replace(/^http:\/\//i, 'https://').replace(/\/+$/, '');
    return /^https:\/\//i.test(upgraded) ? upgraded : CANONICAL_PUBLIC_ORIGIN;
  }
}

/** Builds the standalone zero-login clickable HTTPS magic update link URL. */
export function buildProfileUpdateShareUrl(token: string, origin?: string): string {
  const cleanOrigin = resolveShareableHttpsOrigin(origin);
  return `${cleanOrigin}/profile-update/${encodeURIComponent(token.trim())}`;
}

/**
 * Copies text reliably across desktop, mobile WebViews, HTTPS and HTTP dev origins
 * by invoking `document.execCommand('copy')` synchronously during user activation
 * plus `navigator.clipboard.writeText` when permitted.
 */
export function copyTextToClipboard(text: string): boolean {
  let copied = false;
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      copied = document.execCommand('copy');
      document.body.removeChild(textarea);
    } catch {
      copied = false;
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => undefined);
    copied = true;
  }
  return copied;
}

/** Builds a WhatsApp share message with instructions and 2-open warning. */
export function buildProfileUpdateWhatsAppMessage(
  candidateName: string,
  refCode: string,
  shareUrl: string,
  lang: Language = 'hi'
): string {
  const cleanName = candidateName.trim() || (lang === 'hi' ? 'अभ्यर्थी' : 'Candidate');
  if (lang === 'hi') {
    return [
      `🙏 *जयतु सूर्य पुंज संस्था — विवाह परिचय निर्देशिका*`,
      `प्रोफ़ाइल: *${cleanName}* (${refCode})`,
      ``,
      `अपनी फ़ोटो (अधिकतम 3 फ़ोटो + प्राइमरी फ़ोटो) और बायोडाटा की जानकारी अपडेट करने हेतु नीचे दिए लिंक को खोलें (Google लॉगिन की आवश्यकता नहीं है):`,
      shareUrl,
      ``,
      `⚠️ *नोट:* सुरक्षा कारणों से यह व्यक्तिगत लिंक केवल *2 बार* ही खुलेगी। अपडेट भेजने के बाद एडमिन सत्यापन होते ही आपकी प्रोफ़ाइल लाइव अपडेट हो जाएगी।`,
    ].join('\n');
  }
  return [
    `🙏 *Jayatu Surya Punj — Vivah Parichay Directory*`,
    `Profile: *${cleanName}* (${refCode})`,
    ``,
    `Open the link below to upload up to 3 photos, choose your primary photo, and update your biodata (No Google Login required):`,
    shareUrl,
    ``,
    `⚠️ *Note:* For security, this personal link opens at most *2 times*. Submitted updates go live after admin verification.`,
  ].join('\n');
}

export function computeRemainingOpens(link: Pick<KarmaProfileUpdateLink, 'openCount' | 'maxOpens'>): number {
  const max = Math.max(1, Number(link.maxOpens || PROFILE_UPDATE_MAX_OPENS));
  const used = Math.max(0, Number(link.openCount || 0));
  return Math.max(0, max - used);
}

export function isUpdateLinkExpired(
  link: Pick<KarmaProfileUpdateLink, 'openCount' | 'maxOpens' | 'status'>
): boolean {
  if (link.status === 'expired') return true;
  const max = Math.max(1, Number(link.maxOpens || PROFILE_UPDATE_MAX_OPENS));
  const used = Math.max(0, Number(link.openCount || 0));
  return used >= max;
}

/**
 * Combines 1..3 gallery photos and promotes the selected index to primary (`photoUrl`).
 */
export function mergeUpdatedPhotosWithPrimary(
  photoUrls: string[],
  selectedPrimaryIndex = 0
): { primaryPhotoUrl?: string; galleryUrls: string[] } {
  const cleanUnique: string[] = [];
  for (const raw of photoUrls) {
    const trimmed = (raw || '').trim();
    if (!trimmed) continue;
    if (!cleanUnique.includes(trimmed)) {
      cleanUnique.push(trimmed);
    }
    if (cleanUnique.length >= PROFILE_UPDATE_MAX_PHOTOS) break;
  }

  if (cleanUnique.length === 0) {
    return { primaryPhotoUrl: undefined, galleryUrls: [] };
  }

  const safeIdx =
    selectedPrimaryIndex >= 0 && selectedPrimaryIndex < cleanUnique.length
      ? selectedPrimaryIndex
      : 0;
  const primaryPhotoUrl = cleanUnique[safeIdx];
  const reordered = [primaryPhotoUrl, ...cleanUnique.filter((_, idx) => idx !== safeIdx)];
  return {
    primaryPhotoUrl,
    galleryUrls: reordered,
  };
}

/** Extracts initial ordered photo list (max 3) from a MatrimonialDetails object. */
export function extractInitialProfilePhotos(mat?: Partial<MatrimonialDetails> | null): string[] {
  if (!mat) return [];
  const raw = [mat.photoUrl || '', ...(Array.isArray(mat.galleryUrls) ? mat.galleryUrls : [])];
  return mergeUpdatedPhotosWithPrimary(raw, 0).galleryUrls;
}

export interface ProfileFieldDiffItem {
  key: keyof MatrimonialDetails;
  labelHi: string;
  labelEn: string;
  before: string;
  after: string;
}

const COMPARABLE_FIELDS: {
  key: keyof MatrimonialDetails;
  labelHi: string;
  labelEn: string;
}[] = [
  { key: 'gender', labelHi: 'श्रेणी (युवक/युवती)', labelEn: 'Category' },
  { key: 'candidateName', labelHi: 'नाम', labelEn: 'Name' },
  { key: 'dobOrAge', labelHi: 'जन्मतिथि / समय', labelEn: 'DOB / Time' },
  { key: 'height', labelHi: 'कद', labelEn: 'Height' },
  { key: 'complexion', labelHi: 'रंग', labelEn: 'Complexion' },
  { key: 'gotraOrKul', labelHi: 'गोत्र / कुल', labelEn: 'Gotra' },
  { key: 'mamaGotra', labelHi: 'मामा का गोत्र', labelEn: 'Mama Gotra' },
  { key: 'education', labelHi: 'शिक्षा', labelEn: 'Education' },
  { key: 'occupation', labelHi: 'व्यवसाय', labelEn: 'Occupation' },
  { key: 'monthlyIncome', labelHi: 'मासिक आय', labelEn: 'Monthly Income' },
  { key: 'fatherName', labelHi: 'पिता का नाम', labelEn: 'Father Name' },
  { key: 'motherName', labelHi: 'माता का नाम', labelEn: 'Mother Name' },
  { key: 'state', labelHi: 'राज्य', labelEn: 'State' },
  { key: 'district', labelHi: 'जिला', labelEn: 'District' },
  { key: 'cityState', labelHi: 'पूरा पता', labelEn: 'Address' },
  { key: 'contactPhone', labelHi: 'अभिभावक मोबाइल', labelEn: 'Contact Phone' },
  { key: 'about', labelHi: 'अतिरिक्त जानकारी', labelEn: 'Additional Info' },
  { key: 'photoUrl', labelHi: 'प्राइमरी फ़ोटो', labelEn: 'Primary Photo' },
];

/** Compares original profile snapshot vs candidate-submitted update for Admin review. */
export function computeFieldChangesSummary(
  before: Partial<MatrimonialDetails>,
  after: Partial<MatrimonialDetails>
): ProfileFieldDiffItem[] {
  const diffs: ProfileFieldDiffItem[] = [];
  for (const field of COMPARABLE_FIELDS) {
    const prevVal = String(before[field.key] ?? '').trim();
    const nextVal = String(after[field.key] ?? '').trim();
    if (prevVal !== nextVal) {
      diffs.push({
        key: field.key,
        labelHi: field.labelHi,
        labelEn: field.labelEn,
        before: prevVal || '—',
        after: nextVal || '—',
      });
    }
  }
  const prevGallery = JSON.stringify(before.galleryUrls || []);
  const nextGallery = JSON.stringify(after.galleryUrls || []);
  if (prevGallery !== nextGallery) {
    diffs.push({
      key: 'galleryUrls',
      labelHi: 'फ़ोटो गैलरी (अधिकतम 3)',
      labelEn: 'Photo Gallery (up to 3)',
      before: `${extractInitialProfilePhotos(before).length} फ़ोटो`,
      after: `${extractInitialProfilePhotos(after).length} फ़ोटो`,
    });
  }
  return diffs;
}

/** Splits stored `dobOrAge` ("15/08/2000 (07:30 AM)") and `about` ("जन्म स्थान: ... | ...") cleanly. */
export function parseDobAndBirthTimeForForm(dobOrAge?: string): {
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  birthHour: string;
  birthMinute: string;
  birthAmPm: 'AM' | 'PM';
} {
  const raw = (dobOrAge || '').trim();
  let dobDay = '';
  let dobMonth = '';
  let dobYear = '';

  const ddmmyyyy = raw.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (ddmmyyyy) {
    const first = Number(ddmmyyyy[1]);
    const second = Number(ddmmyyyy[2]);
    if (first > 12) {
      dobDay = String(first).padStart(2, '0');
      dobMonth = String(second).padStart(2, '0');
    } else {
      dobDay = String(first).padStart(2, '0');
      dobMonth = String(second).padStart(2, '0');
    }
    dobYear = ddmmyyyy[3];
  } else {
    const yyyymmdd = raw.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (yyyymmdd) {
      dobYear = yyyymmdd[1];
      dobMonth = yyyymmdd[2].padStart(2, '0');
      dobDay = yyyymmdd[3].padStart(2, '0');
    }
  }

  let birthHour = '';
  let birthMinute = '00';
  let birthAmPm: 'AM' | 'PM' = 'AM';
  const timeMatch = raw.match(/\(?\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*\)?/i);
  if (timeMatch) {
    birthHour = String(Number(timeMatch[1])).padStart(2, '0');
    birthMinute = String(Number(timeMatch[2])).padStart(2, '0');
    birthAmPm = timeMatch[3].toUpperCase() === 'PM' ? 'PM' : 'AM';
  }

  return { dobDay, dobMonth, dobYear, birthHour, birthMinute, birthAmPm };
}

export function parseBirthPlaceAndAboutForForm(about?: string): {
  birthPlace: string;
  remainingAbout: string;
} {
  const raw = (about || '').trim();
  if (!raw) return { birthPlace: '', remainingAbout: '' };
  const parts = raw.split(/\s*\|\s*/);
  let birthPlace = '';
  const kept: string[] = [];
  for (const part of parts) {
    const bpMatch = part.match(/^जन्म\s*स्थान\s*:\s*(.+)$/i);
    if (bpMatch && !birthPlace) {
      birthPlace = bpMatch[1].trim();
    } else if (part.trim()) {
      kept.push(part.trim());
    }
  }
  return { birthPlace, remainingAbout: kept.join(' | ') };
}

export function parseHeightForForm(heightRaw?: string): {
  heightValue: string;
  heightUnit: 'inch' | 'feet';
} {
  const raw = (heightRaw || '').trim();
  if (!raw || raw === 'उपलब्ध नहीं') {
    return { heightValue: '', heightUnit: 'inch' };
  }
  if (/फीट|ft|['′]/i.test(raw)) {
    const numMatch = raw.match(/\d+(?:\.\d+)?/);
    return { heightValue: numMatch ? numMatch[0] : '', heightUnit: 'feet' };
  }
  const numMatch = raw.match(/\d+(?:\.\d+)?/);
  return { heightValue: numMatch ? numMatch[0] : '', heightUnit: 'inch' };
}
