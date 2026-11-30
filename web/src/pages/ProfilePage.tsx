import {
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Lock,
  LogOut,
  MapPin,
  Phone,
  Sparkles,
  Unlock,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { InlineAdminPanel } from '../components/InlineAdminPanel';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { KARMA_SEGMENT, OTHER_SEGMENTS } from '../data/organizations';
import { listUserSubmissions } from '../lib/storeService';
import type { KarmaSubmission, UserRole } from '../types/models';

const VIEW_MODES: { role: UserRole; labelHi: string; labelEn: string }[] = [
  { role: 'master_admin', labelHi: 'Master Admin', labelEn: 'Master Admin' },
  { role: 'admin', labelHi: 'Admin', labelEn: 'Admin' },
  { role: 'staff', labelHi: 'Staff', labelEn: 'Staff' },
  { role: 'user', labelHi: 'User', labelEn: 'User' },
];

export function ProfilePage() {
  const { lang, t } = useLanguage();
  const {
    user,
    realIsMasterAdmin,
    effectiveRole,
    setViewAsRole,
    isKarmaAdmin,
    isMasterAdmin,
    isStaffOrAdmin,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<KarmaSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  const currentUid = user?.uid;
  useEffect(() => {
    if (!currentUid) return;
    let active = true;
    listUserSubmissions(currentUid)
      .then((rows) => {
        if (active) setSubmissions(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUid]);

  if (!user) return null;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const allSegments = [KARMA_SEGMENT, ...OTHER_SEGMENTS];
  const interestedObj = allSegments.find((s) => s.id === user.interestedSegment);
  const interestedLabel =
    user.interestedSegment === 'sanstha'
      ? lang === 'hi'
        ? 'जयतु सूर्य पुंज मुख्य संस्था'
        : 'Jayatu Surya Punj Main Sanstha'
      : interestedObj
        ? lang === 'hi'
          ? interestedObj.nameHi
          : interestedObj.nameEn
        : user.interestedSegment;

  const assignedSegmentsToShow =
    effectiveRole === 'master_admin' || user.assignedSegments.includes('all')
      ? ['karma', 'sea', 'mothers-lap', 'vasudev-gaushala', 'riddhima-farms', 'sfs']
      : user.assignedSegments.length > 0
        ? user.assignedSegments
        : ['karma'];

  return (
    <div className="space-y-4">
      {/* Master Admin Only: View-As Role Switcher */}
      {realIsMasterAdmin && (
        <section className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-orange-50 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-red-800" />
            <h2 className="text-xs font-extrabold text-red-950 sm:text-sm">
              {lang === 'hi'
                ? 'मास्टर एडमिन व्यू स्विचर (प्रोफ़ाइल प्रीव्यू)'
                : 'Master Admin View Switcher (Profile Preview)'}
            </h2>
          </div>
          <p className="mt-1 text-[11px] text-slate-600">
            {lang === 'hi'
              ? 'Admin, Staff या User मोड में जाकर देखें कि अलग-अलग कैटेगरी की प्रोफ़ाइल कैसी दिखती है।'
              : 'Switch to Admin, Staff, or User mode to preview category-specific profile views.'}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {VIEW_MODES.map((mode) => {
              const active = effectiveRole === mode.role;
              return (
                <button
                  key={mode.role}
                  type="button"
                  onClick={() => setViewAsRole(mode.role)}
                  className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-red-800 text-white shadow-sm'
                      : 'border border-amber-200 bg-white text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  {lang === 'hi' ? mode.labelHi : mode.labelEn}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Unified Profile Header & User Details (shown across all categories) */}
      <section className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              className="h-16 w-16 rounded-full border-2 border-amber-300 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-red-800 text-2xl font-extrabold text-white">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">{user.displayName}</h2>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                {t.profile.roleLabel}: {t.profile.roles[effectiveRole]}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  user.karmaDirectoryPaid || isKarmaAdmin
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {user.karmaDirectoryPaid || isKarmaAdmin ? (
                  <Unlock className="h-2.5 w-2.5" />
                ) : (
                  <Lock className="h-2.5 w-2.5" />
                )}
                {user.karmaDirectoryPaid || isKarmaAdmin ? t.profile.accessUnlocked : t.profile.accessLocked}
              </span>
            </div>
          </div>
        </div>

        {/* Common Member Contact / Address Details when available */}
        {(user.phone || user.state || user.city || user.fullAddress || interestedLabel) && (
          <div className="mt-4 grid gap-2 rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5 text-xs text-slate-700 sm:grid-cols-2">
            {user.phone && (
              <div className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span className="font-semibold">{user.phone}</span>
              </div>
            )}
            {interestedLabel && (
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span className="truncate font-semibold">{interestedLabel}</span>
              </div>
            )}
            {(user.city || user.district || user.state || user.fullAddress) && (
              <div className="flex items-start gap-1.5 sm:col-span-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span>
                  {[user.fullAddress, user.city, user.district, user.state].filter(Boolean).join(', ')}
                </span>
              </div>
            )}
          </div>
        )}

        <p className="mt-3 rounded-xl bg-amber-50/70 px-3 py-2 text-[11px] font-medium text-amber-900">
          {t.profile.globalNote}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" />
            <span>{t.profile.signOut}</span>
          </button>
        </div>
      </section>

      {/* Staff / Admin Assigned Segments Card */}
      {isStaffOrAdmin && (
        <section className="rounded-3xl border border-sky-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-4 w-4 text-sky-800" />
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === 'hi' ? 'आवंटित प्रकल्प एवं कार्यक्षेत्र' : 'Assigned Prakalp & Workspaces'}
            </h3>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {assignedSegmentsToShow.map((segId) => {
              const seg = allSegments.find((s) => s.id === segId);
              const label = seg ? (lang === 'hi' ? seg.nameHi : seg.nameEn) : segId;
              const desig = user.segmentRoles?.[segId];
              return (
                <button
                  key={segId}
                  type="button"
                  onClick={() => navigate(segId === 'karma' ? '/karma/feed' : `/segment/${segId}`)}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-sky-100 bg-sky-50/50 px-3.5 py-2.5 text-left transition hover:border-sky-300 hover:bg-sky-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-slate-900">{label}</p>
                    <p className="text-[10px] font-semibold text-sky-800">
                      {desig || t.profile.roles[effectiveRole]}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-sky-700" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Inline Master Admin & Admin Approvals / Settings directly inside Profile Tab */}
      {(isKarmaAdmin || isMasterAdmin) && <InlineAdminPanel />}

      {/* My Submissions (available across categories) */}
      <section className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{t.profile.mySubmissions}</h3>

        {loading ? (
          <div className="mt-3 h-24 animate-pulse rounded-2xl bg-amber-50" />
        ) : submissions.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">{t.profile.noSubmissions}</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {submissions.map((sub) => {
              const title =
                sub.matrimonial?.candidateName ||
                sub.studentAward?.studentName ||
                sub.samajGaurav?.nomineeName ||
                sub.enquiry?.fullName ||
                sub.refCode;
              return (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-amber-100 bg-amber-50/30 p-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-amber-700">
                      {sub.refCode} • {t.forms.categories[sub.formType]}
                    </span>
                    <h4 className="truncate text-xs font-extrabold text-slate-800 sm:text-sm">{title}</h4>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      sub.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-900'
                        : sub.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-900'
                    }`}
                  >
                    {sub.status === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                    {sub.status === 'pending' && <Clock className="h-3 w-3" />}
                    {sub.status === 'rejected' && <XCircle className="h-3 w-3" />}
                    {t.profile.status[sub.status]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
