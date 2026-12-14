import {
  Briefcase,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  IndianRupee,
  Link2,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Ruler,
  Sparkles,
  Sun,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import {
  computeBiodataCompleteness,
  doesWordMatchBilingualQuery,
  extractAdminSheetSerial,
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isFieldMissingValue,
  NOT_AVAILABLE_TEXT,
  parseMarriedAdminNote,
  parseRecycledAdminNote,
} from '../lib/biodataCompleteness';
import type { KarmaSubmission, Language } from '../types/models';

function HighlightText({ text, query }: { text: string; query?: string }) {
  const q = query?.trim();
  if (!q || !text) return <>{text}</>;
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, idx) =>
        !/^\s+$/.test(part) && doesWordMatchBilingualQuery(part, q) ? (
          <mark
            key={idx}
            className="rounded bg-amber-300 px-1 py-0.5 font-black text-slate-950 shadow-2xs"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

export interface HeritageBiodataCardProps {
  submission: KarmaSubmission;
  indexNumber?: number;
  lang: Language;
  variant?: 'directory' | 'poster';
  searchQuery?: string;
  canMasterEdit?: boolean;
  canDelete?: boolean;
  isLiked?: boolean;
  hasPendingCandidateUpdate?: boolean;
  onToggleLike?: (submission: KarmaSubmission) => void;
  onToggleMarried?: (submission: KarmaSubmission, nextMarried: boolean) => void;
  onSendUpdateLink?: (submission: KarmaSubmission, mode: 'whatsapp' | 'copy') => Promise<void> | void;
  onPreview?: (submission: KarmaSubmission) => void;
  onEditByMaster?: (submission: KarmaSubmission) => void;
  onApproveByAdmin?: (submission: KarmaSubmission) => void;
  onHoldByAdmin?: (submission: KarmaSubmission) => void;
  onRestoreFromRecycleBin?: (submission: KarmaSubmission) => void;
  onDeleteByMaster?: (submission: KarmaSubmission) => void;
}

export function HeritageBiodataCard({
  submission,
  indexNumber,
  lang,
  variant = 'directory',
  searchQuery,
  canMasterEdit = false,
  canDelete = false,
  isLiked = false,
  hasPendingCandidateUpdate = false,
  onToggleLike,
  onToggleMarried,
  onSendUpdateLink,
  onPreview,
  onEditByMaster,
  onApproveByAdmin,
  onHoldByAdmin,
  onRestoreFromRecycleBin,
  onDeleteByMaster,
}: HeritageBiodataCardProps) {
  const [linkCopiedToast, setLinkCopiedToast] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const m = submission.matrimonial;
  if (!m) return null;

  const isGroom = m.gender === 'groom';
  const palette = isGroom
    ? {
        cardSurface:
          'border-sky-300/90 bg-gradient-to-br from-[#f4f8ff] via-[#ebf2ff] to-[#e2edfe]',
        topTrim:
          'border-b border-sky-200/80 bg-gradient-to-r from-[#0b2c5d]/10 via-sky-100/75 to-[#0b2c5d]/10',
        photoFrame: 'border-sky-400/85 bg-[#f4f8ff]',
        ribbon:
          'border-sky-300/70 bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d]',
        identityBox: 'border-sky-200/80 bg-white/90',
        accentIcon: 'text-[#0b2c5d]',
        rowBorder: 'border-sky-200/65',
        sectionBorder: 'border-sky-200/80',
        footerBar: 'border-t border-sky-200/80 bg-sky-100/45',
        refColor: 'text-[#0b2c5d]/75',
        phoneText: 'text-[#0b2c5d] ring-sky-300 hover:bg-sky-50',
      }
    : {
        cardSurface:
          'border-rose-300/90 bg-gradient-to-br from-[#fff5f7] via-[#fdecf1] to-[#fbe1ea]',
        topTrim:
          'border-b border-rose-200/80 bg-gradient-to-r from-rose-900/10 via-rose-100/75 to-rose-900/10',
        photoFrame: 'border-rose-400/85 bg-[#fff5f7]',
        ribbon:
          'border-rose-300/70 bg-gradient-to-r from-rose-800 via-pink-700 to-rose-800',
        identityBox: 'border-rose-200/80 bg-white/90',
        accentIcon: 'text-rose-800',
        rowBorder: 'border-rose-200/65',
        sectionBorder: 'border-rose-200/80',
        footerBar: 'border-t border-rose-200/80 bg-rose-100/45',
        refColor: 'text-rose-900/75',
        phoneText: 'text-rose-900 ring-rose-300 hover:bg-rose-50',
      };

  const serialBadge =
    m.serialNo?.trim() || (indexNumber !== undefined ? String(indexNumber + 1).padStart(2, '0') : '01');
  const adminSheetSerial = extractAdminSheetSerial(submission);
  const recycleMeta = parseRecycledAdminNote(submission.adminNote);
  const marriedMeta = parseMarriedAdminNote(submission.adminNote);
  const isRecycledCard = submission.status === 'rejected' && recycleMeta.isRecycled;
  const isMarriedCard = submission.status === 'rejected' && marriedMeta.isMarried;
  const categoryLabel =
    lang === 'hi' ? (isGroom ? 'युवक परिचय' : 'युवती परिचय') : isGroom ? 'Groom Profile' : 'Bride Profile';

  const displayCandidateName = formatCandidateDisplayName(m.candidateName) || m.candidateName;
  const displayFatherName =
    lang === 'hi'
      ? formatFatherDisplayName(m.fatherName)
      : isFieldMissingValue(m.fatherName)
        ? 'Not Available'
        : formatFatherDisplayName(m.fatherName);

  const phoneParts = (m.contactPhone || '')
    .split(/[,/]/)
    .map((p) => p.trim())
    .filter((p) => p && !isFieldMissingValue(p));

  const displayOrNA = (val?: string) =>
    isFieldMissingValue(val) ? (lang === 'hi' ? NOT_AVAILABLE_TEXT : 'Not Available') : (val || '').trim();

  const completeness = computeBiodataCompleteness(m);

  const biodataRows: {
    key: string;
    labelHi: string;
    labelEn: string;
    value: string;
    icon: typeof User;
    fullSpan?: boolean;
  }[] = [
    ...(!isFieldMissingValue(m.motherName)
      ? [
          {
            key: 'mother',
            labelHi: 'माता का नाम',
            labelEn: 'Mother',
            value: displayOrNA(m.motherName),
            icon: Users,
            fullSpan: true,
          },
        ]
      : []),
    {
      key: 'dob',
      labelHi: 'जन्म तिथि',
      labelEn: 'DOB / Age',
      value: displayOrNA(m.dobOrAge),
      icon: Calendar,
    },
    {
      key: 'height',
      labelHi: 'कद (ऊंचाई)',
      labelEn: 'Height',
      value: displayOrNA(m.height),
      icon: Ruler,
    },
    ...(!isFieldMissingValue(m.complexion) || canMasterEdit
      ? [
          {
            key: 'complexion',
            labelHi: 'रंग',
            labelEn: 'Complexion',
            value: displayOrNA(m.complexion),
            icon: Sparkles,
          },
        ]
      : []),
    {
      key: 'mamaGotra',
      labelHi: 'मामा का गोत्र',
      labelEn: 'Mama Gotra',
      value: displayOrNA(m.mamaGotra),
      icon: Home,
    },
    {
      key: 'education',
      labelHi: 'शिक्षा',
      labelEn: 'Education',
      value: displayOrNA(m.education),
      icon: GraduationCap,
    },
    {
      key: 'income',
      labelHi: 'मासिक आय',
      labelEn: 'Monthly Income',
      value: displayOrNA(m.monthlyIncome),
      icon: IndianRupee,
    },
    {
      key: 'occupation',
      labelHi: 'व्यवसाय',
      labelEn: 'Occupation',
      value: displayOrNA(m.occupation),
      icon: Briefcase,
      fullSpan: true,
    },
    {
      key: 'address',
      labelHi: 'घर का पता',
      labelEn: 'Address',
      value: displayOrNA(m.cityState),
      icon: MapPin,
      fullSpan: true,
    },
  ];

  const isPoster = variant === 'poster';

  const resolvedPhotoUrl = resolveDirectoryPhotoUrl(m.photoUrl);

  return (
    <article
      data-testid="heritage-biodata-card"
      data-serial={canMasterEdit ? serialBadge : undefined}
      data-gender={m.gender}
      className={`relative flex h-full flex-col overflow-hidden rounded-3xl border-2 shadow-md ring-1 ring-amber-400/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl ${palette.cardSurface}`}
    >
      {/* Heritage Golden Top Accent Line */}
      <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400" />
      {/* Subtle Gender-Tinted Header Trim */}
      <div className={`px-4 py-2 ${palette.topTrim}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {canMasterEdit && (
              <span
                data-testid="sheet-serial-badge"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500 bg-white px-2.5 py-0.5 text-[11px] font-black text-[#0b2c5d] shadow-xs"
              >
                {adminSheetSerial
                  ? lang === 'hi'
                    ? `शीट क्र. ${adminSheetSerial}`
                    : `Sheet #${adminSheetSerial}`
                  : lang === 'hi'
                    ? `क्रमांक ${serialBadge}`
                    : `No. ${serialBadge}`}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-xs ${
                isGroom ? 'bg-[#0b2c5d]' : 'bg-rose-700'
              }`}
            >
              {categoryLabel}
            </span>
            {canMasterEdit && (
              <span
                data-testid="card-status-badge"
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  hasPendingCandidateUpdate
                    ? 'bg-amber-500 text-slate-950 ring-1 ring-amber-700/40'
                    : submission.status === 'approved'
                      ? 'bg-emerald-700 text-white'
                      : isMarriedCard
                        ? 'bg-rose-700 text-white'
                        : submission.status === 'rejected'
                          ? 'bg-red-700 text-white'
                          : 'bg-amber-400 text-amber-950'
                }`}
              >
                {hasPendingCandidateUpdate
                  ? lang === 'hi'
                    ? 'कैंडिडेट अपडेट पेंडिंग'
                    : 'Update Pending'
                  : submission.status === 'approved'
                    ? lang === 'hi'
                      ? 'स्वीकृत / लाइव'
                      : 'Approved'
                    : isMarriedCard
                      ? lang === 'hi'
                        ? 'विवाह हो गया (संपन्न)'
                        : 'Married'
                      : isRecycledCard
                        ? lang === 'hi'
                          ? 'रिसाइकिल बिन'
                          : 'Recycled'
                        : submission.status === 'rejected'
                          ? lang === 'hi'
                            ? 'अस्वीकृत'
                            : 'Rejected'
                          : lang === 'hi'
                            ? 'अप्रूवल लंबित'
                            : 'Pending'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {onToggleLike && !isRecycledCard && (
              <button
                type="button"
                data-testid={`like-profile-btn-${submission.id}`}
                aria-pressed={isLiked}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLike(submission);
                }}
                title={
                  isLiked
                    ? lang === 'hi'
                      ? 'पसंद से हटाएं'
                      : 'Remove from Liked'
                    : lang === 'hi'
                      ? 'पसंद / सेव करें'
                      : 'Like / Save Profile'
                }
                className={`inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-extrabold transition ${
                  isLiked
                    ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                    : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                <span>{isLiked ? (lang === 'hi' ? 'सेव्ड' : 'Saved') : lang === 'hi' ? 'पसंद' : 'Like'}</span>
              </button>
            )}
            {canMasterEdit && (
              <span
                data-testid="card-ref-code"
                className={`text-[10px] font-bold tracking-wide ${palette.refColor}`}
              >
                {submission.refCode}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area: Upper Hero (Photo + Name, Father, Gotra ONLY) + Lower Full-Width Details */}
      <div className="flex-1 space-y-3.5 p-4 sm:p-5">
        {/* Top Hero Strip */}
        <div
          data-testid="card-hero-row"
          className={`flex gap-3.5 sm:gap-4 ${
            isPoster ? 'flex-col items-center sm:flex-row sm:items-center' : 'flex-row items-center'
          }`}
        >
          {/* Portrait Container (4:5 Ratio — Edge-to-edge full bleed) */}
          <div
            className={`shrink-0 ${
              isPoster ? 'w-36 sm:w-40' : 'w-28 sm:w-32'
            }`}
          >
            <div
              data-testid="biodata-photo-slot"
              onClick={onPreview ? () => onPreview(submission) : undefined}
              className={`relative aspect-[4/5] w-full overflow-hidden rounded-2xl border-2 shadow-sm ${palette.photoFrame} ${
                onPreview ? 'cursor-pointer' : ''
              }`}
            >
              {resolvedPhotoUrl ? (
                  <img
                    src={resolvedPhotoUrl}
                    alt={displayCandidateName}
                    className="h-full w-full object-cover object-top"
                    loading="lazy"
                  />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-amber-400 bg-white/90 text-amber-800 shadow-inner">
                    <User className="h-6 w-6" />
                  </div>
                  <span className="mt-1.5 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                    {lang === 'hi' ? 'फ़ोटो प्रतीक्षित' : 'Photo Pending'}
                  </span>
                  <span className="mt-0.5 text-[9px] font-medium leading-tight text-amber-800/80">
                    {lang === 'hi' ? 'मास्टर एडमिन द्वारा अपलोड' : 'Upload by Master Admin'}
                  </span>
                </div>
              )}
              {m.galleryUrls && m.galleryUrls.length > 1 && (
                <span className="absolute right-1.5 bottom-1.5 rounded-full bg-slate-950/80 px-2 py-0.5 text-[10px] font-black text-amber-300 shadow">
                  +{m.galleryUrls.length - 1} {lang === 'hi' ? 'फ़ोटो' : 'more'}
                </span>
              )}
            </div>

            {canMasterEdit && !isRecycledCard && !isMarriedCard && onSendUpdateLink && (
              <div
                data-testid={`photo-update-link-strip-${submission.id}`}
                className="mt-1.5 space-y-1 rounded-xl border border-amber-300/90 bg-white/95 p-1.5 shadow-2xs"
              >
                <div className="flex items-center justify-center gap-1 text-[9px] font-extrabold text-[#0b2c5d]">
                  <Link2 className="h-2.5 w-2.5 shrink-0 text-amber-700" />
                  <span>{lang === 'hi' ? 'अपडेट लिंक (2 बार)' : 'Update Link (2x)'}</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    data-testid={`send-wa-link-btn-${submission.id}`}
                    disabled={linkBusy}
                    onClick={async (e) => {
                      e.stopPropagation();
                      setLinkBusy(true);
                      try {
                        await onSendUpdateLink(submission, 'whatsapp');
                      } finally {
                        setLinkBusy(false);
                      }
                    }}
                    title={lang === 'hi' ? 'WhatsApp पर नई 2-ओपन अपडेट लिंक भेजें' : 'Send fresh update link on WhatsApp'}
                    className="inline-flex h-7 items-center justify-center gap-0.5 rounded-lg bg-emerald-700 px-1.5 text-[10px] font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <MessageCircle className="h-2.5 w-2.5 shrink-0" />
                    <span>{lang === 'hi' ? 'भेजें' : 'Send'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`copy-update-link-btn-${submission.id}`}
                    disabled={linkBusy}
                    onClick={async (e) => {
                      e.stopPropagation();
                      setLinkBusy(true);
                      try {
                        await onSendUpdateLink(submission, 'copy');
                        setLinkCopiedToast(true);
                        setTimeout(() => setLinkCopiedToast(false), 2200);
                      } finally {
                        setLinkBusy(false);
                      }
                    }}
                    title={lang === 'hi' ? 'हर बार नई 2-ओपन अपडेट लिंक कॉपी करें' : 'Generate & copy fresh 2-open update link'}
                    className="inline-flex h-7 items-center justify-center gap-0.5 rounded-lg border border-amber-400 bg-amber-50 px-1.5 text-[10px] font-extrabold text-[#0b2c5d] transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    {linkCopiedToast ? (
                      <Check className="h-2.5 w-2.5 shrink-0 text-emerald-700" />
                    ) : (
                      <Copy className="h-2.5 w-2.5 shrink-0" />
                    )}
                    <span>{linkCopiedToast ? (lang === 'hi' ? 'कॉपी!' : 'Copied') : lang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Primary Identity Column: ONLY Name, Father Name & Gotra */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Gender-Styled Name Ribbon */}
            <div className={`rounded-xl border px-3.5 py-2 shadow-sm ${palette.ribbon}`}>
              <h3 className="break-words text-balance text-base font-black leading-snug tracking-wide text-white sm:text-lg">
                <HighlightText text={displayCandidateName} query={searchQuery} />
              </h3>
            </div>

            <div className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[13px] shadow-2xs sm:text-sm ${palette.identityBox}`}>
              <User className={`mt-0.5 h-4 w-4 shrink-0 ${palette.accentIcon}`} />
              <div className="min-w-0 flex-1">
                <span className="font-bold text-slate-600">
                  {lang === 'hi' ? 'पिता का नाम' : 'Father'}:{' '}
                </span>
                <span className="break-words font-extrabold text-slate-950">
                  <HighlightText text={displayFatherName} query={searchQuery} />
                </span>
              </div>
            </div>

            <div className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[13px] shadow-2xs sm:text-sm ${palette.identityBox}`}>
              <Sun className={`mt-0.5 h-4 w-4 shrink-0 ${palette.accentIcon}`} />
              <div className="min-w-0 flex-1">
                <span className="font-bold text-slate-600">
                  {lang === 'hi' ? 'गोत्र' : 'Gotra'}:{' '}
                </span>
                <span className="break-words font-extrabold text-slate-950">
                  <HighlightText text={displayOrNA(m.gotraOrKul)} query={searchQuery} />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Full-Width Structured Fields Grid */}
        <div
          data-testid="card-details-section"
          className={`space-y-2.5 border-t pt-3 ${palette.sectionBorder}`}
        >
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-2">
            {biodataRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.key}
                  className={`flex items-start gap-2 border-b pb-1.5 ${palette.rowBorder} ${
                    row.fullSpan ? 'sm:col-span-2' : ''
                  }`}
                >
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${palette.accentIcon}`} />
                  <dt className="shrink-0 font-bold text-slate-700">
                    {lang === 'hi' ? row.labelHi : row.labelEn}:
                  </dt>
                  <dd
                    className={`min-w-0 flex-1 break-words font-extrabold leading-snug text-slate-950 ${
                      row.key === 'address' || row.key === 'occupation' || row.key === 'education'
                        ? 'text-balance'
                        : ''
                    }`}
                  >
                    <HighlightText text={row.value} query={searchQuery} />
                  </dd>
                </div>
              );
            })}

            {/* Guardian Phone Row */}
            <div className={`flex flex-wrap items-center gap-2 border-b pb-1.5 sm:col-span-2 ${palette.rowBorder}`}>
              <Phone className={`h-4 w-4 shrink-0 ${palette.accentIcon}`} />
              <dt className="shrink-0 font-bold text-slate-700">
                {lang === 'hi' ? 'अभिभावक नं.' : 'Guardian No.'}:
              </dt>
              <dd className={`flex flex-wrap items-center gap-2 font-extrabold ${palette.accentIcon}`}>
                {phoneParts.length > 0 ? (
                  phoneParts.map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      onClick={(e) => e.stopPropagation()}
                      className={`inline-flex min-h-11 items-center rounded-xl bg-white/95 px-3 py-2 text-[13px] font-extrabold ring-1 ${palette.phoneText}`}
                    >
                      <HighlightText text={num} query={searchQuery} />
                    </a>
                  ))
                ) : (
                  <span className="font-semibold text-amber-900">
                    {lang === 'hi' ? NOT_AVAILABLE_TEXT : 'Not Available'}
                  </span>
                )}
              </dd>
            </div>
          </dl>

          {m.about && (!/^शीट क्रमांक/i.test(m.about.trim()) || canMasterEdit) && (
            <p className={`rounded-xl border bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-700 ${palette.sectionBorder}`}>
              {m.about}
            </p>
          )}
        </div>
      </div>

      {/* Admin Verification & Completeness Ratio Strip */}
      {canMasterEdit && (
        <div
          data-testid="card-completeness-strip"
          className={`border-t bg-white/85 px-3.5 py-2.5 ${palette.sectionBorder}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-[#0b2c5d]">
              {lang === 'hi'
                ? `पूर्णता: ${completeness.filled}/${completeness.total} (${completeness.percent}%)`
                : `Completeness: ${completeness.filled}/${completeness.total} (${completeness.percent}%)`}
            </span>
            {completeness.missingLabelsHi.length > 0 && (
              <span className="text-[11px] font-bold text-amber-900">
                {lang === 'hi' ? 'बाक़ी: ' : 'Pending: '}
                {(lang === 'hi' ? completeness.missingLabelsHi : completeness.missingLabelsEn).join(', ')}
              </span>
            )}
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-amber-100">
            <div
              className={`h-full transition-all ${
                completeness.isComplete ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
              style={{ width: `${completeness.percent}%` }}
            />
          </div>
          {submission.adminNote && !isRecycledCard && !isMarriedCard && (
            <p className="mt-1.5 text-[11px] font-semibold text-red-800">
              {lang === 'hi' ? 'सत्यापन नोट: ' : 'Note: '}
              {submission.adminNote}
            </p>
          )}
          {isMarriedCard && (
            <p className="mt-1.5 text-[11px] font-bold text-rose-800">
              {lang === 'hi' ? 'विवाह स्थिति: विवाह संपन्न' : 'Marriage Status: Married'}
              {marriedMeta.marriedAtIso
                ? ` • ${new Date(marriedMeta.marriedAtIso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN')}`
                : ''}
              {marriedMeta.remark ? ` (${marriedMeta.remark})` : ''}
            </p>
          )}
        </div>
      )}

      {/* Card Footer Actions */}
      {(onPreview || canMasterEdit || (canDelete && onDeleteByMaster)) && (
        <div className={`mt-auto flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 ${palette.footerBar}`}>
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(submission)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#0b2c5d]/25 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b2c5d] shadow-xs transition hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'पूरा कार्ड देखें' : 'View Full Card'}</span>
            </button>
          )}

          {(canMasterEdit || (canDelete && onDeleteByMaster)) && (
            <div className="flex flex-wrap items-center gap-2">
              {canMasterEdit && isRecycledCard && recycleMeta.deletedAtIso && (
                <div className="mb-1.5 flex w-full items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-900">
                  <span>
                    डिलीट तिथि:{' '}
                    {new Date(recycleMeta.deletedAtIso).toLocaleString('hi-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                  {recycleMeta.deletedBy && (
                    <span className="truncate text-[10px] font-semibold text-rose-700">
                      ({recycleMeta.deletedBy})
                    </span>
                  )}
                </div>
              )}

              {canMasterEdit && isRecycledCard && onRestoreFromRecycleBin && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRestoreFromRecycleBin(submission);
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'बहाल करें (Pending)' : 'Restore to Pending'}</span>
                </button>
              )}

              {canMasterEdit && !isRecycledCard && !isMarriedCard && submission.status !== 'approved' && onApproveByAdmin && (
                <button
                  type="button"
                  data-testid="admin-approve-card-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onApproveByAdmin(submission);
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'अप्रूव कर लाइव करें' : 'Approve & Publish'}</span>
                </button>
              )}

              {canDelete && !isRecycledCard && onToggleMarried && (
                <button
                  type="button"
                  data-testid={`master-married-btn-${submission.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMarried(submission, !isMarriedCard);
                  }}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold shadow-xs transition ${
                    isMarriedCard
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-600 hover:text-white'
                  }`}
                >
                  <HeartHandshake className="h-3.5 w-3.5" />
                  <span>
                    {isMarriedCard
                      ? lang === 'hi'
                        ? 'विवाह से वापस लाइव करें'
                        : 'Restore from Married'
                      : lang === 'hi'
                        ? 'विवाह हो गया'
                        : 'Mark Married'}
                  </span>
                </button>
              )}

              {canMasterEdit && submission.status === 'approved' && onHoldByAdmin && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHoldByAdmin(submission);
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-900 shadow-xs transition hover:bg-amber-50"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'पेंडिंग रखें' : 'Move to Pending'}</span>
                </button>
              )}

              {canMasterEdit && onEditByMaster && (
                <button
                  type="button"
                  data-testid="master-edit-biodata-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditByMaster(submission);
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0b2c5d] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#133c7a]"
                >
                  <Camera className="h-3.5 w-3.5 text-amber-300" />
                  <span>
                    {m.photoUrl
                      ? lang === 'hi'
                        ? 'संपादित करें / फ़ोटो'
                        : 'Edit / Photo'
                      : lang === 'hi'
                        ? 'संपादित करें / फ़ोटो जोड़ें'
                        : 'Edit / Add Photo'}
                  </span>
                </button>
              )}

              {canDelete && onDeleteByMaster && (
                <button
                  type="button"
                  data-testid="master-delete-biodata-btn"
                  aria-label={lang === 'hi' ? `${displayCandidateName} डिलीट करें` : `Delete ${displayCandidateName}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteByMaster(submission);
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-extrabold text-red-800 shadow-xs transition hover:bg-red-600 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {isRecycledCard
                      ? lang === 'hi'
                        ? 'स्थायी डिलीट'
                        : 'Delete Forever'
                      : lang === 'hi'
                        ? 'डिलीट'
                        : 'Delete'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
