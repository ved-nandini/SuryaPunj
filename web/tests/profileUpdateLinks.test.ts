import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PROFILE_UPDATE_MAX_OPENS,
  PROFILE_UPDATE_MAX_PHOTOS,
  buildProfileUpdateShareUrl,
  buildProfileUpdateWhatsAppMessage,
  computeFieldChangesSummary,
  computeRemainingOpens,
  generateUpdateToken,
  isUpdateLinkExpired,
  mergeUpdatedPhotosWithPrimary,
  parseBirthPlaceAndAboutForForm,
  parseDobAndBirthTimeForForm,
  parseHeightForForm,
} from '../src/lib/profileUpdateLinks.ts';
import {
  extractAdminSheetSerial,
  stripLegacySheetSerialAbout,
} from '../src/lib/biodataCompleteness.ts';

describe('profileUpdateLinks — unique token, 2-open expiry, 3-photo primary swap & diffs', () => {
  it('generates distinct high-entropy tokens on every send', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const tok = generateUpdateToken();
      assert.equal(tok.length, 24);
      assert.ok(!seen.has(tok), 'Expected unique token per generation');
      seen.add(tok);
    }

    const url = buildProfileUpdateShareUrl('TestTok1234567890123456', 'https://surya-punj.web.app');
    assert.equal(url, 'https://surya-punj.web.app/profile-update/TestTok1234567890123456');

    assert.equal(
      buildProfileUpdateShareUrl('TestTok1234567890123456', 'http://127.0.0.1:4177'),
      'https://suryapunj.org/profile-update/TestTok1234567890123456'
    );
    assert.equal(
      buildProfileUpdateShareUrl('TestTok1234567890123456', 'http://localhost:5173'),
      'https://suryapunj.org/profile-update/TestTok1234567890123456'
    );
    assert.equal(
      buildProfileUpdateShareUrl('TestTok1234567890123456', 'http://suryapunj.org'),
      'https://suryapunj.org/profile-update/TestTok1234567890123456'
    );

    const msg = buildProfileUpdateWhatsAppMessage('राहुल सिंह', 'JSP-MAT-101', url, 'hi');
    assert.ok(msg.includes('राहुल सिंह'));
    assert.ok(msg.includes('2 बार'));
    assert.ok(msg.includes(url));
  });

  it('enforces strict 2-open limit and expires cleanly on 3rd attempt', () => {
    assert.equal(PROFILE_UPDATE_MAX_OPENS, 2);
    assert.equal(isUpdateLinkExpired({ openCount: 0, maxOpens: 2, status: 'active' }), false);
    assert.equal(computeRemainingOpens({ openCount: 0, maxOpens: 2 }), 2);

    assert.equal(isUpdateLinkExpired({ openCount: 1, maxOpens: 2, status: 'active' }), false);
    assert.equal(computeRemainingOpens({ openCount: 1, maxOpens: 2 }), 1);

    assert.equal(isUpdateLinkExpired({ openCount: 2, maxOpens: 2, status: 'active' }), true);
    assert.equal(computeRemainingOpens({ openCount: 2, maxOpens: 2 }), 0);
    assert.equal(isUpdateLinkExpired({ openCount: 1, maxOpens: 2, status: 'expired' }), true);
  });

  it('caps photo gallery to 3 photos and promotes chosen photo to primary first', () => {
    assert.equal(PROFILE_UPDATE_MAX_PHOTOS, 3);
    const merged = mergeUpdatedPhotosWithPrimary(
      ['data:image/jpeg;base64,AAA', 'data:image/jpeg;base64,BBB', 'data:image/jpeg;base64,CCC', 'data:image/jpeg;base64,DDD'],
      2
    );
    assert.equal(merged.primaryPhotoUrl, 'data:image/jpeg;base64,CCC');
    assert.deepEqual(merged.galleryUrls, [
      'data:image/jpeg;base64,CCC',
      'data:image/jpeg;base64,AAA',
      'data:image/jpeg;base64,BBB',
    ]);
  });

  it('detects modified fields accurately and parses DOB / Birth Place / Height for pre-fill', () => {
    const diffs = computeFieldChangesSummary(
      { candidateName: 'गौरव सिंह', education: 'B.Tech', photoUrl: 'old.jpg' },
      { candidateName: 'गौरव सिंह', education: 'B.Tech, MBA', photoUrl: 'new.jpg', galleryUrls: ['new.jpg', 'g2.jpg'] }
    );
    assert.equal(diffs.length, 3);
    assert.ok(diffs.some((d) => d.key === 'education' && d.after === 'B.Tech, MBA'));
    assert.ok(diffs.some((d) => d.key === 'photoUrl' && d.after === 'new.jpg'));
    assert.ok(diffs.some((d) => d.key === 'galleryUrls'));

    const parsedDob = parseDobAndBirthTimeForForm('15/08/1999 (07:45 PM)');
    assert.deepEqual(parsedDob, {
      dobDay: '15',
      dobMonth: '08',
      dobYear: '1999',
      birthHour: '07',
      birthMinute: '45',
      birthAmPm: 'PM',
    });

    const parsedAbout = parseBirthPlaceAndAboutForForm('जन्म स्थान: शाहपुर, बुरहानपुर | संयुक्त परिवार');
    assert.deepEqual(parsedAbout, {
      birthPlace: 'शाहपुर, बुरहानपुर',
      remainingAbout: 'संयुक्त परिवार',
    });

    assert.deepEqual(parseHeightForForm('68 इंच'), { heightValue: '68', heightUnit: 'inch' });
    assert.deepEqual(parseHeightForForm('5.8 फीट'), { heightValue: '5.8', heightUnit: 'feet' });
  });

  it('strips legacy शीट क्रमांक (S.NO) from about while preserving custom family notes and admin ref serial', () => {
    assert.equal(stripLegacySheetSerialAbout('शीट क्रमांक (S.NO): 92'), undefined);
    assert.equal(stripLegacySheetSerialAbout('Sheet S.NO: 191'), undefined);
    assert.equal(
      stripLegacySheetSerialAbout('शीट क्रमांक (S.NO): 92\nसंयुक्त परिवार, पैतृक कृषि भूमि'),
      'संयुक्त परिवार, पैतृक कृषि भूमि'
    );
    assert.equal(stripLegacySheetSerialAbout('संयुक्त परिवार | शाहपुर'), 'संयुक्त परिवार | शाहपुर');
    assert.equal(
      extractAdminSheetSerial({ refCode: 'JSP-S092', matrimonial: { serialNo: '84' } }),
      '92'
    );
  });
});
