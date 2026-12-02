import type { MatrimonialDetails } from '../types/models';

export const NOT_AVAILABLE_TEXT = 'उपलब्ध नहीं है';

const EMPTY_VALUE_PATTERN =
  /^(|—|-|--|\.\.\.+|na|n\/a|nil|none|not applicable|not fixed|not know|nahi|nahin|नहीं|नहि|उपलब्ध नहीं है|उपलब्ध नहीं|no answer|sensitive info|ghhh|ghh|gggh|hghh)$/i;

export function isFieldMissingValue(val?: string | null): boolean {
  const clean = (val || '').trim();
  if (!clean) return true;
  return EMPTY_VALUE_PATTERN.test(clean);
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
