import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  appendHashtagToText,
  buildSeoJsonLd,
  extractHashtags,
} from '../src/lib/seoHelper.ts';

describe('seoHelper — Hindi/English hashtags & Google SEO JSON-LD', () => {
  it('extracts unique Hindi Devanagari and English hashtags without duplicates', () => {
    const text =
      'आइए जुड़ें #क्षत्रिय_राजपूत_एकता_सम्मेलन_2026 #बुरहानपुर #SuryaPunj #suryapunj #शाहपुर';
    const tags = extractHashtags(text);
    assert.deepEqual(tags, [
      '#क्षत्रिय_राजपूत_एकता_सम्मेलन_2026',
      '#बुरहानपुर',
      '#SuryaPunj',
      '#शाहपुर',
    ]);
  });

  it('appends hashtags only when not already present', () => {
    const base = 'जयतु सूर्य पुंज #सूर्यपुंज';
    assert.equal(appendHashtagToText(base, '#सूर्यपुंज'), base);
    assert.equal(appendHashtagToText(base, '#बुरहानपुर'), 'जयतु सूर्य पुंज #सूर्यपुंज #बुरहानपुर');
  });

  it('builds Schema.org JSON-LD graph with Event, VideoObject, and hashtag keywords', () => {
    const jsonLd = buildSeoJsonLd({
      title: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      description: 'भव्य परिचय सम्मेलन व सम्मान समारोह',
      hashtags: ['#क्षत्रिय_राजपूत_एकता_सम्मेलन_2026', '#SuryaPunj'],
      eventName: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      eventDateIso: '2026-12-13T08:00:00+05:30',
      videoItems: [
        {
          name: 'आमंत्रण संदेश',
          description: 'आमंत्रण वीडियो',
          url: 'https://www.instagram.com/reel/abc123/',
          uploadDate: '2026-12-10T10:00:00+05:30',
        },
      ],
    }) as { '@context': string; '@graph': Array<Record<string, unknown>> };

    assert.equal(jsonLd['@context'], 'https://schema.org');
    assert.equal(jsonLd['@graph'].length, 3);
    assert.equal(jsonLd['@graph'][0]['@type'], 'WebPage');
    assert.equal(jsonLd['@graph'][1]['@type'], 'Event');
    assert.equal(jsonLd['@graph'][2]['@type'], 'VideoObject');
    assert.match(String(jsonLd['@graph'][1].keywords), /SuryaPunj/);
  });
});
