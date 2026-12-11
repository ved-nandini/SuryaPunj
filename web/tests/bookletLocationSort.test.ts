import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyBookletLocationTier,
  hasBookletProfilePhoto,
  isTrailingBookletSurname,
  sortBookletByLocationAndSurname,
} from '../src/lib/bookletLocationSort.ts';
import type { KarmaSubmission } from '../src/types/models.ts';

function makeSub(
  id: string,
  candidateName: string,
  fatherName: string,
  cityState: string,
  photoUrl: string | undefined = 'https://example.com/photo.jpg'
): KarmaSubmission {
  return {
    id,
    refCode: id,
    formType: 'matrimonial',
    submittedByUid: 'test',
    submittedByEmail: 'test@example.com',
    submittedByName: 'test',
    status: 'approved',
    createdAt: '2026-12-01T00:00:00Z',
    matrimonial: {
      submittedByRelation: 'father',
      gender: 'groom',
      candidateName,
      fatherName,
      motherName: 'माता',
      dobOrAge: '01/01/1998',
      height: '5.8 फीट',
      education: 'बी.ई.',
      gotraOrKul: 'भारद्वाज',
      occupation: 'नौकरी',
      cityState,
      contactPhone: '9999999999',
      photoUrl,
    },
  };
}

describe('bookletLocationSort — Burhanpur -> MP -> MH/Other + trailing surnames', () => {
  it('classifies Burhanpur, other MP, and Maharashtra/other states accurately', () => {
    assert.equal(classifyBookletLocationTier('लालबाग, बुरहानपुर (मप्र)'), 1);
    assert.equal(classifyBookletLocationTier('ग्राम बसाड़, शाहपुर'), 1);
    assert.equal(classifyBookletLocationTier('विजयनगर, इंदौर (मध्य प्रदेश)'), 2);
    assert.equal(classifyBookletLocationTier('पुणे (महाराष्ट्र)'), 3);
  });

  it('detects Kushwaha, Patil, and Dhanore/Ghanore surnames', () => {
    assert.equal(isTrailingBookletSurname('मोहित कुशवाह', 'श्री संतोष कुशवाह'), true);
    assert.equal(isTrailingBookletSurname('रामचंद्र सिंह', 'श्री दरबार सिंह पाटिल'), true);
    assert.equal(isTrailingBookletSurname('हिमांशु धनोरे', 'श्री विनोद धनोरे'), true);
    assert.equal(isTrailingBookletSurname('राहुल घनोरे', 'श्री रमेश घनोरे'), true);
    assert.equal(isTrailingBookletSurname('नीरज सिंह', 'श्री मोहन सिंह ठाकुर'), false);
  });

  it('sorts Burhanpur -> Other MP -> Maharashtra, placing Kushwaha/Patil/Dhanore last within each city tier', () => {
    const list = [
      makeSub('mh-normal', 'नीरज सिंह', 'श्री मोहन सिंह ठाकुर', 'वाशिम (महाराष्ट्र)'),
      makeSub('bnp-kushwah', 'मोहित कुशवाह', 'श्री संतोष कुशवाह', 'जैनाबाद, बुरहानपुर'),
      makeSub('mp-patil', 'आकाश पाटिल', 'श्री राजेश पाटिल', 'इंदौर (मप्र)'),
      makeSub('mp-normal', 'करण सिंह', 'श्री शेखर सिंह झाला', 'इंदौर (मप्र)'),
      makeSub('bnp-dhanore', 'हिमांशु धनोरे', 'श्री विनोद धनोरे', 'बुरहानपुर'),
      makeSub('bnp-normal', 'अनुराग सिंह', 'श्री दिलीप सिंह बैस', 'महाजनापेठ, बुरहानपुर'),
      makeSub('mh-patil', 'रामचंद्र सिंह', 'श्री दरबार सिंह पाटिल', 'जलगाँव (महाराष्ट्र)'),
    ];

    const sortedIds = sortBookletByLocationAndSurname(list).map((x) => x.id);
    assert.deepEqual(sortedIds, [
      'bnp-normal',
      'bnp-kushwah',
      'bnp-dhanore',
      'mp-normal',
      'mp-patil',
      'mh-normal',
      'mh-patil',
    ]);
  });

  it('places missing-photo profiles last and detects Kushwaha/Patil in fatherName even when candidateName ends with सिंह', () => {
    assert.equal(hasBookletProfilePhoto(''), false);
    assert.equal(hasBookletProfilePhoto('उपलब्ध नहीं है'), false);
    assert.equal(hasBookletProfilePhoto('https://example.com/a.jpg'), true);

    const list = [
      makeSub('bnp-no-photo', 'राहुल सिंह', 'श्री मोहन सिंह ठाकुर', 'बुरहानपुर', ''),
      makeSub('bnp-father-kushwaha', 'गौरव सिंह', 'श्री रमेश सिंह कुशवाहा', 'बुरहानपुर', 'https://example.com/1.jpg'),
      makeSub('mh-photo', 'अभिषेक सिंह', 'श्री विजय सिंह चौहान', 'पुणे (महाराष्ट्र)', 'https://example.com/2.jpg'),
      makeSub('bnp-na-photo', 'विकास सिंह', 'श्री सुरेश पाटिल', 'शाहपुर, बुरहानपुर', 'उपलब्ध नहीं है'),
    ];

    const sortedIds = sortBookletByLocationAndSurname(list).map((x) => x.id);
    assert.deepEqual(sortedIds, [
      'bnp-father-kushwaha',
      'mh-photo',
      'bnp-no-photo',
      'bnp-na-photo',
    ]);
  });
});
