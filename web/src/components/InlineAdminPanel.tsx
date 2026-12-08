import {
  BookUser,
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
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { OTHER_SEGMENTS } from '../data/organizations';
import {
  deleteRoleAssignment,
  fileToUploadUrl,
  getKarmaConfig,
  listAllPaymentsForAdmin,
  listAllSubmissionsForAdmin,
  listKarmaVideos,
  listRoleAssignments,
  saveRoleAssignment,
  updateKarmaConfig,
  verifyKarmaPayment,
} from '../lib/storeService';
import type { AdminRoleAssignment, AppKarmaConfig, KarmaPayment, UserRole } from '../types/models';

type AdminSubTab = 'payments' | 'master';

export function InlineAdminPanel() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin, refreshUserProfile } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminSubTab>('payments');
  const [loading, setLoading] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [pendingVideosCount, setPendingVideosCount] = useState(0);
  const [pendingSubsCount, setPendingSubsCount] = useState(0);
  const [payments, setPayments] = useState<KarmaPayment[]>([]);
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [roles, setRoles] = useState<AdminRoleAssignment[]>([]);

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
      const [v, s, p, cfg, r] = await Promise.all([
        listKarmaVideos(true),
        listAllSubmissionsForAdmin(),
        listAllPaymentsForAdmin(),
        getKarmaConfig(),
        listRoleAssignments(),
      ]);
      setPendingVideosCount(v.filter((item) => item.status === 'pending').length);
      setPendingSubsCount(s.filter((item) => item.status === 'pending').length);
      setPayments(p);
      setConfig(cfg);
      setUpiId(cfg.upiId);
      setFeeInr(String(cfg.directoryFeeInr));
      setRoles(r);
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Failed to load admin panel.');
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

  useEffect(() => {
    if (!isMasterAdmin && activeTab === 'master') {
      setActiveTab('payments');
    }
  }, [isMasterAdmin, activeTab]);

  if (!user || (!isKarmaAdmin && !isMasterAdmin)) return null;

  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      let qrImageUrl = config?.qrImageUrl;
      if (qrFile) {
        qrImageUrl = await fileToUploadUrl(qrFile, `karma/config/qr_${Date.now()}_${qrFile.name}`);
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

  const quickNavLinks = [
    {
      to: '/karma/feed',
      label: lang === 'hi' ? 'होम फीड पोस्ट' : 'Home Feed Posts',
      icon: Newspaper,
    },
    {
      to: '/karma/videos',
      label: lang === 'hi' ? 'वीडियो अप्रूवल' : 'Video Approvals',
      icon: PlaySquare,
      badge: pendingVideosCount,
    },
    {
      to: '/karma/forms',
      label: lang === 'hi' ? 'फॉर्म / सम्मान' : 'Forms & Awards',
      icon: ClipboardList,
      badge: pendingSubsCount,
    },
    {
      to: '/karma/directory',
      label: lang === 'hi' ? 'डायरेक्टरी कार्ड्स' : 'Directory Cards',
      icon: BookUser,
    },
  ];

  const tabs: { id: AdminSubTab; label: string; icon: typeof IndianRupee; badge?: number }[] = [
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
              ? 'फीड, वीडियो, फॉर्म व डायरेक्टरी की समीक्षा संबंधित टैब में ही होती है; यहाँ QR पेमेंट व मास्टर सेटिंग्स प्रबंधित करें'
              : 'Moderate Feed, Videos, Forms & Directory inside their own tabs; manage QR payments & settings here'}
          </p>
        </div>
      </div>

      {/* Quick Jump to Section-Level Moderation */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {quickNavLinks.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => navigate(item.to)}
              className="flex min-h-11 items-center justify-between gap-1.5 rounded-2xl border border-amber-200 bg-amber-50/50 px-3 py-2 text-left text-xs font-extrabold text-slate-800 transition hover:border-amber-400 hover:bg-amber-100/70"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 shrink-0 text-amber-800" />
                <span className="truncate">{item.label}</span>
              </span>
              {Boolean(item.badge && item.badge > 0) && (
                <span className="shrink-0 rounded-full bg-red-700 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Profile Sub-tabs (QR Payments & Master Settings Only) */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setBannerMsg(null);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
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
    </section>
  );
}
