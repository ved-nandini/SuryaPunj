import { BadgeCheck, Building2, Calendar, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppResponsiveShell } from '../components/AppResponsiveShell';
import { MothersLapProfileView } from '../components/mothersLap/MothersLapProfileView';
import { SeaProfileView } from '../components/sea/SeaProfileView';
import { PROJECT_FOUNDATIONS, PROJECT_IDS } from '../config/projects';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { KARMA_SEGMENT, OTHER_SEGMENTS } from '../data/organizations';
import { listKarmaFeed, listSegmentNotices } from '../lib/storeService';
import type { KarmaFeedPost, SegmentNotice } from '../types/models';

export function SegmentWorkspacePage() {
  const { segmentId } = useParams<{ segmentId: string }>();
  const { user, openLoginModal, isStaffOrAdmin, isMasterAdmin } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const [karmaPosts, setKarmaPosts] = useState<KarmaFeedPost[]>([]);
  const [segmentNotices, setSegmentNotices] = useState<SegmentNotice[]>([]);
  const [loading, setLoading] = useState(Boolean(user));

  const segment = [KARMA_SEGMENT, ...OTHER_SEGMENTS].find((s) => s.id === segmentId);
  const projectFoundation = segmentId ? PROJECT_FOUNDATIONS[segmentId] : undefined;
  const isIsolatedSchoolProject =
    segmentId === PROJECT_IDS.SEA || segmentId === PROJECT_IDS.MOTHERS_LAP;

  useEffect(() => {
    if (!user || !segmentId) return;
    let active = true;
    const loader =
      segmentId === PROJECT_IDS.KARMA
        ? listKarmaFeed().then((data) => {
            if (active) setKarmaPosts(data);
          })
        : isIsolatedSchoolProject
          ? listSegmentNotices(segmentId).then((data) => {
              if (active) setSegmentNotices(data);
            })
          : Promise.resolve();

    loader
      .catch(() => {
        if (active) {
          setKarmaPosts([]);
          setSegmentNotices([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, segmentId, isIsolatedSchoolProject]);

  if (!segment) {
    return (
      <AppResponsiveShell showBack backTo="/" title={lang === 'hi' ? 'प्रकल्प' : 'Prakalp'}>
        <main className="mx-auto max-w-3xl p-5 text-center">
          <p className="text-sm font-bold text-slate-700">
            {lang === 'hi' ? 'प्रकल्प नहीं मिला।' : 'Segment not found.'}
          </p>
        </main>
      </AppResponsiveShell>
    );
  }

  return (
    <AppResponsiveShell
      showBack
      backTo="/"
      title={lang === 'hi' ? segment.nameHi : segment.nameEn}
    >
      <main className="mx-auto max-w-4xl space-y-5 px-3.5 pt-4 sm:px-5">
        <section className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {segment.logo && (
                <img
                  src={segment.logo}
                  alt={segment.nameEn}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-amber-100 bg-amber-50/40 object-contain p-1.5"
                />
              )}
              <div>
                <h2 className="text-base font-extrabold text-red-900 sm:text-lg">
                  {lang === 'hi' ? segment.nameHi : segment.nameEn}
                </h2>
                <p className="text-xs font-medium text-amber-800">
                  {lang === 'hi' ? segment.taglineHi : segment.taglineEn}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="h-3 w-3 text-amber-700" />
                  <span>{lang === 'hi' ? segment.locationHi : segment.locationEn}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {segment.externalUrl && (
                <a
                  href={segment.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'वेबसाइट खोलें' : 'Visit Website'}</span>
                </a>
              )}
              {segmentId === PROJECT_IDS.KARMA && (
                <button
                  type="button"
                  onClick={() => navigate('/karma/feed')}
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
                >
                  <span>{lang === 'hi' ? 'कर्म फीड देखें' : 'Open Karm Feed'}</span>
                </button>
              )}
              {isMasterAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-red-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-900"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'एडमिन पैनल' : 'Admin Panel'}</span>
                </button>
              )}
              {isStaffOrAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/karma/profile')}
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 shadow-sm hover:bg-amber-100"
                >
                  <span>{lang === 'hi' ? 'प्रोफ़ाइल / प्रकल्प स्विच' : 'Profile / Switch Segment'}</span>
                </button>
              )}
            </div>
          </div>

          {user && isStaffOrAdmin && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-900">
              <BadgeCheck className="h-4 w-4 shrink-0 text-sky-700" />
              <span>
                {lang === 'hi'
                  ? `आपकी भूमिका: ${user.segmentRoles?.[segment.id] || user.designation || user.role} (${user.displayName})`
                  : `Role: ${user.segmentRoles?.[segment.id] || user.designation || user.role} (${user.displayName})`}
              </span>
            </div>
          )}
        </section>

        {/* Dedicated 18-Section Academy Public Profile & Editor Mode for SEA */}
        {segmentId === PROJECT_IDS.SEA && (
          <SeaProfileView
            onScrollToWorkspace={() => {
              document
                .getElementById('sea-workspace-notices')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}

        {/* Dedicated Interactive Play-School Public Profile & Editor Mode for Mother's Lap */}
        {segmentId === PROJECT_IDS.MOTHERS_LAP && (
          <MothersLapProfileView
            onScrollToWorkspace={() => {
              document
                .getElementById('sea-workspace-notices')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}

        {/* Project Foundation Configuration Metadata (Staff/Admin isolated foundation) */}
        {projectFoundation && isIsolatedSchoolProject && isStaffOrAdmin && (
          <section className="rounded-3xl border border-sky-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-sky-800" />
              <h3 className="text-sm font-extrabold text-slate-900">
                {lang === 'hi'
                  ? 'प्रकल्प तकनीकी आधार एवं पृथक डेटा विन्यास'
                  : 'Project Technical Foundation & Isolated Configuration'}
              </h3>
            </div>
            <div className="mt-3 grid gap-2.5 text-xs text-slate-700 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-500">Project ID / Namespace</p>
                <p className="mt-0.5 font-extrabold text-slate-900">
                  {projectFoundation.projectId} ({projectFoundation.collectionNamespacePrefix}*)
                </p>
              </div>
              {projectFoundation.educationBoard && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Education Board</p>
                  <p className="mt-0.5 font-extrabold text-slate-900">
                    {projectFoundation.educationBoard}
                  </p>
                </div>
              )}
              {projectFoundation.feePaymentConfig && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Approved Payment Modes</p>
                  <p className="mt-0.5 font-extrabold text-slate-900">
                    Cash / UPI / Bank Transfer (Accountant-entered)
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        <div id="sea-workspace-notices" className="scroll-mt-24">
        {!user ? (
          <section className="rounded-3xl border border-amber-200 bg-white p-6 text-center shadow-sm">
            <p className="text-sm font-semibold text-slate-700">
              {lang === 'hi'
                ? 'प्रकल्प की लाइव सूचनाएँ व कार्यक्षेत्र देखने के लिए Google से लॉगिन करें।'
                : 'Sign in with Google to view workspace notices for this project.'}
            </p>
            <button
              type="button"
              onClick={() => openLoginModal()}
              className="mt-3 rounded-2xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-amber-700"
            >
              {lang === 'hi' ? 'Google से लॉगिन करें' : 'Sign in with Google'}
            </button>
          </section>
        ) : (
          <section className="space-y-3">
            <h3 className="px-1 text-sm font-extrabold text-slate-800">
              {isIsolatedSchoolProject
                ? lang === 'hi'
                  ? `${segment.nameHi} — सूचनाएँ (${projectFoundation?.collectionNamespacePrefix}Notices)`
                  : `${segment.nameEn} — Isolated Project Notices`
                : lang === 'hi'
                  ? 'प्रकल्प सूचना एवं अपडेट्स'
                  : 'Project Notices & Updates'}
            </h3>
            {loading ? (
              <div className="rounded-2xl border border-amber-100 bg-white p-6 text-center text-xs text-slate-500">
                {lang === 'hi' ? 'लोड हो रहा है...' : 'Loading...'}
              </div>
            ) : isIsolatedSchoolProject ? (
              segmentNotices.length === 0 ? (
                <div className="rounded-2xl border border-amber-100 bg-white p-6 text-center text-xs text-slate-500">
                  {lang === 'hi'
                    ? 'इस प्रकल्प में अभी कोई पृथक सूचना दर्ज नहीं है।'
                    : 'No project-specific notices published yet.'}
                </div>
              ) : (
                segmentNotices.map((notice) => (
                  <article
                    key={notice.id}
                    className="overflow-hidden rounded-3xl border border-sky-200/80 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <h4 className="text-base font-extrabold text-slate-900">
                      {lang === 'hi' ? notice.titleHi : notice.titleEn}
                    </h4>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {lang === 'hi' ? notice.bodyHi : notice.bodyEn}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
                      <span>{notice.authorName}</span>
                      {notice.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {notice.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(notice.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </article>
                ))
              )
            ) : karmaPosts.length === 0 ? (
              <div className="rounded-2xl border border-amber-100 bg-white p-6 text-center text-xs text-slate-500">
                {lang === 'hi' ? 'अभी कोई अपडेट उपलब्ध नहीं है।' : 'No feed updates yet.'}
              </div>
            ) : (
              karmaPosts.map((post) => (
                <article
                  key={post.id}
                  className="overflow-hidden rounded-3xl border border-amber-200/80 bg-white p-4 shadow-sm sm:p-5"
                >
                  {post.imageUrl && (
                    <img
                      src={post.imageUrl}
                      alt={lang === 'hi' ? post.titleHi : post.titleEn}
                      className="mb-3 max-h-72 w-full rounded-2xl object-cover"
                    />
                  )}
                  <h4 className="text-base font-extrabold text-slate-900">
                    {lang === 'hi' ? post.titleHi : post.titleEn}
                  </h4>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {lang === 'hi' ? post.bodyHi : post.bodyEn}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
                    <span>{post.authorName}</span>
                    {post.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {post.location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </article>
              ))
            )}
          </section>
        )}
        </div>
      </main>
    </AppResponsiveShell>
  );
}
