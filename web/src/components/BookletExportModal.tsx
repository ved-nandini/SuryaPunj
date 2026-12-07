import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlignCenter,
  BookOpen,
  Briefcase,
  Check,
  CheckSquare,
  Download,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  GraduationCap,
  ImagePlus,
  Loader2,
  MapPin,
  Phone,
  Sliders,
  Square,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import {
  computeBiodataCompleteness,
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isFieldMissingValue,
} from '../lib/biodataCompleteness';
import type { KarmaSubmission, Language } from '../types/models';

export type BookletCardsPerPage = 4 | 6 | 8;
export type BookletGenderScope = 'both' | 'groom' | 'bride';

export interface BookletFieldConfig {
  father: boolean;
  mother: boolean;
  gotra: boolean;
  mamaGotra: boolean;
  dobHeight: boolean;
  education: boolean;
  occupationIncome: boolean;
  address: boolean;
  phone: boolean;
}

const DEFAULT_FIELDS: BookletFieldConfig = {
  father: true,
  mother: false,
  gotra: true,
  mamaGotra: false,
  dobHeight: true,
  education: true,
  occupationIncome: true,
  address: true,
  phone: true,
};

interface SafeZoneMargins {
  topPct: number;
  bottomPct: number;
  leftPct: number;
  rightPct: number;
}

interface BookletPageChunk {
  pageNumber: number;
  gender: 'groom' | 'bride';
  items: KarmaSubmission[];
}

export interface BookletExportModalProps {
  open: boolean;
  onClose: () => void;
  profiles: KarmaSubmission[];
  lang: Language;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function RoyalHeritageBookletCard({
  submission,
  cardsPerPage,
  fields,
}: {
  submission: KarmaSubmission;
  cardsPerPage: BookletCardsPerPage;
  fields: BookletFieldConfig;
}) {
  const m = submission.matrimonial;
  if (!m) return null;

  const isGroom = m.gender === 'groom';
  const isDense = cardsPerPage >= 6;
  const isEight = cardsPerPage === 8;
  const resolvedPhotoUrl = resolveDirectoryPhotoUrl(m.photoUrl);
  const displayName = formatCandidateDisplayName(m.candidateName) || m.candidateName;
  const displayFather = formatFatherDisplayName(m.fatherName);

  const hasVal = (v?: string) => !isFieldMissingValue(v);
  const clean = (v?: string) => (v || '').trim();

  const theme = isGroom
    ? {
        card: 'border-[#d4a353] bg-[#fffaf0]/95',
        header: 'bg-gradient-to-r from-[#0b2c5d] via-[#174891] to-[#0b2c5d] text-white',
        badge: 'bg-amber-300 text-[#0b2c5d]',
        photo: 'border-[#c6933a] bg-[#fdf6e7]',
        icon: 'text-[#0b2c5d]',
        phone: 'border border-[#d4a353] bg-[#fdf2dc] text-[#0b2c5d]',
      }
    : {
        card: 'border-[#d495a3] bg-[#fff8f6]/95',
        header: 'bg-gradient-to-r from-[#9f1239] via-[#be185d] to-[#9f1239] text-white',
        badge: 'bg-amber-200 text-[#881337]',
        photo: 'border-[#c97a8b] bg-[#fdf2f4]',
        icon: 'text-[#9f1239]',
        phone: 'border border-[#d495a3] bg-[#fceef2] text-[#881337]',
      };

  const serialLabel = m.serialNo?.trim() || submission.refCode.replace('JSP-', '');

  const dobPart = hasVal(m.dobOrAge) ? `जन्म: ${clean(m.dobOrAge)}` : '';
  const heightPart = hasVal(m.height) ? `कद: ${clean(m.height)}` : '';
  const dobHeightLine = [dobPart, heightPart].filter(Boolean).join(' • ');

  const occPart = hasVal(m.occupation) ? clean(m.occupation) : '';
  const incPart = hasVal(m.monthlyIncome) ? `(${clean(m.monthlyIncome)})` : '';

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-xl border-[1.5px] shadow-xs ${theme.card}`}
    >
      {/* Top Heritage Golden Accent + Groom(Blue)/Bride(Pink) Headline Only */}
      <div className="h-[2px] w-full bg-gradient-to-r from-amber-300 via-amber-500 to-amber-300" />
      <div className={`flex items-center justify-between gap-1.5 px-2.5 py-1 ${theme.header}`}>
        <h4
          className={`min-w-0 flex-1 truncate font-black tracking-wide ${
            isEight ? 'text-[11.5px]' : isDense ? 'text-[13px]' : 'text-[14.5px]'
          }`}
        >
          {displayName}
        </h4>
        <span
          className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[9.5px] font-black shadow-2xs ${theme.badge}`}
        >
          {serialLabel}
        </span>
      </div>

      {/* 2-Column Body: Exact 4:5 Portrait Photo + Balanced Cream Details */}
      <div
        className={`flex min-h-0 flex-1 flex-col justify-between ${
          isEight ? 'gap-1 p-1.5' : isDense ? 'gap-1.5 p-2' : 'gap-2 p-2.5'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {/* Exact 4:5 Portrait Photo (never vertically stretched) */}
          <div
            className={`aspect-[4/5] shrink-0 overflow-hidden rounded-xl border-2 shadow-2xs ${theme.photo} ${
              isEight ? 'w-[92px]' : isDense ? 'w-[112px]' : 'w-[140px]'
            }`}
          >
            {resolvedPhotoUrl ? (
              <img
                src={resolvedPhotoUrl}
                alt={displayName}
                crossOrigin="anonymous"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-amber-800/50">
                <User className="h-7 w-7" />
              </div>
            )}
          </div>

          {/* Right Column: Bigger Father Name, 2-Line Address & Balanced Info */}
          <div
            className={`min-w-0 flex-1 space-y-0.5 leading-snug text-slate-900 ${
              isEight ? 'text-[9.2px]' : isDense ? 'text-[10.2px]' : 'text-[11.5px]'
            }`}
          >
            {fields.father && hasVal(m.fatherName) && (
              <p
                className={`flex items-start gap-1 font-extrabold text-slate-950 ${
                  isEight ? 'text-[10px]' : isDense ? 'text-[11.2px]' : 'text-[12.5px]'
                }`}
              >
                <User className={`mt-0.5 h-3 w-3 shrink-0 ${theme.icon}`} />
                <span className="line-clamp-1">
                  <span className={theme.icon}>पिता:</span> {displayFather}
                </span>
              </p>
            )}
            {fields.mother && hasVal(m.motherName) && (
              <p className="flex items-start gap-1">
                <Users className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
                <span className="line-clamp-1">
                  <strong className={theme.icon}>माता:</strong> {clean(m.motherName)}
                </span>
              </p>
            )}
            {fields.gotra && hasVal(m.gotraOrKul) && (
              <p className="flex items-start gap-1">
                <MapPin className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
                <span className="line-clamp-1">
                  <strong className={theme.icon}>गोत्र:</strong> {clean(m.gotraOrKul)}
                  {fields.mamaGotra && hasVal(m.mamaGotra) ? ` (${clean(m.mamaGotra)})` : ''}
                </span>
              </p>
            )}
            {!fields.gotra && fields.mamaGotra && hasVal(m.mamaGotra) && (
              <p className="line-clamp-1">
                <strong className={theme.icon}>मामा गोत्र:</strong> {clean(m.mamaGotra)}
              </p>
            )}
            {fields.dobHeight && dobHeightLine && (
              <p className="line-clamp-1 font-semibold text-slate-900">{dobHeightLine}</p>
            )}
            {fields.education && hasVal(m.education) && (
              <p className="flex items-start gap-1">
                <GraduationCap className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
                <span className="line-clamp-2">
                  <strong className={theme.icon}>शिक्षा:</strong> {clean(m.education)}
                </span>
              </p>
            )}
            {fields.occupationIncome && (occPart || incPart) && (
              <p className="flex items-start gap-1">
                <Briefcase className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
                <span className="line-clamp-2">
                  <strong className={theme.icon}>कार्य:</strong> {occPart}{' '}
                  {incPart && <span className="whitespace-nowrap font-bold">{incPart}</span>}
                </span>
              </p>
            )}
            {fields.address && hasVal(m.cityState) && (
              <p className="line-clamp-2 break-words text-slate-800">
                <strong className={theme.icon}>पता:</strong> {clean(m.cityState)}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Cream-Gold Contact Bar */}
        {fields.phone && hasVal(m.contactPhone) && (
          <div className="mt-auto">
            <span
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-0.5 font-black shadow-2xs ${theme.phone} ${
                isEight ? 'text-[9px]' : isDense ? 'text-[10px]' : 'text-[11px]'
              }`}
            >
              <Phone className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">संपर्क: {clean(m.contactPhone)}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function BookletExportModal({
  open,
  onClose,
  profiles,
  lang,
}: BookletExportModalProps) {
  const approvedProfiles = useMemo(
    () => profiles.filter((p) => p.status === 'approved' && p.matrimonial),
    [profiles]
  );

  const [onlyComplete100, setOnlyComplete100] = useState(true);
  const [cardsPerPage, setCardsPerPage] = useState<BookletCardsPerPage>(8);
  const [genderScope, setGenderScope] = useState<BookletGenderScope>('both');
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [fields, setFields] = useState<BookletFieldConfig>(DEFAULT_FIELDS);

  // Custom Background & Safe-Zone Marking
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [hideDefaultChrome, setHideDefaultChrome] = useState(true);
  const [showSafeZoneGuide, setShowSafeZoneGuide] = useState(true);
  const [isExportingNow, setIsExportingNow] = useState(false);
  const [safeZone, setSafeZone] = useState<SafeZoneMargins>({
    topPct: 4,
    bottomPct: 4,
    leftPct: 4,
    rightPct: 4,
  });

  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPageIdx, setExportingPageIdx] = useState<number | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const eligibleProfiles = useMemo(
    () =>
      approvedProfiles.filter((p) => {
        if (!onlyComplete100) return true;
        return Boolean(p.matrimonial && computeBiodataCompleteness(p.matrimonial).isComplete);
      }),
    [approvedProfiles, onlyComplete100]
  );

  const scopedProfiles = useMemo(() => {
    return eligibleProfiles.filter((p) => {
      if (genderScope === 'both') return true;
      return p.matrimonial?.gender === genderScope;
    });
  }, [eligibleProfiles, genderScope]);

  const effectiveSelectedIds = useMemo(() => {
    if (selectedIds) return selectedIds;
    return new Set(scopedProfiles.map((p) => p.id));
  }, [selectedIds, scopedProfiles]);

  const selectedProfiles = useMemo(
    () => scopedProfiles.filter((p) => effectiveSelectedIds.has(p.id)),
    [scopedProfiles, effectiveSelectedIds]
  );

  const pages: BookletPageChunk[] = useMemo(() => {
    const grooms = selectedProfiles.filter((p) => p.matrimonial?.gender === 'groom');
    const brides = selectedProfiles.filter((p) => p.matrimonial?.gender === 'bride');
    const result: BookletPageChunk[] = [];
    let pageNo = 1;

    if (genderScope !== 'bride') {
      for (const chunk of chunkArray(grooms, cardsPerPage)) {
        result.push({ pageNumber: pageNo++, gender: 'groom', items: chunk });
      }
    }
    if (genderScope !== 'groom') {
      for (const chunk of chunkArray(brides, cardsPerPage)) {
        result.push({ pageNumber: pageNo++, gender: 'bride', items: chunk });
      }
    }
    return result;
  }, [selectedProfiles, genderScope, cardsPerPage]);

  if (!open) return null;

  const handleBgUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCustomBgUrl(String(reader.result));
      // Default safe-zone suited for header+footer heritage A4 template
      setSafeZone({ topPct: 16, bottomPct: 11, leftPct: 3.5, rightPct: 3.5 });
      setHideDefaultChrome(true);
    };
    reader.readAsDataURL(file);
  };

  const toggleSelect = (id: string) => {
    const next = new Set(effectiveSelectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const waitFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

  const downloadSinglePageJpeg = async (page: BookletPageChunk) => {
    const node = pageRefs.current[page.pageNumber];
    if (!node) return;
    setExportingPageIdx(page.pageNumber);
    setIsExportingNow(true);
    setExportNotice(null);
    try {
      await waitFrame();
      const dataUrl = await toJpeg(node, {
        quality: 0.96,
        pixelRatio: 3,
        width: 794,
        height: 1123,
        style: { margin: '0', transform: 'none' },
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `suryapunj-${page.gender}-page-${String(page.pageNumber).padStart(2, '0')}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'JPEG export failed');
    } finally {
      setIsExportingNow(false);
      setExportingPageIdx(null);
    }
  };

  const downloadAllPdf = async () => {
    if (pages.length === 0) return;
    setExportingPdf(true);
    setIsExportingNow(true);
    setExportNotice(null);
    try {
      await waitFrame();
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const node = pageRefs.current[page.pageNumber];
        if (!node) continue;
        const dataUrl = await toJpeg(node, {
          quality: 0.94,
          pixelRatio: 3,
          width: 794,
          height: 1123,
          style: { margin: '0', transform: 'none' },
          cacheBust: true,
        });
        if (i > 0) pdf.addPage('a4', 'portrait');
        pdf.addImage(dataUrl, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }
      pdf.save(`suryapunj-parichay-booklet-${cardsPerPage}perpage.pdf`);
      setExportNotice(
        lang === 'hi'
          ? `प्रिंट-रेडी ${pages.length} A4 पेजों की हाई-क्वालिटी PDF डाउनलोड हो गई।`
          : `Downloaded high-quality ${pages.length}-page A4 PDF.`
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setIsExportingNow(false);
      setExportingPdf(false);
    }
  };

  const FIELD_LABELS: [keyof BookletFieldConfig, string][] = [
    ['father', 'पिता का नाम'],
    ['mother', 'माता का नाम'],
    ['gotra', 'गोत्र'],
    ['mamaGotra', 'मामा गोत्र'],
    ['dobHeight', 'जन्म / कद'],
    ['education', 'शिक्षा'],
    ['occupationIncome', 'कार्य / आय'],
    ['address', 'पता / ग्राम'],
    ['phone', 'संपर्क नं.'],
  ];

  const useDefaultChrome = !customBgUrl || !hideDefaultChrome;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-1 sm:p-3 backdrop-blur-xs">
      <div className="flex h-[96dvh] w-full max-w-[96vw] flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-black sm:text-base">
                {lang === 'hi'
                  ? 'A4 परिचय बुकलेट स्टूडियो (Approved + 100% पूर्ण • प्रिंट क्वालिटी)'
                  : 'A4 Matrimonial Booklet Studio (Print Quality)'}
              </h2>
              <p className="text-[11px] font-medium text-amber-200">
                Approved: {approvedProfiles.length} | 100% पूर्ण (प्रिंट योग्य):{' '}
                {eligibleProfiles.length} | चयनित: {selectedProfiles.length} | A4 पेज:{' '}
                {pages.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-white px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Gender Scope */}
            <div className="inline-flex rounded-xl border border-amber-300 bg-amber-50/70 p-0.5 text-xs font-extrabold">
              {(
                [
                  ['both', 'दोनों (वर + वधू)'],
                  ['groom', 'केवल वर (Blue)'],
                  ['bride', 'केवल वधू (Pink)'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setGenderScope(val);
                    setSelectedIds(null);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    genderScope === val
                      ? 'bg-[#0b2c5d] text-white'
                      : 'text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Cards per Page */}
            <div className="inline-flex rounded-xl border border-amber-300 bg-amber-50/70 p-0.5 text-xs font-extrabold">
              {([4, 6, 8] as BookletCardsPerPage[]).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setCardsPerPage(count)}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    cardsPerPage === count
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {count} कार्ड / पेज
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-extrabold text-emerald-950">
              <input
                type="checkbox"
                checked={onlyComplete100}
                onChange={(e) => {
                  setOnlyComplete100(e.target.checked);
                  setSelectedIds(null);
                }}
                className="h-3.5 w-3.5 accent-emerald-700"
              />
              <span>केवल 100% पूर्ण कार्ड</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#0b2c5d]/30 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-[#0b2c5d] hover:bg-sky-100">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{customBgUrl ? 'बैकग्राउंड बदलें' : 'बैकग्राउंड अपलोड करें'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
            </label>
            {customBgUrl && (
              <button
                type="button"
                onClick={() => {
                  setCustomBgUrl(null);
                  setSafeZone({ topPct: 4, bottomPct: 4, leftPct: 4, rightPct: 4 });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>बैकग्राउंड हटाएँ</span>
              </button>
            )}

            <button
              type="button"
              disabled={exportingPdf || pages.length === 0}
              onClick={downloadAllPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
            >
              {exportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              <span>हाई-क्वालिटी A4 PDF ({pages.length} पेज)</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-bold text-emerald-900">
            {exportNotice}
          </div>
        )}

        {/* Workspace */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Panel: Safe Zone Marking + Field Ticks + Profile Selection */}
          <div className="flex flex-col gap-3 overflow-y-auto border-b border-amber-200 bg-white p-3 lg:col-span-3 lg:border-r lg:border-b-0">
            {/* Safe Zone Marking Box */}
            <div className="rounded-2xl border border-amber-300 bg-[#fdf8eb] p-3">
              <div className="mb-2 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0b2c5d]">
                  <Sliders className="h-3.5 w-3.5 text-amber-700" />
                  सेफ ज़ोन मार्किंग (%)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSafeZone(
                        customBgUrl
                          ? { topPct: 19, bottomPct: 10, leftPct: 4, rightPct: 4 }
                          : { topPct: 4, bottomPct: 4, leftPct: 4, rightPct: 4 }
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#0b2c5d]/30 bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#0b2c5d] hover:bg-sky-50"
                  >
                    <AlignCenter className="h-3 w-3" />
                    <span>सेंटर करें</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSafeZoneGuide((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700"
                  >
                    {showSafeZoneGuide ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                    <span>{showSafeZoneGuide ? 'गाइड चालू' : 'गाइड बंद'}</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-700">
                <label>
                  ऊपर (Top): {safeZone.topPct}%
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={0.5}
                    value={safeZone.topPct}
                    onChange={(e) => setSafeZone({ ...safeZone, topPct: Number(e.target.value) })}
                    className="w-full accent-[#0b2c5d]"
                  />
                </label>
                <label>
                  नीचे (Bottom): {safeZone.bottomPct}%
                  <input
                    type="range"
                    min={1}
                    max={25}
                    step={0.5}
                    value={safeZone.bottomPct}
                    onChange={(e) =>
                      setSafeZone({ ...safeZone, bottomPct: Number(e.target.value) })
                    }
                    className="w-full accent-[#0b2c5d]"
                  />
                </label>
                <label>
                  बाएँ (Left): {safeZone.leftPct}%
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={0.5}
                    value={safeZone.leftPct}
                    onChange={(e) => setSafeZone({ ...safeZone, leftPct: Number(e.target.value) })}
                    className="w-full accent-[#0b2c5d]"
                  />
                </label>
                <label>
                  दाएँ (Right): {safeZone.rightPct}%
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={0.5}
                    value={safeZone.rightPct}
                    onChange={(e) =>
                      setSafeZone({ ...safeZone, rightPct: Number(e.target.value) })
                    }
                    className="w-full accent-[#0b2c5d]"
                  />
                </label>
              </div>
              {customBgUrl && (
                <label className="mt-2 flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={hideDefaultChrome}
                    onChange={(e) => setHideDefaultChrome(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0b2c5d]"
                  />
                  <span>कस्टम बैकग्राउंड पर डिफ़ॉल्ट हेडर/फ़ुटर छुपाएँ</span>
                </label>
              )}
            </div>

            {/* Field Tick-Marks */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="mb-1.5 text-xs font-black text-[#0b2c5d]">
                कार्ड में दिखने वाली जानकारियाँ (टिक करें)
              </p>
              <p className="mb-2 text-[10px] font-semibold text-slate-500">
                * जो जानकारी "उपलब्ध नहीं है" होगी, वह प्रिंट में स्वतः हट जाएगी।
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {FIELD_LABELS.map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={fields[key]}
                      onChange={(e) => setFields({ ...fields, [key]: e.target.checked })}
                      className="h-3.5 w-3.5 accent-emerald-700"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Candidate Selection Checklist */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-xs font-black text-[#0b2c5d]">
                  कार्ड चुनें ({selectedProfiles.length}/{scopedProfiles.length})
                </p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set(scopedProfiles.map((p) => p.id)))}
                    className="inline-flex items-center gap-0.5 rounded border border-slate-300 px-1.5 py-0.5 text-[10px] font-bold"
                  >
                    <CheckSquare className="h-3 w-3 text-emerald-700" /> सभी
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="inline-flex items-center gap-0.5 rounded border border-slate-300 px-1.5 py-0.5 text-[10px] font-bold"
                  >
                    <Square className="h-3 w-3 text-slate-500" /> कोई नहीं
                  </button>
                </div>
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {scopedProfiles.map((p) => {
                  const checked = effectiveSelectedIds.has(p.id);
                  const isGroom = p.matrimonial?.gender === 'groom';
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleSelect(p.id)}
                      className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs transition ${
                        checked
                          ? isGroom
                            ? 'border-sky-300 bg-sky-50/70'
                            : 'border-rose-300 bg-rose-50/70'
                          : 'border-slate-200 bg-slate-50/60 opacity-60'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-slate-400 bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-bold text-slate-900">
                        {formatCandidateDisplayName(p.matrimonial?.candidateName || '')}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                          isGroom ? 'bg-sky-100 text-sky-900' : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {isGroom ? 'वर' : 'वधू'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Live A4 Page Previews */}
          <div className="overflow-y-auto bg-slate-200/80 p-4 lg:col-span-9">
            {pages.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-white p-10 text-center text-sm font-bold text-slate-600">
                प्रिंट हेतु योग्य (Approved + 100% पूर्ण) कोई कार्ड चयनित नहीं है।
              </div>
            ) : (
              <div className="space-y-8">
                {pages.map((page) => {
                  const isGroomPage = page.gender === 'groom';
                  const gridRows =
                    cardsPerPage === 4
                      ? 'grid-rows-2'
                      : cardsPerPage === 6
                        ? 'grid-rows-3'
                        : 'grid-rows-4';

                  return (
                    <div key={page.pageNumber} className="flex flex-col items-center gap-2">
                      <div className="flex w-full max-w-[794px] items-center justify-between rounded-xl bg-white px-4 py-2 shadow-xs">
                        <span className="text-xs font-black text-slate-800">
                          पेज #{page.pageNumber} —{' '}
                          {isGroomPage ? 'वर परिचय (Blue)' : 'वधू परिचय (Pink)'} ({page.items.length}{' '}
                          कार्ड)
                        </span>
                        <button
                          type="button"
                          disabled={exportingPageIdx === page.pageNumber}
                          onClick={() => downloadSinglePageJpeg(page)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2c5d] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#133c7a] disabled:opacity-50"
                        >
                          {exportingPageIdx === page.pageNumber ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileImage className="h-3.5 w-3.5 text-amber-300" />
                          )}
                          <span>A4 JPEG डाउनलोड</span>
                          <Download className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="w-full overflow-x-auto pb-2">
                        <div className="mx-auto w-[794px] shrink-0 shadow-xl">
                          <div
                            ref={(el) => {
                              pageRefs.current[page.pageNumber] = el;
                            }}
                            style={{
                              backgroundImage: customBgUrl ? `url(${customBgUrl})` : undefined,
                              backgroundSize: '100% 100%',
                              backgroundPosition: 'center',
                              paddingTop: `${safeZone.topPct}%`,
                              paddingBottom: `${safeZone.bottomPct}%`,
                              paddingLeft: `${safeZone.leftPct}%`,
                              paddingRight: `${safeZone.rightPct}%`,
                            }}
                            className={`relative flex h-[1123px] w-[794px] flex-col justify-between ${
                              customBgUrl
                                ? 'bg-[#fbf4e2]'
                                : isGroomPage
                                  ? 'bg-gradient-to-br from-[#eef5ff] via-[#e4eeff] to-[#d9e8ff]'
                                  : 'bg-gradient-to-br from-[#fff1f5] via-[#fde5ed] to-[#fbd7e4]'
                            }`}
                          >
                          {useDefaultChrome && (
                            <div
                              className={`mb-2.5 flex items-center justify-between rounded-xl border-b-2 border-amber-400 px-4 py-2 text-white shadow-xs ${
                                isGroomPage
                                  ? 'bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d]'
                                  : 'bg-gradient-to-r from-[#881337] via-[#be185d] to-[#881337]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold tracking-wider text-amber-300">
                                  क्षत्रिय राजपूत एकता सम्मेलन 2026 • सूर्यपुंज
                                </p>
                                <h3 className="whitespace-nowrap text-base font-black">
                                  {isGroomPage ? 'वर परिचय पुस्तिका' : 'वधू परिचय पुस्तिका'}
                                </h3>
                              </div>
                              <span className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-extrabold">
                                पृष्ठ {String(page.pageNumber).padStart(2, '0')}
                              </span>
                            </div>
                          )}

                          {/* Safe-Zone Cards Container */}
                          <div
                            className={`grid flex-1 grid-cols-2 gap-2.5 ${gridRows} ${
                              showSafeZoneGuide && !isExportingNow
                                ? 'rounded-xl border-2 border-dashed border-amber-500/80 p-1.5'
                                : ''
                            }`}
                          >
                            {page.items.map((item) => (
                              <RoyalHeritageBookletCard
                                key={item.id}
                                submission={item}
                                cardsPerPage={cardsPerPage}
                                fields={fields}
                              />
                            ))}
                          </div>

                          {useDefaultChrome && (
                            <div
                              className={`mt-2 flex items-center justify-between border-t pt-1.5 text-[10px] font-bold ${
                                isGroomPage
                                  ? 'border-sky-300 text-[#0b2c5d]/80'
                                  : 'border-rose-300 text-rose-900/80'
                              }`}
                            >
                              <span>सूर्यपुंज सामाजिक कल्याण संस्थान • suryapunj.org</span>
                              <span>100% सत्यापित एवं स्वीकृत (Approved) परिचय</span>
                            </div>
                          )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
