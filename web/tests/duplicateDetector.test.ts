import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { compareMatrimonialPair, computeDirectoryDuplicates } from '../src/lib/duplicateDetector.ts';
import { doesWordMatchBilingualQuery, matchesBilingualSearch } from '../src/lib/biodataCompleteness.ts';
import type { KarmaSubmission, MatrimonialDetails } from '../src/types/models.ts';

function makeMat(overrides: Partial<MatrimonialDetails>): MatrimonialDetails {
  return {
    serialNo: '01',
    submittedByRelation: 'father',
    gender: 'groom',
    candidateName: 'अनिमेष सिंह चौहान',
    fatherName: 'श्री अतीवीर सिंह चौहान',
    motherName: 'श्रीमती किरण चौहान',
    dobOrAge: '23/10/1993',
    height: '5.10 फीट',
    education: 'Graduate',
    gotraOrKul: 'वत्स',
    mamaGotra: 'गौर',
    occupation: 'नौकरी',
    cityState: 'B-24 प्रगति नगर, बुरहानपुर',
    contactPhone: '8770218681',
    ...overrides,
  };
}

function makeSub(id: string, mat: MatrimonialDetails, status: KarmaSubmission['status'] = 'pending'): KarmaSubmission {
  return {
    id,
    refCode: `JSP-${id}`,
    formType: 'matrimonial',
    submittedByUid: 'u1',
    submittedByEmail: 'a@b.com',
    submittedByName: 'Admin',
    status,
    createdAt: '2026-12-01T00:00:00.000Z',
    matrimonial: mat,
  };
}

describe('duplicateDetector — >=50% similarity & matched fields', () => {
  it('detects bilingual Hindi/English duplicate profiles >= 50%', () => {
    const a = makeMat({
      serialNo: '10',
      candidateName: 'सेजल विजयसिंह चौहान',
      fatherName: 'विजयसिंह छोटूसिंह चौहान',
      motherName: 'सुनीता विजयसिंह चौहान',
      dobOrAge: '18/12/2001',
      gotraOrKul: 'वत्स',
      mamaGotra: 'कश्यप',
      cityState: 'चंद्रपुर',
      contactPhone: '9284932684',
      gender: 'bride',
    });
    const b = makeMat({
      serialNo: '144',
      candidateName: 'Sejal vijaysingh chawhan',
      fatherName: 'Late vijaysingh chotusingh chawhan',
      motherName: 'Sunita vijaysingh chawhan',
      dobOrAge: '18/12/2001',
      gotraOrKul: 'Vastya',
      mamaGotra: 'Kashyap',
      cityState: 'Naginabagh chandrapur',
      contactPhone: '9284933684',
      gender: 'bride',
    });

    const res = compareMatrimonialPair(a, b);
    assert.ok(res.percent >= 50, `Expected >=50%, got ${res.percent}%`);
    assert.ok(res.matchedFieldsHi.includes('नाम'));
    assert.ok(res.matchedFieldsHi.includes('जन्मतिथि'));
  });

  it('does not flag siblings with different candidate name, DOB, and phone', () => {
    const brother1 = makeMat({
      serialNo: '61',
      candidateName: 'समर सिंह चौहान',
      fatherName: 'स्व. श्री किशोरीलाल चौहान',
      motherName: 'श्रीमती माया बाई चौहान',
      dobOrAge: '23/05/1993',
      gotraOrKul: 'वत्स',
      mamaGotra: 'भारद्वाज',
      cityState: 'प्रणाम सिटी फेज-1, आनंद नगर, खंडवा',
      contactPhone: '6265942258',
    });
    const brother2 = makeMat({
      serialNo: '175',
      candidateName: 'प्रदीप सिंह चौहान',
      fatherName: 'स्व. श्री किशोरीलाल चौहान',
      motherName: 'श्रीमती माया बाई चौहान',
      dobOrAge: '07/07/1994',
      gotraOrKul: 'वत्स',
      mamaGotra: 'भारद्वाज',
      cityState: 'प्रणाम सिटी फेज-1, आनंद नगर, खंडवा',
      contactPhone: '8085694397',
    });

    const res = compareMatrimonialPair(brother1, brother2);
    assert.ok(res.percent < 50, `Siblings should be <50%, got ${res.percent}%`);
  });

  it('groups duplicate pairs in computeDirectoryDuplicates', () => {
    const s1 = makeSub('s1', makeMat({ serialNo: '01', candidateName: 'Kshitija Chauhan', contactPhone: '9573078910', gender: 'bride' }), 'approved');
    const s2 = makeSub('s2', makeMat({ serialNo: '129', candidateName: 'KSHITIJA CHAUHAN', contactPhone: '9573078910', gender: 'bride' }), 'pending');
    const s3 = makeSub('s3', makeMat({ serialNo: '02', candidateName: 'Gaurav Gahlod', fatherName: 'Gokul Singh', contactPhone: '9301104003', dobOrAge: '05/03/1993' }), 'approved');

    const map = computeDirectoryDuplicates([s1, s2, s3], 50);
    assert.equal(map.has('s1'), true);
    assert.equal(map.has('s2'), true);
    assert.equal(map.has('s3'), false);
    assert.equal(map.get('s1')?.matches[0].otherId, 's2');
  });
});

describe('bilingual search & word highlighting', () => {
  it('matches English VIKAS/VIKASH/SONU against Hindi विकास/सोनू across candidate, father, mother', () => {
    assert.equal(matchesBilingualSearch(['विकास सिंह ठाकुर', 'श्री रमेश', 'सुनीता'], 'VIKAS'), true);
    assert.equal(matchesBilingualSearch(['विकास सिंह ठाकुर', 'श्री रमेश', 'सुनीता'], 'VIKASH'), true);
    assert.equal(matchesBilingualSearch(['राहुल', 'श्री सोनू सिंह', 'मीना'], 'SONU'), true);
    assert.equal(matchesBilingualSearch(['नेहा', 'अजय', 'सोनू बाई'], 'sonu'), true);

    assert.equal(doesWordMatchBilingualQuery('विकास', 'VIKAS'), true);
    assert.equal(doesWordMatchBilingualQuery('सोनू', 'SONU'), true);
    assert.equal(doesWordMatchBilingualQuery('ठाकुर', 'VIKAS'), false);
  });
});
