export const DEFAULT_PROGRAM_HASHTAGS = [
  '#क्षत्रिय_राजपूत_एकता_सम्मेलन_2026',
  '#सूर्यपुंज',
  '#बुरहानपुर',
  '#शाहपुर',
  '#विवाह_परिचय_सम्मेलन',
  '#SuryaPunj',
  '#RajputEktaSammelan2026',
] as const;

const HASHTAG_REGEX = /#[\p{L}\p{M}\p{N}_]+/gu;

/**
 * Extracts unique #hashtags (Hindi/Devanagari + English) from caption/body text.
 */
export function extractHashtags(text?: string): string[] {
  if (!text) return [];
  const matches = text.match(HASHTAG_REGEX) ?? [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of matches) {
    const normalized = raw.trim();
    if (normalized.length < 2) continue;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(normalized);
    }
  }
  return result;
}

export function appendHashtagToText(current: string, hashtag: string): string {
  const cleanTag = hashtag.startsWith('#') ? hashtag : `#${hashtag}`;
  const existing = extractHashtags(current).map((t) => t.toLowerCase());
  if (existing.includes(cleanTag.toLowerCase())) return current;
  const trimmed = current.trimEnd();
  if (!trimmed) return cleanTag;
  return `${trimmed}${trimmed.endsWith('\n') ? '' : ' '}${cleanTag}`;
}

export interface SeoSyncInput {
  title: string;
  description: string;
  hashtags?: string[];
  url?: string;
  imageUrl?: string;
  eventName?: string;
  eventDateIso?: string;
  eventLocation?: string;
  videoItems?: Array<{ name: string; description: string; url: string; uploadDate: string }>;
}

export function buildSeoJsonLd(input: SeoSyncInput): Record<string, unknown> {
  const keywordsList = (input.hashtags && input.hashtags.length > 0
    ? input.hashtags
    : [...DEFAULT_PROGRAM_HASHTAGS]
  ).map((t) => t.replace(/^#/, ''));

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'WebPage',
      name: input.title,
      description: input.description,
      url: input.url || 'https://suryapunj.org/karma/feed',
      keywords: keywordsList.join(', '),
      inLanguage: 'hi-IN',
    },
  ];

  if (input.eventName || input.eventDateIso) {
    graph.push({
      '@type': 'Event',
      name: input.eventName || 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      startDate: input.eventDateIso || '2026-12-13T08:00:00+05:30',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name:
          input.eventLocation ||
          'स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर, जिला बुरहानपुर (म.प्र.)',
      },
      organizer: {
        '@type': 'Organization',
        name: 'जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर',
        url: 'https://suryapunj.org',
      },
      keywords: keywordsList.join(', '),
    });
  }

  if (input.videoItems && input.videoItems.length > 0) {
    for (const v of input.videoItems.slice(0, 6)) {
      graph.push({
        '@type': 'VideoObject',
        name: v.name,
        description: v.description || v.name,
        embedUrl: v.url,
        contentUrl: v.url,
        uploadDate: v.uploadDate,
        keywords: keywordsList.join(', '),
      });
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function syncPageSeo(input: SeoSyncInput): void {
  if (typeof document === 'undefined') return;

  const cleanDesc = input.description.replace(/\s+/g, ' ').trim().slice(0, 160);
  const allKeywords = Array.from(
    new Set([
      ...DEFAULT_PROGRAM_HASHTAGS.map((t) => t.replace(/^#/, '')),
      ...(input.hashtags || []).map((t) => t.replace(/^#/, '')),
    ])
  ).join(', ');

  document.title = input.title;
  upsertMetaTag('name', 'description', cleanDesc);
  upsertMetaTag('name', 'keywords', allKeywords);
  upsertMetaTag('property', 'og:title', input.title);
  upsertMetaTag('property', 'og:description', cleanDesc);
  upsertMetaTag('name', 'twitter:title', input.title);
  upsertMetaTag('name', 'twitter:description', cleanDesc);
  if (input.url) upsertMetaTag('property', 'og:url', input.url);
  if (input.imageUrl && /^https?:\/\//i.test(input.imageUrl)) {
    upsertMetaTag('property', 'og:image', input.imageUrl);
  }

  let script = document.getElementById('suryapunj-seo-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'suryapunj-seo-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(buildSeoJsonLd(input));
}
