import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isSameMatrimonialIdentity,
  matchesBilingualSearch,
  matchesDirectorySearchMode,
  NOT_AVAILABLE_TEXT,
} from '../src/lib/biodataCompleteness.ts';
import { SAMMELAN_DIRECTORY_2026 } from '../src/data/sammelanDirectory2026.ts';
import {
  buildShuffleOrderMap,
  sortByManualPositions,
  sortDirectorySubmissions,
} from '../src/lib/directorySort.ts';
import type { KarmaSubmission } from '../src/types/models.ts';

function makeSubmission(
  id: string,
  candidateName: string,
  gender: 'groom' | 'bride',
  createdAt: string,
  serialNo?: string
): KarmaSubmission {
  return {
    id,
    refCode: `JSP-${id}`,
    formType: 'matrimonial',
    submittedByUid: 'u1',
    submittedByEmail: 'u1@example.com',
    submittedByName: 'Tester',
    status: 'approved',
    createdAt,
    matrimonial: {
      serialNo,
      submittedByRelation: 'father',
      gender,
      candidateName,
      dobOrAge: '01/01/1998',
      height: '5.8 फीट',
      education: 'बी.टेक.',
      occupation: 'इंजीनियर',
      gotraOrKul: 'भारद्वाज',
      fatherName: 'मोहन सिंह',
      motherName: 'सरोज देवी',
      cityState: 'शाहपुर, बुरहानपुर (म.प्र.)',
      contactPhone: '9876543210',
    },
  };
}

describe('Directory name formatting', () => {
  it('removes leading honorifics like श्री, कुंवर, कुमारी from candidateName while preserving middle words', () => {
    assert.equal(formatCandidateDisplayName('श्री नीरज मोहनसिंह ठाकुर'), 'नीरज मोहनसिंह ठाकुर');
    assert.equal(formatCandidateDisplayName('कुंवर अनिमेष सिंह एम. तंवर'), 'अनिमेष सिंह एम. तंवर');
    assert.equal(formatCandidateDisplayName('कुमारी वीथिका सिंह चौहान'), 'वीथिका सिंह चौहान');
    assert.equal(formatCandidateDisplayName('कुमारी साक्षी मनोज श्री देव'), 'साक्षी मनोज श्री देव');
    assert.equal(formatCandidateDisplayName('नेहा राठोर'), 'नेहा राठोर');
  });

  it('adds श्री prefix to fatherName unless already prefixed or missing', () => {
    assert.equal(formatFatherDisplayName('मोहनसिंह ठाकुर'), 'श्री मोहनसिंह ठाकुर');
    assert.equal(formatFatherDisplayName('श्री महेश सिंह वी. तंवर'), 'श्री महेश सिंह वी. तंवर');
    assert.equal(formatFatherDisplayName('स्व. अर्जुन सिंह बैस'), 'स्व. अर्जुन सिंह बैस');
    assert.equal(formatFatherDisplayName('डॉ. अजीत सिंह'), 'डॉ. अजीत सिंह');
    assert.equal(formatFatherDisplayName(''), NOT_AVAILABLE_TEXT);
  });
});

describe('Bilingual Hindi-English search', () => {
  it('matches राहुल / rahul, सोनू / sonu, मोनू / monu across scripts', () => {
    assert.equal(matchesBilingualSearch(['राहुल किरनसिंह दीक्षित', 'इंदौर'], 'rahul'), true);
    assert.equal(matchesBilingualSearch(['राहुल किरनसिंह दीक्षित', 'इंदौर'], 'राहुल'), true);
    assert.equal(matchesBilingualSearch(['सोनू परदेशी'], 'sonu'), true);
    assert.equal(matchesBilingualSearch(['मोनू सिंह चौहान'], 'monu'), true);
    assert.equal(matchesBilingualSearch(['नेहा राठोर'], 'sonu'), false);
  });
});

describe('Directory sorting & shuffling', () => {
  const items = [
    makeSubmission('1', 'श्री गौरव सिंह', 'groom', '2026-11-20T10:00:00Z', '01'),
    makeSubmission('2', 'कुमारी अनीता चौहान', 'bride', '2026-12-01T10:00:00Z', '02'),
    makeSubmission('3', 'राहुल राठोर', 'groom', '2026-12-05T10:00:00Z'),
  ];

  it('places newest submissions on top in newest_first mode', () => {
    const sorted = sortDirectorySubmissions(items, 'newest_first');
    assert.deepEqual(sorted.map((s) => s.id), ['3', '2', '1']);
  });

  it('sorts A-Z by clean candidate name without honorifics', () => {
    const sorted = sortDirectorySubmissions(items, 'name_asc');
    assert.deepEqual(sorted.map((s) => s.id), ['2', '1', '3']);
  });

  it('orders cards using shuffle rank map', () => {
    const rankMap = buildShuffleOrderMap(items.map((i) => i.id), () => 0.1);
    const shuffled = sortDirectorySubmissions(items, 'shuffled', rankMap);
    assert.equal(shuffled.length, 3);
    assert.deepEqual(new Set(shuffled.map((s) => s.id)), new Set(['1', '2', '3']));
  });
});

describe('Directory dataset & smart deduplication', () => {
  it('contains no duplicate IDs, refCodes, or excluded duplicate serials (129, 142, 144)', () => {
    const ids = SAMMELAN_DIRECTORY_2026.map((s) => s.id);
    const refs = SAMMELAN_DIRECTORY_2026.map((s) => s.refCode);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(new Set(refs).size, refs.length);
    assert.equal(ids.includes('sammelan-sno-129'), false);
    assert.equal(ids.includes('sammelan-sno-142'), false);
    assert.equal(ids.includes('sammelan-sno-144'), false);
    assert.equal(ids.includes('sammelan-sno-147'), true);
  });

  it('detects manual offline duplicates while preserving siblings', () => {
    assert.equal(
      isSameMatrimonialIdentity(
        {
          gender: 'groom',
          candidateName: 'Deepak Thakur',
          fatherName: 'Bhimsing Thakur',
          contactPhone: '9977446275',
        },
        {
          gender: 'groom',
          candidateName: 'कुंवर दीपक भीमसिंह ठाकुर',
          fatherName: 'श्री भीमसिंह ठाकुर',
          contactPhone: '+91 9977446275',
        }
      ),
      true
    );

    // Siblings sharing father & phone must NOT be treated as duplicates
    assert.equal(
      isSameMatrimonialIdentity(
        {
          gender: 'bride',
          candidateName: 'Neha Verma',
          fatherName: 'Rajesh Verma',
          contactPhone: '9907701119',
        },
        {
          gender: 'bride',
          candidateName: 'Megha Verma',
          fatherName: 'Rajesh Verma',
          contactPhone: '9907701119',
        }
      ),
      false
    );
  });
});

describe('Directory search modes (name, card_no, serial_no, all)', () => {
  const sample = {
    refCode: 'JSP-MAT-2665',
    matrimonial: {
      serialNo: '01',
      candidateName: 'कुमारी पूर्वा गौतम',
      fatherName: 'श्री प्रमोद सिंह गौतम',
      contactPhone: '9422805257',
      about: 'शीट क्रमांक (S.NO): 37',
      cityState: 'नागपुर, महाराष्ट्र',
    },
  };

  it('matches card number with or without hyphens (2665, JSP-MAT-2665, JSPMAT2665)', () => {
    assert.equal(matchesDirectorySearchMode(sample, '2665', 'all'), true);
    assert.equal(matchesDirectorySearchMode(sample, '2665', 'card_no'), true);
    assert.equal(matchesDirectorySearchMode(sample, 'JSPMAT2665', 'card_no'), true);
    assert.equal(matchesDirectorySearchMode(sample, 'JSP-MAT-2665', 'card_no'), true);
    assert.equal(matchesDirectorySearchMode(sample, '5962, 2665', 'card_no'), true);
    assert.equal(matchesDirectorySearchMode(sample, '5962', 'card_no'), false);
  });

  it('matches serial numbers (01, 1, 37) and names cleanly', () => {
    assert.equal(matchesDirectorySearchMode(sample, '01', 'serial_no'), true);
    assert.equal(matchesDirectorySearchMode(sample, '1', 'serial_no'), true);
    assert.equal(matchesDirectorySearchMode(sample, '37', 'serial_no', true), true);
    assert.equal(matchesDirectorySearchMode(sample, 'पूर्वा', 'name'), true);
    assert.equal(matchesDirectorySearchMode(sample, '2665', 'name'), false);
  });
});

describe('Manual position ordering (1, 2, 3...)', () => {
  it('places manually numbered cards first in ascending order and keeps others in original order', () => {
    const list = [
      { id: 'a' },
      { id: 'b' },
      { id: 'c' },
      { id: 'd' },
      { id: 'e' },
    ];
    const sorted = sortByManualPositions(list, { d: 1, b: 2, e: 5 });
    assert.deepEqual(
      sorted.map((x) => x.id),
      ['d', 'b', 'e', 'a', 'c']
    );
  });
});
