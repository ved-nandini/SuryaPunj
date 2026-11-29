import { ChevronRight, Lock, MapPin, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { KARMA_SEGMENT, OTHER_SEGMENTS, PRIMARY_SANSTHA } from '../data/organizations';

export function HomePage() {
  const { lang, t } = useLanguage();
  const { openLoginModal } = useAuth();
  const navigate = useNavigate();

  const handleOpenKarma = () => {
    openLoginModal(() => {
      navigate(KARMA_SEGMENT.route || '/karma/feed');
    });
  };

  return (
    <div className="min-h-dvh bg-sanstha-pattern pb-10 pt-safe">
      <main className="mx-auto max-w-4xl space-y-6 px-3.5 pt-5 sm:px-5">
        {/* Primary Sanstha Hero Card */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-200 bg-white p-5 shadow-md sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-100/70 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-orange-100/60 blur-2xl" />

          <div className="relative flex flex-col items-center text-center">
            <div className="mb-3 rounded-full border-4 border-amber-100 bg-white p-1.5 shadow-lg">
              <img
                src={PRIMARY_SANSTHA.logo}
                alt={PRIMARY_SANSTHA.nameEn}
                className="h-24 w-24 rounded-full object-contain sm:h-28 sm:w-28"
              />
            </div>

            <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-bold text-amber-900">
              <Sparkles className="h-3 w-3 text-amber-600" />
              {t.homeSubtitle}
            </span>

            <h1 className="text-lg font-extrabold leading-snug text-red-900 sm:text-2xl">
              {lang === 'hi' ? PRIMARY_SANSTHA.nameHi : PRIMARY_SANSTHA.nameEn}
            </h1>
            <p className="mt-1 text-xs font-medium text-amber-800 sm:text-sm">
              {lang === 'hi' ? PRIMARY_SANSTHA.mottoHi : PRIMARY_SANSTHA.mottoEn}
            </p>

            {/* 4 Core Values Strip */}
            <div className="mt-4 grid w-full max-w-md grid-cols-4 gap-2 border-t border-amber-100 pt-4">
              {PRIMARY_SANSTHA.values.map((v) => (
                <div key={v.id} className="flex flex-col items-center gap-1">
                  <img
                    src={v.icon}
                    alt={lang === 'hi' ? v.labelHi : v.labelEn}
                    className="h-11 w-11 object-contain sm:h-12 sm:w-12"
                  />
                  {lang === 'en' && (
                    <span className="text-[11px] font-bold text-slate-700">{v.labelEn}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Top Featured Wide Card: KARMA (Only Clickable Item in Phase 1) */}
        <section aria-label="Featured Initiative">
          <button
            type="button"
            onClick={handleOpenKarma}
            className="group relative w-full overflow-hidden rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-amber-600 via-orange-600 to-red-800 p-4 text-left text-white shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl active:scale-[0.99] sm:p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-200 bg-white p-1.5 shadow-md sm:h-24 sm:w-24">
                  <img
                    src={KARMA_SEGMENT.logo || ''}
                    alt={KARMA_SEGMENT.nameEn}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[11px] font-extrabold text-red-950">
                    <Sparkles className="h-3 w-3" />
                    {t.featuredBadge}
                  </span>
                  <h2 className="text-lg font-extrabold leading-tight sm:text-xl">
                    {lang === 'hi' ? KARMA_SEGMENT.nameHi : KARMA_SEGMENT.nameEn}
                  </h2>
                  <p className="text-xs font-medium text-amber-100 sm:text-sm">
                    {lang === 'hi' ? KARMA_SEGMENT.taglineHi : KARMA_SEGMENT.taglineEn}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-amber-200">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{lang === 'hi' ? KARMA_SEGMENT.locationHi : KARMA_SEGMENT.locationEn}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/15 px-4 py-2.5 backdrop-blur-sm transition group-hover:bg-white/25 sm:shrink-0">
                <span className="text-sm font-bold">{t.enterKarma}</span>
                <ChevronRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
              </div>
            </div>
          </button>
        </section>

        {/* Remaining Sister Organizations Grid (Non-clickable Previews in Phase 1) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-1 px-1">
            <h2 className="text-sm font-extrabold text-slate-800 sm:text-base">{t.sisterOrgsHeading}</h2>
            <span className="text-[11px] font-medium text-slate-500">{t.sisterOrgsHint}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {OTHER_SEGMENTS.map((org) => (
              <div
                key={org.id}
                aria-disabled="true"
                className="relative flex flex-col items-center rounded-2xl border border-amber-200/80 bg-white/90 p-3.5 text-center shadow-sm"
              >
                <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">
                  <Lock className="h-2.5 w-2.5" />
                  {t.comingSoon}
                </span>

                {/* Uniform Logo Box */}
                <div className="mt-3 mb-2.5 flex h-20 w-20 items-center justify-center rounded-2xl border border-amber-100 bg-amber-50/40 p-2">
                  {org.logo ? (
                    <img
                      src={org.logo}
                      alt={lang === 'hi' ? org.nameHi : org.nameEn}
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed border-amber-300 bg-white text-amber-800">
                      <span className="text-xs font-extrabold tracking-widest">{t.logoPlaceholder}</span>
                      <span className="mt-0.5 text-[9px] font-semibold text-amber-600">
                        {org.nameEn
                          .split(' ')
                          .slice(0, 2)
                          .map((w) => w[0])
                          .join('')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Organization Name below the Logo Box */}
                <h3 className="text-xs font-bold leading-snug text-slate-800 sm:text-sm">
                  {lang === 'hi' ? org.nameHi : org.nameEn}
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                  {lang === 'hi' ? org.locationHi : org.locationEn}
                </p>
                <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                  {lang === 'hi' ? org.categoryHi : org.categoryEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Positive Institutional Quote Footer */}
        <footer className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-orange-50 px-5 py-4 text-center shadow-xs">
          <p className="text-xs font-bold leading-relaxed text-red-900 sm:text-sm">
            {lang === 'hi' ? PRIMARY_SANSTHA.positiveQuoteHi : PRIMARY_SANSTHA.positiveQuoteEn}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-amber-800">
            {lang === 'hi' ? PRIMARY_SANSTHA.nameHi : PRIMARY_SANSTHA.nameEn}
          </p>
        </footer>
      </main>
    </div>
  );
}
