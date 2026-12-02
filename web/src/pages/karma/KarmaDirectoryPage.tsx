import {
  Camera,
  Check,
  Clock,
  Copy,
  Lock,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { HeritageBiodataCard } from '../../components/HeritageBiodataCard';
import { MasterBiodataEditorModal } from '../../components/MasterBiodataEditorModal';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { computeBiodataCompleteness } from '../../lib/biodataCompleteness';
import { isStagingReadOnly } from '../../lib/firebase';
import {
  fileToUploadUrl,
  getKarmaConfig,
  listDirectorySubmissions,
  listUserPayments,
  moderateSubmission,
  submitKarmaPayment,
  syncDirectoryDatasetToFirestore,
} from '../../lib/storeService';
import type {
  AppKarmaConfig,
  KarmaPayment,
  KarmaSubmission,
  ModerationStatus,
} from '../../types/models';

export function KarmaDirectoryPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin, refreshUserProfile } = useAuth();
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [userPayments, setUserPayments] = useState<KarmaPayment[]>([]);
  const [profiles, setProfiles] = useState<KarmaSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Payment form state
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedRegisterLink, setCopiedRegisterLink] = useState(false);
  const [syncingDataset, setSyncingDataset] = useState(false);

  // Directory filters & progressive reveal
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'groom' | 'bride'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'incomplete'>('all');
  const [photoPendingOnly, setPhotoPendingOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [selectedProfile, setSelectedProfile] = useState<KarmaSubmission | null>(null);
  const [editingProfile, setEditingProfile] = useState<KarmaSubmission | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);

  const canManageDirectory = Boolean(isKarmaAdmin || isMasterAdmin);
  const isUnlocked = Boolean(user?.karmaDirectoryPaid || canManageDirectory);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await refreshUserProfile();
      const [cfg, pays] = await Promise.all([getKarmaConfig(), listUserPayments(user.uid)]);
      setConfig(cfg);
      setUserPayments(pays);
      if (user.karmaDirectoryPaid || canManageDirectory) {
        const dir = await listDirectorySubmissions(canManageDirectory);
        setProfiles(dir);
      }
    } finally {
      setLoading(false);
    }
  };

  const currentUid = user?.uid;
  const paidFlag = Boolean(user?.karmaDirectoryPaid);
  const refreshProfileRef = useRef(refreshUserProfile);
  useEffect(() => {
    refreshProfileRef.current = refreshUserProfile;
  }, [refreshUserProfile]);

  useEffect(() => {
    if (!currentUid) return;
    let active = true;
    const paidOrAdmin = paidFlag || canManageDirectory;
    void (async () => {
      try {
        await refreshProfileRef.current();
        const [cfg, pays] = await Promise.all([getKarmaConfig(), listUserPayments(currentUid)]);
        if (!active) return;
        setConfig(cfg);
        setUserPayments(pays);
        if (paidOrAdmin) {
          const dir = await listDirectorySubmissions(canManageDirectory);
          if (active) setProfiles(dir);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUid, paidFlag, canManageDirectory]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;
    if (selectedProfile && !dialog.open) dialog.showModal();
    else if (!selectedProfile && dialog.open) dialog.close();
  }, [selectedProfile]);

  const handleCopyUpi = () => {
    if (!config?.upiId) return;
    navigator.clipboard.writeText(config.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !config || !screenshotFile || !utrNumber.trim()) return;
    setSubmittingPayment(true);
    try {
      const screenshotUrl = await fileToUploadUrl(
        screenshotFile,
        `karma/uploads/${user.uid}/payments/${Date.now()}_${screenshotFile.name}`
      );
      await submitKarmaPayment({
        uid: user.uid,
        userEmail: user.email,
        userName: user.displayName,
        amount: config.directoryFeeInr,
        utrNumber: utrNumber.trim(),
        screenshotUrl,
      });
      setUtrNumber('');
      setScreenshotFile(null);
      await loadData();
    } finally {
      setSubmittingPayment(false);
    }
  };

  const latestPayment = userPayments[0];
  const hasPendingPayment = latestPayment?.status === 'pending';

  const handleCopyRegisterLink = () => {
    const baseUrl =
      typeof window !== 'undefined' && window.location.origin
        ? `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/+$/, '')}/register`
        : 'https://suryapunj.org/register';
    navigator.clipboard.writeText(baseUrl);
    setCopiedRegisterLink(true);
    setTimeout(() => setCopiedRegisterLink(false), 2000);
  };

  const handleRefreshDatasetSync = async () => {
    setSyncingDataset(true);
    setActionNotice(null);
    try {
      const res = await syncDirectoryDatasetToFirestore({ refreshExisting: true });
      setActionNotice(
        lang === 'hi'
          ? `डायरेक्टरी डेटासेट सिंक पूर्ण: ${res.created} नए जुड़े, ${res.updated} अपडेट हुए (कस्टम फ़ोटो सुरक्षित रहे)।`
          : `Dataset sync complete: ${res.created} created, ${res.updated} updated (custom photos preserved).`
      );
      await loadData();
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncingDataset(false);
    }
  };

  const handleQuickModerate = async (sub: KarmaSubmission, nextStatus: ModerationStatus) => {
    setActionNotice(null);
    try {
      await moderateSubmission(sub.id, nextStatus, sub.adminNote);
      setActionNotice(
        nextStatus === 'approved'
          ? lang === 'hi'
            ? `${sub.matrimonial?.candidateName} को स्वीकृत (लाइव) कर दिया गया।`
            : `${sub.matrimonial?.candidateName} approved and published.`
          : lang === 'hi'
            ? `${sub.matrimonial?.candidateName} को पेंडिंग समीक्षा कतार में रखा गया।`
            : `${sub.matrimonial?.candidateName} moved to pending review.`
      );
      await loadData();
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const filteredProfiles = profiles.filter((p) => {
    const m = p.matrimonial;
    if (!m) return false;
    if (!canManageDirectory && p.status !== 'approved') return false;
    if (canManageDirectory) {
      if (statusFilter === 'pending' && p.status !== 'pending') return false;
      if (statusFilter === 'approved' && p.status !== 'approved') return false;
      if (statusFilter === 'incomplete' && computeBiodataCompleteness(m).isComplete) return false;
    }
    if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
    if (photoPendingOnly && m.photoUrl) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.candidateName.toLowerCase().includes(q) ||
      (canManageDirectory && (m.serialNo || '').toLowerCase().includes(q)) ||
      m.fatherName.toLowerCase().includes(q) ||
      m.cityState.toLowerCase().includes(q) ||
      m.education.toLowerCase().includes(q) ||
      m.gotraOrKul.toLowerCase().includes(q) ||
      (m.mamaGotra || '').toLowerCase().includes(q) ||
      m.occupation.toLowerCase().includes(q)
    );
  });

  const missingPhotoCount = profiles.filter((p) => !p.matrimonial?.photoUrl).length;
  const approvedCount = profiles.filter((p) => p.status === 'approved').length;
  const pendingCount = profiles.filter((p) => p.status === 'pending').length;
  const incompleteCount = profiles.filter(
    (p) => !computeBiodataCompleteness(p.matrimonial).isComplete
  ).length;

  if (loading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-amber-100/60" />;
  }

  // LOCKED PAYWALL VIEW
  if (!isUnlocked) {
    const upiDeepLink = config
      ? `upi://pay?pa=${encodeURIComponent(config.upiId)}&pn=${encodeURIComponent(config.upiName)}&am=${config.directoryFeeInr}&cu=INR`
      : '#';

    return (
      <div className="space-y-4">
        <section className="overflow-hidden rounded-3xl border-2 border-amber-300 bg-white shadow-lg">
          <div className="bg-gradient-to-r from-red-900 via-red-800 to-amber-700 p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Lock className="h-6 w-6 text-amber-200" />
              </div>
              <div>
                <h2 className="text-base font-extrabold sm:text-lg">{t.directory.lockedTitle}</h2>
                <p className="mt-0.5 text-xs text-amber-100">{t.directory.heading}</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-amber-50">{t.directory.lockedDesc}</p>
            <div
              data-testid="paywall-sla-badge"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-white/15 px-3 py-1 text-[11px] font-extrabold text-amber-100"
            >
              <Clock className="h-3.5 w-3.5 text-amber-200" />
              <span>
                {lang === 'hi'
                  ? 'पेमेंट वेरिफिकेशन के बाद 2 घंटे के भीतर अनलॉक'
                  : 'Unlocks live within 2 hours after payment verification'}
              </span>
            </div>
          </div>

          <div className="space-y-5 p-5">
            {hasPendingPayment ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-center">
                <Clock className="mx-auto mb-2 h-9 w-9 text-amber-600" />
                <h3 className="text-sm font-extrabold text-amber-950">{t.directory.pendingTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">{t.directory.pendingDesc}</p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs">
                  <span>UTR: {latestPayment.utrNumber}</span>
                  <span>•</span>
                  <span>₹{latestPayment.amount}</span>
                </div>
              </div>
            ) : (
              <>
                {latestPayment?.status === 'rejected' && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    <strong>{lang === 'hi' ? 'पिछला भुगतान अस्वीकृत:' : 'Previous payment rejected:'}</strong>{' '}
                    {latestPayment.adminNote ||
                      (lang === 'hi' ? 'कृपया सही विवरण पुनः भेजें।' : 'Please resubmit valid proof.')}
                  </div>
                )}

                {/* QR Code Card */}
                {config && (
                  <div className="flex flex-col items-center rounded-3xl border border-amber-200 bg-amber-50/50 p-4 text-center">
                    <span className="text-xs font-bold text-slate-600">{t.directory.feeLabel}</span>
                    <div className="mt-0.5 text-2xl font-black text-red-900">₹{config.directoryFeeInr}</div>

                    <div className="mt-3 rounded-2xl border border-amber-200 bg-white p-3 shadow-sm">
                      <img
                        src={config.qrImageUrl}
                        alt="UPI QR Code"
                        className="h-44 w-44 object-contain"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-xs">
                        {t.directory.upiIdLabel}: {config.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-50"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? t.directory.copied : t.directory.copyUpi}</span>
                      </button>
                    </div>

                    <a
                      href={upiDeepLink}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-amber-700 sm:hidden"
                    >
                      {lang === 'hi' ? 'UPI ऐप से भुगतान करें' : 'Open UPI App to Pay'}
                    </a>
                  </div>
                )}

                {/* Payment Verification Proof Form */}
                <form onSubmit={handlePaymentSubmit} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {t.directory.utrLabel} *
                    </label>
                    <input
                      required
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                      placeholder="e.g. 432910847291"
                      className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <label className="flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-4 text-center hover:bg-amber-50">
                    <Upload className="mb-1 h-5 w-5 text-amber-700" />
                    <span className="text-xs font-bold text-amber-950">
                      {screenshotFile ? screenshotFile.name : `${t.directory.screenshotLabel} *`}
                    </span>
                    <input
                      required
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="min-h-11 w-full rounded-2xl bg-gradient-to-r from-amber-600 to-red-800 py-3.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
                  >
                    {submittingPayment
                      ? lang === 'hi'
                        ? 'भेजा जा रहा है...'
                        : 'Submitting...'
                      : t.directory.submitPaymentBtn}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    );
  }

  // UNLOCKED ROYAL CREAM HERITAGE DIRECTORY VIEW
  return (
    <div className="space-y-4">
      {/* Official Royal Sammelan Nirdeshika Header */}
      <section className="overflow-hidden rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] p-5 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-0.5 text-[11px] font-extrabold text-amber-200">
            <Sparkles className="h-3 w-3" />
            {lang === 'hi'
              ? 'कर्म • क्षत्रिय राजपूत एकता सम्मेलन 2026'
              : 'Karm • Kshatriya Rajput Ekta Sammelan 2026'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold text-emerald-100 ring-1 ring-emerald-300/50">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            {t.directory.unlockedBadge}
          </span>
        </div>

        <h2 className="mt-2.5 text-center text-xl font-black tracking-wide text-amber-300 sm:text-2xl">
          {lang === 'hi' ? 'विवाह परिचय निर्देशिका' : 'Vivah Parichay Nirdeshika'}
        </h2>
        <p className="mt-1 text-center text-xs text-slate-100">
          {canManageDirectory
            ? lang === 'hi'
              ? `लाइव (स्वीकृत): ${approvedCount} • समीक्षा लंबित: ${pendingCount} • कुल डेटाबेस: ${profiles.length}`
              : `Live: ${approvedCount} • Pending Review: ${pendingCount} • Total Database: ${profiles.length}`
            : lang === 'hi'
              ? `कुल स्वीकृत प्रोफ़ाइल: ${approvedCount} • पूर्ण पारिवारिक बायोडाटा सहित`
              : `Verified Profiles: ${approvedCount} • Complete Family Biodata Directory`}
        </p>

        {canManageDirectory && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleCopyRegisterLink}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-300/60 bg-white/15 px-3 py-1.5 text-xs font-extrabold text-amber-100 transition hover:bg-white/25"
            >
              {copiedRegisterLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Share2 className="h-3.5 w-3.5 text-amber-200" />
              )}
              <span>
                {copiedRegisterLink
                  ? lang === 'hi'
                    ? 'पब्लिक पंजीयन लिंक कॉपी हुआ!'
                    : 'Public /register Link Copied!'
                  : lang === 'hi'
                    ? 'पब्लिक पंजीयन लिंक कॉपी करें (/register)'
                    : 'Copy Public Registration Link (/register)'}
              </span>
            </button>

            {isMasterAdmin && !isStagingReadOnly && (
              <button
                type="button"
                disabled={syncingDataset}
                onClick={handleRefreshDatasetSync}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-[#0b2c5d] shadow-xs transition hover:bg-amber-300 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingDataset ? 'animate-spin' : ''}`} />
                <span>
                  {syncingDataset
                    ? lang === 'hi'
                      ? 'सिंक हो रहा है...'
                      : 'Syncing...'
                    : lang === 'hi'
                      ? '97 प्रविष्टियाँ रिफ़्रेश सिंक'
                      : 'Refresh Sync 97 Profiles'}
                </span>
              </button>
            )}
          </div>
        )}

        {actionNotice && (
          <div
            role="status"
            className="mt-3 rounded-xl border border-amber-300 bg-white/95 px-3 py-2 text-center text-xs font-extrabold text-[#0b2c5d]"
          >
            {actionNotice}
          </div>
        )}

        {/* Search & Filters */}
        <div className="mt-4 space-y-2.5 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-inner">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.directory.searchPlaceholder}
              className="min-h-11 w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-600"
            />
          </div>

          {canManageDirectory && (
            <div data-testid="admin-status-filter-row" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['all', lang === 'hi' ? `सभी (${profiles.length})` : `All (${profiles.length})`],
                  ['pending', lang === 'hi' ? `लंबित (${pendingCount})` : `Pending (${pendingCount})`],
                  ['approved', lang === 'hi' ? `स्वीकृत (${approvedCount})` : `Approved (${approvedCount})`],
                  ['incomplete', lang === 'hi' ? `अपूर्ण <100% (${incompleteCount})` : `Incomplete (${incompleteCount})`],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatusFilter(val)}
                  className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-extrabold transition ${
                    statusFilter === val
                      ? 'border-amber-700 bg-amber-600 text-white'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950 hover:bg-amber-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div className="grid flex-1 grid-cols-3 gap-2">
              {(
                [
                  ['all', t.directory.filterAll],
                  ['groom', t.directory.filterGroom],
                  ['bride', t.directory.filterBride],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGenderFilter(val)}
                  className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-extrabold transition ${
                    genderFilter === val
                      ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {canManageDirectory && (
              <button
                type="button"
                onClick={() => setPhotoPendingOnly((prev) => !prev)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                  photoPendingOnly
                    ? 'border-amber-700 bg-amber-600 text-white'
                    : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>
                  {lang === 'hi'
                    ? `फ़ोटो प्रतीक्षित (${missingPhotoCount})`
                    : `Photo Pending (${missingPhotoCount})`}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {filteredProfiles.length === 0 ? (
        <div className="rounded-3xl border-2 border-amber-300 bg-[#fdf8eb] p-10 text-center text-sm font-bold text-slate-600">
          {t.directory.empty}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {(search.trim() || photoPendingOnly || statusFilter !== 'all'
              ? filteredProfiles
              : filteredProfiles.slice(0, visibleCount)
            ).map((item, idx) => (
              <HeritageBiodataCard
                key={item.id}
                submission={item}
                indexNumber={idx}
                lang={lang}
                variant="directory"
                canMasterEdit={canManageDirectory}
                onPreview={setSelectedProfile}
                onEditByMaster={setEditingProfile}
                onApproveByAdmin={(sub) => void handleQuickModerate(sub, 'approved')}
                onHoldByAdmin={(sub) => void handleQuickModerate(sub, 'pending')}
              />
            ))}
          </div>

          {!search.trim() && !photoPendingOnly && statusFilter === 'all' && visibleCount < filteredProfiles.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 20)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-[#0b2c5d] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#133c7a]"
              >
                {lang === 'hi'
                  ? `अगली 20 प्रोफ़ाइल देखें (${visibleCount} / ${filteredProfiles.length})`
                  : `Load 20 More (${visibleCount} / ${filteredProfiles.length})`}
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredProfiles.length)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 border-amber-400 bg-[#fdf8eb] px-5 py-2.5 text-xs font-extrabold text-[#0b2c5d] shadow-xs hover:bg-amber-100"
              >
                {lang === 'hi'
                  ? `सभी ${filteredProfiles.length} प्रोफ़ाइल देखें`
                  : `View All ${filteredProfiles.length} Profiles`}
              </button>
            </div>
          )}
        </>
      )}

      {/* Official Organizers Footer Banner Matching Heritage Posters */}
      <footer className="rounded-3xl border-2 border-amber-400/70 bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] px-4 py-3.5 text-center text-white shadow-md">
        <p className="text-xs font-extrabold text-amber-200 sm:text-sm">
          {lang === 'hi'
            ? 'आयोजक — जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर एवं क्षत्रिय राजपूत एकता मंच, जिला बुरहानपुर'
            : 'Organizers — Jayatu Surya Punj Jan Kalyan Sanstha, Shahpur & Kshatriya Rajput Ekta Manch, Dist. Burhanpur'}
        </p>
      </footer>

      {/* Vertical Cream Poster Detail Preview Dialog */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby="profile-detail-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelectedProfile(null);
        }}
        className="w-full max-w-xl rounded-3xl bg-transparent p-0 shadow-2xl"
      >
        {selectedProfile && (
          <div className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-white p-2 sm:p-3">
            <div className="mb-2 flex items-center justify-between gap-2 px-2 pt-1">
              <h1 id="profile-detail-title" className="text-sm font-black text-[#0b2c5d]">
                {lang === 'hi'
                  ? 'विवाह परिचय निर्देशिका — पूर्ण कार्ड प्रीव्यू'
                  : 'Vivah Parichay — Full Poster Preview'}
              </h1>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <HeritageBiodataCard
              submission={selectedProfile}
              lang={lang}
              variant="poster"
              canMasterEdit={canManageDirectory}
              onEditByMaster={(sub) => {
                setSelectedProfile(null);
                setEditingProfile(sub);
              }}
              onApproveByAdmin={(sub) => {
                setSelectedProfile(null);
                void handleQuickModerate(sub, 'approved');
              }}
              onHoldByAdmin={(sub) => {
                setSelectedProfile(null);
                void handleQuickModerate(sub, 'pending');
              }}
            />
          </div>
        )}
      </dialog>

      {/* Admin & Master Admin Photo, Not-Available & Approval Modal */}
      {canManageDirectory && (
        <MasterBiodataEditorModal
          submission={editingProfile}
          lang={lang}
          onClose={() => setEditingProfile(null)}
          onSaved={loadData}
        />
      )}
    </div>
  );
}
