import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildFeedWhatsAppMessage,
  buildFeedWhatsAppShareUrl,
  clampFeedImages,
  getEventCountdown,
  MAX_FEED_PHOTOS,
  partitionKarmaFeedByFormat,
  sortKarmaFeedPosts,
} from '../src/lib/karmaFeedCountdown.ts';
import type { KarmaFeedPost } from '../src/types/models.ts';

describe('karmaFeedCountdown', () => {
  const eventIso = '2026-12-13T08:00:00+05:30';

  it('computes exact IST calendar days remaining (4, 3, 2, 1, today, completed)', () => {
    const dec9 = Date.parse('2026-12-09T19:00:00+05:30');
    assert.deepEqual(getEventCountdown(eventIso, dec9), {
      daysRemaining: 4,
      badgeTextHi: '4 दिन बाकी',
      badgeTextEn: '4 Days Left',
      urgency: 'critical',
      isValid: true,
    });

    const dec10 = Date.parse('2026-12-10T18:30:00+05:30');
    assert.equal(getEventCountdown(eventIso, dec10)?.badgeTextHi, '3 दिन बाकी');

    const dec11 = Date.parse('2026-12-11T09:00:00+05:30');
    assert.equal(getEventCountdown(eventIso, dec11)?.badgeTextHi, '2 दिन बाकी');

    const dec12 = Date.parse('2026-12-12T23:00:00+05:30');
    assert.equal(getEventCountdown(eventIso, dec12)?.badgeTextHi, '1 दिन बाकी (कल)');

    const dec13 = Date.parse('2026-12-13T12:00:00+05:30');
    assert.equal(getEventCountdown(eventIso, dec13)?.badgeTextHi, 'आज कार्यक्रम है!');
    assert.equal(getEventCountdown(eventIso, dec13)?.urgency, 'today');

    const dec14 = Date.parse('2026-12-14T09:00:00+05:30');
    assert.equal(getEventCountdown(eventIso, dec14)?.badgeTextHi, 'कार्यक्रम संपन्न');
    assert.equal(getEventCountdown(eventIso, dec14)?.urgency, 'completed');
  });

  it('sorts pinned first, then upcoming events by soonest date, then newest posts', () => {
    const now = Date.parse('2026-12-10T10:00:00+05:30');
    const posts: KarmaFeedPost[] = [
      {
        id: 'normal-new',
        titleHi: 'सामान्य चर्चा',
        titleEn: 'Discussion',
        bodyHi: 'विवरण',
        bodyEn: 'Body',
        tag: 'discussion',
        pinned: false,
        authorName: 'Admin',
        createdAt: '2026-12-10T09:00:00+05:30',
      },
      {
        id: 'event-later',
        titleHi: 'बाद का कार्यक्रम',
        titleEn: 'Later Event',
        bodyHi: 'विवरण',
        bodyEn: 'Body',
        tag: 'event',
        pinned: false,
        authorName: 'Admin',
        createdAt: '2026-12-08T09:00:00+05:30',
        eventDateIso: '2026-12-20T08:00:00+05:30',
      },
      {
        id: 'event-soonest',
        titleHi: 'आगामी सम्मेलन',
        titleEn: 'Soonest Event',
        bodyHi: 'विवरण',
        bodyEn: 'Body',
        tag: 'event',
        pinned: false,
        authorName: 'Admin',
        createdAt: '2026-12-07T09:00:00+05:30',
        eventDateIso: '2026-12-13T08:00:00+05:30',
      },
      {
        id: 'pinned-post',
        titleHi: 'पिन पोस्ट',
        titleEn: 'Pinned',
        bodyHi: 'विवरण',
        bodyEn: 'Body',
        tag: 'announcement',
        pinned: true,
        authorName: 'Admin',
        createdAt: '2026-12-01T09:00:00+05:30',
      },
    ];

    const sorted = sortKarmaFeedPosts(posts, now);
    assert.deepEqual(
      sorted.map((p) => p.id),
      ['pinned-post', 'event-soonest', 'event-later', 'normal-new']
    );
  });

  it('builds formatted WhatsApp share message and URL with countdown and venue', () => {
    const now = Date.parse('2026-12-10T18:30:00+05:30');
    const post: KarmaFeedPost = {
      id: 'p1',
      titleHi: 'विशेष आमंत्रण',
      titleEn: 'Special Invite',
      bodyHi: 'सभी समाजबंधु सादर आमंत्रित हैं।',
      bodyEn: 'All community members invited.',
      tag: 'event',
      location: 'स्वास्तिक मंगल परिसर, शाहपुर',
      authorName: 'Admin',
      createdAt: '2026-12-10T10:00:00+05:30',
      programId: 'sammelan-2026',
      programTitleHi: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      programTitleEn: 'Kshatriya Rajput Ekta Sammelan 2026',
      eventDateIso: eventIso,
    };

    const cd = getEventCountdown(eventIso, now);
    const msg = buildFeedWhatsAppMessage(post, cd, 'hi', 'https://suryapunj.org/karma/feed');
    assert.match(msg, /क्षत्रिय राजपूत एकता सम्मेलन 2026/);
    assert.match(msg, /3 दिन बाकी/);
    assert.match(msg, /स्वास्तिक मंगल परिसर, शाहपुर/);
    assert.match(msg, /https:\/\/suryapunj\.org\/karma\/feed/);

    const url = buildFeedWhatsAppShareUrl(post, cd, 'hi', 'https://suryapunj.org/karma/feed');
    assert.ok(url.startsWith('https://wa.me/?text='));
  });

  it('clamps multi-photo arrays to max 8 photos and partitions stories from main feed', () => {
    const tenUrls = Array.from({ length: 10 }, (_, i) => `https://example.com/${i + 1}.jpg`);
    const clamped = clampFeedImages(tenUrls);
    assert.equal(clamped.length, MAX_FEED_PHOTOS);
    assert.equal(clamped[7], 'https://example.com/8.jpg');

    const now = Date.parse('2026-12-10T10:00:00+05:30');
    const { stories, feedPosts } = partitionKarmaFeedByFormat(
      [
        {
          id: 'story-1',
          titleHi: 'स्टोरी',
          titleEn: 'Story',
          bodyHi: 'विवरण',
          bodyEn: 'Body',
          tag: 'event',
          postFormat: 'story',
          authorName: 'Admin',
          createdAt: '2026-12-10T09:00:00+05:30',
        },
        {
          id: 'reel-1',
          titleHi: 'रील',
          titleEn: 'Reel',
          bodyHi: 'विवरण',
          bodyEn: 'Body',
          tag: 'event',
          postFormat: 'reel',
          authorName: 'Admin',
          createdAt: '2026-12-10T08:00:00+05:30',
        },
      ],
      now
    );

    assert.deepEqual(
      stories.map((s) => s.id),
      ['story-1']
    );
    assert.deepEqual(
      feedPosts.map((p) => p.id),
      ['reel-1']
    );
  });
});
