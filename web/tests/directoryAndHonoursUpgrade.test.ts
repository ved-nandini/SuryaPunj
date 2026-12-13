import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MEDHAVI_STUDENTS_2026,
  SAMAJ_GAURAV_2026,
} from '../src/data/sammelanHonours2026.ts';
import {
  buildMarriedAdminNote,
  buildRecycledAdminNote,
  parseMarriedAdminNote,
  parseRecycledAdminNote,
} from '../src/lib/biodataCompleteness.ts';
import {
  extractAvailableHonourYears,
  filterAndSortMedhaviStudents,
  filterSamajGauravEntries,
  mergeMedhaviWithSubmissions,
  mergeSamajGauravWithSubmissions,
} from '../src/lib/honoursUtils.ts';
import {
  extractProfileStateDistrict,
  matchesAgeGroup,
  parseAgeFromDob,
} from '../src/lib/locationMatcher.ts';
import type { KarmaHonourRecord } from '../src/types/models.ts';

describe('Location Parsing (State & District Synced with Registration Form)', () => {
  it('prefers structured state and district fields when present', () => {
    const loc = extractProfileStateDistrict({
      state: 'मध्य प्रदेश',
      district: 'बुरहानपुर (Burhanpur)',
      cityState: 'शाहपुर, बुरहानपुर',
    });
    assert.equal(loc.stateHi, 'मध्य प्रदेश');
    assert.equal(loc.district, 'बुरहानपुर (Burhanpur)');
  });

  it('extracts state and district from legacy cityState strings across states', () => {
    assert.deepEqual(extractProfileStateDistrict({ cityState: 'उज्जैन (मध्य प्रदेश)' }), {
      stateHi: 'मध्य प्रदेश',
      district: 'उज्जैन (Ujjain)',
    });
    assert.deepEqual(extractProfileStateDistrict({ cityState: 'धनकवड़ी, पुणे 411043' }), {
      stateHi: 'महाराष्ट्र',
      district: 'पुणे (Pune)',
    });
    assert.deepEqual(extractProfileStateDistrict({ cityState: 'वाशिम (महाराष्ट्र) 444505' }), {
      stateHi: 'महाराष्ट्र',
      district: 'वाशिम (Washim)',
    });
    assert.deepEqual(extractProfileStateDistrict({ cityState: 'सूरत (गुजरात)' }), {
      stateHi: 'गुजरात',
      district: 'सूरत (Surat)',
    });
  });
});

describe('Age Group Parsing & Married Admin Archive Note', () => {
  it('parses DD/MM/YYYY and YYYY-MM-DD dates into accurate age groups', () => {
    assert.equal(parseAgeFromDob('21/02/1998'), 28);
    assert.equal(matchesAgeGroup('21/02/1998', '25_29'), true);
    assert.equal(matchesAgeGroup('18/12/2003', '18_24'), true);
    assert.equal(matchesAgeGroup('1991-05-10', '30_plus'), true);
  });

  it('encodes and decodes Married archive notes cleanly without colliding with Recycle Bin', () => {
    const note = buildMarriedAdminNote('master@suryapunj.org', 'दिसंबर 2026 शाहपुर');
    const parsed = parseMarriedAdminNote(note);
    assert.equal(parsed.isMarried, true);
    assert.equal(parsed.markedBy, 'master@suryapunj.org');
    assert.equal(parsed.remark, 'दिसंबर 2026 शाहपुर');
    assert.equal(parseRecycledAdminNote(note).isRecycled, false);

    const recycled = buildRecycledAdminNote('master@suryapunj.org');
    assert.equal(parseMarriedAdminNote(recycled).isMarried, false);
  });
});

describe('Honours Multi-Year (2026, 2027, 2028), Master Admin CRUD & Multi-Photo Merge', () => {
  it('supports editing seeded cards with 4-5 gallery photos and adding future years (2027, 2028)', () => {
    const overrides: KarmaHonourRecord[] = [
      {
        id: 'medhavi-12-01',
        category: 'medhavi',
        year: 2026,
        bookletOrder: 1,
        nameHi: 'कु. भूमि श्याम सिंह चौहान (संशोधित)',
        nameEn: 'Ku. Bhumi Chauhan',
        className: '12th',
        percentage: 89.5,
        photoUrl: 'honours-photos/medhavi-12/m12-01.jpg',
        galleryUrls: [
          'https://example.com/stage1.jpg',
          'https://example.com/stage2.jpg',
          'https://example.com/stage3.jpg',
          'https://example.com/stage4.jpg',
          'https://example.com/stage5.jpg',
        ],
      },
      {
        id: 'medhavi-2027-01',
        category: 'medhavi',
        year: 2027,
        bookletOrder: 1,
        nameHi: 'आदित्य सिंह राठौर',
        nameEn: 'Aditya Singh Rathore',
        className: '10th',
        percentage: 96.4,
        photoUrl: 'https://example.com/aditya.jpg',
        galleryUrls: ['https://example.com/aditya-stage1.jpg'],
      },
      {
        id: 'samaj-gaurav-2028-01',
        category: 'samaj_gaurav',
        year: 2028,
        bookletOrder: 1,
        nameHi: 'श्री देवेंद्र सिंह सोलंकी जी',
        nameEn: 'Shri Devendra Singh Solanki Ji',
        designationHi: 'समाज सेवा',
        photoUrl: 'https://example.com/devendra.jpg',
        galleryUrls: ['https://example.com/s1.jpg', 'https://example.com/s2.jpg'],
      },
    ];

    const mergedStudents = mergeMedhaviWithSubmissions(MEDHAVI_STUDENTS_2026, [], overrides);
    assert.equal(mergedStudents.length, 22);
    const bhumi = mergedStudents.find((s) => s.id === 'medhavi-12-01');
    assert.equal(bhumi?.percentage, 89.5);
    assert.equal(bhumi?.galleryUrls?.length, 5);

    const years = extractAvailableHonourYears(mergedStudents);
    assert.deepEqual(years, [2026, 2027, 2028]);

    const only2027 = filterAndSortMedhaviStudents(mergedStudents, 'all', '', 'booklet', 2027);
    assert.equal(only2027.length, 1);
    assert.equal(only2027[0]?.studentNameHi, 'आदित्य सिंह राठौर');

    const mergedGaurav = mergeSamajGauravWithSubmissions(SAMAJ_GAURAV_2026, [], overrides);
    assert.equal(mergedGaurav.length, 39);
    const only2028 = filterSamajGauravEntries(mergedGaurav, '', 2028);
    assert.equal(only2028.length, 1);
    assert.equal(only2028[0]?.galleryUrls?.length, 2);
  });
});
