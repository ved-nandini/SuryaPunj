import {
  Award,
  Bell,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Phone,
  Pin,
  PlusCircle,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildKarmaPrograms, type KarmaProgramOption } from '../../data/karmaPrograms';
import { SAMMELAN_DIRECTORY_2026 } from '../../data/sammelanDirectory2026';
import {
  buildFeedWhatsAppMessage,
  buildFeedWhatsAppShareUrl,
  formatFeedEventDate,
  getEventCountdown,
} from '../../lib/karmaFeedCountdown';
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
  const [posts, setPosts] = useState<KarmaFeedPost[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs] = useState(() => Date.now());

  // Inline 100% Hindi Feed Post Composer (Master Admin / Admin)
  const [composerOpen, setComposerOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postTag, setPostTag] = useState<KarmaFeedPost['tag']>('event');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [postEventDate, setPostEventDate] = useState<string>('');
  const [postLocation, setPostLocation] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [postNotifyEnabled, setPostNotifyEnabled] = useState(true);
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);
  const [feedNotice, setFeedNotice] = useState<string | null>(null);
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
    if (!postTitle.trim()) {
      setPostTitle(program.defaultCaptionHi);
    }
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

  const handlePublishPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !postTitle.trim() || !postBody.trim()) return;
    setPosting(true);
    setFeedNotice(null);
    try {
      let imageUrl: string | undefined;
      if (postImageFile) {
        imageUrl = await fileToUploadUrl(postImageFile, `karma/feed/${Date.now()}_${postImageFile.name}`);
      }
      const cleanTitle = postTitle.trim();
      const cleanBody = postBody.trim();
      await createKarmaFeedPost({
        titleHi: cleanTitle,
        titleEn: cleanTitle,
        bodyHi: cleanBody,
        bodyEn: cleanBody,
        tag: postTag,
        location: postLocation.trim() || undefined,
        pinned: postPinned,
        imageUrl,
        authorName: user.displayName,
        programId: postTag === 'event' && selectedProgram ? selectedProgram.id : undefined,
        programTitleHi:
          postTag === 'event' && selectedProgram ? selectedProgram.titleHi : undefined,
        programTitleEn:
          postTag === 'event' && selectedProgram ? selectedProgram.titleEn : undefined,
        eventDateIso: postTag === 'event' ? composerEventDateIso : undefined,
        notifyEnabled: postTag === 'event' ? postNotifyEnabled : false,
      });
      setPostTitle('');
      setPostBody('');
      setSelectedProgramId('');
      setPostEventDate('');
      setPostLocation('');
      setPostPinned(false);
      setPostNotifyEnabled(true);
      setPostImageFile(null);
      setComposerOpen(false);
      setFeedNotice(
        lang === 'hi'
          ? 'नई पोस्ट सीधे होम फीड पर लाइव प्रकाशित हो गई!'
          : 'New post published live to Home Feed!'
      );
      await loadFeed();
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
            <label className="mb-1 block text-xs font-bold text-slate-700">शीर्षक *</label>
            <input
              required
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="पोस्ट का शीर्षक हिंदी में लिखें..."
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">विवरण *</label>
            <textarea
              required
              rows={3}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="पोस्ट का पूरा विवरण हिंदी में लिखें..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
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

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
              <Upload className="h-4 w-4" />
              <span>{postImageFile ? postImageFile.name : 'फोटो जोड़ें'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setPostImageFile(e.target.files?.[0] || null)}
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

          <button
            type="submit"
            disabled={posting}
            className="min-h-11 w-full rounded-2xl bg-amber-600 py-3 text-sm font-extrabold text-white shadow hover:bg-amber-700 disabled:opacity-60"
          >
            {posting ? 'प्रकाशित हो रहा है...' : 'सीधे लाइव / पब्लिश करें'}
          </button>
        </form>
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
          {posts.map((post) => {
            const countdown = getEventCountdown(post.eventDateIso, nowMs);
            const programHeadline =
              (lang === 'hi' ? post.programTitleHi : post.programTitleEn) ||
              (post.tag === 'event' ? (lang === 'hi' ? post.titleHi : post.titleEn) : '');
            const postCaption = lang === 'hi' ? post.titleHi : post.titleEn;
            const postDescription = lang === 'hi' ? post.bodyHi : post.bodyEn;
            const isReminded = notifiedPostIds.includes(post.id);
            const shareUrl = buildFeedWhatsAppShareUrl(
              post,
              countdown,
              lang,
              typeof window !== 'undefined' ? window.location.href : 'https://suryapunj.org/karma/feed'
            );

            return (
              <article
                key={post.id}
                className="overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm transition hover:shadow-md"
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

                {/* 2. MIDDLE: Post Visual / Image */}
                {post.imageUrl && (
                  <div className="border-b border-amber-100 bg-amber-50/40 p-3">
                    <div className="overflow-hidden rounded-2xl border border-amber-100 bg-white">
                      <img
                        src={post.imageUrl}
                        alt={postCaption}
                        className="max-h-96 w-full object-contain"
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}

                {/* 3. BOTTOM: Caption, Description, Venue, Notify & WhatsApp Share */}
                <div className="p-4">
                  {(!programHeadline || postCaption !== programHeadline) && (
                    <h5 className="text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                      {postCaption}
                    </h5>
                  )}
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {postDescription}
                  </p>

                  {post.location && (
                    <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{post.location}</span>
                    </p>
                  )}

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
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#16a34a] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#15803d]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{lang === 'hi' ? 'WhatsApp पर शेयर करें' : 'Share on WhatsApp'}</span>
                    </a>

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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
