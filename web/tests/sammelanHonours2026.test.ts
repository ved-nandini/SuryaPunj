import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  getMedhaviCounts,
  MEDHAVI_STUDENTS_2026,
  SAMAJ_GAURAV_2026,
} from '../src/data/sammelanHonours2026.ts';
import {
  filterAndSortMedhaviStudents,
  filterSamajGauravEntries,
  mergeMedhaviWithSubmissions,
  mergeSamajGauravWithSubmissions,
} from '../src/lib/honoursUtils.ts';
import type { KarmaSubmission } from '../src/types/models.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '..', 'public');

describe('Sammelan 2026 Honours Dataset (PDF Pages 9, 10 & 11)', () => {
  it('contains exact counts: 12 Class 12th, 9 Class 10th students, and 38 Samaj Gaurav entries', () => {
    const counts = getMedhaviCounts();
    assert.equal(counts.class12, 12);
    assert.equal(counts.class10, 9);
    assert.equal(counts.total, 21);
    assert.equal(counts.samajGaurav, 38);

    const p9 = SAMAJ_GAURAV_2026.filter((g) => g.sourcePage === 9);
    const p10 = SAMAJ_GAURAV_2026.filter((g) => g.sourcePage === 10);
    assert.equal(p9.length, 20);
    assert.equal(p10.length, 18);
  });

  it('has unique IDs, valid percentages (>=75%), and every portrait file exists on disk', () => {
    const studentIds = MEDHAVI_STUDENTS_2026.map((s) => s.id);
    const gauravIds = SAMAJ_GAURAV_2026.map((g) => g.id);
    assert.equal(new Set(studentIds).size, 21);
    assert.equal(new Set(gauravIds).size, 38);

    for (const st of MEDHAVI_STUDENTS_2026) {
      assert.ok(st.studentNameHi.trim().length > 3);
      assert.ok(st.studentNameEn.trim().length > 3);
      assert.ok(st.percentage >= 75 && st.percentage <= 100);
      const imgPath = path.join(publicDir, st.photoUrl);
      assert.equal(fs.existsSync(imgPath), true, `Missing student photo: ${st.photoUrl}`);
      assert.ok(fs.statSync(imgPath).size > 2000, `Empty student photo: ${st.photoUrl}`);
    }

    for (const g of SAMAJ_GAURAV_2026) {
      assert.ok(g.honoureeNameHi.trim().length > 4);
      assert.ok(g.honoureeNameEn.trim().length > 4);
      const imgPath = path.join(publicDir, g.photoUrl);
      assert.equal(fs.existsSync(imgPath), true, `Missing Samaj Gaurav photo: ${g.photoUrl}`);
      assert.ok(fs.statSync(imgPath).size > 2000, `Empty Samaj Gaurav photo: ${g.photoUrl}`);
    }
  });
});

describe('Honours Filtering, Sorting & Live Submission Merging', () => {
  it('filters by class (12th vs 10th) and sorts highest percentage first', () => {
    const class10Top = filterAndSortMedhaviStudents(
      MEDHAVI_STUDENTS_2026,
      '10th',
      '',
      'percentage_desc'
    );
    assert.equal(class10Top.length, 9);
    assert.equal(class10Top[0]?.percentage, 95.9);
    assert.equal(class10Top[0]?.studentNameHi, 'प्राणंजय सिंह नरेंद्र सिंह सिकरवार');

    const class12Top = filterAndSortMedhaviStudents(
      MEDHAVI_STUDENTS_2026,
      '12th',
      '',
      'percentage_desc'
    );
    assert.equal(class12Top.length, 12);
    assert.equal(class12Top[0]?.percentage, 88);
    assert.equal(class12Top[0]?.studentNameHi, 'कु. भूमि श्याम सिंह चौहान');
  });

  it('supports bilingual Hindi/English search for students and Samaj Gaurav', () => {
    const bhumiHits = filterAndSortMedhaviStudents(MEDHAVI_STUDENTS_2026, 'all', 'bhumi');
    assert.equal(bhumiHits.length, 1);
    assert.equal(bhumiHits[0]?.id, 'medhavi-12-01');

    const patrakarHits = filterSamajGauravEntries(SAMAJ_GAURAV_2026, 'पत्रकार');
    assert.equal(patrakarHits.length, 2);
  });

  it('merges newly approved live submissions while deduplicating seeded names', () => {
    const live: KarmaSubmission[] = [
      {
        id: 'dup-student',
        refCode: 'JSP-EDU-901',
        formType: 'meritorious_student',
        submittedByUid: 'u1',
        submittedByEmail: 'u1@example.com',
        submittedByName: 'Parent',
        status: 'approved',
        createdAt: '2026-12-12T10:00:00Z',
        studentAward: {
          studentName: 'कु. भूमि श्याम सिंह चौहान',
          className: '12th',
          percentage: 88,
          schoolName: 'School',
          district: 'बुरहानपुर',
          parentName: 'श्याम सिंह चौहान',
          contactPhone: '9999999999',
        },
      },
      {
        id: 'new-student',
        refCode: 'JSP-EDU-902',
        formType: 'meritorious_student',
        submittedByUid: 'u2',
        submittedByEmail: 'u2@example.com',
        submittedByName: 'Parent 2',
        status: 'approved',
        createdAt: '2026-12-12T11:00:00Z',
        studentAward: {
          studentName: 'आरव सिंह राजपूत',
          className: '12th',
          percentage: 91.5,
          schoolName: 'School 2',
          district: 'बुरहानपुर',
          parentName: 'विजय सिंह राजपूत',
          contactPhone: '8888888888',
        },
      },
      {
        id: 'new-gaurav',
        refCode: 'JSP-GRV-903',
        formType: 'samaj_gaurav',
        submittedByUid: 'u3',
        submittedByEmail: 'u3@example.com',
        submittedByName: 'Member 3',
        status: 'approved',
        createdAt: '2026-12-12T12:00:00Z',
        samajGaurav: {
          nomineeName: 'श्री रघुवीर सिंह सोलंकी जी',
          field: 'कृषि नवाचार',
          district: 'बुरहानपुर',
          achievements: 'जैविक खेती अभियान',
          contactPhone: '7777777777',
        },
      },
    ];

    const mergedStudents = mergeMedhaviWithSubmissions(MEDHAVI_STUDENTS_2026, live);
    assert.equal(mergedStudents.length, 22);

    const mergedGaurav = mergeSamajGauravWithSubmissions(SAMAJ_GAURAV_2026, live);
    assert.equal(mergedGaurav.length, 39);
  });
});
