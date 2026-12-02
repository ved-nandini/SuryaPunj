import {
  Briefcase,
  Calendar,
  Camera,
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
import type { KarmaSubmission, Language } from '../types/models';

export interface HeritageBiodataCardProps {
  submission: KarmaSubmission;
  indexNumber?: number;
  lang: Language;
  variant?: 'directory' | 'poster';
  canMasterEdit?: boolean;
  onPreview?: (submission: KarmaSubmission) => void;
  onEditByMaster?: (submission: KarmaSubmission) => void;
}

export function HeritageBiodataCard({
  submission,
  indexNumber,
  lang,
  variant = 'directory',
  canMasterEdit = false,
  onPreview,
  onEditByMaster,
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
    .filter(Boolean);

  const biodataRows: {
    key: string;
    labelHi: string;
    labelEn: string;
    value: string;
    icon: typeof User;
    fullSpan?: boolean;
  }[] = [
    {
      key: 'father',
      labelHi: 'पिता का नाम',
      labelEn: 'Father',
      value: m.fatherName || '—',
      icon: User,
    },
    {
      key: 'mother',
      labelHi: 'माता का नाम',
      labelEn: 'Mother',
      value: m.motherName?.trim() || '—',
      icon: Users,
    },
    {
      key: 'dob',
      labelHi: 'जन्म तिथि',
      labelEn: 'DOB / Age',
      value: m.dobOrAge || '—',
      icon: Calendar,
    },
    {
      key: 'height',
      labelHi: 'कद (ऊंचाई)',
      labelEn: 'Height',
      value: m.height || '—',
      icon: Ruler,
    },
    {
      key: 'complexion',
      labelHi: 'रंग',
      labelEn: 'Complexion',
      value: m.complexion?.trim() || '—',
      icon: Sparkles,
    },
    {
      key: 'gotra',
      labelHi: 'गोत्र',
      labelEn: 'Gotra',
      value: m.gotraOrKul || '—',
      icon: Sun,
    },
    {
      key: 'mamaGotra',
      labelHi: 'मामा का गोत्र',
      labelEn: 'Mama Gotra',
      value: m.mamaGotra?.trim() || '—',
      icon: Home,
    },
    {
      key: 'education',
      labelHi: 'शिक्षा',
      labelEn: 'Education',
      value: m.education || '—',
      icon: GraduationCap,
    },
    {
      key: 'occupation',
      labelHi: 'व्यवसाय',
      labelEn: 'Occupation',
      value: m.occupation || '—',
      icon: Briefcase,
      fullSpan: true,
    },
    {
      key: 'income',
      labelHi: 'मासिक आय',
      labelEn: 'Monthly Income',
      value: m.monthlyIncome?.trim() || '—',
      icon: IndianRupee,
    },
    {
      key: 'address',
      labelHi: 'घर का पता',
      labelEn: 'Address',
      value: m.cityState || '—',
      icon: MapPin,
      fullSpan: true,
    },
  ];

  const isPoster = variant === 'poster';

  const resolvedPhotoUrl = resolveDirectoryPhotoUrl(m.photoUrl);

  return (
    <article
      data-testid="heritage-biodata-card"
      data-serial={serialBadge}
      className="relative overflow-hidden rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#fdf8eb] via-[#fbf2dc] to-[#f6e8c8] shadow-md transition hover:shadow-lg"
    >
      {/* Subtle Golden Inner Trim */}
      <div className="border-b border-amber-300/70 bg-gradient-to-r from-[#0b2c5d]/5 via-amber-100/60 to-[#0b2c5d]/5 px-4 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-lg border border-amber-500 bg-white px-2.5 py-0.5 text-[11px] font-black text-[#0b2c5d] shadow-xs">
              {lang === 'hi' ? `क्रमांक ${serialBadge}` : `No. ${serialBadge}`}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-xs ${
                isGroom ? 'bg-[#0b2c5d]' : 'bg-rose-800'
              }`}
            >
              {categoryLabel}
            </span>
          </div>
          <span className="text-[10px] font-bold tracking-wide text-amber-900/75">
            {submission.refCode}
          </span>
        </div>
      </div>

      {/* Main Content Area: Left 4:5 Portrait Frame + Right Complete Biodata */}
      <div className={`p-3.5 sm:p-4 ${isPoster ? 'space-y-4' : 'flex flex-col gap-4 sm:flex-row sm:items-start'}`}>
        {/* Portrait Container (4:5 Ratio) */}
        <div
          className={`shrink-0 ${
            isPoster ? 'mx-auto w-44 sm:w-48' : 'mx-auto w-36 sm:mx-0 sm:w-36'
          }`}
        >
          <div
            data-testid="biodata-photo-slot"
            className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border-2 border-amber-500/85 bg-gradient-to-b from-amber-50 via-[#fffaf0] to-amber-100/70 shadow-sm"
          >
            {resolvedPhotoUrl ? (
              <img
                src={resolvedPhotoUrl}
                alt={m.candidateName}
                className="h-full w-full object-cover object-top"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-amber-400 bg-white/90 text-amber-800 shadow-inner">
                  <User className="h-7 w-7" />
                </div>
                <span className="mt-2 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                  {lang === 'hi' ? 'फ़ोटो प्रतीक्षित' : 'Photo Pending'}
                </span>
                <span className="mt-1 text-[9px] font-medium leading-tight text-amber-800/80">
                  {lang === 'hi' ? 'मास्टर एडमिन द्वारा अपलोड' : 'Upload by Master Admin'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Full Information Column */}
        <div className="min-w-0 flex-1 space-y-2.5">
          {/* Royal Navy Name Ribbon */}
          <div className="rounded-xl border border-amber-400/70 bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] px-3.5 py-2 text-center shadow-sm sm:text-left">
            <h3 className="text-sm font-black tracking-wide text-white sm:text-base">
              {m.candidateName}
            </h3>
          </div>

          {/* Complete Structured Fields Grid (No Truncation) */}
          <dl
            className={`grid gap-x-3 gap-y-1.5 text-xs ${
              isPoster ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {biodataRows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.key}
                  className={`flex items-start gap-1.5 border-b border-amber-300/45 pb-1 ${
                    row.fullSpan ? 'sm:col-span-2' : ''
                  }`}
                >
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b2c5d]" />
                  <dt className="shrink-0 font-bold text-slate-700">
                    {lang === 'hi' ? row.labelHi : row.labelEn}:
                  </dt>
                  <dd className="min-w-0 flex-1 font-extrabold text-slate-950 break-words">
                    {row.value}
                  </dd>
                </div>
              );
            })}

            {/* Guardian Phone Row */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-amber-300/45 pb-1 sm:col-span-2">
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#0b2c5d]" />
              <dt className="shrink-0 font-bold text-slate-700">
                {lang === 'hi' ? 'अभिभावक नं.' : 'Guardian No.'}:
              </dt>
              <dd className="flex flex-wrap items-center gap-1.5 font-extrabold text-[#0b2c5d]">
                {phoneParts.length > 0 ? (
                  phoneParts.map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex min-h-11 items-center rounded-xl bg-white/90 px-3 py-2 text-xs font-extrabold text-[#0b2c5d] ring-1 ring-amber-300 hover:bg-amber-50"
                    >
                      {num}
                    </a>
                  ))
                ) : (
                  <span>—</span>
                )}
              </dd>
            </div>
          </dl>

          {m.about && (
            <p className="rounded-xl border border-amber-300/60 bg-white/75 px-3 py-1.5 text-[11px] leading-relaxed text-slate-700">
              {m.about}
            </p>
          )}
        </div>
      </div>

      {/* Card Footer Actions */}
      {(onPreview || canMasterEdit) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/70 bg-amber-100/50 px-3.5 py-2.5">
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
                    ? 'फ़ोटो / विवरण बदलें'
                    : 'Edit Photo / Biodata'
                  : lang === 'hi'
                    ? 'फ़ोटो जोड़ें / संपादित करें'
                    : 'Add Photo / Edit'}
              </span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
