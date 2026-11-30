import {
  Briefcase,
  Check,
  Clock,
  Copy,
  GraduationCap,
  Lock,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  fileToUploadUrl,
  getKarmaConfig,
  listApprovedMatrimonialDirectory,
  listUserPayments,
  submitKarmaPayment,
} from '../../lib/storeService';
import type { AppKarmaConfig, KarmaPayment, KarmaSubmission } from '../../types/models';

export function KarmaDirectoryPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, refreshUserProfile } = useAuth();
  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [userPayments, setUserPayments] = useState<KarmaPayment[]>([]);
  const [profiles, setProfiles] = useState<KarmaSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Payment form state
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copied, setCopied] = useState(false);

  // Directory filters
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'groom' | 'bride'>('all');
  const [selectedProfile, setSelectedProfile] = useState<KarmaSubmission | null>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);

  const isUnlocked = Boolean(user?.karmaDirectoryPaid || isKarmaAdmin);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await refreshUserProfile();
      const [cfg, pays] = await Promise.all([getKarmaConfig(), listUserPayments(user.uid)]);
      setConfig(cfg);
      setUserPayments(pays);
      if (user.karmaDirectoryPaid || isKarmaAdmin) {
        const dir = await listApprovedMatrimonialDirectory();
        setProfiles(dir);
      }
    } finally {
      setLoading(false);
    }
  };

  const currentUid = user?.uid;
  const paidFlag = Boolean(user?.karmaDirectoryPaid);
  useEffect(() => {
    if (!currentUid) return;
    let active = true;
    const paidOrAdmin = paidFlag || isKarmaAdmin;
    void (async () => {
      try {
        await refreshUserProfile();
        const [cfg, pays] = await Promise.all([getKarmaConfig(), listUserPayments(currentUid)]);
        if (!active) return;
        setConfig(cfg);
        setUserPayments(pays);
        if (paidOrAdmin) {
          const dir = await listApprovedMatrimonialDirectory();
          if (active) setProfiles(dir);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUid, paidFlag, isKarmaAdmin]);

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

  const filteredProfiles = profiles.filter((p) => {
    const m = p.matrimonial;
    if (!m) return false;
    if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.candidateName.toLowerCase().includes(q) ||
      m.cityState.toLowerCase().includes(q) ||
      m.education.toLowerCase().includes(q) ||
      m.gotraOrKul.toLowerCase().includes(q) ||
      m.occupation.toLowerCase().includes(q)
    );
  });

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
                    {latestPayment.adminNote || (lang === 'hi' ? 'कृपया सही विवरण पुनः भेजें।' : 'Please resubmit valid proof.')}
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
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-50"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? t.directory.copied : t.directory.copyUpi}</span>
                      </button>
                    </div>

                    <a
                      href={upiDeepLink}
                      className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-amber-700 sm:hidden"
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
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-4 text-center hover:bg-amber-50">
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
                    className="w-full rounded-2xl bg-gradient-to-r from-amber-600 to-red-800 py-3.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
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

  // UNLOCKED VERIFIED DIRECTORY VIEW
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{t.directory.heading}</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            {t.directory.unlockedBadge}
          </span>
        </div>

        {/* Search + Gender Filters */}
        <div className="mt-3 space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.directory.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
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
                className={`rounded-xl border py-1.5 text-xs font-bold transition ${
                  genderFilter === val
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredProfiles.length === 0 ? (
        <div className="rounded-3xl border border-amber-200 bg-white p-10 text-center text-sm text-slate-500">
          {t.directory.empty}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredProfiles.map((item) => {
            const m = item.matrimonial!;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedProfile(item)}
                className="flex flex-col rounded-3xl border border-amber-200 bg-white p-4 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  {m.photoUrl ? (
                    <img
                      src={m.photoUrl}
                      alt={m.candidateName}
                      className="h-16 w-16 shrink-0 rounded-2xl border border-amber-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                      <User className="h-7 w-7" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        m.gender === 'groom' ? 'bg-blue-100 text-blue-900' : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {m.gender === 'groom' ? t.directory.filterGroom : t.directory.filterBride}
                    </span>
                    <h3 className="mt-1 truncate text-sm font-extrabold text-slate-900">{m.candidateName}</h3>
                    <p className="text-xs font-medium text-amber-800">{m.dobOrAge}</p>
                  </div>
                </div>

                <div className="mt-3 space-y-1 border-t border-amber-100 pt-2.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5 truncate">
                    <GraduationCap className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{m.education}</span>
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <Briefcase className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{m.occupation}</span>
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{m.cityState}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Biodata Detail Dialog */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby="profile-detail-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelectedProfile(null);
        }}
        className="w-full max-w-md rounded-3xl bg-white p-0 shadow-2xl"
      >
        {selectedProfile?.matrimonial && (
          <div className="max-h-[85dvh] overflow-y-auto rounded-3xl border border-amber-200 bg-white p-5">
            <div className="flex items-start justify-between gap-2 border-b border-amber-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-amber-700">{selectedProfile.refCode}</span>
                <h1 id="profile-detail-title" className="text-lg font-extrabold text-slate-900">
                  {selectedProfile.matrimonial.candidateName}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'आयु / जन्मतिथि' : 'Age / DOB'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.dobOrAge}</dd>
              </div>
              {selectedProfile.matrimonial.height && (
                <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                  <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'ऊंचाई' : 'Height'}</dt>
                  <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.height}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'गोत्र / कुल' : 'Gotra / Kul'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.gotraOrKul}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'शिक्षा' : 'Education'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.education}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'व्यवसाय' : 'Occupation'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.occupation}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'पिता' : 'Father'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.fatherName}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'माता' : 'Mother'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.motherName}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'शहर व राज्य' : 'Location'}</dt>
                <dd className="text-right font-bold text-slate-900">{selectedProfile.matrimonial.cityState}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                <dt className="font-semibold text-slate-500">{lang === 'hi' ? 'संपर्क' : 'Phone'}</dt>
                <dd className="text-right font-extrabold text-amber-800">
                  <a
                    href={`tel:${selectedProfile.matrimonial.contactPhone}`}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {selectedProfile.matrimonial.contactPhone}
                  </a>
                </dd>
              </div>
              {selectedProfile.matrimonial.about && (
                <div className="rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-slate-700">
                  {selectedProfile.matrimonial.about}
                </div>
              )}
            </dl>
          </div>
        )}
      </dialog>
    </div>
  );
}
