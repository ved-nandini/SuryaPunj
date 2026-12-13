import { INDIA_STATES_DISTRICTS } from '../data/indianLocations.ts';
import type { MatrimonialDetails } from '../types/models.ts';

export type AgeGroupFilter = 'all' | '18_24' | '25_29' | '30_plus';

export interface ParsedProfileLocation {
  stateHi: string;
  district: string;
}

const STATE_ALIASES: Array<{ stateHi: string; pattern: RegExp }> = [
  {
    stateHi: 'मध्य प्रदेश',
    pattern: /(मध्य\s*प्रदेश|म\.?\s*प्र\.?|madhya\s*pradesh|\bmp\b|बुरहानपुर|burhanpur|शाहपुर|shahpur|खंडवा|khandwa|इंदौर|indore|भोपाल|bhopal|उज्जैन|ujjain|देवास|dewas|खरगोन|khargone|बड़वानी|barwani|धार|dhar|हरदा|harda|नर्मदापुरम|narmadapuram|होशंगाबाद|hoshangabad|बैतूल|betul|ग्वालियर|gwalior|जबलपुर|jabalpur|सागर|sagar|दमोह|damoh|रीवा|rewa|सतना|satna|सीहोर|sehore|रतलाम|ratlam|नीमच|neemuch|मंदसौर|mandsaur|शाजापुर|shajapur|झाबुआ|jhabua|राजगढ़|rajgarh|विदिशा|vidisha|रायसेन|raisen|गुना|guna|मुरैना|morena|भिंड|bhind|शिवपुरी|shivpuri|छिंदवाड़ा|chhindwara)/i,
  },
  {
    stateHi: 'महाराष्ट्र',
    pattern: /(महाराष्ट्र|म\.?\s*रा\.?|maharashtra|\bmh\b|जलगाँव|जलगांव|jalgaon|बुलढाणा|buldhana|अमरावती|amravati|अकोला|akola|नागपुर|nagpur|नासिक|nashik|पुणे|pune|मुंबई|mumbai|ठाणे|thane|धुले|dhule|नंदुरबार|nandurbar|वाशिम|washim|औरंगाबाद|संभाजीनगर|sambhajinagar|कोल्हापुर|kolhapur|सतारा|satara|सांगली|sangli|सोलापुर|solapur|नांदेड़|nanded|परभणी|parbhani|यवतमाल|yavatmal|वर्धा|wardha|रावेर|raver|भुसावल|bhusawal|मलकापुर|malkapur|चोपड़ा|chopda)/i,
  },
  {
    stateHi: 'गुजरात',
    pattern: /(गुजरात|gujarat|सूरत|surat|वडोदरा|vadodara|अहमदाबाद|ahmedabad|राजकोट|rajkot|गांधीनगर|gandhinagar|भरूच|bharuch|अंकलेश्वर|ankleshwar)/i,
  },
  {
    stateHi: 'राजस्थान',
    pattern: /(राजस्थान|rajasthan|जयपुर|jaipur|उदयपुर|udaipur|जोधपुर|jodhpur|कोटा|kota|चित्तौड़गढ़|chittorgarh|अजमेर|ajmer|भीलवाड़ा|bhilwara|बीकानेर|bikaner)/i,
  },
  {
    stateHi: 'उत्तर प्रदेश',
    pattern: /(उत्तर\s*प्रदेश|उ\.?\s*प्र\.?|uttar\s*pradesh|\bup\b|लखनऊ|lucknow|झांसी|jhansi|ललितपुर|lalitpur|आगरा|agra|कानपुर|kanpur|प्रयागराज|prayagraj|इलाहाबाद|वाराणसी|varanasi|नोएडा|noida|गाजियाबाद|ghaziabad)/i,
  },
  {
    stateHi: 'छत्तीसगढ़',
    pattern: /(छत्तीसगढ़|छ\.?\s*ग\.?|chhattisgarh|रायपुर|raipur|बिलासपुर|bilaspur|दुर्ग|durg|भिलाई|bhilai)/i,
  },
  {
    stateHi: 'दिल्ली',
    pattern: /(दिल्ली|नई\s*दिल्ली|delhi|new\s*delhi)/i,
  },
  { stateHi: 'हरियाणा', pattern: /(हरियाणा|haryana|गुरुग्राम|gurugram|फरीदाबाद|faridabad|अंबाला|ambala)/i },
  { stateHi: 'पंजाब', pattern: /(पंजाब|punjab|चंडीगढ़|chandigarh|मोहाली|mohali|लुधियाना|ludhiana|अमृतसर|amritsar)/i },
  { stateHi: 'उत्तराखंड', pattern: /(उत्तराखंड|uttarakhand|देहरादून|dehradun|हरिद्वार|haridwar)/i },
  { stateHi: 'बिहार', pattern: /(बिहार|bihar|पटना|patna|गया|gaya)/i },
  { stateHi: 'झारखंड', pattern: /(झारखंड|jharkhand|रांची|ranchi|जमशेदपुर|jamshedpur)/i },
  { stateHi: 'पश्चिम बंगाल', pattern: /(पश्चिम\s*बंगाल|west\s*bengal|कोलकाता|kolkata)/i },
  { stateHi: 'कर्नाटक', pattern: /(कर्नाटक|karnataka|बेंगलुरु|बंगलौर|bengaluru|bangalore)/i },
  { stateHi: 'तेलंगाना', pattern: /(तेलंगाना|telangana|हैदराबाद|hyderabad)/i },
];

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildDistrictMatchers(): Array<{ stateHi: string; district: string; regex: RegExp }> {
  const matchers: Array<{ stateHi: string; district: string; regex: RegExp }> = [];
  for (const group of INDIA_STATES_DISTRICTS) {
    for (const d of group.districts) {
      const parenMatch = d.match(/^(.+?)\s*\(([^)]+)\)$/);
      const parts = parenMatch
        ? [parenMatch[1].trim(), parenMatch[2].trim()]
        : d.split('/').map((s) => s.trim());
      const tokens = parts.filter((t) => t.length >= 2);
      if (tokens.length === 0) continue;
      matchers.push({
        stateHi: group.stateHi,
        district: d,
        regex: new RegExp(tokens.map(escapeRegex).join('|'), 'i'),
      });
    }
  }
  // Extra common spelling variants / sub-towns mapping cleanly to canonical districts
  matchers.push(
    { stateHi: 'मध्य प्रदेश', district: 'बुरहानपुर (Burhanpur)', regex: /शाहपुर|shahpur|नेपानगर|nepanagar|खकनार|khaknar|बुरहानपुर|burhanpur/i },
    { stateHi: 'महाराष्ट्र', district: 'जलगाँव (Jalgaon)', regex: /जलगांव|जलगाँव|jalgaon|रावेर|raver|भुसावल|bhusawal|चोपड़ा|chopda/i },
    { stateHi: 'महाराष्ट्र', district: 'बुलढाणा (Buldhana)', regex: /बुलढाणा|बुलढाना|buldhana|मलकापुर|malkapur/i },
    { stateHi: 'मध्य प्रदेश', district: 'नर्मदापुरम (Narmadapuram)', regex: /नर्मदापुरम|narmadapuram|होशंगाबाद|hoshangabad|इटारसी|itarsi/i }
  );
  return matchers;
}

const DISTRICT_MATCHERS = buildDistrictMatchers();

export function normalizeStateHi(rawState?: string | null): string {
  const clean = (rawState || '').trim();
  if (!clean) return '';
  const direct = INDIA_STATES_DISTRICTS.find(
    (s) => s.stateHi === clean || s.stateEn.toLowerCase() === clean.toLowerCase()
  );
  if (direct) return direct.stateHi;
  for (const alias of STATE_ALIASES) {
    if (alias.pattern.test(clean)) return alias.stateHi;
  }
  return clean;
}

export function extractProfileStateDistrict(
  m?: Pick<MatrimonialDetails, 'state' | 'district' | 'cityState'> | null
): ParsedProfileLocation {
  if (!m) return { stateHi: '', district: '' };

  let stateHi = normalizeStateHi(m.state);
  let district = (m.district || '').trim();

  const text = (m.cityState || '').trim();
  if (!district && text) {
    for (const dm of DISTRICT_MATCHERS) {
      if (dm.regex.test(text)) {
        district = dm.district;
        if (!stateHi) stateHi = dm.stateHi;
        break;
      }
    }
  }

  if (!stateHi && text) {
    for (const alias of STATE_ALIASES) {
      if (alias.pattern.test(text)) {
        stateHi = alias.stateHi;
        break;
      }
    }
  }

  // Fallback for "Washim" or other unlisted Maharashtra/MP cities in cityState
  if (!district && stateHi === 'महाराष्ट्र' && /वाशिम|washim/i.test(text)) {
    district = 'वाशिम (Washim)';
  }

  return { stateHi, district };
}

export function parseAgeFromDob(
  dobOrAge?: string | null,
  referenceDate: Date = new Date('2026-12-13T00:00:00+05:30')
): number | null {
  const clean = (dobOrAge || '').trim();
  if (!clean) return null;

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = clean.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (dmy) {
    const day = Number.parseInt(dmy[1], 10);
    const month = Number.parseInt(dmy[2], 10) - 1;
    const year = Number.parseInt(dmy[3], 10);
    if (year >= 1960 && year <= referenceDate.getFullYear()) {
      let age = referenceDate.getFullYear() - year;
      const mDiff = referenceDate.getMonth() - month;
      if (mDiff < 0 || (mDiff === 0 && referenceDate.getDate() < day)) {
        age--;
      }
      if (age >= 16 && age <= 70) return age;
    }
  }

  // YYYY-MM-DD
  const ymd = clean.match(/(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/);
  if (ymd) {
    const year = Number.parseInt(ymd[1], 10);
    const month = Number.parseInt(ymd[2], 10) - 1;
    const day = Number.parseInt(ymd[3], 10);
    if (year >= 1960 && year <= referenceDate.getFullYear()) {
      let age = referenceDate.getFullYear() - year;
      const mDiff = referenceDate.getMonth() - month;
      if (mDiff < 0 || (mDiff === 0 && referenceDate.getDate() < day)) {
        age--;
      }
      if (age >= 16 && age <= 70) return age;
    }
  }

  // Explicit age e.g. "27 वर्ष" or "27 yrs"
  const ageOnly = clean.match(/\b(\d{2})\s*(?:वर्ष|साल|yrs?|years?)\b/i);
  if (ageOnly) {
    const parsed = Number.parseInt(ageOnly[1], 10);
    if (parsed >= 18 && parsed <= 70) return parsed;
  }

  return null;
}

export function matchesAgeGroup(dobOrAge: string | undefined, group: AgeGroupFilter): boolean {
  if (group === 'all') return true;
  const age = parseAgeFromDob(dobOrAge);
  if (age === null) return false;
  if (group === '18_24') return age >= 18 && age <= 24;
  if (group === '25_29') return age >= 25 && age <= 29;
  return age >= 30;
}
