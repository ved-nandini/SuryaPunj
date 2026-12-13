import {
  HONOUR_DEFAULT_YEARS,
  MEDHAVI_STUDENTS_2026,
  SAMAJ_GAURAV_2026,
  type MedhaviStudentEntry,
  type SamajGauravEntry,
} from '../data/sammelanHonours2026.ts';
import type { KarmaHonourRecord, KarmaSubmission } from '../types/models.ts';
import { matchesBilingualSearch } from './biodataCompleteness.ts';

export type MedhaviClassFilter = 'all' | '12th' | '10th';
export type MedhaviSortMode = 'booklet' | 'percentage_desc';
export type HonourYearFilter = number | 'all';

function normalizeHonourName(name: string): string {
  return name
    .toLowerCase()
    .replace(/^(कु\.|कुमारी|श्री|श्रीमती|डॉ\.|प्रो\.|ठा\.|पंडित|ca)\s+/gi, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mergeMedhaviWithSubmissions(
  seeded: MedhaviStudentEntry[] = MEDHAVI_STUDENTS_2026,
  liveSubmissions: KarmaSubmission[] = [],
  masterHonours: KarmaHonourRecord[] = []
): MedhaviStudentEntry[] {
  const overrideMap = new Map<string, KarmaHonourRecord>();
  const addedRecords: KarmaHonourRecord[] = [];

  for (const rec of masterHonours) {
    if (rec.category !== 'medhavi') continue;
    if (seeded.some((s) => s.id === rec.id)) {
      overrideMap.set(rec.id, rec);
    } else if (!rec.deleted) {
      addedRecords.push(rec);
    }
  }

  const result: MedhaviStudentEntry[] = [];
  for (const s of seeded) {
    const ov = overrideMap.get(s.id);
    if (ov?.deleted) continue;
    if (ov) {
      result.push({
        id: s.id,
        year: ov.year || s.year || 2026,
        bookletOrder: ov.bookletOrder || s.bookletOrder,
        className: ov.className || s.className,
        studentNameHi: ov.nameHi || s.studentNameHi,
        studentNameEn: ov.nameEn || ov.nameHi || s.studentNameEn,
        percentage: typeof ov.percentage === 'number' ? ov.percentage : s.percentage,
        schoolName: ov.schoolOrFieldHi ?? s.schoolName,
        district: ov.district ?? s.district,
        photoUrl: ov.photoUrl !== undefined ? ov.photoUrl : s.photoUrl,
        galleryUrls: ov.galleryUrls || s.galleryUrls || [],
        sourcePage: s.sourcePage,
      });
    } else {
      result.push({ ...s, galleryUrls: s.galleryUrls || [] });
    }
  }

  let nextOrder = result.length + 1;
  for (const rec of addedRecords) {
    result.push({
      id: rec.id,
      year: rec.year || 2026,
      bookletOrder: rec.bookletOrder || nextOrder++,
      className: rec.className || '12th',
      studentNameHi: rec.nameHi,
      studentNameEn: rec.nameEn || rec.nameHi,
      percentage: typeof rec.percentage === 'number' ? rec.percentage : 75,
      schoolName: rec.schoolOrFieldHi,
      district: rec.district,
      photoUrl: rec.photoUrl || '',
      galleryUrls: rec.galleryUrls || [],
      sourcePage: 11,
    });
  }

  const seenKeys = new Set(
    result.map((s) => `${s.year}:${s.className}:${normalizeHonourName(s.studentNameHi)}`)
  );

  for (const sub of liveSubmissions) {
    if (sub.formType !== 'meritorious_student' || sub.status !== 'approved' || !sub.studentAward) {
      continue;
    }
    const ov = overrideMap.get(sub.id);
    if (ov?.deleted) continue;
    const sa = sub.studentAward;
    const subYear = Number.parseInt(sub.createdAt.slice(0, 4), 10) || 2026;
    const finalYear = ov?.year || subYear;
    const finalClass = ov?.className || sa.className;
    const finalName = ov?.nameHi || sa.studentName;
    const key = `${finalYear}:${finalClass}:${normalizeHonourName(finalName)}`;
    if (seenKeys.has(key) || result.some((s) => s.id === sub.id)) {
      continue;
    }
    seenKeys.add(key);
    result.push({
      id: sub.id,
      year: finalYear,
      bookletOrder: nextOrder++,
      className: finalClass,
      studentNameHi: finalName,
      studentNameEn: ov?.nameEn || finalName,
      percentage: typeof ov?.percentage === 'number' ? ov.percentage : Number(sa.percentage) || 0,
      schoolName: ov?.schoolOrFieldHi || sa.schoolName,
      district: ov?.district || sa.district,
      photoUrl: ov?.photoUrl !== undefined ? ov.photoUrl : sa.photoUrl || sa.marksheetUrl || '',
      galleryUrls: ov?.galleryUrls || [],
      sourcePage: 11,
    });
  }

  return result;
}

export function mergeSamajGauravWithSubmissions(
  seeded: SamajGauravEntry[] = SAMAJ_GAURAV_2026,
  liveSubmissions: KarmaSubmission[] = [],
  masterHonours: KarmaHonourRecord[] = []
): SamajGauravEntry[] {
  const overrideMap = new Map<string, KarmaHonourRecord>();
  const addedRecords: KarmaHonourRecord[] = [];

  for (const rec of masterHonours) {
    if (rec.category !== 'samaj_gaurav') continue;
    if (seeded.some((g) => g.id === rec.id)) {
      overrideMap.set(rec.id, rec);
    } else if (!rec.deleted) {
      addedRecords.push(rec);
    }
  }

  const result: SamajGauravEntry[] = [];
  for (const g of seeded) {
    const ov = overrideMap.get(g.id);
    if (ov?.deleted) continue;
    if (ov) {
      result.push({
        id: g.id,
        year: ov.year || g.year || 2026,
        bookletOrder: ov.bookletOrder || g.bookletOrder,
        honoureeNameHi: ov.nameHi || g.honoureeNameHi,
        honoureeNameEn: ov.nameEn || ov.nameHi || g.honoureeNameEn,
        designationHi: ov.designationHi ?? g.designationHi,
        designationEn: ov.designationEn ?? ov.designationHi ?? g.designationEn,
        district: ov.district ?? g.district,
        isCouple: ov.isCouple ?? g.isCouple,
        photoUrl: ov.photoUrl !== undefined ? ov.photoUrl : g.photoUrl,
        galleryUrls: ov.galleryUrls || g.galleryUrls || [],
        sourcePage: g.sourcePage,
      });
    } else {
      result.push({ ...g, galleryUrls: g.galleryUrls || [] });
    }
  }

  let nextOrder = result.length + 1;
  for (const rec of addedRecords) {
    result.push({
      id: rec.id,
      year: rec.year || 2026,
      bookletOrder: rec.bookletOrder || nextOrder++,
      honoureeNameHi: rec.nameHi,
      honoureeNameEn: rec.nameEn || rec.nameHi,
      designationHi: rec.designationHi,
      designationEn: rec.designationEn || rec.designationHi,
      district: rec.district,
      isCouple: rec.isCouple,
      photoUrl: rec.photoUrl || '',
      galleryUrls: rec.galleryUrls || [],
      sourcePage: 10,
    });
  }

  const seenNames = new Set(result.map((g) => `${g.year}:${normalizeHonourName(g.honoureeNameHi)}`));

  for (const sub of liveSubmissions) {
    if (sub.formType !== 'samaj_gaurav' || sub.status !== 'approved' || !sub.samajGaurav) {
      continue;
    }
    const ov = overrideMap.get(sub.id);
    if (ov?.deleted) continue;
    const sg = sub.samajGaurav;
    const subYear = Number.parseInt(sub.createdAt.slice(0, 4), 10) || 2026;
    const finalYear = ov?.year || subYear;
    const finalName = ov?.nameHi || sg.nomineeName;
    const key = `${finalYear}:${normalizeHonourName(finalName)}`;
    if (seenNames.has(key) || result.some((g) => g.id === sub.id)) {
      continue;
    }
    seenNames.add(key);
    result.push({
      id: sub.id,
      year: finalYear,
      bookletOrder: nextOrder++,
      honoureeNameHi: finalName,
      honoureeNameEn: ov?.nameEn || finalName,
      designationHi: ov?.designationHi || sg.field || undefined,
      designationEn: ov?.designationEn || sg.field || undefined,
      district: ov?.district || sg.district,
      isCouple: ov?.isCouple,
      photoUrl: ov?.photoUrl !== undefined ? ov.photoUrl : sg.photoUrl || '',
      galleryUrls: ov?.galleryUrls || [],
      sourcePage: 10,
    });
  }

  return result;
}

export function extractAvailableHonourYears(
  items: Array<{ year: number }>
): number[] {
  const yearSet = new Set<number>([...HONOUR_DEFAULT_YEARS]);
  for (const item of items) {
    if (Number.isFinite(item.year) && item.year >= 2024 && item.year <= 2100) {
      yearSet.add(item.year);
    }
  }
  return Array.from(yearSet).sort((a, b) => a - b);
}

export function filterAndSortMedhaviStudents(
  items: MedhaviStudentEntry[],
  classFilter: MedhaviClassFilter,
  query: string,
  sortMode: MedhaviSortMode = 'booklet',
  yearFilter: HonourYearFilter = 'all'
): MedhaviStudentEntry[] {
  const filtered = items.filter((item) => {
    if (yearFilter !== 'all' && item.year !== yearFilter) {
      return false;
    }
    if (classFilter !== 'all' && item.className !== classFilter) {
      return false;
    }
    if (!query.trim()) return true;
    return matchesBilingualSearch(
      [
        item.studentNameHi,
        item.studentNameEn,
        item.className,
        String(item.year),
        item.schoolName || '',
        item.district || '',
        `${item.percentage}%`,
        item.className === '12th' ? '12वीं बारहवीं' : '10वीं दसवीं',
      ],
      query
    );
  });

  if (sortMode === 'percentage_desc') {
    return [...filtered].sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      return a.bookletOrder - b.bookletOrder;
    });
  }
  return [...filtered].sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    return a.bookletOrder - b.bookletOrder;
  });
}

export function filterSamajGauravEntries(
  items: SamajGauravEntry[],
  query: string,
  yearFilter: HonourYearFilter = 'all'
): SamajGauravEntry[] {
  const sorted = items
    .filter((item) => yearFilter === 'all' || item.year === yearFilter)
    .sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return a.bookletOrder - b.bookletOrder;
    });
  if (!query.trim()) return sorted;
  return sorted.filter((item) =>
    matchesBilingualSearch(
      [
        item.honoureeNameHi,
        item.honoureeNameEn,
        item.designationHi || '',
        item.designationEn || '',
        item.district || '',
        String(item.year),
        item.isCouple ? 'युगल couple' : '',
      ],
      query
    )
  );
}
