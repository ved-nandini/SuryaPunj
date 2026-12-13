import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Share2,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MasterBiodataEditorModal } from '../../components/MasterBiodataEditorModal';
import { RegistrationFormPanel } from '../../components/RegistrationFormPanel';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { computeBiodataCompleteness, formatCandidateDisplayName } from '../../lib/biodataCompleteness';
import {
  deleteKarmaSubmission,
  listAllSubmissionsForAdmin,
  moderateSubmission,
} from '../../lib/storeService';
import type { KarmaSubmission, ModerationStatus, SubmissionType } from '../../types/models';

export function KarmaFormsPage() {
  const { lang, t } = useLanguage();
  const { isKarmaAdmin, isMasterAdmin, realIsMasterAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [copiedLink, setCopiedLink] = useState(false);

  const requestedType = searchParams.get('type') as SubmissionType | null;
  const validTypes: SubmissionType[] = ['matrimonial', 'meritorious_student', 'samaj_gaurav', 'enquiry'];
  const initialFormType: SubmissionType =
    requestedType && validTypes.includes(requestedType) ? requestedType : 'matrimonial';

  const canModerate = Boolean(isKarmaAdmin || isMasterAdmin);
  const canDelete = Boolean(realIsMasterAdmin && isMasterAdmin);

  const [submissions, setSubmissions] = useState<KarmaSubmission[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all' | 'approved'>('pending');
  const [typeFilter, setTypeFilter] = useState<'all' | SubmissionType>('all');
  const [editingSubmission, setEditingSubmission] = useState<KarmaSubmission | null>(null);
  const [queueNotice, setQueueNotice] = useState<string | null>(null);

  const loadSubmissions = useCallback(async () => {
    if (!canModerate) return;
    setLoadingQueue(true);
    try {
      const data = await listAllSubmissionsForAdmin();
      setSubmissions(data);
    } catch (err) {
      setQueueNotice(err instanceof Error ? err.message : 'Failed to load submissions.');
    } finally {
      setLoadingQueue(false);
    }
  }, [canModerate]);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  const handleCopyPublicLink = () => {
    const shareUrl =
      typeof window !== 'undefined' && window.location.origin
        ? `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/+$/, '')}/register`
        : 'https://suryapunj.org/register';
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleModerate = async (sub: KarmaSubmission, nextStatus: ModerationStatus) => {
    try {
      await moderateSubmission(sub.id, nextStatus);
      setQueueNotice(
        nextStatus === 'approved'
          ? lang === 'hi'
            ? `${sub.refCode} स्वीकृत कर दिया गया।`
            : `${sub.refCode} approved.`
          : lang === 'hi'
            ? `${sub.refCode} अस्वीकृत किया गया।`
            : `${sub.refCode} rejected.`
      );
      await loadSubmissions();
    } catch (err) {
      setQueueNotice(err instanceof Error ? err.message : 'Moderation failed.');
    }
  };

  const handleDelete = async (sub: KarmaSubmission) => {
    if (!canDelete) return;
    try {
      await deleteKarmaSubmission(sub.id);
      setSubmissions((prev) => prev.filter((item) => item.id !== sub.id));
      setQueueNotice(lang === 'hi' ? `${sub.refCode} डिलीट किया गया।` : `${sub.refCode} deleted.`);
    } catch (err) {
      setQueueNotice(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const visibleQueue = submissions.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (typeFilter !== 'all' && s.formType !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-4 py-2.5 text-xs">
        <span className="font-bold text-amber-950">
          {lang === 'hi'
            ? 'बिना लॉगिन त्वरित पंजीयन शेयर करने हेतु पब्लिक लिंक:'
            : 'Shareable direct no-login registration link:'}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {isMasterAdmin && (
            <>
              <button
                type="button"
                onClick={() => navigate('/karma/directory?section=medhavi')}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#7c1218]/30 bg-white px-3 py-1.5 text-xs font-extrabold text-[#7c1218] shadow-xs hover:bg-amber-100"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>{lang === 'hi' ? 'मेधावी छात्र (21)' : 'Medhavi List (21)'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/karma/directory?section=samaj_gaurav')}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#7c1218]/30 bg-white px-3 py-1.5 text-xs font-extrabold text-[#7c1218] shadow-xs hover:bg-amber-100"
              >
                <Award className="h-3.5 w-3.5" />
                <span>{lang === 'hi' ? 'समाज गौरव (38)' : 'Samaj Gaurav (38)'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleCopyPublicLink}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0b2c5d] shadow-xs hover:bg-amber-100"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Share2 className="h-3.5 w-3.5 text-amber-700" />}
            <span>
              {copiedLink
                ? lang === 'hi'
                  ? 'लिंक कॉपी हुआ!'
                  : 'Link Copied!'
                : lang === 'hi'
                  ? 'शेयर लिंक कॉपी करें (/register)'
                  : 'Copy Public Link (/register)'}
            </span>
          </button>
        </div>
      </div>

      <RegistrationFormPanel
        allowGuest={false}
        initialType={initialFormType}
        requirePhotoForMatrimonial
        onSubmitted={loadSubmissions}
      />

      {/* In-Page Forms & Samman Moderation Queue (Admin / Master Admin) */}
      {canModerate && (
        <section
          data-testid="forms-inpage-moderation-section"
          className="space-y-3 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-red-800" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  {lang === 'hi'
                    ? `फॉर्म / सम्मान आवेदन समीक्षा कतार (${pendingCount} लंबित)`
                    : `Forms & Honour Approval Queue (${pendingCount} pending)`}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'यहीं से सीधे आवेदन, मेधावी छात्र, समाज गौरव व विवाह प्रविष्टियों को अप्रूव या रिजेक्ट करें'
                    : 'Approve, reject, or manage all submitted forms directly here'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['pending', lang === 'hi' ? `लंबित (${pendingCount})` : `Pending (${pendingCount})`],
                  ['all', lang === 'hi' ? `सभी (${submissions.length})` : `All (${submissions.length})`],
                  ['approved', lang === 'hi' ? 'स्वीकृत' : 'Approved'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatusFilter(val)}
                  className={`min-h-10 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    statusFilter === val
                      ? 'bg-red-800 text-white shadow-xs'
                      : 'border border-amber-200 bg-amber-50/60 text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | SubmissionType)}
              aria-label={lang === 'hi' ? 'आवेदन श्रेणी' : 'Form category'}
              className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold outline-none focus:border-amber-500"
            >
              <option value="all">{lang === 'hi' ? 'सभी श्रेणियाँ' : 'All Categories'}</option>
              <option value="matrimonial">{t.forms.categories.matrimonial}</option>
              <option value="meritorious_student">{t.forms.categories.meritorious_student}</option>
              <option value="samaj_gaurav">{t.forms.categories.samaj_gaurav}</option>
              <option value="enquiry">{t.forms.categories.enquiry}</option>
            </select>
          </div>

          {queueNotice && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
              {queueNotice}
            </div>
          )}

          {loadingQueue ? (
            <div className="h-28 animate-pulse rounded-2xl bg-amber-50" />
          ) : visibleQueue.length === 0 ? (
            <p className="rounded-2xl border border-amber-100 bg-amber-50/30 p-5 text-center text-xs text-slate-500">
              {t.admin.emptyQueue}
            </p>
          ) : (
            <div className="space-y-2.5">
              {visibleQueue.map((s) => {
                const rawName =
                  s.matrimonial?.candidateName ||
                  s.studentAward?.studentName ||
                  s.samajGaurav?.nomineeName ||
                  s.enquiry?.fullName ||
                  s.refCode;
                const title = s.matrimonial
                  ? formatCandidateDisplayName(rawName) || rawName
                  : rawName;
                const summary = s.matrimonial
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
                    className="space-y-2 rounded-2xl border border-amber-200/80 bg-amber-50/25 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-amber-800">
                          {s.refCode} • {t.forms.categories[s.formType]}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-extrabold text-slate-900">{title}</h4>
                          {comp && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                comp.isComplete
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-amber-100 text-amber-950'
                              }`}
                            >
                              {comp.percent}% ({comp.filled}/{comp.total})
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">{summary}</p>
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
                      {s.formType === 'matrimonial' && s.matrimonial && (
                        <button
                          type="button"
                          onClick={() => setEditingSubmission(s)}
                          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl bg-[#0b2c5d] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#133c7a]"
                        >
                          <Camera className="h-3.5 w-3.5 text-amber-300" />
                          <span>{lang === 'hi' ? 'संपादित / फ़ोटो' : 'Edit / Photo'}</span>
                        </button>
                      )}
                      {s.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => void handleModerate(s, 'approved')}
                          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{t.admin.approve}</span>
                        </button>
                      )}
                      {s.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void handleModerate(s, 'rejected')}
                          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{t.admin.reject}</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(s)}
                          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{lang === 'hi' ? 'डिलीट' : 'Delete'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <MasterBiodataEditorModal
            submission={editingSubmission}
            lang={lang}
            canDelete={canDelete}
            onClose={() => setEditingSubmission(null)}
            onSaved={loadSubmissions}
            onDelete={(sub) => void handleDelete(sub)}
          />
        </section>
      )}
    </div>
  );
}
