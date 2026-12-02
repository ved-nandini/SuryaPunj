import {
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Home,
  IndianRupee,
  MapPin,
  Phone,
  Ruler,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import {
  computeBiodataCompleteness,
  isFieldMissingValue,
  NOT_AVAILABLE_TEXT,
} from '../lib/biodataCompleteness';
import type { KarmaSubmission, Language } from '../types/models';

export interface HeritageBiodataCardProps {
  submission: KarmaSubmission;
  indexNumber?: number;
  lang: Language;
  variant?: 'directory' | 'poster';
  canMasterEdit?: boolean;
  onPreview?: (submission: KarmaSubmission) => void;
  onEditByMaster?: (submission: KarmaSubmission) => void;
  onApproveByAdmin?: (submission: KarmaSubmission) => void;
  onHoldByAdmin?: (submission: KarmaSubmission) => void;
}

export function HeritageBiodataCard({
  submission,
  indexNumber,
  lang,
  variant = 'directory',
  canMasterEdit = false,
  onPreview,
  onEditByMaster,
  onApproveByAdmin,
  onHoldByAdmin,
}: HeritageBiodataCardProps) {
  const m = submission.matrimonial;
  if (!m) return null;

  const isGroom = m.gender === 'groom';
  const serialBadge =
    m.serialNo?.trim() || (indexNumber !== undefined ? String(indexNumber + 1).padStart(2, '0') : '01');
  const categoryLabel =
    lang === 'hi' ? (isGroom ? 'वर परिचय' : 'वधू परिचय') : isGroom ? 'Groom Profile' : 'Bride Profile';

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
    {
      key: 'complexion',
      labelHi: 'रंग',
      labelEn: 'Complexion',
      value: displayOrNA(m.complexion),
      icon: Sparkles,
    },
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
      className="relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#fdf8eb] via-[#fbf2dc] to-[#f6e8c8] shadow-md transition hover:shadow-lg"
    >
      {/* Subtle Golden Inner Trim */}
      <div className="border-b border-amber-300/70 bg-gradient-to-r from-[#0b2c5d]/5 via-amber-100/60 to-[#0b2c5d]/5 px-4 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {canMasterEdit && (
              <span
                data-testid="sheet-serial-badge"
                className="inline-flex items-center rounded-lg border border-amber-500 bg-white px-2.5 py-0.5 text-[11px] font-black text-[#0b2c5d] shadow-xs"
              >
                {lang === 'hi' ? `क्रमांक ${serialBadge}` : `No. ${serialBadge}`}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-xs ${
                isGroom ? 'bg-[#0b2c5d]' : 'bg-rose-800'
              }`}
            >
              {categoryLabel}
            </span>
            {canMasterEdit && (
              <span
                data-testid="card-status-badge"
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  submission.status === 'approved'
                    ? 'bg-emerald-700 text-white'
                    : submission.status === 'rejected'
                      ? 'bg-red-700 text-white'
                      : 'bg-amber-400 text-amber-950'
                }`}
              >
                {submission.status === 'approved'
                  ? lang === 'hi'
                    ? 'स्वीकृत / लाइव'
                    : 'Approved'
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
          {canMasterEdit && (
            <span
              data-testid="card-ref-code"
              className="text-[10px] font-bold tracking-wide text-amber-900/75"
            >
              {submission.refCode}
            </span>
          )}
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
              className={`relative aspect-[4/5] w-full overflow-hidden rounded-2xl border-2 border-amber-500/85 bg-[#fdf8eb] shadow-sm ${
                onPreview ? 'cursor-pointer' : ''
              }`}
            >
              {resolvedPhotoUrl ? (
                <img
                  src={resolvedPhotoUrl}
                  alt={m.candidateName}
                  className="h-full w-full scale-[1.03] object-cover object-top"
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
            </div>
          </div>

          {/* Right Primary Identity Column: ONLY Name, Father Name & Gotra */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Royal Navy Name Ribbon */}
            <div className="rounded-xl border border-amber-400/70 bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] px-3.5 py-2 shadow-sm">
              <h3 className="break-words text-base font-black leading-snug tracking-wide text-white sm:text-lg">
                {m.candidateName}
              </h3>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-white/85 px-3 py-2 text-[13px] shadow-2xs sm:text-sm">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#0b2c5d]" />
              <div className="min-w-0 flex-1">
                <span className="font-bold text-slate-600">
                  {lang === 'hi' ? 'पिता का नाम' : 'Father'}:{' '}
                </span>
                <span className="break-words font-extrabold text-slate-950">
                  {displayOrNA(m.fatherName)}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-white/85 px-3 py-2 text-[13px] shadow-2xs sm:text-sm">
              <Sun className="mt-0.5 h-4 w-4 shrink-0 text-[#0b2c5d]" />
              <div className="min-w-0 flex-1">
                <span className="font-bold text-slate-600">
                  {lang === 'hi' ? 'गोत्र' : 'Gotra'}:{' '}
                </span>
                <span className="break-words font-extrabold text-slate-950">
                  {displayOrNA(m.gotraOrKul)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Full-Width Structured Fields Grid */}
        <div
          data-testid="card-details-section"
          className="space-y-2.5 border-t border-amber-300/70 pt-3"
        >
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-2">
            {biodataRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.key}
                  className={`flex items-start gap-2 border-b border-amber-300/45 pb-1.5 ${
                    row.fullSpan ? 'sm:col-span-2' : ''
                  }`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0b2c5d]" />
                  <dt className="shrink-0 font-bold text-slate-700">
                    {lang === 'hi' ? row.labelHi : row.labelEn}:
                  </dt>
                  <dd className="min-w-0 flex-1 break-words font-extrabold text-slate-950">
                    {row.value}
                  </dd>
                </div>
              );
            })}

            {/* Guardian Phone Row */}
            <div className="flex flex-wrap items-center gap-2 border-b border-amber-300/45 pb-1.5 sm:col-span-2">
              <Phone className="h-4 w-4 shrink-0 text-[#0b2c5d]" />
              <dt className="shrink-0 font-bold text-slate-700">
                {lang === 'hi' ? 'अभिभावक नं.' : 'Guardian No.'}:
              </dt>
              <dd className="flex flex-wrap items-center gap-2 font-extrabold text-[#0b2c5d]">
                {phoneParts.length > 0 ? (
                  phoneParts.map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex min-h-11 items-center rounded-xl bg-white/95 px-3 py-2 text-[13px] font-extrabold text-[#0b2c5d] ring-1 ring-amber-300 hover:bg-amber-50"
                    >
                      {num}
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
            <p className="rounded-xl border border-amber-300/60 bg-white/75 px-3 py-2 text-xs leading-relaxed text-slate-700">
              {m.about}
            </p>
          )}
        </div>
      </div>

      {/* Admin Verification & Completeness Ratio Strip */}
      {canMasterEdit && (
        <div
          data-testid="card-completeness-strip"
          className="border-t border-amber-300/60 bg-white/80 px-3.5 py-2.5"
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
          {submission.adminNote && (
            <p className="mt-1.5 text-[11px] font-semibold text-red-800">
              {lang === 'hi' ? 'सत्यापन नोट: ' : 'Note: '}
              {submission.adminNote}
            </p>
          )}
        </div>
      )}

      {/* Card Footer Actions */}
      {(onPreview || canMasterEdit) && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/70 bg-amber-100/50 px-3.5 py-2.5">
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(submission)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#0b2c5d]/25 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b2c5d] shadow-xs transition hover:bg-amber-50"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'पूरा कार्ड देखें' : 'View Full Card'}</span>
            </button>
          )}

          {canMasterEdit && (
            <div className="flex flex-wrap items-center gap-2">
              {submission.status !== 'approved' && onApproveByAdmin && (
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

              {submission.status === 'approved' && onHoldByAdmin && (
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

              {onEditByMaster && (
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
            </div>
          )}
        </div>
      )}
    </article>
  );
}
