import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDuplicateFingerprint,
  checkSubmissionAgainstPool,
  compareDuplicateFingerprints,
  compareMatrimonialPair,
  computeDirectoryDuplicates,
} from '../src/lib/duplicateDetector.ts';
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

describe('60%+ pre-submit duplicate blocking (cross-script Hindi/English & fingerprint)', () => {
  it('blocks Asmita screenshot case: Hindi pending vs English resubmit, even with accidental groom gender', async () => {
    const existingHindi = makeSub(
      'asmita-1',
      makeMat({
        candidateName: 'अस्मिता सुरेन्द्रसिंह गहलोद',
        fatherName: 'श्री सुरेन्द्रसिंह मनोहरसिंह गहलोत',
        motherName: 'मनीषा',
        dobOrAge: '07/11/2006 (07:07 PM)',
        gotraOrKul: 'गौतम',
        education: 'बीकॉम',
        occupation: 'टीचिंग',
        cityState: 'इच्छापुर वार्ड नं 18, बुरहानपुर (Burhanpur), मध्य प्रदेश',
        contactPhone: '9827061965',
        gender: 'bride',
      }),
      'pending'
    );

    const englishDuplicateMistakenGender = {
      formType: 'matrimonial' as const,
      matrimonial: makeMat({
        candidateName: 'Asmita Surendra Singh Gehalod',
        fatherName: 'श्री Surendra Singh Gehalod',
        motherName: 'Manisha Gehalod',
        dobOrAge: '07/11/2006 (07:07 PM)',
        gotraOrKul: 'Goutam',
        education: 'Bcom Computet',
        occupation: 'Teaching',
        cityState: 'Ichhapu Ward No18 Burhanpur, बुरहानपुर (Burhanpur), मध्य प्रदेश',
        contactPhone: '9827061965, 9893255291',
        gender: 'groom' as const,
      }),
    };

    const poolHit = checkSubmissionAgainstPool(englishDuplicateMistakenGender, [existingHindi], 60);
    assert.ok(poolHit, 'Expected >= 60% duplicate hit on pool');
    assert.ok(poolHit.percent >= 60, `Expected >=60%, got ${poolHit.percent}%`);
    assert.equal(poolHit.status, 'pending');

    // Also verify privacy-safe SHA-256 fingerprint match works identically without plaintext PII
    const fpExisting = await buildDuplicateFingerprint(existingHindi);
    const fpCandidate = await buildDuplicateFingerprint({
      id: 'cand-2',
      refCode: 'JSP-MAT-9999',
      status: 'pending',
      createdAt: '2026-12-12T00:00:00.000Z',
      ...englishDuplicateMistakenGender,
    });
    const fpMatch = compareDuplicateFingerprints(fpCandidate, fpExisting);
    assert.ok(fpMatch.percent >= 60, `Expected fingerprint >=60%, got ${fpMatch.percent}%`);
  });

  it('ignores rejected entries and blocks duplicate enquiry submissions', () => {
    const existingEnq: KarmaSubmission = {
      id: 'enq-1',
      refCode: 'JSP-ENQ-1101',
      formType: 'enquiry',
      submittedByUid: 'public-guest',
      submittedByEmail: 'guest-signup@suryapunj.org',
      submittedByName: 'राहुल चौहान',
      status: 'pending',
      createdAt: '2026-12-10T00:00:00.000Z',
      enquiry: {
        fullName: 'राहुल सिंह चौहान',
        phone: '9827012345',
        city: 'शाहपुर, बुरहानपुर',
        interest: 'स्वयंसेवक',
        message: 'जुड़ना चाहता हूँ',
      },
    };

    const dupHit = checkSubmissionAgainstPool(
      {
        formType: 'enquiry',
        enquiry: {
          fullName: 'Rahul Singh Chouhan',
          phone: '9827012345',
          city: 'Shahpur, Burhanpur',
          interest: 'Volunteer',
          message: 'Want to join',
        },
      },
      [existingEnq],
      60
    );
    assert.ok(dupHit);
    assert.ok(dupHit.percent >= 60);

    const rejectedHit = checkSubmissionAgainstPool(
      {
        formType: 'enquiry',
        enquiry: {
          fullName: 'Rahul Singh Chouhan',
          phone: '9827012345',
          city: 'Shahpur, Burhanpur',
          interest: 'Volunteer',
          message: 'Want to join',
        },
      },
      [{ ...existingEnq, status: 'rejected' }],
      60
    );
    assert.equal(rejectedHit, null);
  });
});
