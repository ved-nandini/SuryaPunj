import { CheckCircle2, Clock, ExternalLink, Film, Hash, Plus, Sparkles, Trash2, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import karmaEmblem from '../../assets/logos/karma_emblem.png';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildKarmaPrograms } from '../../data/karmaPrograms';
import { getEventCountdown, getSocialVideoEmbed } from '../../lib/karmaFeedCountdown';
import {
  appendHashtagToText,
  DEFAULT_PROGRAM_HASHTAGS,
  extractHashtags,
  syncPageSeo,
} from '../../lib/seoHelper';
import {
  createKarmaFeedPost,
  deleteKarmaVideo,
  getKarmaConfig,
  listKarmaVideos,
  moderateKarmaVideo,
  submitKarmaVideo,
} from '../../lib/storeService';
import type { AppKarmaConfig, KarmaVideo, ModerationStatus } from '../../types/models';

export function KarmaVideosPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin } = useAuth();
  const canModerate = Boolean(isKarmaAdmin || isMasterAdmin);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTagFilter = searchParams.get('tag') || '';

  const [videos, setVideos] = useState<KarmaVideo[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | ModerationStatus>('all');
  const [programFilter, setProgramFilter] = useState<string>('all');
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Modal state
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('9:16');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('sammelan-2026');
  const [showInHomeFeed, setShowInHomeFeed] = useState<boolean>(true);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [withEventFrame, setWithEventFrame] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const karmaPrograms = useMemo(() => buildKarmaPrograms(config), [config]);
  const selectedProgram = useMemo(
    () => karmaPrograms.find((p) => p.id === selectedProgramId) ?? null,
    [karmaPrograms, selectedProgramId]
  );

  const loadVideos = useCallback(async () => {
    setLoading(true);
    try {
      const [data, cfg] = await Promise.all([
        listKarmaVideos(canModerate, user?.uid),
        getKarmaConfig(),
      ]);
      setVideos(data);
      setConfig(cfg);
    } finally {
      setLoading(false);
    }
  }, [canModerate, user?.uid]);

  useEffect(() => {
    void loadVideos();
  }, [loadVideos]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) dialog.showModal();
    else if (!modalOpen && dialog.open) dialog.close();
  }, [modalOpen]);

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!caption.trim()) {
      setBannerError(
        lang === 'hi' ? 'कृपया वीडियो का कैप्शन लिखें।' : 'Please enter a video caption.'
      );
      return;
    }
    if (!youtubeUrl.trim()) {
      setBannerError(
        lang === 'hi'
          ? 'कृपया YouTube, Facebook या Instagram वीडियो लिंक दर्ज करें।'
          : 'Please enter a YouTube, Facebook, or Instagram video URL.'
      );
      return;
    }

    setSubmitting(true);
    setBannerError(null);
    setBannerNotice(null);
    try {
      const finalUrl = youtubeUrl.trim();
      const cleanCaption = caption.trim();
      const firstLine = cleanCaption.split('\n').find((l) => l.trim())?.trim() || cleanCaption;
      const derivedTitle = firstLine.slice(0, 180);

      const created = await submitKarmaVideo({
        title: derivedTitle,
        description: cleanCaption,
        videoUrl: finalUrl,
        sourceType: 'youtube',
        aspectRatio,
        withEventFrame,
        programId: selectedProgram?.id,
        programTitleHi: selectedProgram?.titleHi,
        programTitleEn: selectedProgram?.titleEn,
        eventDateIso: selectedProgram?.eventDateIso,
        showInHomeFeed: Boolean(selectedProgram && showInHomeFeed),
        uploadedByUid: user.uid,
        uploadedByName: user.displayName,
        uploaderRole: isMasterAdmin ? 'master_admin' : isKarmaAdmin ? 'admin' : 'user',
      });

      if (created.status === 'approved' && showInHomeFeed && selectedProgram) {
        await createKarmaFeedPost({
          titleHi: derivedTitle,
          titleEn: derivedTitle,
          bodyHi: cleanCaption,
          bodyEn: cleanCaption,
          tag: 'event',
          location: selectedProgram.venueHi,
          pinned: false,
          postFormat: aspectRatio === '9:16' ? 'reel' : 'post',
          aspectRatio: aspectRatio === '9:16' ? '9:16' : undefined,
          videoUrl: created.videoUrl,
          videoSourceType: 'youtube',
          authorName: created.uploadedByName,
          programId: selectedProgram.id,
          programTitleHi: selectedProgram.titleHi,
          programTitleEn: selectedProgram.titleEn,
          eventDateIso: selectedProgram.eventDateIso,
          notifyEnabled: true,
        });
      }

      setModalOpen(false);
      setCaption('');
      setYoutubeUrl('');
      setBannerNotice(
        created.status === 'approved'
          ? lang === 'hi'
            ? showInHomeFeed && selectedProgram
              ? 'वीडियो लाइव हो गया और कार्यक्रम की होम फीड पर भी जुड़ गया!'
              : 'वीडियो सीधे लाइव (Published) हो गया है!'
            : 'Video published directly live!'
          : t.videos.pendingNotice
      );
      await loadVideos();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setBannerError(
        lang === 'hi' ? `वीडियो जोड़ने में त्रुटि: ${msg}` : `Failed to publish video: ${msg}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerate = async (video: KarmaVideo, nextStatus: ModerationStatus) => {
    await moderateKarmaVideo(video.id, nextStatus);
    if (nextStatus === 'approved' && video.showInHomeFeed && video.programTitleHi) {
      await createKarmaFeedPost({
        titleHi: video.title,
        titleEn: video.title,
        bodyHi: video.description || video.programTitleHi,
        bodyEn: video.description || video.programTitleEn || video.programTitleHi,
        tag: 'event',
        location: config?.venueHi,
        pinned: false,
        postFormat: video.aspectRatio === '9:16' ? 'reel' : 'post',
        aspectRatio: video.aspectRatio === '9:16' ? '9:16' : undefined,
        videoUrl: video.videoUrl,
        videoSourceType: video.sourceType,
        authorName: video.uploadedByName,
        programId: video.programId,
        programTitleHi: video.programTitleHi,
        programTitleEn: video.programTitleEn,
        eventDateIso: video.eventDateIso,
        notifyEnabled: true,
      });
    }
    setBannerNotice(
      nextStatus === 'approved'
        ? lang === 'hi'
          ? `"${video.title}" को अप्रूव कर लाइव कर दिया गया।`
          : `"${video.title}" approved and published.`
        : lang === 'hi'
          ? `"${video.title}" अस्वीकृत किया गया।`
          : `"${video.title}" rejected.`
    );
    await loadVideos();
  };

  const handleDelete = async (video: KarmaVideo) => {
    await deleteKarmaVideo(video.id);
    setVideos((prev) => prev.filter((v) => v.id !== video.id));
    setBannerNotice(lang === 'hi' ? `"${video.title}" डिलीट किया गया।` : `"${video.title}" deleted.`);
  };

  const pendingCount = videos.filter((v) => v.status === 'pending').length;
  const approvedCount = videos.filter((v) => v.status === 'approved').length;
  const visibleVideos = videos.filter((v) => {
    if (canModerate && statusFilter !== 'all' && v.status !== statusFilter) return false;
    if (programFilter !== 'all' && v.programId !== programFilter) return false;
    if (activeTagFilter) {
      const tags = extractHashtags(`${v.title} ${v.description}`).map((tag) => tag.toLowerCase());
      if (!tags.includes(activeTagFilter.toLowerCase())) return false;
    }
    return true;
  });

  useEffect(() => {
    const allTags = Array.from(
      new Set(videos.flatMap((v) => extractHashtags(`${v.title} ${v.description}`)))
    );
    syncPageSeo({
      title: activeTagFilter
        ? `${activeTagFilter} | सम्मेलन वीडियोज़ — सूर्य पुंज`
        : 'सम्मेलन वीडियोज़ व रील्स | क्षत्रिय राजपूत एकता सम्मेलन 2026 — सूर्य पुंज',
      description:
        visibleVideos[0]?.description ||
        'क्षत्रिय राजपूत एकता सम्मेलन 2026 के आधिकारिक वीडियो, रील्स एवं समाज संदेश।',
      hashtags: allTags,
      url:
        typeof window !== 'undefined'
          ? window.location.href
          : 'https://suryapunj.org/karma/videos',
      eventName: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      eventDateIso: config?.eventDateIso,
      eventLocation: config?.venueHi,
      videoItems: visibleVideos
        .filter((v) => v.status === 'approved')
        .map((v) => ({
          name: v.title,
          description: v.description || v.title,
          url: v.videoUrl,
          uploadDate: v.createdAt,
        })),
    });
  }, [videos, visibleVideos, activeTagFilter, config]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{t.videos.heading}</h2>
          <p className="text-xs text-slate-500">{t.videos.subtext}</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          <span>{t.videos.uploadBtn}</span>
        </button>
      </div>

      {bannerNotice && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{bannerNotice}</span>
        </div>
      )}

      {canModerate && (
        <div
          data-testid="videos-moderation-filter-row"
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-white p-2.5 shadow-xs"
        >
          {(
            [
              ['all', lang === 'hi' ? `सभी (${videos.length})` : `All (${videos.length})`],
              ['pending', lang === 'hi' ? `अप्रूवल लंबित (${pendingCount})` : `Pending (${pendingCount})`],
              ['approved', lang === 'hi' ? `लाइव (${approvedCount})` : `Live (${approvedCount})`],
              ['rejected', lang === 'hi' ? 'अस्वीकृत' : 'Rejected'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`min-h-10 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                statusFilter === val
                  ? 'bg-red-800 text-white shadow-xs'
                  : 'border border-amber-200 bg-amber-50/60 text-slate-700 hover:bg-amber-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Program Filter Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-white p-2.5 shadow-xs">
        <button
          type="button"
          onClick={() => setProgramFilter('all')}
          className={`min-h-9 rounded-xl px-3 py-1 text-xs font-extrabold transition ${
            programFilter === 'all'
              ? 'bg-[#0b2c5d] text-white'
              : 'border border-amber-200 bg-amber-50/50 text-slate-700 hover:bg-amber-100'
          }`}
        >
          {lang === 'hi' ? 'सभी कार्यक्रम' : 'All Programs'}
        </button>
        {karmaPrograms.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setProgramFilter(p.id)}
            className={`min-h-9 rounded-xl px-3 py-1 text-xs font-bold transition ${
              programFilter === p.id
                ? 'bg-amber-600 text-white'
                : 'border border-amber-200 bg-amber-50/50 text-slate-700 hover:bg-amber-100'
            }`}
          >
            {lang === 'hi' ? p.titleHi : p.titleEn}
          </button>
        ))}
        {activeTagFilter && (
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-sky-700 px-3 py-1 text-xs font-extrabold text-white"
          >
            <Hash className="h-3 w-3" />
            <span>{activeTagFilter.replace(/^#/, '')}</span>
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-3xl bg-amber-100/60" />
          ))}
        </div>
      ) : visibleVideos.length === 0 ? (
        <div className="rounded-3xl border border-amber-200 bg-white p-10 text-center text-sm text-slate-500">
          <Film className="mx-auto mb-2 h-8 w-8 text-amber-400" />
          {t.videos.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleVideos.map((v) => {
            const socialEmbed = getSocialVideoEmbed(v.videoUrl);
            return (
              <article
                key={v.id}
                className="isolate overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm"
              >
                {/* Video Container with Optional Sammelan Event Frame */}
                <div
                  className={
                    v.withEventFrame
                      ? 'border-4 border-amber-500 bg-gradient-to-r from-red-900 via-amber-700 to-red-900 p-1.5'
                      : 'bg-slate-950'
                  }
                >
                  {v.withEventFrame && (
                    <div className="mb-1.5 flex items-center justify-between gap-2 px-2 text-white">
                      <div className="flex items-center gap-1.5">
                        <img
                          src={karmaEmblem}
                          alt="Sammelan"
                          className="h-6 w-6 rounded-full bg-white object-contain p-0.5"
                        />
                        <span className="text-[11px] font-extrabold tracking-wide text-amber-200">
                          क्षत्रिय राजपूत एकता सम्मेलन • 13 दिसंबर 2026
                        </span>
                      </div>
                      <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[9px] font-extrabold text-red-950">
                        शाहपुर
                      </span>
                    </div>
                  )}

                  <div
                    className={
                      v.aspectRatio === '9:16'
                        ? 'mx-auto aspect-[9/16] w-full max-w-[320px] overflow-hidden rounded-xl bg-black'
                        : 'aspect-video w-full overflow-hidden rounded-xl bg-black'
                    }
                  >
                    {socialEmbed?.embedUrl ? (
                      <iframe
                        src={socialEmbed.embedUrl}
                        title={v.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video src={v.videoUrl} controls className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between px-2 text-[11px] text-amber-200">
                    <span className="font-bold">{socialEmbed?.label || 'Video'}</span>
                    <a
                      href={v.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold underline hover:text-white"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>{lang === 'hi' ? 'मूल लिंक खोलें' : 'Open Link'}</span>
                    </a>
                  </div>
                </div>

                <div className="p-4">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    {v.programTitleHi && (
                      <span className="rounded-full bg-[#0b2c5d] px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                        {lang === 'hi' ? v.programTitleHi : v.programTitleEn || v.programTitleHi}
                      </span>
                    )}
                    {v.eventDateIso && (() => {
                      const vCd = getEventCountdown(v.eventDateIso);
                      if (!vCd) return null;
                      return (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-black text-white">
                          <Clock className="h-2.5 w-2.5" />
                          {lang === 'hi' ? vCd.badgeTextHi : vCd.badgeTextEn}
                        </span>
                      );
                    })()}
                    {v.aspectRatio === '9:16' && (
                      <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-bold text-purple-900">
                        रील (9:16)
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        v.uploaderRole === 'user'
                          ? 'bg-sky-100 text-sky-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {v.uploaderRole === 'user' ? t.videos.communityBadge : t.videos.officialBadge}
                    </span>
                    {v.withEventFrame && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                        <Sparkles className="h-2.5 w-2.5" />
                        {t.videos.framedBadge}
                      </span>
                    )}
                    {v.status === 'pending' && (
                      <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-bold text-yellow-800">
                        {lang === 'hi' ? 'अप्रूवल लंबित (केवल आपको दिख रहा है)' : 'Pending Approval'}
                      </span>
                    )}
                  </div>

                  <p className="whitespace-pre-line text-sm font-semibold leading-relaxed text-slate-800">
                    {v.description || v.title}
                  </p>
                  {(() => {
                    const tags = extractHashtags(`${v.title} ${v.description}`);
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
                  <p className="mt-2 text-[11px] font-medium text-slate-400">{v.uploadedByName}</p>

                  {canModerate && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-amber-100 pt-3">
                      {v.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => void handleModerate(v, 'approved')}
                          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{lang === 'hi' ? 'अप्रूव कर लाइव करें' : 'Approve & Publish'}</span>
                        </button>
                      )}
                      {v.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void handleModerate(v, 'rejected')}
                          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-extrabold text-red-800 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{lang === 'hi' ? 'अस्वीकार करें' : 'Reject'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDelete(v)}
                        className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{lang === 'hi' ? 'डिलीट' : 'Delete'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Upload Video Dialog (Scrollable with Sticky Header & Publish Footer) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="upload-video-title"
        onCancel={(e) => {
          e.preventDefault();
          setModalOpen(false);
        }}
        className="m-auto max-h-[90dvh] w-[95vw] max-w-md overflow-hidden rounded-3xl bg-white p-0 shadow-2xl"
      >
        <form
          onSubmit={handleUploadSubmit}
          className="flex max-h-[90dvh] flex-col rounded-3xl border border-amber-200 bg-white"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-amber-100 px-5 py-3.5">
            <h1 id="upload-video-title" className="text-base font-extrabold text-slate-900">
              {t.videos.uploadBtn}
            </h1>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
            {bannerError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-900"
              >
                {bannerError}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'कैप्शन * (हैशटैग # सहित)' : 'Caption * (with #hashtags)'}
              </label>
              <textarea
                required
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'वीडियो का पूरा कैप्शन लिखें... #क्षत्रिय_राजपूत_एकता_सम्मेलन_2026 #सूर्यपुंज'
                    : 'Write complete video caption with #hashtags...'
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {DEFAULT_PROGRAM_HASHTAGS.slice(0, 5).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setCaption((prev) => appendHashtagToText(prev, tag))}
                    className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 hover:bg-sky-100"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi'
                  ? 'सोशल वीडियो लिंक * (YouTube / Facebook / Instagram)'
                  : 'Social Video Link * (YouTube / Facebook / Instagram)'}
              </label>
              <div className="mb-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                  YouTube / Shorts
                </span>
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                  Facebook Reel / Video
                </span>
                <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-800">
                  Instagram Reel / Post
                </span>
              </div>
              <input
                type="url"
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/shorts/... या Facebook / Instagram लिंक पेस्ट करें"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
              {(() => {
                const preview = getSocialVideoEmbed(youtubeUrl);
                if (!preview?.embedUrl) return null;
                return (
                  <div
                    className={`mt-2 overflow-hidden rounded-2xl border border-amber-300 bg-black ${
                      aspectRatio === '9:16'
                        ? 'mx-auto aspect-[9/16] max-w-[180px]'
                        : 'aspect-video w-full'
                    }`}
                  >
                    <iframe
                      src={preview.embedUrl}
                      title="Preview"
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                );
              })()}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'कार्यक्रम चुनें (कार्यक्रम की फीड लिंक करें)' : 'Select Program'}
              </label>
              <select
                value={selectedProgramId}
                onChange={(e) => setSelectedProgramId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-amber-200 bg-amber-50/40 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-amber-500"
              >
                <option value="">
                  {lang === 'hi' ? 'सामान्य वीडियो (बिना कार्यक्रम)' : 'General Video'}
                </option>
                {karmaPrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === 'hi' ? p.titleHi : p.titleEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'वीडियो साइज़' : 'Video Aspect Ratio'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAspectRatio('9:16')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    aspectRatio === '9:16'
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {lang === 'hi' ? 'रील साइज़ (9:16)' : 'Reel (9:16)'}
                </button>
                <button
                  type="button"
                  onClick={() => setAspectRatio('16:9')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    aspectRatio === '16:9'
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {lang === 'hi' ? 'वाइड वीडियो (16:9)' : 'Wide (16:9)'}
                </button>
              </div>
            </div>

            {selectedProgramId && (
              <label className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs font-bold text-emerald-950">
                <input
                  type="checkbox"
                  checked={showInHomeFeed}
                  onChange={(e) => setShowInHomeFeed(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                <span>
                  {lang === 'hi'
                    ? 'चयनित कार्यक्रम की होम फीड पर भी पोस्ट करें'
                    : 'Also publish to selected program Home Feed'}
                </span>
              </label>
            )}

            <label className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-xs font-semibold text-amber-950">
              <input
                type="checkbox"
                checked={withEventFrame}
                onChange={(e) => setWithEventFrame(e.target.checked)}
                className="h-4 w-4 accent-amber-600"
              />
              <span>
                {lang === 'hi'
                  ? 'सम्मेलन के आधिकारिक फ्रेम (Branding Frame) के साथ दिखाएं'
                  : 'Display with official Sammelan Event Frame'}
              </span>
            </label>
          </div>

          <div className="shrink-0 border-t border-amber-100 bg-white px-5 py-3.5">
            <button
              type="submit"
              disabled={submitting}
              data-testid="video-upload-submit-btn"
              className={`w-full rounded-2xl py-3 text-sm font-bold text-white shadow disabled:opacity-60 ${
                canModerate
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {submitting
                ? lang === 'hi'
                  ? 'अपलोड हो रहा है...'
                  : 'Submitting...'
                : canModerate
                  ? lang === 'hi'
                    ? 'सीधे लाइव / पब्लिश करें'
                    : 'Publish Directly'
                  : lang === 'hi'
                    ? 'अप्रूवल के लिए भेजें'
                    : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
