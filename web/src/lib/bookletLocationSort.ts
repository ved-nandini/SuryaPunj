import type { KarmaSubmission } from '../types/models';

export type BookletLocationTier = 1 | 2 | 3;
export type BookletRegionFilter = 'all' | 'burhanpur' | 'mp_other' | 'maharashtra_other';

const BURHANPUR_RE =
  /बुरहानपुर|burhanpur|शाहपुर|shahpur|नेपानगर|nepanagar|खकनार|khaknar|लालबाग|lalbagh?|जैनाबाद|jainabad|जयसिंहपुरा|jaisinghpura|बसाड़|basad|इच्छापुर|ichhapur|मोहाद|mohad|तुकईथड़|tukaithad|चिंचाला|chinchala|बोरगांव|borgaon/i;

const OTHER_MP_RE =
  /मध्य\s*प्रदेश|म\.?\s*प्र\.?|madhya\s*pradesh|\bmp\b|इंदौर|indore|खंडवा|khandwa|भोपाल|bhopal|जबलपुर|jabalpur|उज्जैन|ujjain|सीहोर|sehore|बुधनी|budhni|देवास|dewas|कन्नौद|kannod|खरगोन|khargone|बैतूल|betul|मुलताई|multai|झाबुआ|jhabua|दमोह|damoh|सागर|sagar|रीवा|rewa|हरदा|harda|गाडरवारा|gadarwara|इटारसी|itarsi|नर्मदापुरम|narmadapuram|शाजापुर|shajapur|शुजालपुर|shujalpur|मप्र/i;

const TRAILING_SURNAME_RE =
  /कुशवाहा|कुशवाह|kushwaha?|पाटिल|पाटील|patil|धनोरे|घनोरे|dhanore|ghanore/i;

export function hasBookletProfilePhoto(photoUrl?: string | null): boolean {
  const val = (photoUrl || '').trim();
  if (!val) return false;
  if (/^(उपलब्ध\s*नहीं\s*है|n\/?a|none|null|undefined|-+)$/i.test(val)) return false;
  return true;
}

export function classifyBookletLocationTier(cityState?: string | null): BookletLocationTier {
  const text = (cityState || '').trim();
  if (!text) return 3;
  if (BURHANPUR_RE.test(text)) return 1;
  if (OTHER_MP_RE.test(text)) return 2;
  return 3;
}

export function matchesBookletRegionFilter(
  cityState: string | undefined,
  region: BookletRegionFilter
): boolean {
  if (region === 'all') return true;
  const tier = classifyBookletLocationTier(cityState);
  if (region === 'burhanpur') return tier === 1;
  if (region === 'mp_other') return tier === 2;
  return tier === 3;
}

export function isTrailingBookletSurname(
  candidateName?: string | null,
  fatherName?: string | null,
  gotraOrKul?: string | null
): boolean {
  const combined = `${fatherName || ''} ${candidateName || ''} ${gotraOrKul || ''}`.trim();
  return TRAILING_SURNAME_RE.test(combined);
}

/**
 * Core Booklet Ordering Rule (Score Rule):
 * 1. Profiles WITH a valid photo (0) come before "फ़ोटो उपलब्ध नहीं" profiles (1) — Very Last
 * 2. Father's / Candidate's Surname priority: normal surnames (0) -> Kushwaha / Patil / Dhanore(Ghanore) (1) — Second Last
 * 3. Location tier within each group: Burhanpur (1) -> Other Madhya Pradesh (2) -> Maharashtra & Other States (3)
 */
export function sortBookletByLocationAndSurname(items: KarmaSubmission[]): KarmaSubmission[] {
  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const ma = a.item.matrimonial;
      const mb = b.item.matrimonial;

      const photoMissingA = hasBookletProfilePhoto(ma?.photoUrl) ? 0 : 1;
      const photoMissingB = hasBookletProfilePhoto(mb?.photoUrl) ? 0 : 1;
      if (photoMissingA !== photoMissingB) return photoMissingA - photoMissingB;

      const surA = isTrailingBookletSurname(ma?.candidateName, ma?.fatherName, ma?.gotraOrKul) ? 1 : 0;
      const surB = isTrailingBookletSurname(mb?.candidateName, mb?.fatherName, mb?.gotraOrKul) ? 1 : 0;
      if (surA !== surB) return surA - surB;

      const tierA = classifyBookletLocationTier(ma?.cityState);
      const tierB = classifyBookletLocationTier(mb?.cityState);
      if (tierA !== tierB) return tierA - tierB;

      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}
