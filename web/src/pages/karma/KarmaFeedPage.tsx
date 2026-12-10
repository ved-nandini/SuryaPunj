import {
  Award,
  Bell,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Film,
  GraduationCap,
  Hash,
  HeartHandshake,
  Images,
  Link2,
  MapPin,
  Phone,
  Pin,
  PlusCircle,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildKarmaPrograms, type KarmaProgramOption } from '../../data/karmaPrograms';
import { SAMMELAN_DIRECTORY_2026 } from '../../data/sammelanDirectory2026';
import {
  buildFeedWhatsAppMessage,
  buildSocialShareLinks,
  clampFeedImages,
  formatFeedEventDate,
  getEventCountdown,
  getSocialVideoEmbed,
  MAX_FEED_PHOTOS,
  partitionKarmaFeedByFormat,
  sortKarmaFeedPosts,
} from '../../lib/karmaFeedCountdown';
import {
  appendHashtagToText,
  DEFAULT_PROGRAM_HASHTAGS,
  extractHashtags,
  syncPageSeo,
} from '../../lib/seoHelper';
import {
  createKarmaFeedPost,
  deleteKarmaFeedPost,
  fileToUploadUrl,
  getKarmaConfig,
  listKarmaFeed,
  toggleKarmaFeedPostPin,
} from '../../lib/storeService';
import type { AppKarmaConfig, KarmaFeedPost } from '../../types/models';

export function KarmaFeedPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const sharedPostId = searchParams.get('post');
  const activeTagFilter = searchParams.get('tag') || '';
  const [posts, setPosts] = useState<KarmaFeedPost[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs] = useState(() => Date.now());

  // Inline 100% Hindi Feed Post Composer (Master Admin / Admin)
  const [composerOpen, setComposerOpen] = useState(false);
  const [postBody, setPostBody] = useState('');
  const [postTag, setPostTag] = useState<KarmaFeedPost['tag']>('event');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [postEventDate, setPostEventDate] = useState<string>('');
  const [postLocation, setPostLocation] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [postNotifyEnabled, setPostNotifyEnabled] = useState(true);
  const [postFormat, setPostFormat] = useState<'post' | 'story' | 'reel'>('post');
  const [postAspectRatio, setPostAspectRatio] = useState<'1:1' | '4:5'>('4:5');
  const [postImageFiles, setPostImageFiles] = useState<File[]>([]);
  const [postVideoUrl, setPostVideoUrl] = useState('');
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<string[]>([]);
  const [openSharePostId, setOpenSharePostId] = useState<string | null>(null);
  const [copiedLinkPostId, setCopiedLinkPostId] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [feedNotice, setFeedNotice] = useState<string | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [notifiedPostIds, setNotifiedPostIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('suryapunj_feed_reminders_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const canManageFeed = Boolean(isKarmaAdmin || isMasterAdmin);
  const karmaPrograms = useMemo(() => buildKarmaPrograms(config), [config]);
  const selectedProgram = useMemo(
    () => karmaPrograms.find((p) => p.id === selectedProgramId) ?? null,
    [karmaPrograms, selectedProgramId]
  );
  const composerEventDateIso = postEventDate ? `${postEventDate}T08:00:00+05:30` : undefined;
  const composerCountdown = useMemo(
    () => getEventCountdown(composerEventDateIso, nowMs),
    [composerEventDateIso, nowMs]
  );

  const handleToggleProgram = (program: KarmaProgramOption) => {
    if (selectedProgramId === program.id) {
      setSelectedProgramId('');
      setPostEventDate('');
      setPostLocation('');
      return;
    }
    setSelectedProgramId(program.id);
    setPostLocation(lang === 'hi' ? program.venueHi : program.venueEn);
    setPostEventDate(program.eventDateIso.slice(0, 10));
    setPostNotifyEnabled(true);
  };

  const handleToggleNotify = async (post: KarmaFeedPost) => {
    const alreadySet = notifiedPostIds.includes(post.id);
    const next = alreadySet
      ? notifiedPostIds.filter((id) => id !== post.id)
      : [...notifiedPostIds, post.id];
    setNotifiedPostIds(next);
    try {
      localStorage.setItem('suryapunj_feed_reminders_v1', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }

    if (alreadySet) {
      setFeedNotice(
        lang === 'hi' ? 'कार्यक्रम रिमाइंडर बंद किया गया।' : 'Program reminder turned off.'
      );
      return;
    }

    const cd = getEventCountdown(post.eventDateIso, nowMs);
    const headline = (lang === 'hi' ? post.programTitleHi : post.programTitleEn) || (lang === 'hi' ? post.titleHi : post.titleEn);
    const cdText = cd ? (lang === 'hi' ? cd.badgeTextHi : cd.badgeTextEn) : '';

    if (typeof Notification !== 'undefined') {
      try {
        const perm =
          Notification.permission === 'default'
            ? await Notification.requestPermission()
            : Notification.permission;
        if (perm === 'granted') {
          new Notification(headline, {
            body: cdText ? `${cdText} • ${post.location || ''}` : post.bodyHi,
          });
        }
      } catch {
        // Ignore Notification errors on unsupported browsers
      }
    }

    setFeedNotice(
      lang === 'hi'
        ? `नोटिफिकेशन सक्रिय: "${headline}"${cdText ? ` (${cdText})` : ''} का रिमाइंडर सेट हो गया!`
        : `Reminder set for "${headline}"${cdText ? ` (${cdText})` : ''}!`
    );
  };

  const handleCopyReminderMessage = async (post: KarmaFeedPost) => {
    const cd = getEventCountdown(post.eventDateIso, nowMs);
    const msg = buildFeedWhatsAppMessage(post, cd, lang, window.location.href);
    try {
      await navigator.clipboard.writeText(msg);
      setFeedNotice(
        lang === 'hi'
          ? 'रिमाइंडर व शेयर संदेश क्लिपबोर्ड पर कॉपी हो गया — WhatsApp ग्रुप में पेस्ट करें!'
          : 'Reminder message copied to clipboard!'
      );
    } catch {
      setFeedNotice(lang === 'hi' ? 'संदेश कॉपी नहीं हो सका।' : 'Could not copy message.');
    }
  };

  const loadFeed = useCallback(async () => {
    try {
      const [feedData, cfg] = await Promise.all([listKarmaFeed(), getKarmaConfig()]);
      setPosts(feedData);
      setConfig(cfg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const { stories, feedPosts } = useMemo(() => {
    const partitioned = partitionKarmaFeedByFormat(posts, nowMs);
    if (!activeTagFilter) return partitioned;
    const target = activeTagFilter.toLowerCase();
    return {
      stories: partitioned.stories,
      feedPosts: partitioned.feedPosts.filter((p) =>
        extractHashtags(`${p.titleHi} ${p.bodyHi} ${p.programTitleHi || ''}`).some(
          (tag) => tag.toLowerCase() === target
        )
      ),
    };
  }, [posts, nowMs, activeTagFilter]);

  useEffect(() => {
    const targetPost = sharedPostId ? posts.find((p) => p.id === sharedPostId) : undefined;
    const allTags = Array.from(
      new Set(
        posts.flatMap((p) =>
          extractHashtags(`${p.titleHi} ${p.bodyHi} ${p.programTitleHi || ''}`)
        )
      )
    );
    syncPageSeo({
      title: targetPost
        ? `${targetPost.programTitleHi || targetPost.titleHi} — सूर्य पुंज`
        : activeTagFilter
          ? `${activeTagFilter} | कर्म होम फीड — सूर्य पुंज`
          : 'कर्म होम फीड | क्षत्रिय राजपूत एकता सम्मेलन 2026 — सूर्य पुंज',
      description:
        targetPost?.bodyHi ||
        feedPosts[0]?.bodyHi ||
        'क्षत्रिय राजपूत एकता सम्मेलन 2026 — लाइव अपडेट्स, कार्यक्रम और विवाह परिचय निर्देशिका।',
      hashtags: targetPost
        ? extractHashtags(`${targetPost.titleHi} ${targetPost.bodyHi}`)
        : allTags,
      url:
        typeof window !== 'undefined'
          ? window.location.href
          : 'https://suryapunj.org/karma/feed',
      imageUrl: targetPost?.imageUrl || feedPosts[0]?.imageUrl,
      eventName: targetPost?.programTitleHi || 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      eventDateIso: targetPost?.eventDateIso || config?.eventDateIso,
      eventLocation: targetPost?.location || config?.venueHi,
    });
  }, [posts, feedPosts, sharedPostId, activeTagFilter, config]);

  const shareOrigin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://suryapunj.org';

  useEffect(() => {
    if (loading || !sharedPostId) return;
    const storyIdx = stories.findIndex((s) => s.id === sharedPostId);
    if (storyIdx >= 0) {
      setActiveStoryIndex(storyIdx);
      return;
    }
    const el = document.querySelector(`[data-post-id="${CSS.escape(sharedPostId)}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loading, sharedPostId, stories]);

  const handleCopyPostLink = async (postId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLinkPostId(postId);
      setFeedNotice(
        lang === 'hi'
          ? `शेयर लिंक कॉपी हो गया: ${url}`
          : `Share link copied: ${url}`
      );
      window.setTimeout(() => {
        setCopiedLinkPostId((curr) => (curr === postId ? null : curr));
      }, 2500);
    } catch {
      setFeedError(lang === 'hi' ? 'लिंक कॉपी नहीं हो सका।' : 'Could not copy link.');
    }
  };

  const handleNativeShare = async (
    post: KarmaFeedPost,
    links: ReturnType<typeof buildSocialShareLinks>
  ) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: lang === 'hi' ? post.programTitleHi || post.titleHi : post.programTitleEn || post.titleEn,
          text: links.message,
          url: links.postUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to toggling share panel
      }
    }
    setOpenSharePostId((prev) => (prev === post.id ? null : post.id));
  };

  const handleAddPostImages = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const incoming = Array.from(files).filter((f) => f.type.startsWith('image/'));
    setPostImageFiles((prev) => {
      const combined = [...prev, ...incoming];
      if (combined.length > MAX_FEED_PHOTOS) {
        setFeedNotice(
          lang === 'hi'
            ? `अधिकतम ${MAX_FEED_PHOTOS} फ़ोटो ही जोड़ी जा सकती हैं।`
            : `Maximum ${MAX_FEED_PHOTOS} photos allowed per post.`
        );
      }
      return combined.slice(0, MAX_FEED_PHOTOS);
    });
  };

  const handleRemovePostImage = (idx: number) => {
    setPostImageFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePublishPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setFeedError(lang === 'hi' ? 'कृपया पहले लॉगिन करें।' : 'Please sign in first.');
      return;
    }
    if (!postBody.trim()) {
      setFeedError(
        lang === 'hi' ? 'कृपया पोस्ट का कैप्शन लिखें।' : 'Please enter a post caption.'
      );
      return;
    }
    if (postFormat === 'reel' && !postVideoUrl.trim()) {
      setFeedError(
        lang === 'hi'
          ? 'कृपया YouTube, Facebook या Instagram वीडियो लिंक दर्ज करें।'
          : 'Please enter a YouTube, Facebook, or Instagram video link.'
      );
      return;
    }
    setPosting(true);
    setFeedNotice(null);
    setFeedError(null);
    try {
      let uploadedImageUrls: string[] = [];
      if (postFormat !== 'reel' && postImageFiles.length > 0) {
        uploadedImageUrls = await Promise.all(
          postImageFiles.slice(0, MAX_FEED_PHOTOS).map((file, idx) =>
            fileToUploadUrl(file, `karma/feed/${Date.now()}_${idx}_${file.name}`)
          )
        );
      }

      const finalVideoUrl =
        postFormat === 'reel' && postVideoUrl.trim() ? postVideoUrl.trim() : undefined;

      const cleanBody = postBody.trim();
      const firstLine = cleanBody.split('\n').find((l) => l.trim())?.trim() || cleanBody;
      const derivedTitle = (
        postTag === 'event' && selectedProgram ? selectedProgram.titleHi : firstLine
      ).slice(0, 120);

      const createdPost = await createKarmaFeedPost({
        titleHi: derivedTitle,
        titleEn: derivedTitle,
        bodyHi: cleanBody,
        bodyEn: cleanBody,
        tag: postTag,
        location: postLocation.trim() || undefined,
        pinned: postPinned,
        imageUrl: uploadedImageUrls[0],
        imageUrls: uploadedImageUrls.length > 0 ? uploadedImageUrls : undefined,
        postFormat,
        aspectRatio: postFormat === 'reel' ? '9:16' : postAspectRatio,
        videoUrl: finalVideoUrl,
        videoSourceType: postFormat === 'reel' ? 'youtube' : undefined,
        authorName: user.displayName,
        programId: postTag === 'event' && selectedProgram ? selectedProgram.id : undefined,
        programTitleHi:
          postTag === 'event' && selectedProgram ? selectedProgram.titleHi : undefined,
        programTitleEn:
          postTag === 'event' && selectedProgram ? selectedProgram.titleEn : undefined,
        eventDateIso: postTag === 'event' ? composerEventDateIso : undefined,
        notifyEnabled: postTag === 'event' ? postNotifyEnabled : false,
      });

      setPosts((prev) =>
        sortKarmaFeedPosts([createdPost, ...prev.filter((p) => p.id !== createdPost.id)], Date.now())
      );

      const publishedFormat = postFormat;
      setPostBody('');
      setSelectedProgramId('');
      setPostEventDate('');
      setPostLocation('');
      setPostPinned(false);
      setPostNotifyEnabled(true);
      setPostFormat('post');
      setPostAspectRatio('4:5');
      setPostImageFiles([]);
      setPostVideoUrl('');
      setComposerOpen(false);
      setFeedNotice(
        lang === 'hi'
          ? publishedFormat === 'story'
            ? 'नई स्टोरी होम फीड के शीर्ष पर लाइव हो गई!'
            : publishedFormat === 'reel'
              ? 'नई रील वीडियो होम फीड पर लाइव प्रकाशित हो गई!'
              : 'नई पोस्ट सीधे होम फीड पर लाइव प्रकाशित हो गई!'
          : 'New post published live to Home Feed!'
      );
      void loadFeed();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedError(
        lang === 'hi'
          ? `पोस्ट पब्लिश करने में त्रुटि आई: ${message}`
          : `Failed to publish post: ${message}`
      );
    } finally {
      setPosting(false);
    }
  };

  const handleDeletePost = async (post: KarmaFeedPost) => {
    await deleteKarmaFeedPost(post.id);
    setPosts((prev) => prev.filter((item) => item.id !== post.id));
    setFeedNotice(lang === 'hi' ? 'फ़ीड पोस्ट हटाई गई।' : 'Feed post deleted.');
  };

  const handleTogglePin = async (post: KarmaFeedPost) => {
    await toggleKarmaFeedPostPin(post.id, !post.pinned);
    await loadFeed();
  };

  const daysLeft = config
    ? Math.max(0, Math.ceil((new Date(config.eventDateIso).getTime() - nowMs) / (1000 * 60 * 60 * 24)))
    : 14;

  const helplines = config?.helplineNumbers?.length
    ? config.helplineNumbers
    : ['9827391061', '9425085379', '9300142171'];

  const mapUrl =
    'https://www.google.com/maps/search/?api=1&query=Swastik+Mangal+Parisar+Shahpur+Burhanpur+MP';

  const approvedDirectory = SAMMELAN_DIRECTORY_2026.filter((s) => s.status === 'approved');
  const pendingDirectoryCount = SAMMELAN_DIRECTORY_2026.filter((s) => s.status === 'pending').length;
  const groomCount = approvedDirectory.filter((s) => s.matrimonial?.gender === 'groom').length;
  const brideCount = approvedDirectory.filter((s) => s.matrimonial?.gender === 'bride').length;

  const sammelanPillars = [
    {
      id: 'vivah',
      titleHi: 'विवाह परिचय सम्मेलन एवं निर्देशिका',
      titleEn: 'Matrimonial Introduction & Directory',
      descHi: isKarmaAdmin
        ? `${approvedDirectory.length} लाइव बायोडाटा (वर: ${groomCount}, वधू: ${brideCount}) एवं ${pendingDirectoryCount} समीक्षा लंबित।`
        : `कुल ${approvedDirectory.length} सत्यापित बायोडाटा (वर: ${groomCount}, वधू: ${brideCount}) — क्रीम हेरिटेज निर्देशिका में उपलब्ध।`,
      descEn: isKarmaAdmin
        ? `${approvedDirectory.length} live biodata (Grooms: ${groomCount}, Brides: ${brideCount}) + ${pendingDirectoryCount} pending verification.`
        : `${approvedDirectory.length} verified biodata profiles (Grooms: ${groomCount}, Brides: ${brideCount}) in our Cream Heritage Directory.`,
      icon: HeartHandshake,
      accent: 'border-rose-200 bg-rose-50/70 text-rose-900',
    },
    {
      id: 'student',
      titleHi: 'मेधावी छात्र सम्मान समारोह',
      titleEn: 'Meritorious Student Felicitation',
      descHi:
        'कक्षा 10वीं एवं 12वीं बोर्ड परीक्षा में 75% या उससे अधिक अंक प्राप्त विद्यार्थियों का विशेष सम्मान।',
      descEn:
        'Honouring Class 10th & 12th board students who achieved 75%+ marks across communities.',
      icon: GraduationCap,
      accent: 'border-amber-200 bg-amber-50/70 text-amber-950',
    },
    {
      id: 'gaurav',
      titleHi: 'समाज गौरव सम्मान समारोह',
      titleEn: 'Samaj Gaurav Honour Awards',
      descHi:
        'शिक्षा, प्रशासन, समाज सेवा, उद्यम व कृषि में उल्लेखनीय योगदान देने वाली विभूतियों का अभिनंदन।',
      descEn:
        'Celebrating community leaders excelling in social welfare, education, public service & enterprise.',
      icon: Award,
      accent: 'border-indigo-200 bg-indigo-50/70 text-indigo-950',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Pinned Event Hero Card */}
      <section className="overflow-hidden rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#0b2c5d] via-[#7f1d1d] to-[#b45309] p-4 text-white shadow-lg sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-3 py-0.5 text-[11px] font-extrabold text-red-950">
              <Calendar className="h-3 w-3" />
              {t.feed.eventDate}
            </span>
            <h2 className="mt-2 text-lg font-black leading-snug text-white sm:text-2xl">
              {t.feed.eventBannerTitle}
            </h2>
            <p className="mt-1 text-xs font-semibold text-amber-200">
              {lang === 'hi'
                ? 'संयुक्त आयोजक — जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर एवं क्षत्रिय राजपूत एकता मंच, जिला बुरहानपुर'
                : 'Joint Organizers — Jayatu Surya Punj Jan Kalyan Sanstha, Shahpur & Kshatriya Rajput Ekta Manch, Burhanpur'}
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border border-amber-300/50 bg-white/15 px-3.5 py-2.5 text-center backdrop-blur-sm">
            <div className="text-2xl font-black leading-none text-amber-200">{daysLeft}</div>
            <div className="mt-1 text-[10px] font-bold text-amber-100">{t.feed.daysLeft}</div>
          </div>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-amber-50 sm:text-sm">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>{config ? (lang === 'hi' ? config.venueHi : config.venueEn) : t.feed.eventVenue}</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/karma/directory')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-red-950 shadow-sm transition hover:bg-amber-200"
          >
            <BookOpen className="h-4 w-4" />
            <span>{lang === 'hi' ? 'विवाह परिचय निर्देशिका' : 'Vivah Directory'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/karma/forms')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0b2c5d] shadow-sm transition hover:bg-amber-50"
          >
            <HeartHandshake className="h-4 w-4" />
            <span>{lang === 'hi' ? 'पंजीयन / फॉर्म भरें' : 'Register / Submit Form'}</span>
          </button>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/35 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>{t.feed.mapBtn}</span>
          </a>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/20 pt-3">
          <span className="text-[11px] font-bold text-amber-200">
            {lang === 'hi' ? 'संपर्क हेल्पलाइन:' : 'Helpline:'}
          </span>
          {helplines.map((num) => (
            <a
              key={num}
              href={`tel:+91${num.replace(/\D+/g, '')}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <Phone className="h-3.5 w-3.5 text-amber-300" />
              <span>{num}</span>
            </a>
          ))}
        </div>
      </section>

      {/* Complete 3-Pillar Sammelan Overview */}
      <section aria-label="Sammelan Programmes" className="grid gap-3 sm:grid-cols-3">
        {sammelanPillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.id}
              className={`rounded-3xl border p-4 shadow-xs ${pillar.accent}`}
            >
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5 shrink-0" />
                <h3 className="text-xs font-extrabold sm:text-sm">
                  {lang === 'hi' ? pillar.titleHi : pillar.titleEn}
                </h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed opacity-90">
                {lang === 'hi' ? pillar.descHi : pillar.descEn}
              </p>
            </div>
          );
        })}
      </section>

      {/* Feed Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <h3 className="text-sm font-extrabold text-slate-800 sm:text-base">{t.feed.feedHeading}</h3>
        {canManageFeed && (
          <button
            type="button"
            data-testid="toggle-feed-composer-btn"
            onClick={() => setComposerOpen((prev) => !prev)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
          >
            {composerOpen ? <X className="h-3.5 w-3.5" /> : <PlusCircle className="h-3.5 w-3.5" />}
            <span>{composerOpen ? (lang === 'hi' ? 'बंद करें' : 'Close') : t.feed.addPostBtn}</span>
          </button>
        )}
      </div>

      {feedNotice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900"
        >
          {feedNotice}
        </div>
      )}

      {feedError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-900"
        >
          {feedError}
        </div>
      )}

      {canManageFeed && composerOpen && (
        <form
          onSubmit={handlePublishPost}
          data-testid="inline-hindi-feed-composer"
          className="space-y-3 rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-[#0b2c5d]">
              कर्म होम फीड पर नई पोस्ट डालें (सीधे लाइव)
            </h4>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
              100% हिंदी • डायरेक्ट पब्लिश
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              कैप्शन * (SEO हैशटैग # सहित)
            </label>
            <textarea
              required
              rows={3}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="पोस्ट का कैप्शन और विवरण हिंदी में लिखें... #क्षत्रिय_राजपूत_एकता_सम्मेलन_2026 #सूर्यपुंज"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {DEFAULT_PROGRAM_HASHTAGS.slice(0, 5).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setPostBody((prev) => appendHashtagToText(prev, tag))}
                  className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 hover:bg-sky-100"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">श्रेणी</label>
              <select
                value={postTag}
                onChange={(e) => setPostTag(e.target.value as KarmaFeedPost['tag'])}
                className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              >
                <option value="event">{t.feed.tags.event}</option>
                <option value="meeting">{t.feed.tags.meeting}</option>
                <option value="discussion">{t.feed.tags.discussion}</option>
                <option value="announcement">{t.feed.tags.announcement}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">स्थान</label>
              <input
                value={postLocation}
                onChange={(e) => setPostLocation(e.target.value)}
                placeholder="शाहपुर / बुरहानपुर"
                className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {postTag === 'event' && (
            <div
              data-testid="program-activity-selector"
              className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#0b2c5d]">
                  कार्यक्रम चुनें (टिक करते ही स्थान व दिनांक स्वतः भरेंगे)
                </span>
                {composerCountdown && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black ${
                      composerCountdown.urgency === 'today' ||
                      composerCountdown.urgency === 'critical'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-amber-200 text-amber-950'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {composerCountdown.badgeTextHi}
                  </span>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {karmaPrograms.map((program) => {
                  const isTicked = selectedProgramId === program.id;
                  return (
                    <button
                      key={program.id}
                      type="button"
                      onClick={() => handleToggleProgram(program)}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        isTicked
                          ? 'border-amber-600 bg-white shadow-sm ring-2 ring-amber-400/50'
                          : 'border-amber-200/80 bg-white/80 hover:border-amber-400'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isTicked
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-slate-300 bg-white text-transparent'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-slate-900">
                            {program.titleHi}
                          </span>
                          {program.isPrimary && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-800">
                              वर्तमान सक्रिय
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                          {program.subtitleHi}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    कार्यक्रम दिनांक (ऑटो-सेलेक्ट / संपादन योग्य)
                  </label>
                  <input
                    type="date"
                    value={postEventDate}
                    onChange={(e) => setPostEventDate(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={postNotifyEnabled}
                    onChange={(e) => setPostNotifyEnabled(e.target.checked)}
                    className="h-4 w-4 accent-amber-600"
                  />
                  <BellRing className="h-4 w-4 text-amber-700" />
                  <span>काउंटडाउन व नोटिफाई बटन दिखाएँ</span>
                </label>
              </div>
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-amber-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#0b2c5d]">
                पोस्ट फॉर्मेट (सोशल मीडिया स्टाइल)
              </span>
              {postFormat !== 'reel' && (
                <div className="inline-flex rounded-xl border border-amber-200 bg-white p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPostAspectRatio('1:1')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      postAspectRatio === '1:1'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 hover:bg-amber-50'
                    }`}
                  >
                    स्क्वायर (1:1)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostAspectRatio('4:5')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      postAspectRatio === '4:5'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 hover:bg-amber-50'
                    }`}
                  >
                    पोर्ट्रेट (4:5)
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['post', 'फ़ोटो पोस्ट (1–8)', Images],
                  ['story', 'स्टोरी (ऊपर फिक्स)', Sparkles],
                  ['reel', 'रील वीडियो (9:16)', Film],
                ] as const
              ).map(([fmt, label, Icon]) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setPostFormat(fmt)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
                    postFormat === fmt
                      ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                      : 'border-amber-200 bg-white text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            {postFormat !== 'reel' ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100">
                    <Upload className="h-4 w-4" />
                    <span>
                      {postImageFiles.length > 0
                        ? `और फ़ोटो जोड़ें (${postImageFiles.length}/${MAX_FEED_PHOTOS})`
                        : `1 से ${MAX_FEED_PHOTOS} फ़ोटो चुनें (${postAspectRatio})`}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleAddPostImages(e.target.files)}
                    />
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={postPinned}
                      onChange={(e) => setPostPinned(e.target.checked)}
                      className="h-4 w-4 accent-amber-600"
                    />
                    <span>ऊपर पिन करें</span>
                  </label>
                </div>

                {postImageFiles.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {postImageFiles.map((file, idx) => (
                      <div
                        key={`${file.name}-${idx}`}
                        className="relative shrink-0 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 pr-7 text-[11px] font-bold text-slate-700"
                      >
                        <span className="block max-w-[140px] truncate">
                          {idx + 1}. {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePostImage(idx)}
                          aria-label="Remove photo"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-red-100 p-0.5 text-red-700 hover:bg-red-600 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <span>सोशल वीडियो लिंक (YouTube / Facebook / Instagram):</span>
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] text-red-800">YouTube</span>
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-800">Facebook</span>
                  <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] text-pink-800">Instagram</span>
                </div>

                <input
                  type="url"
                  required={postFormat === 'reel'}
                  value={postVideoUrl}
                  onChange={(e) => setPostVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/... या Facebook / Instagram Reel लिंक पेस्ट करें"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                />

                {(() => {
                  const preview = getSocialVideoEmbed(postVideoUrl);
                  if (!preview || !preview.embedUrl) return null;
                  return (
                    <div className="mx-auto aspect-[9/16] w-full max-w-[220px] overflow-hidden rounded-2xl border border-amber-300 bg-black shadow-sm">
                      <iframe
                        src={preview.embedUrl}
                        title="Video Preview"
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  );
                })()}

                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={postPinned}
                    onChange={(e) => setPostPinned(e.target.checked)}
                    className="h-4 w-4 accent-amber-600"
                  />
                  <span>ऊपर पिन करें</span>
                </label>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={posting}
            className="min-h-11 w-full rounded-2xl bg-amber-600 py-3 text-sm font-extrabold text-white shadow hover:bg-amber-700 disabled:opacity-60"
          >
            {posting ? 'प्रकाशित हो रहा है...' : 'सीधे लाइव / पब्लिश करें'}
          </button>
        </form>
      )}

      {/* Fixed Top Story Strip (Left-to-Right Scrollable Social Stories) */}
      {!loading && stories.length > 0 && (
        <section
          aria-label={lang === 'hi' ? 'कार्यक्रम स्टोरीज़' : 'Program Stories'}
          data-testid="karma-story-strip"
          className="rounded-3xl border border-amber-200 bg-white p-3.5 shadow-sm"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0b2c5d]">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              {lang === 'hi' ? 'कार्यक्रम स्टोरीज़ (लाइव अपडेट)' : 'Program Stories'}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">
              {lang === 'hi' ? 'बाएँ से दाएँ स्क्रॉल करें →' : 'Scroll left to right →'}
            </span>
          </div>

          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {stories.map((story, idx) => {
              const storyCd = getEventCountdown(story.eventDateIso, nowMs);
              const storyMedia = clampFeedImages(story.imageUrls, story.imageUrl)[0];
              const storyLabel =
                (lang === 'hi' ? story.programTitleHi : story.programTitleEn) ||
                (lang === 'hi' ? story.titleHi : story.titleEn);
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setActiveStoryIndex(idx)}
                  className="group flex w-24 shrink-0 snap-start flex-col items-center text-center"
                >
                  <div className="relative rounded-2xl bg-gradient-to-tr from-amber-500 via-red-600 to-rose-600 p-0.5 shadow-sm transition group-hover:scale-[1.03]">
                    <div className="aspect-[4/5] w-20 overflow-hidden rounded-[14px] bg-amber-50">
                      {storyMedia ? (
                        <img
                          src={storyMedia}
                          alt={storyLabel}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0b2c5d] to-[#7f1d1d] p-1 text-[10px] font-black text-amber-200">
                          {storyLabel.slice(0, 20)}
                        </div>
                      )}
                    </div>
                    {storyCd && (
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-black text-white shadow">
                        {lang === 'hi' ? storyCd.badgeTextHi : storyCd.badgeTextEn}
                      </span>
                    )}
                  </div>
                  <span className="mt-2.5 line-clamp-2 text-[10px] font-bold leading-tight text-slate-800">
                    {storyLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Full-Screen Story Viewer Modal */}
      {activeStoryIndex !== null && stories[activeStoryIndex] && (() => {
        const story = stories[activeStoryIndex];
        const storyCd = getEventCountdown(story.eventDateIso, nowMs);
        const storyImages = clampFeedImages(story.imageUrls, story.imageUrl);
        const storyTitle =
          (lang === 'hi' ? story.programTitleHi : story.programTitleEn) ||
          (lang === 'hi' ? story.titleHi : story.titleEn);
        const storyLinks = buildSocialShareLinks(story, storyCd, lang, shareOrigin);
        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs"
          >
            <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-amber-400/50 bg-slate-950 text-white shadow-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-black text-amber-300">{storyTitle}</p>
                  {storyCd && (
                    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                      <Clock className="h-2.5 w-2.5" />
                      {lang === 'hi' ? storyCd.badgeTextHi : storyCd.badgeTextEn}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {canManageFeed && (
                    <button
                      type="button"
                      onClick={() => {
                        void handleDeletePost(story);
                        setActiveStoryIndex(null);
                      }}
                      className="rounded-full bg-red-600/80 p-2 text-white hover:bg-red-600"
                      aria-label="Delete story"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveStoryIndex(null)}
                    className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                    aria-label="Close story"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="relative flex-1 overflow-y-auto bg-black">
                {storyImages.length > 0 && (
                  <div className="flex snap-x snap-mandatory overflow-x-auto">
                    {storyImages.map((imgUrl, i) => (
                      <div
                        key={`${story.id}-simg-${i}`}
                        className={`w-full shrink-0 snap-center ${
                          story.aspectRatio === '1:1' ? 'aspect-square' : 'aspect-[4/5]'
                        } bg-black`}
                      >
                        <img
                          src={imgUrl}
                          alt={storyTitle}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ))}
                  </div>
                )}
                {activeStoryIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveStoryIndex(activeStoryIndex - 1)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                    aria-label="Previous story"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}
                {activeStoryIndex < stories.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setActiveStoryIndex(activeStoryIndex + 1)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                    aria-label="Next story"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="space-y-2 border-t border-white/10 bg-slate-900 p-4">
                <p className="text-xs font-extrabold text-white">
                  {lang === 'hi' ? story.titleHi : story.titleEn}
                </p>
                <p className="text-xs leading-relaxed text-slate-300">
                  {lang === 'hi' ? story.bodyHi : story.bodyEn}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={storyLinks.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#16a34a] px-3 py-2 text-xs font-extrabold text-white"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{lang === 'hi' ? 'WhatsApp पर शेयर करें' : 'Share on WhatsApp'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyPostLink(story.id, storyLinks.postUrl)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>
                      {copiedLinkPostId === story.id
                        ? lang === 'hi'
                          ? 'लिंक कॉपी ✓'
                          : 'Copied ✓'
                        : lang === 'hi'
                          ? 'स्टोरी लिंक कॉपी'
                          : 'Copy Story Link'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Active Hashtag Filter Banner */}
      {activeTagFilter && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-extrabold text-sky-950">
          <span className="inline-flex items-center gap-1.5">
            <Hash className="h-3.5 w-3.5 text-sky-700" />
            <span>
              {lang === 'hi'
                ? `हैशटैग फ़िल्टर सक्रिय: ${activeTagFilter} (${feedPosts.length} पोस्ट)`
                : `Hashtag Filter: ${activeTagFilter} (${feedPosts.length})`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-800"
          >
            <span>{lang === 'hi' ? 'हटाएँ' : 'Clear'}</span>
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Social Feed List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-3xl bg-amber-100/60" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {feedPosts.map((post) => {
            const countdown = getEventCountdown(post.eventDateIso, nowMs);
            const mediaUrls = clampFeedImages(post.imageUrls, post.imageUrl);
            const socialVideo =
              post.postFormat === 'reel' && post.videoUrl
                ? getSocialVideoEmbed(post.videoUrl)
                : null;
            const hasVisualMedia = Boolean((post.postFormat === 'reel' && post.videoUrl) || mediaUrls.length > 0);
            const isExpanded = expandedPostIds.includes(post.id);
            const aspectClass = post.aspectRatio === '1:1' ? 'aspect-square' : 'aspect-[4/5]';
            const programHeadline =
              (lang === 'hi' ? post.programTitleHi : post.programTitleEn) ||
              (post.tag === 'event' ? (lang === 'hi' ? post.titleHi : post.titleEn) : '');
            const postCaption = lang === 'hi' ? post.titleHi : post.titleEn;
            const postDescription = lang === 'hi' ? post.bodyHi : post.bodyEn;
            const showSeparateCaptionHeading =
              Boolean(postCaption) &&
              postCaption !== programHeadline &&
              !postDescription.startsWith(postCaption);
            const isLongCaption = postDescription.length > 260;
            const isReminded = notifiedPostIds.includes(post.id);
            const shareLinks = buildSocialShareLinks(post, countdown, lang, shareOrigin);
            const isHighlighted = sharedPostId === post.id;
            const isShareOpen = openSharePostId === post.id;

            return (
              <article
                key={post.id}
                data-post-id={post.id}
                className={`overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:shadow-md ${
                  isHighlighted
                    ? 'border-amber-500 ring-2 ring-amber-400'
                    : 'border-amber-200'
                }`}
              >
                {/* 1. TOP: Program Headline + Highlighted Countdown + Event Date */}
                <div className="border-b border-amber-100 bg-gradient-to-r from-amber-50/90 via-white to-orange-50/70 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        {t.feed.tags[post.tag]}
                      </span>
                      {post.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                          <Pin className="h-2.5 w-2.5" />
                          {t.feed.pinned}
                        </span>
                      )}
                      {countdown && (
                        <span
                          data-testid={`countdown-badge-${post.id}`}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-black shadow-xs ${
                            countdown.urgency === 'today' || countdown.urgency === 'critical'
                              ? 'bg-red-600 text-white ring-2 ring-amber-300'
                              : countdown.urgency === 'upcoming'
                                ? 'bg-amber-500 text-red-950'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          <span>{lang === 'hi' ? countdown.badgeTextHi : countdown.badgeTextEn}</span>
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="h-3 w-3" />
                      {post.eventDateIso
                        ? formatFeedEventDate(post.eventDateIso, lang)
                        : new Date(post.createdAt).toLocaleDateString(
                            lang === 'hi' ? 'hi-IN' : 'en-IN',
                            { day: 'numeric', month: 'short', year: 'numeric' }
                          )}
                    </span>
                  </div>

                  {programHeadline && (
                    <h4 className="mt-2 text-base font-black leading-snug text-[#0b2c5d] sm:text-lg">
                      {programHeadline}
                    </h4>
                  )}
                </div>

                {/* 2. COMPACT BODY: Left = Photo/Carousel/Video, Right = Caption + Venue + Share Buttons */}
                <div
                  className={
                    hasVisualMedia
                      ? 'grid grid-cols-1 md:grid-cols-[minmax(250px,350px)_1fr] md:items-stretch'
                      : ''
                  }
                >
                  {/* LEFT COLUMN: Reel Video (9:16), Multi-Photo Carousel (1-8), or Single Photo (1:1 / 4:5) */}
                  {post.postFormat === 'reel' && post.videoUrl ? (
                    <div className="border-b border-amber-100 bg-slate-950 p-3 md:border-b-0 md:border-r">
                      <div className="mx-auto aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-2xl border border-amber-400/50 bg-black shadow-lg">
                        {socialVideo?.embedUrl ? (
                          <iframe
                            src={socialVideo.embedUrl}
                            title={postCaption}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : (
                          <video src={post.videoUrl} controls className="h-full w-full object-contain" />
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-amber-200">
                        <span className="font-bold">{socialVideo?.label || 'Reel'} (9:16)</span>
                        <a
                          href={post.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold underline hover:text-white"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>{lang === 'hi' ? 'मूल लिंक खोलें' : 'Open Link'}</span>
                        </a>
                      </div>
                    </div>
                  ) : mediaUrls.length > 1 ? (
                    <div className="border-b border-amber-100 bg-amber-50/40 p-3 md:border-b-0 md:border-r">
                      <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-bold text-amber-900">
                        <span className="inline-flex items-center gap-1">
                          <Images className="h-3.5 w-3.5" />
                          {mediaUrls.length} {lang === 'hi' ? 'फ़ोटो • स्क्रॉल करें' : 'Photos • Swipe'}
                        </span>
                        <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black">
                          {post.aspectRatio === '1:1' ? '1:1' : '4:5'}
                        </span>
                      </div>
                      <div
                        data-testid={`carousel-${post.id}`}
                        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1"
                      >
                        {mediaUrls.map((url, imgIdx) => (
                          <div
                            key={`${post.id}-img-${imgIdx}`}
                            className={`relative w-[88%] shrink-0 snap-center overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-xs ${aspectClass}`}
                          >
                            <img
                              src={url}
                              alt={`${postCaption} (${imgIdx + 1}/${mediaUrls.length})`}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                            <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                              {imgIdx + 1} / {mediaUrls.length}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : mediaUrls.length === 1 ? (
                    <div className="border-b border-amber-100 bg-amber-50/40 p-3 md:border-b-0 md:border-r">
                      <div
                        className={`mx-auto w-full overflow-hidden rounded-2xl border border-amber-100 bg-white ${
                          post.aspectRatio ? aspectClass : 'aspect-[4/5]'
                        }`}
                      >
                        <img
                          src={mediaUrls[0]}
                          alt={postCaption}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* RIGHT COLUMN: Caption, Venue, Notify & All Share Buttons */}
                  <div className="flex flex-col justify-between p-4">
                    <div>
                      {showSeparateCaptionHeading && (
                        <h5 className="text-sm font-extrabold leading-snug text-slate-900">
                          {postCaption}
                        </h5>
                      )}
                      <p
                        className={`whitespace-pre-line text-sm leading-relaxed text-slate-700 ${
                          showSeparateCaptionHeading ? 'mt-1.5' : ''
                        } ${!isExpanded && isLongCaption ? 'line-clamp-6' : ''}`}
                      >
                        {postDescription}
                      </p>
                      {isLongCaption && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPostIds((prev) =>
                              prev.includes(post.id)
                                ? prev.filter((id) => id !== post.id)
                                : [...prev, post.id]
                            )
                          }
                          className="mt-1 text-xs font-extrabold text-amber-800 hover:underline"
                        >
                          {isExpanded
                            ? lang === 'hi'
                              ? 'कम दिखाएँ ▲'
                              : 'Show less ▲'
                            : lang === 'hi'
                              ? 'पूरा कैप्शन पढ़ें ▼'
                              : 'Read full caption ▼'}
                        </button>
                      )}

                      {post.location && (
                        <p className="mt-2.5 inline-flex items-start gap-1 text-xs font-semibold text-amber-800">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{post.location}</span>
                        </p>
                      )}

                      {(() => {
                        const tags = extractHashtags(
                          `${post.titleHi} ${post.bodyHi} ${post.programTitleHi || ''}`
                        );
                        if (tags.length === 0) return null;
                        return (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {tags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setSearchParams({ tag })}
                                className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                  {/* Notify & WhatsApp Share Bar */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-amber-100 pt-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleNotify(post)}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        isReminded
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                      }`}
                    >
                      {isReminded ? (
                        <BellRing className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Bell className="h-3.5 w-3.5 text-amber-700" />
                      )}
                      <span>
                        {isReminded
                          ? lang === 'hi'
                            ? 'नोटिफाई सेट है ✓'
                            : 'Reminder Set ✓'
                          : lang === 'hi'
                            ? 'मुझे नोटिफाई करें'
                            : 'Notify Me'}
                      </span>
                    </button>

                    <a
                      href={shareLinks.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#16a34a] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#15803d]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{lang === 'hi' ? 'WhatsApp पर शेयर करें' : 'Share on WhatsApp'}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleNativeShare(post, shareLinks)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-900 hover:bg-sky-100"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>{lang === 'hi' ? 'शेयर लिंक / अन्य' : 'Share Link / More'}</span>
                    </button>

                    {canManageFeed && (
                      <button
                        type="button"
                        onClick={() => void handleCopyReminderMessage(post)}
                        className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{lang === 'hi' ? 'संदेश कॉपी' : 'Copy Alert'}</span>
                      </button>
                    )}
                  </div>

                  {isShareOpen && (
                    <div
                      data-testid={`share-drawer-${post.id}`}
                      className="mt-3 space-y-2.5 rounded-2xl border border-sky-200 bg-sky-50/60 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-sky-950">
                          {lang === 'hi'
                            ? 'पोस्ट का सीधा शेयर URL (लाइव काउंटडाउन सहित):'
                            : 'Direct Post Share URL:'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOpenSharePostId(null)}
                          className="rounded-full p-1 text-slate-500 hover:bg-white"
                          aria-label="Close share options"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-2.5 py-1.5">
                        <input
                          type="text"
                          readOnly
                          value={shareLinks.postUrl}
                          onFocus={(e) => e.currentTarget.select()}
                          className="min-w-0 flex-1 bg-transparent text-[11px] font-semibold text-slate-700 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopyPostLink(post.id, shareLinks.postUrl)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0b2c5d] px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-slate-800"
                        >
                          <Copy className="h-3 w-3" />
                          <span>
                            {copiedLinkPostId === post.id
                              ? lang === 'hi'
                                ? 'कॉपी ✓'
                                : 'Copied ✓'
                              : lang === 'hi'
                                ? 'लिंक कॉपी'
                                : 'Copy'}
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <a
                          href={shareLinks.facebookUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-[#1877F2] px-3 py-1.5 text-[11px] font-extrabold text-white hover:brightness-95"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Facebook</span>
                        </a>
                        <a
                          href={shareLinks.twitterUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-800"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>X / Twitter</span>
                        </a>
                        <a
                          href={shareLinks.telegramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-[#0088cc] px-3 py-1.5 text-[11px] font-extrabold text-white hover:brightness-95"
                        >
                          <Send className="h-3 w-3" />
                          <span>Telegram</span>
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
                    <span>{post.authorName}</span>
                    {canManageFeed && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(post)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                        >
                          <Pin className="h-3 w-3" />
                          <span>{post.pinned ? 'अनपिन' : 'पिन'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePost(post)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-800 hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>डिलीट</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
