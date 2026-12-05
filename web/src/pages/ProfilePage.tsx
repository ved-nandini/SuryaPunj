import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  Edit3,
  ExternalLink,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { InlineAdminPanel } from '../components/InlineAdminPanel';
import { getStaffAdminLandingRoute, useAuth } from '../context/AuthContext';
import { useEditorMode } from '../context/EditorModeContext';
import { useLanguage } from '../context/LanguageContext';
import { KARMA_SEGMENT, OTHER_SEGMENTS } from '../data/organizations';
import { isStagingReadOnly } from '../lib/firebase';
import { listUserSubmissions } from '../lib/storeService';
import type { KarmaSubmission, OrganizationSegment, UserRole } from '../types/models';

const ROLE_SWITCH_OPTIONS: { value: UserRole; labelHi: string; labelEn: string }[] = [
  { value: 'master_admin', labelHi: 'मास्टर एडमिन', labelEn: 'Master Admin' },
  { value: 'admin', labelHi: 'एडमिन', labelEn: 'Admin' },
  { value: 'staff', labelHi: 'स्टाफ', labelEn: 'Staff' },
  { value: 'user', labelHi: 'यूज़र (सदस्य)', labelEn: 'User (Member)' },
];

const STAFF_PERMISSION_LABELS: Record<string, { hi: string; en: string }> = {
  attendance: { hi: 'उपस्थिति (Attendance)', en: 'Attendance' },
  academics_classes: { hi: 'अकादमिक व कक्षाएँ', en: 'Academics & Classes' },
  admissions_forms: { hi: 'प्रवेश व फ़ॉर्म', en: 'Admissions & Forms' },
  notices_feed: { hi: 'सूचना व फ़ीड', en: 'Notices & Feed' },
  reports_records: { hi: 'रिपोर्ट व अभिलेख', en: 'Reports & Records' },
};

const ALL_SEGMENTS: OrganizationSegment[] = [KARMA_SEGMENT, ...OTHER_SEGMENTS];

function getSegmentDisplayName(segmentId: string, lang: 'hi' | 'en'): string {
  const seg = ALL_SEGMENTS.find((item) => item.id === segmentId);
  if (seg) return lang === 'hi' ? seg.nameHi : seg.nameEn;
  return segmentId.toUpperCase();
}

function getSegmentRoute(segmentId: string): string {
  if (segmentId === 'karma') return '/karma/feed';
  return `/segment/${segmentId}`;
}

export function ProfilePage() {
  const { lang, t } = useLanguage();
  const {
    canUseEditorMode,
    editorMode,
    setEditorMode,
    hasDirtyChanges,
    publishedBundle,
  } = useEditorMode();
  const {
    user,
    realIsMasterAdmin,
    effectiveRole,
    setViewAsRole,
    isKarmaAdmin,
    isStaffOrAdmin,
    signOut,
  } = useAuth();
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState<KarmaSubmission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    listUserSubmissions(user.uid)
      .then((list) => {
        if (active) setSubmissions(list);
      })
      .finally(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const isUserView = effectiveRole === 'user';
  const isStaffView = effectiveRole === 'staff';
  const isAdminView = effectiveRole === 'admin';
  const isMasterView = effectiveRole === 'master_admin';

  const switchableSegments: OrganizationSegment[] = isMasterView
    ? ALL_SEGMENTS
    : ALL_SEGMENTS.filter((seg) => user.assignedSegments.includes(seg.id));

  const primaryWorkspaceRoute = getStaffAdminLandingRoute(user);

  const roleHeaderConfig = (() => {
    if (isMasterView) {
      return {
        badgeClass: 'bg-red-800 text-white',
        cardBorderClass: 'border-red-200 bg-gradient-to-br from-red-50/80 via-white to-amber-50/70',
        titleHi: 'मास्टर एडमिन प्रोफ़ाइल',
        titleEn: 'Master Admin Profile',
        descHi:
          'संस्था के सभी प्रकल्प, कार्यक्षेत्र, भूमिका आवंटन एवं पूर्ण प्रबंधन नियंत्रण आपके पास है।',
        descEn:
          'Full governance control across all Sanstha initiatives, workspaces, and role assignments.',
        Icon: Crown,
      };
    }
    if (isAdminView) {
      return {
        badgeClass: 'bg-indigo-800 text-white',
        cardBorderClass: 'border-indigo-200 bg-gradient-to-br from-indigo-50/75 via-white to-slate-50',
        titleHi: 'प्रकल्प एडमिन प्रोफ़ाइल',
        titleEn: 'Segment Admin Profile',
        descHi:
          'आप केवल अपने आवंटित प्रकल्प कार्यक्षेत्रों के बीच प्रोफ़ाइल या होम स्क्रीन से स्विच कर सकते हैं।',
        descEn:
          'You can switch between your assigned initiative workspaces from Profile or the Home screen.',
        Icon: ShieldCheck,
      };
    }
    if (isStaffView) {
      return {
        badgeClass: 'bg-sky-800 text-white',
        cardBorderClass: 'border-sky-200 bg-gradient-to-br from-sky-50/75 via-white to-slate-50',
        titleHi: 'स्टाफ सदस्य प्रोफ़ाइल',
        titleEn: 'Staff Member Profile',
        descHi:
          'आप अपनी आवंटित संस्था/प्रकल्प भूमिका व अनुमतियों के अनुसार कार्यक्षेत्र खोल सकते हैं।',
        descEn:
          'Access your assigned workspaces and operational modules according to your staff permissions.',
        Icon: Briefcase,
      };
    }
    return {
      badgeClass: 'bg-amber-700 text-white',
      cardBorderClass: 'border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50',
      titleHi: 'सदस्य प्रोफ़ाइल (User)',
      titleEn: 'Member Profile (User)',
      descHi:
        'सामान्य सदस्य प्रोफ़ाइल — अपने पंजीयन विवरण, डायरेक्टरी स्थिति और खाता जानकारी देखें।',
      descEn:
        'Standard member profile — review your registration submissions, directory access, and account details.',
      Icon: UserIcon,
    };
  })();

  const RoleIcon = roleHeaderConfig.Icon;

  const submissionTypeLabel = (type: KarmaSubmission['formType']) => {
    return t.forms.categories[type];
  };

  return (
    <div className="space-y-5">
      {/* Master Admin QA / Role Preview Switcher */}
      {realIsMasterAdmin && (
        <section
          data-testid="master-role-switcher"
          className="rounded-3xl border border-red-200 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-red-800">
                {lang === 'hi'
                  ? 'मास्टर एडमिन — प्रोफ़ाइल दृश्य स्विचर'
                  : 'Master Admin — Profile View Switcher'}
              </p>
              <p className="text-[11px] text-slate-600">
                {lang === 'hi'
                  ? 'प्रत्येक भूमिका (Master Admin, Admin, Staff, User) का लेआउट और नेविगेशन सीमा जाँचें।'
                  : 'Inspect the layout and navigation boundary for each role tier.'}
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ROLE_SWITCH_OPTIONS.map((opt) => {
              const active = effectiveRole === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setViewAsRole(opt.value)}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'border-red-800 bg-red-800 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'hi' ? opt.labelHi : opt.labelEn}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Structured Role Identity Header */}
      <section
        data-testid="profile-role-card"
        data-effective-role={effectiveRole}
        className={`rounded-3xl border p-5 shadow-md ${roleHeaderConfig.cardBorderClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-amber-200">
              <RoleIcon className="h-7 w-7 text-amber-800" />
            </div>
            <div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${roleHeaderConfig.badgeClass}`}
              >
                {lang === 'hi' ? roleHeaderConfig.titleHi : roleHeaderConfig.titleEn}
              </span>
              <h1 className="mt-1.5 text-lg font-extrabold text-slate-900 sm:text-xl">
                {user.displayName}
              </h1>
              {user.designation && !isUserView && (
                <p className="text-xs font-bold text-slate-700">{user.designation}</p>
              )}
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {lang === 'hi' ? roleHeaderConfig.descHi : roleHeaderConfig.descEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-extrabold text-red-700 shadow-sm transition hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.profile.signOut}</span>
          </button>
        </div>

        {/* Account Contact Metadata */}
        <div className="mt-4 grid gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 sm:grid-cols-3">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Mail className="h-4 w-4 shrink-0 text-amber-700" />
            <span className="truncate font-semibold">{user.email}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Phone className="h-4 w-4 shrink-0 text-amber-700" />
            <span className="font-semibold">
              {user.phone || (lang === 'hi' ? 'मोबाइल दर्ज नहीं' : 'Not provided')}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {user.karmaDirectoryPaid || isStaffOrAdmin ? (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {lang === 'hi' ? 'कर्म डायरेक्टरी: अनलॉक' : 'Karm Directory: Unlocked'}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  {lang === 'hi' ? 'कर्म डायरेक्टरी: लॉक' : 'Karm Directory: Locked'}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Role & Segment Assignments Summary for Admin / Staff */}
        {(isAdminView || isStaffView) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(user.segmentRoles || {}).map(([segId, segRole]) => (
              <span
                key={segId}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-3 py-1 text-[11px] font-bold text-indigo-900"
              >
                <Award className="h-3 w-3 text-indigo-700" />
                <span>
                  {getSegmentDisplayName(segId, lang)}: {segRole}
                </span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Master Admin ONLY: Website Editor Mode Control */}
      {canUseEditorMode && (
        <section
          data-testid="master-editor-mode-card"
          className={`rounded-3xl border-2 p-5 shadow-sm transition ${
            editorMode
              ? 'border-amber-500 bg-gradient-to-br from-amber-50 via-white to-orange-50'
              : 'border-amber-200 bg-white'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-900 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-100">
                  <Edit3 className="h-3 w-3" />
                  <span>Master Admin CMS</span>
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    editorMode
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {editorMode
                    ? lang === 'hi'
                      ? 'एडिटर मोड: चालू (ON)'
                      : 'Editor Mode: ON'
                    : lang === 'hi'
                      ? 'एडिटर मोड: बंद (OFF)'
                      : 'Editor Mode: OFF'}
                </span>
                {hasDirtyChanges && (
                  <span className="inline-flex items-center rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                    {lang === 'hi' ? 'अप्रकाशित ड्राफ्ट उपलब्ध' : 'Unpublished Draft'}
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-sm font-extrabold text-slate-900 sm:text-base">
                {lang === 'hi'
                  ? 'मुख्य संस्था वेबसाइट एडिटर मोड (Website Editor Mode)'
                  : 'Main Organization Website Editor Mode'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {lang === 'hi'
                  ? `संस्था परिचय पृष्ठ (संस्करण v${publishedBundle.meta.version}) के अनुभाग संपादित करने, वास्तविक कार्यक्रम फोटो अपलोड/व्यवस्थित करने और ड्राफ्ट पूर्वावलोकन के लिए एडिटर मोड चालू करें।`
                  : `Turn ON Editor Mode to edit institutional About sections (v${publishedBundle.meta.version}), upload/reorder verified event photos, and preview drafts before publishing.`}
              </p>
              {isStagingReadOnly && (
                <p className="mt-1.5 text-[11px] font-semibold text-amber-800">
                  {lang === 'hi'
                    ? 'स्टेजिंग सैंडबॉक्स: स्थानीय ड्राफ्ट व प्रीव्यू सक्रिय हैं; लाइव Firebase प्रकाशन सुरक्षित रूप से लॉक है।'
                    : 'Staging sandbox: local draft & preview work safely; remote Firebase publish is locked.'}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="master-editor-mode-toggle"
                aria-pressed={editorMode}
                onClick={() => setEditorMode(!editorMode)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold shadow-sm transition ${
                  editorMode
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                }`}
              >
                <Edit3 className="h-4 w-4" />
                <span>
                  {editorMode
                    ? lang === 'hi'
                      ? 'एडिटर मोड बंद करें (OFF)'
                      : 'Turn OFF Editor Mode'
                    : lang === 'hi'
                      ? 'एडिटर मोड चालू करें (ON)'
                      : 'Turn ON Editor Mode'}
                </span>
              </button>

              <button
                type="button"
                data-testid="open-sanstha-about-editor-btn"
                onClick={() => navigate('/about')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-900 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-red-950"
              >
                <span>
                  {editorMode
                    ? lang === 'hi'
                      ? 'संपादनीय संस्था पृष्ठ खोलें'
                      : 'Open Editable About Page'
                    : lang === 'hi'
                      ? 'संस्था परिचय पृष्ठ देखें'
                      : 'View Sanstha About Page'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Tier 1/2/3: Segment & Prakalp Switcher (STRICTLY for Master Admin, Admin, Staff) */}
      {isStaffOrAdmin ? (
        <section
          data-testid="profile-segment-switcher"
          className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5 text-amber-700" />
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  {isMasterView
                    ? lang === 'hi'
                      ? 'मास्टर एडमिन — सभी प्रकल्प कार्यक्षेत्र स्विचर'
                      : 'Master Admin — All Prakalp Workspace Switcher'
                    : lang === 'hi'
                      ? 'आवंटित प्रकल्प स्विचर'
                      : 'Assigned Segment Switcher'}
                </h2>
                <p className="text-xs text-slate-600">
                  {isMasterView
                    ? lang === 'hi'
                      ? 'संस्था के किसी भी प्रकल्प कार्यक्षेत्र या एडमिन पैनल पर सीधे जाएँ।'
                      : 'Jump directly into any initiative workspace or the Admin panel.'
                    : lang === 'hi'
                      ? 'आपके खाते से जुड़े प्रकल्प कार्यक्षेत्र — एक क्लिक में स्विच करें।'
                      : 'Switch directly between the initiatives assigned to your account.'}
                </p>
              </div>
            </div>
            {isMasterView && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-800 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-red-900"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{lang === 'hi' ? 'पूर्ण एडमिन पैनल' : 'Full Admin Panel'}</span>
              </button>
            )}
          </div>

          {switchableSegments.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              {lang === 'hi'
                ? 'आपके खाते में अभी कोई प्रकल्प आवंटित नहीं है। कृपया मास्टर एडमिन से संपर्क करें।'
                : 'No initiative workspace is currently assigned to your account. Please contact Master Admin.'}
            </div>
          ) : (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {switchableSegments.map((seg) => {
                const target = getSegmentRoute(seg.id);
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => navigate(target)}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/40 px-3.5 py-3 text-left transition hover:border-amber-400 hover:bg-amber-50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {seg.logo && (
                        <img
                          src={seg.logo}
                          alt={lang === 'hi' ? seg.nameHi : seg.nameEn}
                          className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain p-1 ring-1 ring-amber-200"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-slate-900">
                          {lang === 'hi' ? seg.nameHi : seg.nameEn}
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-600">
                          {lang === 'hi' ? seg.categoryHi : seg.categoryEn}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-amber-800" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Strict User Boundary: Regular users navigate via Home Screen one-time selection only */
        <section
          data-testid="user-home-navigation-note"
          className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {lang === 'hi' ? 'प्रकल्प एवं सेवा नेविगेशन' : 'Initiative Navigation'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {lang === 'hi'
                  ? 'सदस्य (User) खाते से किसी नए प्रकल्प में जाने के लिए कृपया मुख्य होम स्क्रीन पर एक-बारगी विकल्प चुनें।'
                  : 'For member accounts, initiative selection is done from the main Home screen rather than inside Profile.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-800"
            >
              <Home className="h-4 w-4" />
              <span>{lang === 'hi' ? 'मुख्य होम स्क्रीन पर जाएँ' : 'Go to Home Screen'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Tier 2 (Staff): Explicit Staff Permissions & Operations Card */}
      {isStaffView && (
        <section
          data-testid="staff-operations-card"
          className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-sky-700" />
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  {lang === 'hi'
                    ? 'स्टाफ कार्य एवं अनुमतियाँ'
                    : 'Staff Operations & Permissions'}
                </h2>
                <p className="text-xs text-slate-600">
                  {isStagingReadOnly
                    ? lang === 'hi'
                      ? 'स्टेजिंग टेस्ट मोड सक्रिय है — कार्यक्षेत्र केवल अवलोकन (Read-Only) हेतु उपलब्ध है।'
                      : 'Staging test mode active — workspace modules are read-only.'
                    : lang === 'hi'
                      ? 'आवंटित स्टाफ मॉड्यूल के अंतर्गत कार्य करने हेतु कार्यक्षेत्र खोलें।'
                      : 'Open your primary workspace to operate assigned staff modules.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(primaryWorkspaceRoute)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-sky-800 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-900"
            >
              <span>{lang === 'hi' ? 'मेरा कार्यक्षेत्र खोलें' : 'Open My Workspace'}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(user.staffPermissions && user.staffPermissions.length > 0
              ? user.staffPermissions
              : ['notices_feed']
            ).map((perm) => {
              const label = STAFF_PERMISSION_LABELS[perm];
              return (
                <span
                  key={perm}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-900 ring-1 ring-sky-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-sky-700" />
                  <span>{label ? (lang === 'hi' ? label.hi : label.en) : perm}</span>
                </span>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 1 & Tier 2 (Admin / Master Admin): Scoped Admin Controls */}
      {isAdminView && !isKarmaAdmin && (
        <section
          data-testid="admin-workspace-card"
          className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {lang === 'hi'
                  ? 'प्रकल्प एडमिन नियंत्रण'
                  : 'Segment Admin Workspace Management'}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {isStagingReadOnly
                  ? lang === 'hi'
                    ? 'स्टेजिंग टेस्ट सैंडबॉक्स: प्रकल्प प्रबंधन विवरण केवल पढ़ने हेतु (Read-Only) सुरक्षित हैं।'
                    : 'Staging test sandbox: segment management controls are safely read-only.'
                  : lang === 'hi'
                    ? 'अपने आवंटित विद्यालय / संस्था प्रकल्प की सूचनाएँ एवं स्टाफ व्यवस्था प्रबंधित करें।'
                    : 'Manage notices and staff workflows inside your assigned institution workspace.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(primaryWorkspaceRoute)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-800 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-900"
            >
              <span>{lang === 'hi' ? 'एडमिन कार्यक्षेत्र खोलें' : 'Open Admin Workspace'}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {(isMasterView || (isAdminView && isKarmaAdmin)) && (
        <section data-testid="admin-inline-panel-section" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3">
            <div>
              <h2 className="text-sm font-extrabold text-red-950">
                {isMasterView
                  ? lang === 'hi'
                    ? 'मास्टर एडमिन नियंत्रण केंद्र'
                    : 'Master Admin Control Center'
                  : lang === 'hi'
                    ? 'कर्म एडमिन नियंत्रण पैनल'
                    : 'Karm Admin Control Panel'}
              </h2>
              <p className="text-xs text-red-800/80">
                {isStagingReadOnly
                  ? lang === 'hi'
                    ? 'स्टेजिंग में पोस्ट, सत्यापन और सेटिंग्स केवल अवलोकन (Read-Only) मोड में हैं।'
                    : 'Staging read-only guard keeps live records untouched.'
                  : lang === 'hi'
                    ? 'यहीं से पोस्ट, वीडियो, आवेदन व शुल्क सत्यापन प्रबंधित करें।'
                    : 'Moderate posts, videos, submissions, and fee verifications inline.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-800 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-red-900"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{lang === 'hi' ? 'पूर्ण एडमिन डैशबोर्ड' : 'Open Full Dashboard'}</span>
            </button>
          </div>
          <InlineAdminPanel />
        </section>
      )}

      {/* Member Submissions History (Visible across tiers cleanly) */}
      <section className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-extrabold text-slate-900">{t.profile.mySubmissions}</h2>
        {loadingSubs ? (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <Clock className="h-4 w-4 animate-spin text-amber-700" />
            <span>{lang === 'hi' ? 'लोड हो रहा है...' : 'Loading submissions...'}</span>
          </div>
        ) : submissions.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">{t.profile.noSubmissions}</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-extrabold text-slate-800">
                    {submissionTypeLabel(sub.formType)} • {sub.refCode}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(sub.createdAt).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN')}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                    sub.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-800'
                      : sub.status === 'rejected'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {sub.status === 'approved' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : sub.status === 'rejected' ? (
                    <XCircle className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  <span>{t.profile.status[sub.status]}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
