import { CheckCircle2, Film, Plus, Sparkles, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import karmaEmblem from '../../assets/logos/karma_emblem.png';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { fileToUploadUrl, listKarmaVideos, submitKarmaVideo } from '../../lib/storeService';
import type { KarmaVideo } from '../../types/models';

function getYoutubeEmbedUrl(rawUrl: string): string | null {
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

export function KarmaVideosPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin } = useAuth();
  const [videos, setVideos] = useState<KarmaVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPendingBanner, setShowPendingBanner] = useState(false);

  // Modal state
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceType, setSourceType] = useState<'youtube' | 'upload'>('youtube');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [withEventFrame, setWithEventFrame] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadVideos = async () => {
    setLoading(true);
    try {
      const data = await listKarmaVideos(false, user?.uid);
      setVideos(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const uid = user?.uid;
    listKarmaVideos(false, uid)
      .then((data) => {
        if (active) setVideos(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) dialog.showModal();
    else if (!modalOpen && dialog.open) dialog.close();
  }, [modalOpen]);

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (sourceType === 'youtube' && !youtubeUrl.trim()) return;
    if (sourceType === 'upload' && !videoFile) return;

    setSubmitting(true);
    try {
      let finalUrl = youtubeUrl.trim();
      if (sourceType === 'upload' && videoFile) {
        finalUrl = await fileToUploadUrl(
          videoFile,
          `karma/uploads/${user.uid}/videos/${Date.now()}_${videoFile.name}`
        );
      }

      await submitKarmaVideo({
        title: title.trim(),
        description: description.trim(),
        videoUrl: finalUrl,
        sourceType,
        withEventFrame,
        uploadedByUid: user.uid,
        uploadedByName: user.displayName,
        uploaderRole: isKarmaAdmin ? 'admin' : 'user',
      });

      setModalOpen(false);
      setTitle('');
      setDescription('');
      setYoutubeUrl('');
      setVideoFile(null);
      if (!isKarmaAdmin) setShowPendingBanner(true);
      await loadVideos();
    } finally {
      setSubmitting(false);
    }
  };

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

      {showPendingBanner && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{t.videos.pendingNotice}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-3xl bg-amber-100/60" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-3xl border border-amber-200 bg-white p-10 text-center text-sm text-slate-500">
          <Film className="mx-auto mb-2 h-8 w-8 text-amber-400" />
          {t.videos.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {videos.map((v) => {
            const ytEmbed = v.sourceType === 'youtube' ? getYoutubeEmbedUrl(v.videoUrl) : null;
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

                  <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                    {ytEmbed ? (
                      <iframe
                        src={ytEmbed}
                        title={v.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video src={v.videoUrl} controls className="h-full w-full object-contain" />
                    )}
                  </div>
                </div>

                <div className="p-4">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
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

                  <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{v.title}</h3>
                  {v.description && <p className="mt-1 text-xs leading-relaxed text-slate-600">{v.description}</p>}
                  <p className="mt-2 text-[11px] font-medium text-slate-400">{v.uploadedByName}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Upload Video Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="upload-video-title"
        onCancel={(e) => {
          e.preventDefault();
          setModalOpen(false);
        }}
        className="w-full max-w-md rounded-3xl bg-white p-0 shadow-2xl"
      >
        <div className="rounded-3xl border border-amber-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h1 id="upload-video-title" className="text-base font-extrabold text-slate-900">
              {t.videos.uploadBtn}
            </h1>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'वीडियो का शीर्षक *' : 'Video Title *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'hi' ? 'उदा. शाहपुर सम्मेलन आमंत्रण' : 'e.g. Sammelan invitation clip'}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'विवरण' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSourceType('youtube')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  sourceType === 'youtube'
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                YouTube / Video Link
              </button>
              <button
                type="button"
                onClick={() => setSourceType('upload')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  sourceType === 'upload'
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {lang === 'hi' ? 'डिवाइस से अपलोड' : 'Upload File'}
              </button>
            </div>

            {sourceType === 'youtube' ? (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'YouTube या MP4 वीडियो लिंक *' : 'YouTube or MP4 URL *'}
                </label>
                <input
                  type="url"
                  required
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-4 text-center hover:bg-amber-50">
                <Upload className="mb-1 h-5 w-5 text-amber-700" />
                <span className="text-xs font-bold text-amber-900">
                  {videoFile
                    ? videoFile.name
                    : lang === 'hi'
                      ? 'वीडियो फ़ाइल चुनें (MP4 / WebM)'
                      : 'Choose video file (MP4 / WebM)'}
                </span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                />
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-amber-600 py-3 text-sm font-bold text-white shadow hover:bg-amber-700 disabled:opacity-60"
            >
              {submitting
                ? lang === 'hi'
                  ? 'अपलोड हो रहा है...'
                  : 'Submitting...'
                : lang === 'hi'
                  ? 'अप्रूवल के लिए भेजें'
                  : 'Submit for Approval'}
            </button>
          </form>
        </div>
      </dialog>
    </div>
  );
}
