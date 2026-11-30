import { Calendar, Clock, MapPin, Phone, Pin, PlusCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getKarmaConfig, listKarmaFeed } from '../../lib/storeService';
import type { AppKarmaConfig, KarmaFeedPost } from '../../types/models';

export function KarmaFeedPage() {
  const { lang, t } = useLanguage();
  const { isKarmaAdmin } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<KarmaFeedPost[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs] = useState(() => Date.now());

  useEffect(() => {
    Promise.all([listKarmaFeed(), getKarmaConfig()])
      .then(([feedData, cfg]) => {
        setPosts(feedData);
        setConfig(cfg);
      })
      .finally(() => setLoading(false));
  }, []);

  const daysLeft = config
    ? Math.max(0, Math.ceil((new Date(config.eventDateIso).getTime() - nowMs) / (1000 * 60 * 60 * 24)))
    : 14;

  const mapUrl =
    'https://www.google.com/maps/search/?api=1&query=Swastik+Mangal+Parisar+Shahpur+Burhanpur+MP';

  return (
    <div className="space-y-4">
      {/* Pinned Event Hero Card */}
      <section className="overflow-hidden rounded-3xl border border-amber-300 bg-gradient-to-br from-red-900 via-red-800 to-amber-700 p-4 text-white shadow-lg sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-red-950">
              <Calendar className="h-3 w-3" />
              {t.feed.eventDate}
            </span>
            <h2 className="mt-2 text-lg font-extrabold leading-snug sm:text-xl">
              {t.feed.eventBannerTitle}
            </h2>
          </div>

          <div className="shrink-0 rounded-2xl border border-amber-300/40 bg-white/15 px-3 py-2 text-center backdrop-blur-sm">
            <div className="text-xl font-black leading-none text-amber-200">{daysLeft}</div>
            <div className="mt-0.5 text-[10px] font-semibold text-amber-100">{t.feed.daysLeft}</div>
          </div>
        </div>

        <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-amber-100">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>{config ? (lang === 'hi' ? config.venueHi : config.venueEn) : t.feed.eventVenue}</span>
        </p>

        <div className="mt-3.5 flex flex-wrap gap-2">
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-red-900 shadow-sm transition hover:bg-amber-50"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>{t.feed.mapBtn}</span>
          </a>
          <a
            href={`tel:+91${config?.helplineNumbers?.[0] || '9827391061'}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>
              {t.feed.callBtn}: {config?.helplineNumbers?.[0] || '9827391061'}
            </span>
          </a>
        </div>
      </section>

      {/* Feed Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <h3 className="text-sm font-extrabold text-slate-800 sm:text-base">{t.feed.feedHeading}</h3>
        {isKarmaAdmin && (
          <button
            type="button"
            onClick={() => navigate('/admin?tab=posts')}
            className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{t.feed.addPostBtn}</span>
          </button>
        )}
      </div>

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

                <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>{post.authorName}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
