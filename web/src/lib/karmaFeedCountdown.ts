import type { KarmaFeedPost, Language } from '../types/models';

export type CountdownUrgency = 'today' | 'critical' | 'upcoming' | 'completed';

export interface EventCountdownInfo {
  daysRemaining: number;
  badgeTextHi: string;
  badgeTextEn: string;
  urgency: CountdownUrgency;
  isValid: boolean;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function toIstDayNumber(ms: number): number {
  return Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
}

/**
 * Computes exact IST (Asia/Kolkata) calendar-day countdown from nowMs to eventDateIso.
 */
export function getEventCountdown(
  eventDateIso?: string,
  nowMs: number = Date.now()
): EventCountdownInfo | null {
  if (!eventDateIso) return null;
  const targetMs = Date.parse(eventDateIso);
  if (Number.isNaN(targetMs)) {
    return null;
  }

  const daysRemaining = toIstDayNumber(targetMs) - toIstDayNumber(nowMs);

  if (daysRemaining === 0) {
    return {
      daysRemaining: 0,
      badgeTextHi: 'आज कार्यक्रम है!',
      badgeTextEn: 'Happening Today!',
      urgency: 'today',
      isValid: true,
    };
  }

  if (daysRemaining === 1) {
    return {
      daysRemaining: 1,
      badgeTextHi: '1 दिन बाकी (कल)',
      badgeTextEn: '1 Day Left (Tomorrow)',
      urgency: 'critical',
      isValid: true,
    };
  }

  if (daysRemaining > 1) {
    return {
      daysRemaining,
      badgeTextHi: `${daysRemaining} दिन बाकी`,
      badgeTextEn: `${daysRemaining} Days Left`,
      urgency: daysRemaining <= 4 ? 'critical' : 'upcoming',
      isValid: true,
    };
  }

  return {
    daysRemaining,
    badgeTextHi: 'कार्यक्रम संपन्न',
    badgeTextEn: 'Event Completed',
    urgency: 'completed',
    isValid: true,
  };
}

export function formatFeedEventDate(eventDateIso: string, lang: Language): string {
  const ms = Date.parse(eventDateIso);
  if (Number.isNaN(ms)) return eventDateIso;
  return new Date(ms).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Home Feed Algorithm:
 * 1. Pinned posts first
 * 2. Active upcoming event countdown posts (daysRemaining >= 0) sorted by soonest eventDateIso
 * 3. Remaining posts sorted by newest createdAt
 */
export function sortKarmaFeedPosts(
  posts: KarmaFeedPost[],
  nowMs: number = Date.now()
): KarmaFeedPost[] {
  return [...posts].sort((a, b) => {
    const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinDiff !== 0) return pinDiff;

    const cdA = getEventCountdown(a.eventDateIso, nowMs);
    const cdB = getEventCountdown(b.eventDateIso, nowMs);
    const activeA = Boolean(cdA && cdA.daysRemaining >= 0);
    const activeB = Boolean(cdB && cdB.daysRemaining >= 0);

    if (activeA !== activeB) {
      return activeA ? -1 : 1;
    }

    if (activeA && activeB && cdA && cdB) {
      if (cdA.daysRemaining !== cdB.daysRemaining) {
        return cdA.daysRemaining - cdB.daysRemaining;
      }
    }

    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function buildFeedWhatsAppMessage(
  post: KarmaFeedPost,
  countdown: EventCountdownInfo | null,
  lang: Language,
  feedUrl: string = 'https://suryapunj.org/karma/feed'
): string {
  const headline =
    (lang === 'hi' ? post.programTitleHi : post.programTitleEn) ||
    (lang === 'hi' ? post.titleHi : post.titleEn);
  const title = lang === 'hi' ? post.titleHi : post.titleEn;
  const body = lang === 'hi' ? post.bodyHi : post.bodyEn;

  const lines: string[] = [];
  if (countdown) {
    const cdLabel = lang === 'hi' ? countdown.badgeTextHi : countdown.badgeTextEn;
    lines.push(`🔔 *${headline}* — ⏳ *${cdLabel}*`);
  } else {
    lines.push(`📢 *${headline}*`);
  }

  if (post.eventDateIso) {
    lines.push(`📅 ${formatFeedEventDate(post.eventDateIso, lang)}`);
  }
  if (post.location) {
    lines.push(`📍 ${post.location}`);
  }
  if (title && title !== headline) {
    lines.push('');
    lines.push(`*${title}*`);
  }
  if (body) {
    lines.push('');
    lines.push(body);
  }
  lines.push('');
  lines.push(
    lang === 'hi'
      ? `👉 पूरी जानकारी व लाइव अपडेट्स देखें: ${feedUrl}`
      : `👉 View full details & live updates: ${feedUrl}`
  );

  return lines.join('\n');
}

export function buildFeedWhatsAppShareUrl(
  post: KarmaFeedPost,
  countdown: EventCountdownInfo | null,
  lang: Language,
  feedUrl?: string
): string {
  const message = buildFeedWhatsAppMessage(post, countdown, lang, feedUrl);
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export const MAX_FEED_PHOTOS = 8;

export function clampFeedImages(urls?: string[], fallbackSingle?: string): string[] {
  const list = Array.isArray(urls)
    ? urls.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)
    : [];
  if (list.length > 0) {
    return list.slice(0, MAX_FEED_PHOTOS);
  }
  return fallbackSingle && fallbackSingle.trim() ? [fallbackSingle.trim()] : [];
}

export function partitionKarmaFeedByFormat(
  posts: KarmaFeedPost[],
  nowMs: number = Date.now()
): { stories: KarmaFeedPost[]; feedPosts: KarmaFeedPost[] } {
  const stories: KarmaFeedPost[] = [];
  const main: KarmaFeedPost[] = [];
  for (const post of posts) {
    if (post.postFormat === 'story') {
      stories.push(post);
    } else {
      main.push(post);
    }
  }
  return {
    stories: sortKarmaFeedPosts(stories, nowMs),
    feedPosts: sortKarmaFeedPosts(main, nowMs),
  };
}

export function getYoutubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    const v = u.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}`;
    if (u.pathname.includes('/embed/')) return rawUrl;
    if (u.pathname.includes('/shorts/')) {
      const id = u.pathname.split('/shorts/')[1]?.split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    return null;
  } catch {
    return null;
  }
}
