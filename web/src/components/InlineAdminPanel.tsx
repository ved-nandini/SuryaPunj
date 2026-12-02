import {
  Camera,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Newspaper,
  PlaySquare,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { OTHER_SEGMENTS } from '../data/organizations';
import { computeBiodataCompleteness } from '../lib/biodataCompleteness';
import { MasterBiodataEditorModal } from './MasterBiodataEditorModal';
import { MasterSpreadsheetImportBox } from './MasterSpreadsheetImportBox';
import {
  createKarmaFeedPost,
  deleteRoleAssignment,
  fileToUploadUrl,
  getKarmaConfig,
  listAllPaymentsForAdmin,
  listAllSubmissionsForAdmin,
  listKarmaFeed,
  listKarmaVideos,
  listRoleAssignments,
  moderateKarmaVideo,
  moderateSubmission,
  saveRoleAssignment,
  updateKarmaConfig,
  verifyKarmaPayment,
} from '../lib/storeService';
import type {
  AdminRoleAssignment,
  AppKarmaConfig,
  KarmaFeedPost,
  KarmaPayment,
  KarmaSubmission,
  KarmaVideo,
  UserRole,
} from '../types/models';

type AdminSubTab = 'videos' | 'submissions' | 'posts' | 'payments' | 'master';

export function InlineAdminPanel() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin, refreshUserProfile } = useAuth();

  const [selectedTab, setSelectedTab] = useState<AdminSubTab>('videos');
  const activeTab: AdminSubTab =
    !isMasterAdmin && selectedTab === 'master' ? 'videos' : selectedTab;
  const [loading, setLoading] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [posts, setPosts] = useState<KarmaFeedPost[]>([]);
  const [videos, setVideos] = useState<KarmaVideo[]>([]);
  const [submissions, setSubmissions] = useState<KarmaSubmission[]>([]);
  const [payments, setPayments] = useState<KarmaPayment[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [roles, setRoles] = useState<AdminRoleAssignment[]>([]);
  const [editingSubmission, setEditingSubmission] = useState<KarmaSubmission | null>(null);

  // Feed post composer state
  const [postTitleHi, setPostTitleHi] = useState('');
  const [postTitleEn, setPostTitleEn] = useState('');
  const [postBodyHi, setPostBodyHi] = useState('');
  const [postBodyEn, setPostBodyEn] = useState('');
  const [postTag, setPostTag] = useState<KarmaFeedPost['tag']>('event');
  const [postLocation, setPostLocation] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);

  // Master settings state
  const [upiId, setUpiId] = useState('');
  const [feeInr, setFeeInr] = useState('500');
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  // Role assignment state
  const [roleEmail, setRoleEmail] = useState('');
  const [roleType, setRoleType] = useState<UserRole>('staff');
  const [roleSegment, setRoleSegment] = useState('karma');

  const loadAll = useCallback(async () => {
    try {
      const [f, v, s, p, cfg, r] = await Promise.all([
        listKarmaFeed(),
        listKarmaVideos(true),
        listAllSubmissionsForAdmin(),
        listAllPaymentsForAdmin(),
        getKarmaConfig(),
        listRoleAssignments(isMasterAdmin, user?.assignedSegments || []),
      ]);
      setPosts(f);
      setVideos(v);
      setSubmissions(s);
      setPayments(p);
      setConfig(cfg);
      setUpiId(cfg.upiId);
      setFeeInr(String(cfg.directoryFeeInr));
      setRoles(r);
    } finally {
      setLoading(false);
    }
  }, [isMasterAdmin, user?.assignedSegments]);

  useEffect(() => {
    if (isKarmaAdmin || isMasterAdmin) {
      void loadAll();
    } else {
      setLoading(false);
    }
  }, [isKarmaAdmin, isMasterAdmin, loadAll]);

  if (!user || (!isKarmaAdmin && !isMasterAdmin)) return null;

  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;
  const pendingVideosCount = videos.filter((v) => v.status === 'pending').length;
  const pendingSubsCount = submissions.filter((s) => s.status === 'pending').length;

  const handlePublishPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!postTitleHi.trim() || !postBodyHi.trim()) return;
    setPosting(true);
    try {
      let imageUrl: string | undefined;
      if (postImageFile) {
        imageUrl = await fileToUploadUrl(postImageFile, `karma/feed/${Date.now()}_${postImageFile.name}`);
      }
      await createKarmaFeedPost({
        titleHi: postTitleHi.trim(),
        titleEn: postTitleEn.trim() || postTitleHi.trim(),
        bodyHi: postBodyHi.trim(),
        bodyEn: postBodyEn.trim() || postBodyHi.trim(),
        tag: postTag,
        location: postLocation.trim() || undefined,
        pinned: postPinned,
        imageUrl,
        authorName: user.displayName,
      });
      setPostTitleHi('');
      setPostTitleEn('');
      setPostBodyHi('');
      setPostBodyEn('');
      setPostLocation('');
      setPostPinned(false);
      setPostImageFile(null);
      setBannerMsg(lang === 'hi' ? 'नई फीड पोस्ट प्रकाशित हो गई!' : 'Feed post published!');
      await loadAll();
    } finally {
      setPosting(false);
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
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
        qrImageUrl,
      });
      setQrFile(null);
      setBannerMsg(lang === 'hi' ? 'मास्टर सेटिंग्स व QR कोड अपडेट हो गए।' : 'Master settings & QR updated.');
      await loadAll();
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAssignRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!roleEmail.trim()) return;
    await saveRoleAssignment(
      roleEmail.trim(),
      roleType,
      roleType === 'master_admin' ? ['all'] : roleType === 'user' ? [] : [roleSegment]
    );
    setRoleEmail('');
    setBannerMsg(lang === 'hi' ? 'भूमिका असाइनमेंट सेव हो गया।' : 'Role assignment saved.');
    await loadAll();
    await refreshUserProfile();
  };

  const tabs: { id: AdminSubTab; label: string; icon: typeof Newspaper; badge?: number }[] = [
    { id: 'videos', label: t.admin.tabs.videos, icon: PlaySquare, badge: pendingVideosCount },
    { id: 'submissions', label: t.admin.tabs.submissions, icon: ClipboardList, badge: pendingSubsCount },
    { id: 'posts', label: t.admin.tabs.posts, icon: Newspaper },
    { id: 'payments', label: t.admin.tabs.payments, icon: IndianRupee, badge: pendingPaymentsCount },
    ...(isMasterAdmin ? [{ id: 'master' as const, label: t.admin.tabs.master, icon: Settings }] : []),
  ];

  return (
    <section className="space-y-4 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-red-900 sm:text-base">
            {isMasterAdmin ? t.admin.masterTitle : t.admin.title}
          </h3>
          <p className="text-[11px] font-medium text-slate-500">
            {lang === 'hi'
              ? 'वीडियो अप्रूवल, फीड पोस्ट, फॉर्म व सम्मान और डायरेक्टरी पेमेंट यहीं से प्रबंधित करें'
              : 'Manage video approvals, feed posts, forms & honour awards, and QR payments here'}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedTab(item.id);
                setBannerMsg(null);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-red-800 text-white shadow-sm'
                  : 'border border-amber-200 bg-amber-50/50 text-slate-700 hover:bg-amber-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {Boolean(item.badge && item.badge > 0) && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    active ? 'bg-amber-300 text-red-950' : 'bg-red-700 text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {bannerMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
          {bannerMsg}
        </div>
      )}

      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-amber-50" />
      ) : (
        <>
          {/* VIDEO APPROVALS */}
          {activeTab === 'videos' && (
            <div className="space-y-3">
              {videos.length === 0 ? (
                <p className="rounded-2xl border border-amber-100 bg-amber-50/30 p-5 text-center text-xs text-slate-500">
                  {t.admin.emptyQueue}
                </p>
              ) : (
                videos.map((v) => (
                  <div
                    key={v.id}
                    className="space-y-2 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-amber-800">
                          {v.sourceType.toUpperCase()} • {v.uploadedByName}
                        </span>
                        <h4 className="text-sm font-extrabold text-slate-900">{v.title}</h4>
                        <a
                          href={v.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block truncate text-[11px] font-semibold text-blue-700 underline"
                        >
                          {v.videoUrl}
                        </a>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          v.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-900'
                            : v.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-900'
                        }`}
                      >
                        {v.status}
                      </span>
                    </div>
                    {v.description && <p className="text-xs text-slate-600">{v.description}</p>}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await moderateKarmaVideo(v.id, 'approved');
                          await loadAll();
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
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
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{t.admin.reject}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* FORMS & SAMMAN APPROVALS */}
          {activeTab === 'submissions' && (
            <div className="space-y-3">
              {isMasterAdmin && (
                <MasterSpreadsheetImportBox
                  lang={lang}
                  existingCount={submissions.filter((s) => s.formType === 'matrimonial').length}
                  onImported={loadAll}
                />
              )}
              {submissions.length === 0 ? (
                <p className="rounded-2xl border border-amber-100 bg-amber-50/30 p-5 text-center text-xs text-slate-500">
                  {t.admin.emptyQueue}
                </p>
              ) : (
                submissions.map((s) => {
                  const title =
                    s.matrimonial?.candidateName ||
                    s.studentAward?.studentName ||
                    s.samajGaurav?.nomineeName ||
                    s.enquiry?.fullName ||
                    s.refCode;
                  const summary =
                    s.matrimonial
                      ? `${s.matrimonial.education} • ${s.matrimonial.cityState} • ${s.matrimonial.contactPhone}`
                      : s.studentAward
                        ? `${s.studentAward.className} (${s.studentAward.percentage}%) • ${s.studentAward.schoolName} • ${s.studentAward.contactPhone}`
                        : s.samajGaurav
                          ? `${s.samajGaurav.field} • ${s.samajGaurav.district} • ${s.samajGaurav.contactPhone}`
                          : s.enquiry
                            ? `${s.enquiry.city} • ${s.enquiry.phone} — ${s.enquiry.message}`
                            : '';
                  const comp = s.matrimonial ? computeBiodataCompleteness(s.matrimonial) : null;
                  return (
                    <div
                      key={s.id}
                      className="space-y-2 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-amber-800">
                            {s.refCode} • {t.forms.categories[s.formType]}
                          </span>
                          <h4 className="text-sm font-extrabold text-slate-900">{title}</h4>
                          <p className="text-xs text-slate-600">{summary}</p>
                          {comp && (
                            <p className="mt-1 text-[11px] font-bold text-[#0b2c5d]">
                              {lang === 'hi'
                                ? `पूर्णता: ${comp.filled}/${comp.total} (${comp.percent}%)`
                                : `Completeness: ${comp.filled}/${comp.total} (${comp.percent}%)`}
                              {comp.missingLabelsHi.length > 0 &&
                                ` • ${lang === 'hi' ? 'बाक़ी' : 'Pending'}: ${(lang === 'hi'
                                  ? comp.missingLabelsHi
                                  : comp.missingLabelsEn
                                ).join(', ')}`}
                            </p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            s.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-900'
                              : s.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-900'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(isKarmaAdmin || isMasterAdmin) && s.formType === 'matrimonial' && s.matrimonial && (
                          <button
                            type="button"
                            onClick={() => setEditingSubmission(s)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-[#0b2c5d] px-3 py-2 text-xs font-bold text-white hover:bg-[#133c7a]"
                          >
                            <Camera className="h-3.5 w-3.5 text-amber-300" />
                            <span>
                              {s.matrimonial.photoUrl
                                ? lang === 'hi'
                                  ? 'फ़ोटो / बायोडाटा संपादित करें'
                                  : 'Edit Photo / Biodata'
                                : lang === 'hi'
                                  ? 'फ़ोटो जोड़ें / संपादित करें'
                                  : 'Add Photo / Edit'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await moderateSubmission(s.id, 'approved');
                            await loadAll();
                          }}
                          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{t.admin.approve}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await moderateSubmission(s.id, 'rejected');
                            await loadAll();
                          }}
                          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{t.admin.reject}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* FEED POSTS COMPOSER */}
          {activeTab === 'posts' && (
            <div className="space-y-4">
              <form
                onSubmit={handlePublishPost}
                className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-4"
              >
                <h4 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                  {lang === 'hi' ? 'नई फीड पोस्ट / सूचना प्रकाशित करें' : 'Publish New Feed Post'}
                </h4>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    required
                    value={postTitleHi}
                    onChange={(e) => setPostTitleHi(e.target.value)}
                    placeholder={lang === 'hi' ? 'शीर्षक (हिंदी) *' : 'Title (Hindi) *'}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                  <input
                    value={postTitleEn}
                    onChange={(e) => setPostTitleEn(e.target.value)}
                    placeholder={lang === 'hi' ? 'Title (English)' : 'Title (English)'}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={postBodyHi}
                  onChange={(e) => setPostBodyHi(e.target.value)}
                  placeholder={lang === 'hi' ? 'विवरण (हिंदी) *' : 'Post Content (Hindi) *'}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
                <textarea
                  rows={2}
                  value={postBodyEn}
                  onChange={(e) => setPostBodyEn(e.target.value)}
                  placeholder={lang === 'hi' ? 'Description (English)' : 'Description (English)'}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <select
                    value={postTag}
                    onChange={(e) => setPostTag(e.target.value as KarmaFeedPost['tag'])}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  >
                    <option value="event">{t.feed.tags.event}</option>
                    <option value="meeting">{t.feed.tags.meeting}</option>
                    <option value="discussion">{t.feed.tags.discussion}</option>
                    <option value="announcement">{t.feed.tags.announcement}</option>
                  </select>
                  <input
                    value={postLocation}
                    onChange={(e) => setPostLocation(e.target.value)}
                    placeholder={lang === 'hi' ? 'स्थान (जैसे शाहपुर)' : 'Location'}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={postPinned}
                      onChange={(e) => setPostPinned(e.target.checked)}
                    />
                    <span>{lang === 'hi' ? 'शीर्ष पर पिन करें' : 'Pin Post'}</span>
                  </label>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{postImageFile ? postImageFile.name : lang === 'hi' ? 'फोटो चुनें' : 'Add Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setPostImageFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={posting}
                    className="rounded-2xl bg-amber-600 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-amber-700 disabled:opacity-60"
                  >
                    {posting ? '...' : t.feed.addPostBtn}
                  </button>
                </div>
              </form>

              {posts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-500">
                    {lang === 'hi' ? `प्रकाशित पोस्ट (${posts.length})` : `Published Posts (${posts.length})`}
                  </p>
                  {posts.slice(0, 5).map((p) => (
                    <div key={p.id} className="rounded-xl border border-amber-100 bg-amber-50/30 px-3 py-2">
                      <p className="text-xs font-extrabold text-slate-800">{p.titleHi}</p>
                      <p className="text-[11px] text-slate-500">{p.authorName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* QR PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="space-y-3">
              {payments.length === 0 ? (
                <p className="rounded-2xl border border-amber-100 bg-amber-50/30 p-5 text-center text-xs text-slate-500">
                  {t.admin.emptyQueue}
                </p>
              ) : (
                payments.map((p) => (
                  <div
                    key={p.id}
                    className="space-y-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-extrabold text-slate-900">{p.userName}</h4>
                        <p className="text-xs text-slate-500">{p.userEmail}</p>
                        <p className="mt-1 text-xs font-bold text-amber-800">
                          ₹{p.amount} • UTR: {p.utrNumber}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          p.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-900'
                            : p.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-900'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    {p.screenshotUrl && (
                      <a href={p.screenshotUrl} target="_blank" rel="noreferrer" className="block">
                        <img
                          src={p.screenshotUrl}
                          alt={`UTR ${p.utrNumber}`}
                          className="h-36 w-full rounded-xl border border-amber-100 bg-slate-50 object-contain"
                        />
                      </a>
                    )}
                    {p.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await verifyKarmaPayment(p, 'approved');
                            await loadAll();
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{t.admin.approve}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await verifyKarmaPayment(p, 'rejected');
                            await loadAll();
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{t.admin.reject}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* MASTER SETTINGS (Master Admin Only) */}
          {activeTab === 'master' && isMasterAdmin && (
            <div className="space-y-4">
              <form
                onSubmit={handleSaveConfig}
                className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-4"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  <h4 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                    {lang === 'hi' ? 'डायरेक्टरी QR कोड एवं शुल्क सेटिंग्स' : 'Directory QR & Fee Settings'}
                  </h4>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">UPI ID</label>
                    <input
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {config?.qrImageUrl && (
                    <img
                      src={config.qrImageUrl}
                      alt="Current QR"
                      className="h-16 w-16 rounded-xl border border-amber-200 bg-white object-contain p-1"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-900">
                    <Upload className="h-4 w-4" />
                    <span>{qrFile ? qrFile.name : lang === 'hi' ? 'नया UPI QR अपलोड करें' : 'Upload New UPI QR'}</span>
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

              <form
                onSubmit={handleAssignRole}
                className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-4"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-amber-600" />
                  <h4 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                    {lang === 'hi' ? 'स्टाफ / एडमिन भूमिका असाइन करें' : 'Assign Staff / Admin Role'}
                  </h4>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="email"
                    required
                    value={roleEmail}
                    onChange={(e) => setRoleEmail(e.target.value)}
                    placeholder="user@gmail.com"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                  <select
                    value={roleType}
                    onChange={(e) => setRoleType(e.target.value as UserRole)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  >
                    <option value="staff">Staff</option>
                    <option value="admin">Segment Admin</option>
                    <option value="master_admin">Master Admin</option>
                    <option value="user">Standard User</option>
                  </select>
                  <select
                    value={roleSegment}
                    onChange={(e) => setRoleSegment(e.target.value)}
                    disabled={roleType === 'master_admin' || roleType === 'user'}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 disabled:opacity-50"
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
                        className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs"
                      >
                        <span className="truncate font-bold text-slate-800">{r.email}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-900">
                            {r.role} ({r.assignedSegments.join(', ') || 'none'})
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
            </div>
          )}
        </>
      )}

      {(isKarmaAdmin || isMasterAdmin) && (
        <MasterBiodataEditorModal
          submission={editingSubmission}
          lang={lang}
          onClose={() => setEditingSubmission(null)}
          onSaved={loadAll}
        />
      )}
    </section>
  );
}
