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

export function buildFeedPostShareUrl(
  postId?: string,
  origin: string = 'https://suryapunj.org'
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (!postId) return `${cleanOrigin}/karma/feed`;
  return `${cleanOrigin}/karma/feed?post=${encodeURIComponent(postId)}`;
}

export function buildFeedWhatsAppMessage(
  post: KarmaFeedPost,
  countdown: EventCountdownInfo | null,
  lang: Language,
  feedUrl?: string
): string {
  const targetUrl = feedUrl || buildFeedPostShareUrl(post.id);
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
      ? `👉 पूरी जानकारी व लाइव अपडेट्स देखें: ${targetUrl}`
      : `👉 View full details & live updates: ${targetUrl}`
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

export interface SocialShareLinks {
  postUrl: string;
  message: string;
  whatsappUrl: string;
  facebookUrl: string;
  twitterUrl: string;
  telegramUrl: string;
}

export function buildSocialShareLinks(
  post: KarmaFeedPost,
  countdown: EventCountdownInfo | null,
  lang: Language,
  origin: string = 'https://suryapunj.org'
): SocialShareLinks {
  const postUrl = buildFeedPostShareUrl(post.id, origin);
  const message = buildFeedWhatsAppMessage(post, countdown, lang, postUrl);
  const headline =
    (lang === 'hi' ? post.programTitleHi : post.programTitleEn) ||
    (lang === 'hi' ? post.titleHi : post.titleEn);
  const shortLine = countdown
    ? `${headline} — ${lang === 'hi' ? countdown.badgeTextHi : countdown.badgeTextEn}`
    : headline;

  return {
    postUrl,
    message,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
    facebookUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}&quote=${encodeURIComponent(shortLine)}`,
    twitterUrl: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortLine)}&url=${encodeURIComponent(postUrl)}`,
    telegramUrl: `https://t.me/share/url?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(message)}`,
  };
}

export interface LegacyFeedMeta {
  pf?: KarmaFeedPost['postFormat'];
  ar?: KarmaFeedPost['aspectRatio'];
  pid?: string;
  pthi?: string;
  pten?: string;
  ed?: string;
  ne?: boolean;
  vu?: string;
  vst?: KarmaFeedPost['videoSourceType'];
  imgs?: string[];
}

const META_PREFIX = '\n<!--SP_META:';
const META_SUFFIX = '-->';

export function encodeLegacyFeedBody(bodyEn: string, post: Partial<KarmaFeedPost>): string {
  const httpImages = Array.isArray(post.imageUrls)
    ? post.imageUrls.filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u)).slice(0, MAX_FEED_PHOTOS)
    : undefined;
  const meta: LegacyFeedMeta = {};
  if (post.postFormat) meta.pf = post.postFormat;
  if (post.aspectRatio) meta.ar = post.aspectRatio;
  if (post.programId) meta.pid = post.programId;
  if (post.programTitleHi) meta.pthi = post.programTitleHi;
  if (post.programTitleEn) meta.pten = post.programTitleEn;
  if (post.eventDateIso) meta.ed = post.eventDateIso;
  if (post.notifyEnabled !== undefined) meta.ne = post.notifyEnabled;
  if (post.videoUrl && /^https?:\/\//i.test(post.videoUrl)) meta.vu = post.videoUrl;
  if (post.videoSourceType) meta.vst = post.videoSourceType;
  if (httpImages && httpImages.length > 1) meta.imgs = httpImages;

  if (Object.keys(meta).length === 0) return bodyEn;
  const serialized = JSON.stringify(meta);
  const candidate = `${bodyEn}${META_PREFIX}${serialized}${META_SUFFIX}`;
  if (candidate.length <= 4900) return candidate;

  // Drop extra image list if bodyEn would exceed Firestore 5000-char limit
  delete meta.imgs;
  const compact = `${bodyEn}${META_PREFIX}${JSON.stringify(meta)}${META_SUFFIX}`;
  return compact.length <= 4900 ? compact : bodyEn;
}

export function decodeLegacyFeedBody(rawBodyEn: string): {
  cleanBodyEn: string;
  meta: LegacyFeedMeta | null;
} {
  const idx = rawBodyEn.lastIndexOf(META_PREFIX);
  if (idx === -1 || !rawBodyEn.endsWith(META_SUFFIX)) {
    return { cleanBodyEn: rawBodyEn, meta: null };
  }
  const jsonStr = rawBodyEn.slice(idx + META_PREFIX.length, rawBodyEn.length - META_SUFFIX.length);
  try {
    const parsed = JSON.parse(jsonStr) as LegacyFeedMeta;
    return { cleanBodyEn: rawBodyEn.slice(0, idx), meta: parsed };
  } catch {
    return { cleanBodyEn: rawBodyEn, meta: null };
  }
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

export type SocialVideoPlatform = 'youtube' | 'facebook' | 'instagram' | 'direct';

export interface SocialVideoEmbed {
  platform: SocialVideoPlatform;
  label: string;
  embedUrl: string | null;
  originalUrl: string;
}

export function getYoutubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    const host = u.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (!host.includes('youtube.com')) return null;
    const v = u.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}`;
    if (u.pathname.includes('/embed/')) return rawUrl.trim();
    if (u.pathname.includes('/shorts/')) {
      const id = u.pathname.split('/shorts/')[1]?.split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function getSocialVideoEmbed(rawUrl?: string): SocialVideoEmbed | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();

    const yt = getYoutubeEmbedUrl(trimmed);
    if (yt) {
      return {
        platform: 'youtube',
        label: 'YouTube',
        embedUrl: yt,
        originalUrl: trimmed,
      };
    }

    if (host.includes('facebook.com') || host.includes('fb.watch') || host.includes('fb.com')) {
      return {
        platform: 'facebook',
        label: 'Facebook',
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(trimmed)}&show_text=false&width=360`,
        originalUrl: trimmed,
      };
    }

    if (host.includes('instagram.com') || host.includes('instagr.am')) {
      const match = u.pathname.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
      if (match) {
        const type = match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase();
        const shortcode = match[2];
        return {
          platform: 'instagram',
          label: 'Instagram',
          embedUrl: `https://www.instagram.com/${type}/${shortcode}/embed/`,
          originalUrl: trimmed,
        };
      }
      return {
        platform: 'instagram',
        label: 'Instagram',
        embedUrl: null,
        originalUrl: trimmed,
      };
    }

    return {
      platform: 'direct',
      label: 'Video',
      embedUrl: null,
      originalUrl: trimmed,
    };
  } catch {
    return null;
  }
}
