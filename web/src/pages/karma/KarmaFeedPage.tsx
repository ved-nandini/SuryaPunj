import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Phone,
  Pin,
  PlusCircle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SAMMELAN_DIRECTORY_2026 } from '../../data/sammelanDirectory2026';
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
  const [postLocation, setPostLocation] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);
  const [feedNotice, setFeedNotice] = useState<string | null>(null);

  const canManageFeed = Boolean(isKarmaAdmin || isMasterAdmin);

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
      });
      setPostTitle('');
      setPostBody('');
      setPostLocation('');
      setPostPinned(false);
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
          {posts.map((post) => (
            <article
              key={post.id}
              className="overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2 border-b border-amber-100/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    {t.feed.tags[post.tag]}
                  </span>
                  {post.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                      <Pin className="h-2.5 w-2.5" />
                      {t.feed.pinned}
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {new Date(post.createdAt).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="p-4">
                <h4 className="text-base font-extrabold leading-snug text-slate-900">
                  {lang === 'hi' ? post.titleHi : post.titleEn}
                </h4>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {lang === 'hi' ? post.bodyHi : post.bodyEn}
                </p>

                {post.location && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                    <MapPin className="h-3.5 w-3.5" />
                    {post.location}
                  </p>
                )}

                {post.imageUrl && (
                  <div className="mt-3 overflow-hidden rounded-2xl border border-amber-100 bg-amber-50/40">
                    <img
                      src={post.imageUrl}
                      alt={lang === 'hi' ? post.titleHi : post.titleEn}
                      className="max-h-96 w-full object-contain"
                      loading="lazy"
                    />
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
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
