import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  ExternalLink,
  Lock,
  MapPin,
  Phone,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppResponsiveShell } from '../components/AppResponsiveShell';
import { getStaffAdminLandingRoute, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  KARMA_SEGMENT,
  OTHER_SEGMENTS,
  PRIMARY_SANSTHA,
  SANSTHA_ABOUT_DATA,
} from '../data/organizations';

export function HomePage() {
  const { lang, t } = useLanguage();
  const { user, openLoginModal, isStaffOrAdmin } = useAuth();
  const navigate = useNavigate();
  const [showPrakalp, setShowPrakalp] = useState(false);

  const handleOpenKarma = () => {
    openLoginModal(() => {
      navigate(KARMA_SEGMENT.route || '/karma/feed');
    });
  };

  const handleOpenSegment = (segmentId: string) => {
    openLoginModal(() => {
      navigate(segmentId === 'karma' ? '/karma/feed' : `/segment/${segmentId}`);
    });
  };

  const openPrakalpView = () => {
    setShowPrakalp(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToSansthaView = () => {
    setShowPrakalp(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppResponsiveShell
      title={lang === 'hi' ? 'जयतु सूर्य पुंज संस्था' : 'Jayatu Surya Punj Sanstha'}
    >
      <main className="mx-auto max-w-4xl space-y-5 px-3.5 pt-4 sm:px-5">
        {showPrakalp && (
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={backToSansthaView}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-950 shadow-xs transition hover:bg-amber-50"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-700" />
              <span>{lang === 'hi' ? 'संस्था परिचय' : 'Sanstha Info'}</span>
            </button>
          </div>
        )}

        {!showPrakalp ? (
          /* VIEW 1 (DEFAULT): SANSTHA INFORMATION ONLY */
          <div className="space-y-5">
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

            {/* Sanstha Overview & Leadership / Contact Information */}
            <section className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-base font-extrabold text-red-900 sm:text-lg">
                {lang === 'hi' ? 'संस्था का परिचय एवं उद्देश्य' : 'About the Institution & Mission'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {lang === 'hi'
                  ? 'जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर (जिला बुरहानपुर, म.प्र.) शिक्षा, संस्कार, गौ-सेवा, कृषि, उद्यमशीलता और सामाजिक एकता के विभिन्न प्रकल्पों के माध्यम से समाज के सर्वांगीण उत्थान हेतु समर्पित बहुआयामी संस्था है।'
                  : 'Jayatu Surya Punj Jan Kalyan Bahu Aayami Sanstha, Shahpur (Dist. Burhanpur, M.P.) is dedicated to holistic community upliftment through education, cultural values, cow welfare, agriculture, enterprise, and social unity.'}
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                    {lang === 'hi' ? SANSTHA_ABOUT_DATA.designationHi : SANSTHA_ABOUT_DATA.designationEn}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-slate-900">
                    {lang === 'hi' ? SANSTHA_ABOUT_DATA.founderNameHi : SANSTHA_ABOUT_DATA.founderNameEn}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {SANSTHA_ABOUT_DATA.phones.map((phone) => (
                      <a
                        key={phone}
                        href={`tel:${phone.replace(/\s+/g, '')}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-amber-200 bg-white px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                      >
                        <Phone className="h-3 w-3 text-amber-700" />
                        <span>{phone}</span>
                      </a>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                    {lang === 'hi' ? 'संस्था कार्यालय पते' : 'Institutional Addresses'}
                  </p>
                  <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    {SANSTHA_ABOUT_DATA.addresses.map((addr) => (
                      <li key={addr} className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{addr}</span>
                      </li>
                    ))}
                  </ul>
                </div>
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

            {/* Bottom Button to Open All Prakalp */}
            <div className="pt-1">
              <button
                type="button"
                onClick={openPrakalpView}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-red-800 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:opacity-95 active:scale-[0.99] sm:text-base"
              >
                <span>{lang === 'hi' ? 'सभी प्रकल्प देखें' : 'View All Prakalp'}</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          /* VIEW 2: ALL PRAKALP / INITIATIVES */
          <div className="space-y-5">
            {isStaffOrAdmin && user && (
              <section className="rounded-2xl border border-sky-200 bg-white p-3.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sky-800">
                      <BadgeCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
                        {lang === 'hi'
                          ? `स्टाफ / एडमिन एक्सेस सक्रिय — ${user.displayName}`
                          : `Staff / Admin Access Active — ${user.displayName}`}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        {lang === 'hi'
                          ? 'सीधे अपने आवंटित प्रकल्प फीड में जाएँ'
                          : 'Open your assigned segment feed directly'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(getStaffAdminLandingRoute(user))}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-sky-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-900"
                    >
                      <span>{lang === 'hi' ? 'मेरा कार्यक्षेत्र खोलें' : 'Open My Workspace'}</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/karma/profile')}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-900 shadow-sm transition hover:bg-sky-100"
                    >
                      <span>{lang === 'hi' ? 'प्रोफ़ाइल व प्रकल्प स्विचर' : 'Profile & Switcher'}</span>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Featured Initiative: KARMA */}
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

            {/* All 11 Sister Organizations / Prakalp Grid */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-1 px-1">
                <h2 className="text-sm font-extrabold text-slate-800 sm:text-base">{t.sisterOrgsHeading}</h2>
                <span className="text-[11px] font-medium text-slate-500">{t.sisterOrgsHint}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {OTHER_SEGMENTS.map((org) => {
                  const isAssignedToStaff =
                    isStaffOrAdmin &&
                    (user?.assignedSegments.includes('all') || user?.assignedSegments.includes(org.id));
                  const canOpenSegment = org.clickable || isAssignedToStaff;

                  return (
                    <div
                      key={org.id}
                      onClick={canOpenSegment ? () => handleOpenSegment(org.id) : undefined}
                      role={canOpenSegment ? 'button' : undefined}
                      tabIndex={canOpenSegment ? 0 : undefined}
                      onKeyDown={
                        canOpenSegment
                          ? (e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleOpenSegment(org.id);
                              }
                            }
                          : undefined
                      }
                      className={`relative flex flex-col items-center rounded-2xl border border-amber-200/80 bg-white/95 p-3.5 text-center shadow-sm transition ${
                        canOpenSegment
                          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md'
                          : ''
                      }`}
                    >
                      {isAssignedToStaff ? (
                        <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                          {lang === 'hi' ? 'सक्रिय' : 'Open'}
                        </span>
                      ) : org.externalUrl ? (
                        <a
                          href={org.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-900 hover:bg-amber-200"
                        >
                          <ExternalLink className="h-2.5 w-2.5" />
                          <span>Web</span>
                        </a>
                      ) : (
                        <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">
                          <Lock className="h-2.5 w-2.5" />
                          {t.comingSoon}
                        </span>
                      )}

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
                  );
                })}
              </div>
            </section>

            {/* Bottom Back Button to Return to Sanstha Info */}
            <div className="pt-1">
              <button
                type="button"
                onClick={backToSansthaView}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-white px-5 py-3 text-sm font-bold text-amber-950 shadow-xs transition hover:bg-amber-50"
              >
                <ArrowLeft className="h-4 w-4 text-amber-700" />
                <span>{lang === 'hi' ? 'संस्था परिचय पर वापस जाएँ' : 'Back to Sanstha Info'}</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </AppResponsiveShell>
  );
}
