import {
  Camera,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Link2,
  Newspaper,
  PlaySquare,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MasterBiodataEditorModal } from '../../components/MasterBiodataEditorModal';
import { MasterSpreadsheetImportBox } from '../../components/MasterSpreadsheetImportBox';
import { TopBar } from '../../components/TopBar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { OTHER_SEGMENTS } from '../../data/organizations';
import { computeBiodataCompleteness, extractCallableTenDigitPhone } from '../../lib/biodataCompleteness';
import {
  buildProfileUpdateShareUrl,
  buildProfileUpdateWhatsAppMessage,
} from '../../lib/profileUpdateLinks';
import {
  createKarmaFeedPost,
  createProfileUpdateLink,
  deleteKarmaFeedPost,
  deleteKarmaSubmission,
  deleteKarmaVideo,
  deleteRoleAssignment,
  fileToUploadUrl,
  getKarmaConfig,
  listAllPaymentsForAdmin,
  listAllSubmissionsForAdmin,
  listKarmaFeed,
  listKarmaVideos,
  listPendingProfileUpdateLinks,
  listRoleAssignments,
  moderateKarmaVideo,
  moderateSubmission,
  rejectProfileUpdateLinkByAdmin,
  saveRoleAssignment,
  updateKarmaConfig,
  verifyKarmaPayment,
} from '../../lib/storeService';
import type {
  AdminRoleAssignment,
  AppKarmaConfig,
  KarmaFeedPost,
  KarmaPayment,
  KarmaProfileUpdateLink,
  KarmaSubmission,
  KarmaVideo,
  UserRole,
} from '../../types/models';

type AdminTab = 'posts' | 'videos' | 'submissions' | 'payments' | 'master';

export function AdminDashboardPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin, refreshUserProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as AdminTab) || 'payments';
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [loading, setLoading] = useState(true);

  // Queues & data
  const [posts, setPosts] = useState<KarmaFeedPost[]>([]);
  const [videos, setVideos] = useState<KarmaVideo[]>([]);
  const [submissions, setSubmissions] = useState<KarmaSubmission[]>([]);
  const [payments, setPayments] = useState<KarmaPayment[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [roles, setRoles] = useState<AdminRoleAssignment[]>([]);
  const [pendingUpdateLinks, setPendingUpdateLinks] = useState<KarmaProfileUpdateLink[]>([]);
  const [editingSubmission, setEditingSubmission] = useState<KarmaSubmission | null>(null);
  const [editingUpdateLink, setEditingUpdateLink] = useState<KarmaProfileUpdateLink | null>(null);

  // New Feed Post form (100% Hindi only)
  const [postTitleHi, setPostTitleHi] = useState('');
  const [postBodyHi, setPostBodyHi] = useState('');
  const [postTag, setPostTag] = useState<KarmaFeedPost['tag']>('event');
  const [postLocation, setPostLocation] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);

  // Master Config form
  const [upiId, setUpiId] = useState('');
  const [feeInr, setFeeInr] = useState('500');
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [roleEmail, setRoleEmail] = useState('');
  const [roleType, setRoleType] = useState<UserRole>('admin');
  const [roleSegment, setRoleSegment] = useState('karma');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [f, v, s, p, cfg, r, pendingLinks] = await Promise.all([
        listKarmaFeed(),
        listKarmaVideos(true),
        listAllSubmissionsForAdmin(),
        listAllPaymentsForAdmin(),
        getKarmaConfig(),
        listRoleAssignments(),
        listPendingProfileUpdateLinks(),
      ]);
      setPosts(f);
      setVideos(v);
      setSubmissions(s);
      setPayments(p);
      setConfig(cfg);
      setUpiId(cfg.upiId);
      setFeeInr(String(cfg.directoryFeeInr));
      setRoles(r);
      setPendingUpdateLinks(pendingLinks);
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isKarmaAdmin || isMasterAdmin) {
      void loadAll();
    } else {
      setLoading(false);
    }
  }, [isKarmaAdmin, isMasterAdmin, loadAll]);

  if (!user || (!isKarmaAdmin && !isMasterAdmin)) {
    return (
      <div className="min-h-dvh bg-sanstha-pattern">
        <TopBar showBack title="Access Restricted" />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="rounded-3xl border border-red-200 bg-white p-6 shadow">
            <ShieldAlert className="mx-auto mb-2 h-10 w-10 text-red-700" />
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'hi' ? 'केवल एडमिन के लिए' : 'Admin Access Only'}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {lang === 'hi'
                ? 'इस पैनल को खोलने के लिए Admin या Master Admin अधिकार आवश्यक हैं।'
                : 'You need Admin or Master Admin permissions to open this dashboard.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-4 rounded-2xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white"
            >
              {t.backHome}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setBannerMsg(null);
  };

  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;
  const pendingVideosCount = videos.filter((v) => v.status === 'pending').length;
  const pendingSubsCount =
    submissions.filter((s) => s.status === 'pending').length + pendingUpdateLinks.length;

  const handlePublishPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!postTitleHi.trim() || !postBodyHi.trim()) return;
    setPosting(true);
    try {
      let imageUrl: string | undefined;
      if (postImageFile) {
        imageUrl = await fileToUploadUrl(
          postImageFile,
          `karma/feed/${Date.now()}_${postImageFile.name}`
        );
      }
      await createKarmaFeedPost({
        titleHi: postTitleHi.trim(),
        titleEn: postTitleHi.trim(),
        bodyHi: postBodyHi.trim(),
        bodyEn: postBodyHi.trim(),
        tag: postTag,
        location: postLocation.trim() || undefined,
        pinned: postPinned,
        imageUrl,
        authorName: user.displayName,
      });
      setPostTitleHi('');
      setPostBodyHi('');
      setPostLocation('');
      setPostPinned(false);
      setPostImageFile(null);
      setBannerMsg(lang === 'hi' ? 'फीड पोस्ट सीधे लाइव प्रकाशित हो गई!' : 'Feed post published live!');
      await loadAll();
    } finally {
      setPosting(false);
    }
  };

  const handleSaveMasterConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      let qrImageUrl = config?.qrImageUrl;
      if (qrFile) {
        qrImageUrl = await fileToUploadUrl(qrFile, `config/karma_qr_${Date.now()}_${qrFile.name}`);
      }
      await updateKarmaConfig({
        upiId: upiId.trim(),
        directoryFeeInr: Number(feeInr) || 500,
        ...(qrImageUrl ? { qrImageUrl } : {}),
      });
      setQrFile(null);
      setBannerMsg(lang === 'hi' ? 'QR एवं शुल्क सेटिंग्स सुरक्षित हो गईं।' : 'QR & fee settings updated.');
      await loadAll();
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAssignRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!roleEmail.trim()) return;
    await saveRoleAssignment(
      roleEmail,
      roleType,
      roleType === 'master_admin' ? ['all'] : [roleSegment]
    );
    setRoleEmail('');
    setBannerMsg(lang === 'hi' ? 'एडमिन भूमिका अपडेट हो गई।' : 'Admin role saved.');
    await loadAll();
  };

  const tabs: { id: AdminTab; label: string; count?: number; icon: typeof Newspaper; masterOnly?: boolean }[] = [
    { id: 'payments', label: t.admin.tabs.payments, count: pendingPaymentsCount, icon: IndianRupee },
    { id: 'submissions', label: t.admin.tabs.submissions, count: pendingSubsCount, icon: ClipboardList },
    { id: 'videos', label: t.admin.tabs.videos, count: pendingVideosCount, icon: PlaySquare },
    { id: 'posts', label: t.admin.tabs.posts, icon: Newspaper },
    { id: 'master', label: t.admin.tabs.master, icon: Settings, masterOnly: true },
  ];

  return (
    <div className="min-h-dvh bg-sanstha-pattern pb-12">
      <TopBar
        showBack
        backTo="/karma/feed"
        title={isMasterAdmin ? t.admin.masterTitle : t.admin.title}
      />

      <main className="mx-auto max-w-4xl space-y-4 px-3.5 pt-4 sm:px-5">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-amber-200 bg-white p-3 text-center shadow-xs">
            <div className="text-xl font-black text-red-800">{pendingPaymentsCount}</div>
            <div className="text-[11px] font-bold text-slate-600">{t.admin.tabs.payments}</div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-white p-3 text-center shadow-xs">
            <div className="text-xl font-black text-amber-700">{pendingSubsCount}</div>
            <div className="text-[11px] font-bold text-slate-600">{t.admin.tabs.submissions}</div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-white p-3 text-center shadow-xs">
            <div className="text-xl font-black text-orange-700">{pendingVideosCount}</div>
            <div className="text-[11px] font-bold text-slate-600">{t.admin.tabs.videos}</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs
            .filter((tab) => !tab.masterOnly || isMasterAdmin)
            .map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'border-red-800 bg-red-800 text-white shadow-sm'
                      : 'border-amber-200 bg-white text-slate-700 hover:border-amber-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-amber-300 text-red-950' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {bannerMsg && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
            {bannerMsg}
          </div>
        )}

        {loading ? (
          <div className="h-48 animate-pulse rounded-3xl bg-amber-100/60" />
        ) : (
          <>
            {/* 1. QR PAYMENTS QUEUE */}
            {activeTab === 'payments' && (
              <section className="space-y-3">
                {payments.length === 0 ? (
                  <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center text-sm text-slate-500">
                    {t.admin.emptyQueue}
                  </div>
                ) : (
                  payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              pay.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-900'
                                : pay.status === 'rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-yellow-100 text-yellow-900'
                            }`}
                          >
                            {pay.status.toUpperCase()}
                          </span>
                          <h3 className="mt-1 text-sm font-extrabold text-slate-900">{pay.userName}</h3>
                          <p className="text-xs text-slate-500">{pay.userEmail}</p>
                          <p className="mt-1 text-xs font-bold text-amber-900">
                            ₹{pay.amount} • UTR: {pay.utrNumber}
                          </p>
                        </div>

                        {pay.screenshotUrl && (
                          <a
                            href={pay.screenshotUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="overflow-hidden rounded-xl border border-slate-200"
                          >
                            <img
                              src={pay.screenshotUrl}
                              alt="Payment proof"
                              className="h-20 w-20 object-cover"
                            />
                          </a>
                        )}
                      </div>

                      {pay.status === 'pending' && (
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await verifyKarmaPayment(pay, 'approved');
                              await refreshUserProfile();
                              await loadAll();
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{t.admin.approve}</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await verifyKarmaPayment(pay, 'rejected', 'Invalid or unclear UTR screenshot');
                              await loadAll();
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>{t.admin.reject}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>
            )}

            {/* 2. SUBMISSIONS (MATRIMONIAL / STUDENT / GAURAV / ENQUIRY) */}
            {activeTab === 'submissions' && (
              <section className="space-y-3">
                {pendingUpdateLinks.length > 0 && (
                  <div className="space-y-2.5 rounded-3xl border-2 border-emerald-400 bg-emerald-50/80 p-4 shadow-sm">
                    <h3 className="text-sm font-black text-emerald-950">
                      {lang === 'hi'
                        ? `व्यक्तिगत लिंक से प्राप्त कैंडिडेट अपडेट (${pendingUpdateLinks.length} पेंडिंग)`
                        : `Candidate Self-Updates Pending Review (${pendingUpdateLinks.length})`}
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {pendingUpdateLinks.map((lnk) => {
                        const existingSub = submissions.find((s) => s.id === lnk.submissionId);
                        const fallbackSub: KarmaSubmission = existingSub || {
                          id: lnk.submissionId,
                          refCode: lnk.refCode,
                          formType: 'matrimonial',
                          submittedByUid: 'candidate-link',
                          submittedByEmail: 'candidate@suryapunj.org',
                          submittedByName:
                            lnk.updatedMatrimonial?.candidateName ||
                            lnk.candidateSnapshot.candidateName,
                          status: 'pending',
                          createdAt: lnk.createdAt,
                          matrimonial: lnk.candidateSnapshot,
                        };
                        return (
                          <div
                            key={lnk.token}
                            className="space-y-2 rounded-2xl border border-emerald-300 bg-white p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 font-black text-[#0b2c5d]">
                              <span>
                                {lnk.updatedMatrimonial?.candidateName ||
                                  lnk.candidateSnapshot.candidateName}
                              </span>
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-950">
                                {lnk.refCode}
                              </span>
                            </div>
                            {lnk.changeNote && (
                              <p className="font-semibold text-slate-700">नोट: {lnk.changeNote}</p>
                            )}
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUpdateLink(lnk);
                                  setEditingSubmission(fallbackSub);
                                }}
                                className="flex-1 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-emerald-800"
                              >
                                {lang === 'hi' ? 'क्रॉस-चेक व पब्लिश करें' : 'Cross-Check & Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await rejectProfileUpdateLinkByAdmin(lnk.token, user.email);
                                  await loadAll();
                                }}
                                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                              >
                                {lang === 'hi' ? 'खारिज' : 'Discard'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {isMasterAdmin && (
                  <MasterSpreadsheetImportBox
                    lang={lang}
                    existingCount={submissions.filter((s) => s.formType === 'matrimonial').length}
                    onImported={loadAll}
                  />
                )}
                {submissions.length === 0 ? (
                  <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center text-sm text-slate-500">
                    {t.admin.emptyQueue}
                  </div>
                ) : (
                  submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-amber-800">
                          {sub.refCode} • {t.forms.categories[sub.formType]}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            sub.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-900'
                              : sub.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-900'
                          }`}
                        >
                          {sub.status.toUpperCase()}
                        </span>
                      </div>

                      {sub.matrimonial && (() => {
                        const comp = computeBiodataCompleteness(sub.matrimonial);
                        return (
                          <div className="mt-2 space-y-1 text-xs text-slate-700">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-extrabold text-slate-900">
                                {sub.matrimonial.candidateName} ({sub.matrimonial.gender === 'groom' ? 'वर' : 'वधू'})
                              </p>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                  comp.isComplete
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-amber-100 text-amber-950'
                                }`}
                              >
                                {comp.percent}% ({comp.filled}/{comp.total})
                              </span>
                            </div>
                            <p>
                              {sub.matrimonial.dobOrAge} • {sub.matrimonial.education} • {sub.matrimonial.occupation}
                            </p>
                            <p>
                              {sub.matrimonial.gotraOrKul} • {sub.matrimonial.cityState} • 📞 {sub.matrimonial.contactPhone}
                            </p>
                            {sub.adminNote && (
                              <p className="font-semibold text-red-800">{sub.adminNote}</p>
                            )}
                          </div>
                        );
                      })()}

                      {sub.studentAward && (
                        <div className="mt-2 space-y-0.5 text-xs text-slate-700">
                          <p className="text-sm font-extrabold text-slate-900">
                            {sub.studentAward.studentName} — {sub.studentAward.className} ({sub.studentAward.percentage}%)
                          </p>
                          <p>
                            {sub.studentAward.schoolName}, {sub.studentAward.district} • 📞 {sub.studentAward.contactPhone}
                          </p>
                        </div>
                      )}

                      {sub.samajGaurav && (
                        <div className="mt-2 space-y-0.5 text-xs text-slate-700">
                          <p className="text-sm font-extrabold text-slate-900">
                            {sub.samajGaurav.nomineeName} ({sub.samajGaurav.field})
                          </p>
                          <p>{sub.samajGaurav.achievements}</p>
                        </div>
                      )}

                      {sub.enquiry && (
                        <div className="mt-2 space-y-0.5 text-xs text-slate-700">
                          <p className="text-sm font-extrabold text-slate-900">
                            {sub.enquiry.fullName} ({sub.enquiry.city})
                          </p>
                          <p>{sub.enquiry.message}</p>
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap gap-2">
                        {(isKarmaAdmin || isMasterAdmin) && sub.formType === 'matrimonial' && sub.matrimonial && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUpdateLink(
                                  pendingUpdateLinks.find((l) => l.submissionId === sub.id) || null
                                );
                                setEditingSubmission(sub);
                              }}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0b2c5d] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#133c7a]"
                            >
                              <Camera className="h-3.5 w-3.5 text-amber-300" />
                              <span>
                                {sub.matrimonial.photoUrl
                                  ? lang === 'hi'
                                    ? 'फ़ोटो / बायोडाटा संपादित करें'
                                    : 'Edit Photo / Biodata'
                                  : lang === 'hi'
                                    ? 'फ़ोटो जोड़ें / संपादित करें'
                                    : 'Add Photo / Edit'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const link = await createProfileUpdateLink(sub, {
                                  uid: user.uid,
                                  displayName: user.displayName,
                                });
                                const shareUrl = buildProfileUpdateShareUrl(link.token);
                                try {
                                  await navigator.clipboard?.writeText(shareUrl);
                                } catch {
                                  // clipboard optional
                                }
                                const phone10 = extractCallableTenDigitPhone(
                                  sub.matrimonial?.contactPhone
                                );
                                if (phone10) {
                                  const msg = buildProfileUpdateWhatsAppMessage(
                                    sub.matrimonial?.candidateName || sub.refCode,
                                    sub.refCode,
                                    shareUrl,
                                    lang
                                  );
                                  window.open(
                                    `https://wa.me/91${phone10}?text=${encodeURIComponent(msg)}`,
                                    '_blank',
                                    'noopener,noreferrer'
                                  );
                                }
                                setBannerMsg(
                                  lang === 'hi'
                                    ? `${sub.matrimonial?.candidateName} की नई 2-ओपन अपडेट लिंक कॉपी हुई: ${shareUrl}`
                                    : `Fresh 2-open link copied: ${shareUrl}`
                                );
                              }}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-[#0b2c5d] hover:bg-amber-100"
                            >
                              <Link2 className="h-3.5 w-3.5 text-amber-700" />
                              <span>{lang === 'hi' ? 'अपडेट लिंक भेजें (2x)' : 'Send Update Link (2x)'}</span>
                            </button>
                          </>
                        )}
                        {isMasterAdmin && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteKarmaSubmission(sub.id);
                              await loadAll();
                            }}
                            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{lang === 'hi' ? 'डिलीट' : 'Delete'}</span>
                          </button>
                        )}
                      </div>

                      {sub.status === 'pending' && (
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await moderateSubmission(sub.id, 'approved');
                              await loadAll();
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{t.admin.approve}</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await moderateSubmission(sub.id, 'rejected');
                              await loadAll();
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>{t.admin.reject}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>
            )}

            {/* 3. VIDEO MODERATION QUEUE */}
            {activeTab === 'videos' && (
              <section className="space-y-3">
                {videos.length === 0 ? (
                  <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center text-sm text-slate-500">
                    {t.admin.emptyQueue}
                  </div>
                ) : (
                  videos.map((v) => (
                    <div key={v.id} className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">{v.title}</h3>
                          <p className="text-xs text-slate-500">
                            {v.uploadedByName} • {v.sourceType}
                          </p>
                          <a
                            href={v.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-xs font-bold text-amber-700 underline"
                          >
                            {lang === 'hi' ? 'वीडियो लिंक खोलें' : 'Preview Video Link'}
                          </a>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            v.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-900'
                              : v.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-900'
                          }`}
                        >
                          {v.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {v.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await moderateKarmaVideo(v.id, 'approved');
                                await loadAll();
                              }}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>{t.admin.approve}</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await moderateKarmaVideo(v.id, 'rejected');
                                await loadAll();
                              }}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>{t.admin.reject}</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteKarmaVideo(v.id);
                            await loadAll();
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{lang === 'hi' ? 'डिलीट' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}

            {/* 4. CREATE FEED POST (100% HINDI ONLY) */}
            {activeTab === 'posts' && (
              <section className="space-y-4">
                <form
                  onSubmit={handlePublishPost}
                  data-testid="admin-hindi-feed-composer"
                  className="space-y-3 rounded-3xl border border-amber-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      कर्म होम फीड पर नई पोस्ट डालें
                    </h3>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                      100% हिंदी • सीधे लाइव
                    </span>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      शीर्षक *
                    </label>
                    <input
                      required
                      value={postTitleHi}
                      onChange={(e) => setPostTitleHi(e.target.value)}
                      placeholder="पोस्ट का शीर्षक हिंदी में लिखें..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      विवरण *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={postBodyHi}
                      onChange={(e) => setPostBodyHi(e.target.value)}
                      placeholder="पोस्ट का विवरण हिंदी में लिखें..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        श्रेणी
                      </label>
                      <select
                        value={postTag}
                        onChange={(e) => setPostTag(e.target.value as KarmaFeedPost['tag'])}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      >
                        <option value="event">{t.feed.tags.event}</option>
                        <option value="meeting">{t.feed.tags.meeting}</option>
                        <option value="discussion">{t.feed.tags.discussion}</option>
                        <option value="announcement">{t.feed.tags.announcement}</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        स्थान
                      </label>
                      <input
                        value={postLocation}
                        onChange={(e) => setPostLocation(e.target.value)}
                        placeholder="शाहपुर / बुरहानपुर"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                      <Upload className="h-4 w-4" />
                      <span>{postImageFile ? postImageFile.name : 'फोटो जोड़ें'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setPostImageFile(e.target.files?.[0] || null)}
                      />
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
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
                    className="w-full rounded-2xl bg-amber-600 py-3 text-sm font-extrabold text-white shadow hover:bg-amber-700 disabled:opacity-60"
                  >
                    {posting ? 'प्रकाशित हो रहा है...' : 'सीधे लाइव / पब्लिश करें'}
                  </button>
                </form>

                <div className="space-y-2">
                  {posts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 rounded-2xl border border-amber-100 bg-white p-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-amber-800">{t.feed.tags[p.tag]}</span> •{' '}
                        <span className="font-extrabold text-slate-900">{p.titleHi}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteKarmaFeedPost(p.id);
                          await loadAll();
                        }}
                        className="shrink-0 rounded-lg p-1.5 text-red-700 hover:bg-red-100"
                        aria-label={`Delete ${p.titleHi}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 5. MASTER ADMIN CONTROLS */}
            {activeTab === 'master' && isMasterAdmin && (
              <section className="space-y-4">
                {/* Payment & QR Configuration */}
                <form
                  onSubmit={handleSaveMasterConfig}
                  className="space-y-3 rounded-3xl border border-amber-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {lang === 'hi' ? 'डायरेक्टरी QR कोड एवं शुल्क सेटिंग्स' : 'Directory QR & Fee Settings'}
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">UPI ID</label>
                      <input
                        required
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {lang === 'hi' ? 'सदस्यता शुल्क (₹)' : 'Fee Amount (INR)'}
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={feeInr}
                        onChange={(e) => setFeeInr(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {config?.qrImageUrl && (
                      <img
                        src={config.qrImageUrl}
                        alt="Current QR"
                        className="h-20 w-20 rounded-xl border border-amber-200 bg-white object-contain p-1"
                      />
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
                      <Upload className="h-4 w-4" />
                      <span>
                        {qrFile ? qrFile.name : lang === 'hi' ? 'नया UPI QR अपलोड करें' : 'Upload New UPI QR'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingConfig}
                    className="rounded-2xl bg-red-800 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-red-900"
                  >
                    {savingConfig ? '...' : lang === 'hi' ? 'सेटिंग्स सेव करें' : 'Save Settings'}
                  </button>
                </form>

                {/* Role Assignment */}
                <form
                  onSubmit={handleAssignRole}
                  className="space-y-3 rounded-3xl border border-amber-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-amber-600" />
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {lang === 'hi' ? 'सेगमेंट एडमिन नियुक्त करें' : 'Assign Segment Admin / Master Admin'}
                    </h3>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="email"
                      required
                      value={roleEmail}
                      onChange={(e) => setRoleEmail(e.target.value)}
                      placeholder="admin@gmail.com"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                    <select
                      value={roleType}
                      onChange={(e) => setRoleType(e.target.value as UserRole)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    >
                      <option value="admin">Segment Admin</option>
                      <option value="master_admin">Master Admin</option>
                      <option value="user">Standard User</option>
                    </select>
                    <select
                      value={roleSegment}
                      onChange={(e) => setRoleSegment(e.target.value)}
                      disabled={roleType === 'master_admin'}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500 disabled:opacity-50"
                    >
                      <option value="karma">कर्म (Karm)</option>
                      {OTHER_SEGMENTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameHi}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="rounded-2xl bg-amber-600 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-amber-700"
                  >
                    {lang === 'hi' ? 'भूमिका सेव करें' : 'Save Role'}
                  </button>

                  {roles.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-t border-amber-100 pt-3">
                      {roles.map((r) => (
                        <div
                          key={r.email}
                          className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/50 px-3 py-2 text-xs"
                        >
                          <span className="truncate font-bold text-slate-800">{r.email}</span>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="rounded-full bg-white px-2 py-0.5 font-bold text-amber-900">
                              {r.role} ({r.assignedSegments.join(', ')})
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${r.email}`}
                              onClick={async () => {
                                await deleteRoleAssignment(r.email);
                                await loadAll();
                              }}
                              className="rounded-lg p-1 text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              </section>
            )}
          </>
        )}
      </main>

      {(isKarmaAdmin || isMasterAdmin) && (
        <MasterBiodataEditorModal
          submission={editingSubmission}
          pendingUpdateLink={editingUpdateLink}
          lang={lang}
          onClose={() => {
            setEditingSubmission(null);
            setEditingUpdateLink(null);
          }}
          onSaved={loadAll}
        />
      )}
    </div>
  );
}
