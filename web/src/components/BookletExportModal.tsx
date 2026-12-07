import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  BookOpen,
  Check,
  CheckSquare,
  Download,
  FileImage,
  FileText,
  Loader2,
  Square,
  User,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import {
  computeBiodataCompleteness,
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isFieldMissingValue,
  NOT_AVAILABLE_TEXT,
} from '../lib/biodataCompleteness';
import type { KarmaSubmission, Language } from '../types/models';

export type BookletCardsPerPage = 4 | 6 | 8;
export type BookletGenderScope = 'both' | 'groom' | 'bride';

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

function CompactBookletCard({
  submission,
  cardsPerPage,
  lang,
}: {
  submission: KarmaSubmission;
  cardsPerPage: BookletCardsPerPage;
  lang: Language;
}) {
  const m = submission.matrimonial;
  if (!m) return null;

  const isGroom = m.gender === 'groom';
  const isDense = cardsPerPage >= 6;
  const resolvedPhotoUrl = resolveDirectoryPhotoUrl(m.photoUrl);
  const displayName = formatCandidateDisplayName(m.candidateName) || m.candidateName;
  const displayFather = formatFatherDisplayName(m.fatherName);
  const valOrNA = (v?: string) =>
    isFieldMissingValue(v) ? (lang === 'hi' ? NOT_AVAILABLE_TEXT : 'N/A') : (v || '').trim();

  const theme = isGroom
    ? {
        card: 'border-sky-300 bg-white/95',
        header: 'bg-gradient-to-r from-[#0b2c5d] to-[#174891] text-white',
        photo: 'border-sky-300 bg-sky-50',
        label: 'text-[#0b2c5d]',
        border: 'border-sky-100',
        phone: 'bg-sky-50 text-[#0b2c5d] border-sky-200',
      }
    : {
        card: 'border-rose-300 bg-white/95',
        header: 'bg-gradient-to-r from-[#881337] to-[#be185d] text-white',
        photo: 'border-rose-300 bg-rose-50',
        label: 'text-rose-900',
        border: 'border-rose-100',
        phone: 'bg-rose-50 text-rose-900 border-rose-200',
      };

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-xl border-[1.5px] shadow-xs ${theme.card}`}
    >
      {/* Top Golden Trim + Name Header */}
      <div className="h-[2px] w-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400" />
      <div className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${theme.header}`}>
        <h4
          className={`min-w-0 flex-1 truncate font-black tracking-wide ${
            isDense ? 'text-[12px]' : 'text-[13.5px]'
          }`}
        >
          {displayName}
        </h4>
        <span className="shrink-0 rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-bold">
          {m.serialNo ? `#${m.serialNo}` : submission.refCode}
        </span>
      </div>

      {/* Body: Photo + Key Identity */}
      <div className={`flex flex-1 flex-col gap-1.5 ${isDense ? 'p-2' : 'p-2.5'}`}>
        <div className="flex items-start gap-2">
          <div
            className={`shrink-0 overflow-hidden rounded-lg border ${theme.photo} ${
              isDense ? 'h-[82px] w-[66px]' : 'h-[104px] w-[84px]'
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
              <div className="flex h-full w-full flex-col items-center justify-center p-1 text-center text-amber-800/70">
                <User className="h-5 w-5" />
                <span className="mt-0.5 text-[7px] font-bold">फ़ोटो अप्राप्त</span>
              </div>
            )}
          </div>

          <div className={`min-w-0 flex-1 space-y-0.5 ${isDense ? 'text-[9.5px]' : 'text-[10.5px]'} leading-tight`}>
            <p className="truncate">
              <span className={`font-bold ${theme.label}`}>पिता: </span>
              <span className="font-extrabold text-slate-900">{displayFather}</span>
            </p>
            {!isFieldMissingValue(m.motherName) && (
              <p className="truncate">
                <span className={`font-bold ${theme.label}`}>माता: </span>
                <span className="font-bold text-slate-800">{valOrNA(m.motherName)}</span>
              </p>
            )}
            <p className="truncate">
              <span className={`font-bold ${theme.label}`}>गोत्र: </span>
              <span className="font-bold text-slate-900">{valOrNA(m.gotraOrKul)}</span>
              {!isFieldMissingValue(m.mamaGotra) && (
                <span className="text-slate-700"> (मामा: {valOrNA(m.mamaGotra)})</span>
              )}
            </p>
            <p className="truncate">
              <span className={`font-bold ${theme.label}`}>जन्म/कद: </span>
              <span className="font-semibold text-slate-900">
                {valOrNA(m.dobOrAge)} • {valOrNA(m.height)}
              </span>
            </p>
            <p className="line-clamp-2">
              <span className={`font-bold ${theme.label}`}>शिक्षा: </span>
              <span className="font-semibold text-slate-900">{valOrNA(m.education)}</span>
            </p>
          </div>
        </div>

        {/* Lower Details */}
        <div
          className={`mt-auto space-y-1 border-t pt-1 ${theme.border} ${
            isDense ? 'text-[9.5px]' : 'text-[10.5px]'
          } leading-snug`}
        >
          <p className="line-clamp-2">
            <span className={`font-bold ${theme.label}`}>कार्य/आय: </span>
            <span className="font-semibold text-slate-900">
              {valOrNA(m.occupation)}
              {!isFieldMissingValue(m.monthlyIncome) ? ` (${valOrNA(m.monthlyIncome)})` : ''}
            </span>
          </p>
          <p className="line-clamp-2">
            <span className={`font-bold ${theme.label}`}>पता: </span>
            <span className="font-medium text-slate-800">{valOrNA(m.cityState)}</span>
          </p>
          <div className="flex items-center justify-between pt-0.5">
            <span
              className={`inline-flex items-center rounded border px-1.5 py-0.5 font-extrabold ${theme.phone} ${
                isDense ? 'text-[9.5px]' : 'text-[10.5px]'
              }`}
            >
              संपर्क: {valOrNA(m.contactPhone)}
            </span>
          </div>
        </div>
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

  const eligibleProfiles = useMemo(
    () =>
      approvedProfiles.filter((p) => {
        if (!onlyComplete100) return true;
        return Boolean(p.matrimonial && computeBiodataCompleteness(p.matrimonial).isComplete);
      }),
    [approvedProfiles, onlyComplete100]
  );

  const [cardsPerPage, setCardsPerPage] = useState<BookletCardsPerPage>(4);
  const [genderScope, setGenderScope] = useState<BookletGenderScope>('both');
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPageIdx, setExportingPageIdx] = useState<number | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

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

  const toggleSelect = (id: string) => {
    const next = new Set(effectiveSelectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAllScoped = () => {
    setSelectedIds(new Set(scopedProfiles.map((p) => p.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const downloadSinglePageJpeg = async (page: BookletPageChunk) => {
    const node = pageRefs.current[page.pageNumber];
    if (!node) return;
    setExportingPageIdx(page.pageNumber);
    setExportNotice(null);
    try {
      const dataUrl = await toJpeg(node, {
        quality: 0.95,
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `suryapunj-${page.gender}-page-${String(page.pageNumber).padStart(2, '0')}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'JPEG export failed');
    } finally {
      setExportingPageIdx(null);
    }
  };

  const downloadAllPdf = async () => {
    if (pages.length === 0) return;
    setExportingPdf(true);
    setExportNotice(null);
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const node = pageRefs.current[page.pageNumber];
        if (!node) continue;
        const dataUrl = await toJpeg(node, {
          quality: 0.92,
          pixelRatio: 2,
          cacheBust: true,
        });
        if (i > 0) pdf.addPage('a4', 'portrait');
        pdf.addImage(dataUrl, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }
      pdf.save(`suryapunj-parichay-booklet-${cardsPerPage}perpage.pdf`);
      setExportNotice(
        lang === 'hi'
          ? `सफलता! ${pages.length} A4 पेजों की PDF डाउनलोड हो गई।`
          : `Downloaded ${pages.length}-page A4 PDF successfully.`
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-base font-black sm:text-lg">
                {lang === 'hi'
                  ? 'A4 परिचय बुकलेट स्टूडियो (Approved + 100% पूर्ण)'
                  : 'A4 Matrimonial Booklet Studio (Approved + 100% Complete)'}
              </h2>
              <p className="text-[11px] font-medium text-amber-200">
                {lang === 'hi'
                  ? `Approved: ${approvedProfiles.length} | प्रिंट योग्य (100% पूर्ण): ${eligibleProfiles.length} | चयनित: ${selectedProfiles.length} | A4 पेज: ${pages.length}`
                  : `Approved: ${approvedProfiles.length} | Eligible (100%): ${eligibleProfiles.length} | Selected: ${selectedProfiles.length} | Pages: ${pages.length}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toolbar Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Gender Filter */}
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
                      ? 'bg-[#0b2c5d] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Cards per A4 Page */}
            <div className="inline-flex rounded-xl border border-amber-300 bg-amber-50/70 p-0.5 text-xs font-extrabold">
              {([4, 6, 8] as BookletCardsPerPage[]).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setCardsPerPage(count)}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    cardsPerPage === count
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {count} कार्ड / पेज
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              <span>{lang === 'hi' ? 'केवल 100% पूर्ण कार्ड' : '100% Complete Only'}</span>
            </label>
            <button
              type="button"
              onClick={selectAllScoped}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <CheckSquare className="h-3.5 w-3.5 text-emerald-700" />
              सभी चुनें
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Square className="h-3.5 w-3.5 text-slate-500" />
              हटाएं
            </button>

            <button
              type="button"
              disabled={exportingPdf || pages.length === 0}
              onClick={downloadAllPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
            >
              {exportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              <span>A4 PDF डाउनलोड ({pages.length} पेज)</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-bold text-emerald-900">
            {exportNotice}
          </div>
        )}

        {/* Main Content: Left Selection Checklist + Right A4 Page Previews */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Checklist */}
          <div className="max-h-60 overflow-y-auto border-b border-amber-200 bg-white p-3 lg:col-span-3 lg:max-h-none lg:border-r lg:border-b-0">
            <p className="mb-2 text-xs font-black text-[#0b2c5d]">
              Approved कार्ड चुनें ({selectedProfiles.length}/{scopedProfiles.length})
            </p>
            <div className="space-y-1.5">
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
                        : 'border-slate-200 bg-slate-50/60 opacity-65'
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

          {/* Right A4 Pages Scrollable Preview */}
          <div className="overflow-y-auto bg-slate-200/80 p-4 lg:col-span-9">
            {pages.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-white p-10 text-center text-sm font-bold text-slate-600">
                कोई Approved प्रोफ़ाइल चयनित नहीं है। बाईं सूची से कम से कम 1 कार्ड चुनें।
              </div>
            ) : (
              <div className="space-y-8">
                {pages.map((page) => {
                  const isGroomPage = page.gender === 'groom';
                  const gridCols = 'grid-cols-2';
                  const gridRows =
                    cardsPerPage === 4
                      ? 'grid-rows-2'
                      : cardsPerPage === 6
                        ? 'grid-rows-3'
                        : 'grid-rows-4';

                  return (
                    <div key={page.pageNumber} className="flex flex-col items-center gap-2">
                      {/* Per-page action bar */}
                      <div className="flex w-full max-w-[794px] items-center justify-between rounded-xl bg-white px-4 py-2 shadow-xs">
                        <span className="text-xs font-black text-slate-800">
                          पेज #{page.pageNumber} —{' '}
                          {isGroomPage ? 'वर परिचय (Blue Theme)' : 'वधू परिचय (Pink Theme)'} (
                          {page.items.length} कार्ड)
                        </span>
                        <button
                          type="button"
                          disabled={exportingPageIdx === page.pageNumber}
                          onClick={() => downloadSinglePageJpeg(page)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2c5d] px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#133c7a] disabled:opacity-50"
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

                      {/* Exact A4 Canvas (794x1123 px at 96dpi with Safe Zone Padding) */}
                      <div className="w-full overflow-x-auto pb-2">
                        <div
                          ref={(el) => {
                            pageRefs.current[page.pageNumber] = el;
                          }}
                          className={`mx-auto flex h-[1123px] w-[794px] shrink-0 flex-col justify-between p-[36px] shadow-xl ${
                            isGroomPage
                              ? 'bg-gradient-to-br from-[#eef5ff] via-[#e4eeff] to-[#d9e8ff]'
                              : 'bg-gradient-to-br from-[#fff1f5] via-[#fde5ed] to-[#fbd7e4]'
                          }`}
                        >
                          {/* A4 Safe-Zone Header */}
                          <div
                            className={`flex items-center justify-between rounded-xl border-b-2 border-amber-400 px-4 py-2.5 text-white shadow-xs ${
                              isGroomPage
                                ? 'bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d]'
                                : 'bg-gradient-to-r from-[#881337] via-[#be185d] to-[#881337]'
                            }`}
                          >
                            <div>
                              <p className="text-[10px] font-bold tracking-wider text-amber-300">
                                क्षत्रिय राजपूत एकता सम्मेलन 2026 • सूर्यपुंज
                              </p>
                              <h3 className="text-base font-black tracking-wide">
                                {isGroomPage
                                  ? 'वर परिचय पुस्तिका (Groom Directory)'
                                  : 'वधू परिचय पुस्तिका (Bride Directory)'}
                              </h3>
                            </div>
                            <div className="text-right">
                              <span className="inline-block rounded-lg bg-white/15 px-2.5 py-1 text-xs font-extrabold">
                                पृष्ठ {String(page.pageNumber).padStart(2, '0')}
                              </span>
                            </div>
                          </div>

                          {/* A4 Safe-Zone Cards Grid */}
                          <div className={`my-3 grid flex-1 gap-3 ${gridCols} ${gridRows}`}>
                            {page.items.map((item) => (
                              <CompactBookletCard
                                key={item.id}
                                submission={item}
                                cardsPerPage={cardsPerPage}
                                lang={lang}
                              />
                            ))}
                          </div>

                          {/* A4 Safe-Zone Footer */}
                          <div
                            className={`flex items-center justify-between border-t pt-2 text-[10px] font-bold ${
                              isGroomPage
                                ? 'border-sky-300 text-[#0b2c5d]/80'
                                : 'border-rose-300 text-rose-900/80'
                            }`}
                          >
                            <span>सूर्यपुंज सामाजिक कल्याण संस्थान • suryapunj.org</span>
                            <span>100% सत्यापित एवं स्वीकृत (Approved) परिचय</span>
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
