import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  Ban,
  BookOpen,
  Briefcase,
  Calendar,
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
  Lock,
  MapPin,
  Maximize2,
  Palette,
  Phone,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Unlock,
  User,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import {
  loadBookletBackgrounds,
  saveBookletBackgrounds,
  type SavedBgAsset,
} from '../lib/bookletBackgroundStore';
import {
  computeBiodataCompleteness,
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isFieldMissingValue,
  matchesDirectorySearchMode,
  normalizeMaxTwoPhones,
  type DirectorySearchMode,
} from '../lib/biodataCompleteness';
import {
  matchesBookletRegionFilter,
  sortBookletByLocationAndSurname,
  type BookletRegionFilter,
} from '../lib/bookletLocationSort';
import { compactBookletAddress, compactBookletOccupation } from '../lib/bookletTextCompact';
import { sortByManualPositions } from '../lib/directorySort';
import {
  BOOKLET_PAGE_SIZE_LIST,
  getBookletPageSpec,
  isBookletPageSize,
  type BookletPageSize,
  type BookletPageSpec,
} from '../lib/bookletPageSizes';
import type { KarmaSubmission, Language } from '../types/models';

export type BookletCardsPerPage = 4 | 6 | 8;
export type BookletGenderScope = 'both' | 'groom' | 'bride';

export interface BookletFieldConfig {
  father: boolean;
  mother: boolean;
  gotra: boolean;
  mamaGotra: boolean;
  dobHeight: boolean;
  complexion: boolean;
  education: boolean;
  occupationIncome: boolean;
  showIncome: boolean;
  address: boolean;
  phone: boolean;
  about: boolean;
}

const DEFAULT_FIELDS: BookletFieldConfig = {
  father: true,
  mother: true,
  gotra: true,
  mamaGotra: true,
  dobHeight: true,
  complexion: true,
  education: true,
  occupationIncome: true,
  showIncome: false,
  address: true,
  phone: true,
  about: false,
};

export type BookletFontFamily =
  | 'Kohinoor Devanagari'
  | 'Noto Serif Devanagari'
  | 'Tiro Devanagari Hindi'
  | 'Noto Sans Devanagari';

export interface BookletCardDesignConfig {
  fontFamily: BookletFontFamily;
  photoWidthPx: number;
  photoShape: 'rounded-xl' | 'rounded-2xl' | 'rounded-full';
  serialPosition: 'top-right' | 'top-left';
  serialSizePx: number;
  nameSizePx: number;
  fatherSizePx: number;
  detailsSizePx: number;
  lineSpacing: 'tight' | 'normal' | 'relaxed';
  nameColorOverride: string;
}

export const BOOKLET_FONT_OPTIONS: { value: BookletFontFamily; label: string }[] = [
  { value: 'Kohinoor Devanagari', label: 'Kohinoor Devanagari (मॉडर्न)' },
  { value: 'Tiro Devanagari Hindi', label: 'Tiro Devanagari Hindi (क्लासिक)' },
  { value: 'Noto Serif Devanagari', label: 'Noto Serif Devanagari (प्रिंट सेरिफ़)' },
  { value: 'Noto Sans Devanagari', label: 'Noto Sans Devanagari (डिफ़ॉल्ट)' },
];

const DEFAULT_CARD_DESIGN: BookletCardDesignConfig = {
  fontFamily: 'Kohinoor Devanagari',
  photoWidthPx: 0,
  photoShape: 'rounded-xl',
  serialPosition: 'top-right',
  serialSizePx: 32,
  nameSizePx: 0,
  fatherSizePx: 0,
  detailsSizePx: 0,
  lineSpacing: 'normal',
  nameColorOverride: '',
};

const CARD_DESIGN_STORAGE_KEY = 'suryapunj_booklet_card_design_v1';
const FIELD_CONFIG_STORAGE_KEY = 'suryapunj_booklet_fields_v1';
const CARD_ORDER_STORAGE_KEY = 'suryapunj_booklet_card_order_v1';
const IGNORED_CARDS_STORAGE_KEY = 'suryapunj_booklet_ignored_cards_v1';
const MANUAL_POS_STORAGE_KEY = 'suryapunj_booklet_manual_pos_v1';

interface SafeZoneMargins {
  topPct: number;
  bottomPct: number;
  leftPct: number;
  rightPct: number;
}

const BG_ACTIVE_KEY = 'suryapunj_booklet_bg_active_v1';
const BG_LOCKED_KEY = 'suryapunj_booklet_bg_locked_v1';
const PAGE_SIZE_STORAGE_KEY = 'suryapunj_booklet_page_size_v1';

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

function extractSheetSerial(submission: KarmaSubmission): string {
  const m = submission.matrimonial;
  if (m?.serialNo?.trim()) return m.serialNo.trim();
  const refMatch = submission.refCode.match(/\d+/);
  return refMatch ? refMatch[0] : submission.refCode;
}

const TRANSPARENT_PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

type BookletExportQuality = 'standard' | 'print';

const EXPORT_IMAGE_CACHE = new Map<string, string>();

async function canvasDataUrlFallback(url: string): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  return await new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 7000);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const w = img.naturalWidth || 400;
        const h = img.naturalHeight || 500;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

async function fetchAsDataUrl(url: string): Promise<string | null> {
  const tryFetch = async (target: string): Promise<string | null> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(target, { mode: 'cors', signal: controller.signal });
      if (!res.ok) return null;
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  };
  return (
    (await tryFetch(url)) ||
    (await tryFetch(`https://wsrv.nl/?url=${encodeURIComponent(url)}&w=700&output=jpg`)) ||
    (await tryFetch(`https://images.weserv.nl/?url=${encodeURIComponent(url)}&w=700&output=jpg`)) ||
    (await canvasDataUrlFallback(url))
  );
}

async function waitForImgElementReady(img: HTMLImageElement): Promise<void> {
  if (!img.complete) {
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 5000);
      const done = () => {
        window.clearTimeout(timer);
        resolve();
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }
  if (typeof img.decode === 'function') {
    await img.decode().catch(() => undefined);
  }
}

async function inlineExternalImagesTemporarily(node: HTMLDivElement): Promise<() => void> {
  const imgs = Array.from(node.querySelectorAll('img'));
  const restorers: Array<() => void> = [];
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  await Promise.all(
    imgs.map(async (img) => {
      const origSrc = img.getAttribute('src') || '';
      if (!origSrc || origSrc.startsWith('data:') || origSrc.startsWith('blob:')) {
        await waitForImgElementReady(img);
        return;
      }

      const resolvedFetchUrl =
        origSrc.startsWith('/') && origin ? `${origin}${origSrc}` : origSrc;
      const isSameOrigin =
        origSrc.startsWith('/') || (origin && resolvedFetchUrl.startsWith(origin));

      let cached = EXPORT_IMAGE_CACHE.get(resolvedFetchUrl);
      if (!cached) {
        if (isSameOrigin) {
          try {
            const res = await fetch(resolvedFetchUrl);
            if (res.ok) {
              const blob = await res.blob();
              cached = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = () => reject(new Error('read failed'));
                reader.readAsDataURL(blob);
              });
            }
          } catch {
            // fallback to original src below
          }
        } else {
          const fetched = await fetchAsDataUrl(resolvedFetchUrl);
          if (fetched) cached = fetched;
        }
        if (cached) {
          EXPORT_IMAGE_CACHE.set(resolvedFetchUrl, cached);
        }
      }

      if (cached) {
        img.setAttribute('src', cached);
        restorers.push(() => img.setAttribute('src', origSrc));
      }
      await waitForImgElementReady(img);
    })
  );

  return () => {
    restorers.forEach((fn) => fn());
  };
}

async function capturePageJpeg(
  node: HTMLDivElement,
  qualityMode: BookletExportQuality,
  isMultiPage: boolean,
  pageSpec: BookletPageSpec
): Promise<string> {
  if ('fonts' in document && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const restoreImages = await inlineExternalImagesTemporarily(node);
  const attempts =
    qualityMode === 'standard'
      ? [
          { pixelRatio: 1.5, quality: 0.84, skipFonts: false },
          { pixelRatio: 1.25, quality: 0.8, skipFonts: true },
        ]
      : isMultiPage
        ? [
            { pixelRatio: 2.4, quality: 0.92, skipFonts: false },
            { pixelRatio: 1.8, quality: 0.88, skipFonts: false },
            { pixelRatio: 1.4, quality: 0.84, skipFonts: true },
          ]
        : [
            { pixelRatio: 3, quality: 0.96, skipFonts: false },
            { pixelRatio: 2.2, quality: 0.92, skipFonts: false },
            { pixelRatio: 1.6, quality: 0.86, skipFonts: true },
          ];

  let lastError: unknown = null;
  try {
    for (const opt of attempts) {
      try {
        const dataUrl = await toJpeg(node, {
          quality: opt.quality,
          pixelRatio: opt.pixelRatio,
          width: pageSpec.widthPx,
          height: pageSpec.heightPx,
          style: { margin: '0', transform: 'none' },
          imagePlaceholder: TRANSPARENT_PIXEL_PNG,
          skipFonts: opt.skipFonts,
        });
        if (dataUrl && dataUrl.startsWith('data:image/jpeg') && dataUrl.length > 1000) {
          return dataUrl;
        }
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Page image capture failed');
  } finally {
    restoreImages();
  }
}

function RoyalHeritageBookletCard({
  submission,
  cardsPerPage,
  pageSize = 'a4',
  fields,
  design,
  showBoxSafeGuide = false,
  bookletSerial,
}: {
  submission: KarmaSubmission;
  cardsPerPage: BookletCardsPerPage;
  pageSize?: BookletPageSize;
  fields: BookletFieldConfig;
  design: BookletCardDesignConfig;
  showBoxSafeGuide?: boolean;
  bookletSerial?: string;
}) {
  const m = submission.matrimonial;
  if (!m) return null;

  const isGroom = m.gender === 'groom';
  const isDense = cardsPerPage >= 6;
  const isEight = cardsPerPage === 8;
  const isLandscape = pageSize === '8x10-landscape';
  const isCompactLandscape8 = isLandscape && isEight;
  const isCompactLandscape6 = isLandscape && cardsPerPage === 6;
  const isCompact8x10Eight = pageSize === '8x10' && isEight;
  const isCompact8x10Six = pageSize === '8x10' && cardsPerPage === 6;
  const resolvedPhotoUrl = resolveDirectoryPhotoUrl(m.photoUrl);
  const displayName = formatCandidateDisplayName(m.candidateName) || m.candidateName;
  const displayFather = formatFatherDisplayName(m.fatherName);

  const hasVal = (v?: string) => !isFieldMissingValue(v);
  const clean = (v?: string) => (v || '').trim();

  const theme = isGroom
    ? {
        card: 'border-[#d4a853]/90 bg-[#fffaf0]/88',
        nameColorHex: '#0b2c5d',
        serialCircle:
          'border-2 border-[#eab308] bg-gradient-to-br from-[#8b1523] via-[#a61c2b] to-[#6e0f1a] text-[#fef08a] shadow-sm ring-1 ring-[#fde047]/60',
        photo: 'border-[#c6933a] bg-[#fdf6e7]',
        icon: 'text-[#0b2c5d]',
      }
    : {
        card: 'border-[#c98b7b]/90 bg-[#fff6f2]/88',
        nameColorHex: '#7c1218',
        serialCircle:
          'border-2 border-[#eab308] bg-gradient-to-br from-[#8b1523] via-[#a61c2b] to-[#6e0f1a] text-[#fef08a] shadow-sm ring-1 ring-[#fde047]/60',
        photo: 'border-[#b96b5c] bg-[#fdf2f0]',
        icon: 'text-[#7c1218]',
      };

  const serialLabel = bookletSerial || extractSheetSerial(submission).padStart(2, '0');
  const photoW =
    design.photoWidthPx > 0
      ? design.photoWidthPx
      : isCompactLandscape8
        ? 62
        : isCompact8x10Eight
          ? 72
          : isEight
            ? 82
            : isCompactLandscape6
              ? 84
              : isCompact8x10Six
                ? 92
                : isDense
                  ? 102
                  : 126;
  const leftColW = Math.max(
    photoW + 10,
    isCompactLandscape8
      ? 72
      : isCompact8x10Eight
        ? 84
        : isEight
          ? 96
          : isCompactLandscape6
            ? 94
            : isCompact8x10Six
              ? 104
              : isDense
                ? 114
                : 138
  );
  const baseNameSize =
    design.nameSizePx > 0
      ? design.nameSizePx
      : isCompactLandscape8
        ? 10.5
        : isCompact8x10Eight
          ? 11.5
          : isEight
            ? 13
            : isCompactLandscape6
              ? 13
              : isCompact8x10Six
                ? 13.5
                : isDense
                  ? 14.5
                  : 16.5;
  const nameSize =
    displayName.length > 22
      ? Math.max(10.5, baseNameSize - 2)
      : displayName.length > 15
        ? Math.max(11.5, baseNameSize - 1)
        : baseNameSize;

  const activeFieldCount = [
    fields.father && hasVal(m.fatherName),
    fields.mother && hasVal(m.motherName),
    fields.gotra && hasVal(m.gotraOrKul),
    fields.mamaGotra && hasVal(m.mamaGotra),
    fields.dobHeight && Boolean(m.dobOrAge || m.height),
    fields.complexion && hasVal(m.complexion),
    fields.education && hasVal(m.education),
    fields.occupationIncome && Boolean(m.occupation || m.monthlyIncome),
    fields.address && hasVal(m.cityState),
    fields.phone && hasVal(m.contactPhone),
  ].filter(Boolean).length;

  const fatherSize =
    design.fatherSizePx > 0
      ? design.fatherSizePx
      : isCompactLandscape8
        ? 8.2
        : isCompact8x10Eight
          ? activeFieldCount >= 9
            ? 8.8
            : 9.6
          : isEight
            ? activeFieldCount >= 9
              ? 9.6
              : 10.6
            : isCompactLandscape6
              ? 10.8
              : isCompact8x10Six
                ? 11
                : isDense
                  ? 12
                  : 13.5;
  const detailsSize =
    design.detailsSizePx > 0
      ? design.detailsSizePx
      : isCompactLandscape8
        ? 7.2
        : isCompact8x10Eight
          ? activeFieldCount >= 9
            ? 7.7
            : 8.4
          : isEight
            ? activeFieldCount >= 9
              ? 8.3
              : 9.1
            : isCompactLandscape6
              ? 9.2
              : isCompact8x10Six
                ? 9.5
                : isDense
                  ? 10.5
                  : 12;
  const lineHeightClass =
    design.lineSpacing === 'tight'
      ? 'leading-[1.18] space-y-0'
      : design.lineSpacing === 'relaxed'
        ? 'leading-[1.46] space-y-1'
        : isCompactLandscape8
          ? 'leading-[1.12] space-y-0'
          : isCompact8x10Eight
            ? 'leading-[1.16] space-y-0'
            : isEight && activeFieldCount >= 9
              ? 'leading-[1.22] space-y-[0.5px]'
              : 'leading-[1.34] space-y-[1.5px]';

  const dobPart = hasVal(m.dobOrAge) ? `जन्म: ${clean(m.dobOrAge)}` : '';
  const heightPart = hasVal(m.height) ? `कद: ${clean(m.height)}` : '';
  const dobHeightLine = [dobPart, heightPart].filter(Boolean).join(' • ');

  const rawOcc = hasVal(m.occupation) ? clean(m.occupation) : '';
  const occPart = rawOcc ? compactBookletOccupation(rawOcc) : '';
  const incPart = fields.showIncome && hasVal(m.monthlyIncome) ? `(${clean(m.monthlyIncome)})` : '';
  const compactAddr = hasVal(m.cityState) ? compactBookletAddress(clean(m.cityState)) : '';
  const aboutText = hasVal(m.about) && !/^शीट क्रमांक/i.test(clean(m.about)) ? clean(m.about) : '';

  const serialSize = Math.max(24, Math.min(46, design.serialSizePx || 32));
  const serialFontPx = Math.max(10, Math.round(serialSize * 0.38));
  const badgePadClass =
    design.serialPosition === 'top-right' ? 'pr-9' : '';

  return (
    <div
      style={{ fontFamily: `'${design.fontFamily}', 'Noto Sans Devanagari', sans-serif` }}
      className={`relative flex h-full min-h-0 items-stretch overflow-hidden rounded-xl border-[1.5px] shadow-xs ${
        isEight ? 'gap-2 px-2 py-1' : isDense ? 'gap-2.5 p-2.5' : 'gap-3.5 p-3'
      } ${theme.card}`}
    >
      {/* Border-Connected Stylish Corner Serial Badge */}
      {showBoxSafeGuide && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] z-0 rounded-[9px] border border-dashed border-amber-500/45"
        />
      )}
      <span
        style={{
          minWidth: `${Math.max(30, serialSize + 2)}px`,
          height: `${Math.max(22, Math.round(serialSize * 0.72))}px`,
          fontSize: `${serialFontPx}px`,
        }}
        className={`absolute top-0 z-10 inline-flex shrink-0 items-center justify-center px-2 font-black leading-none tracking-tight ${
          design.serialPosition === 'top-left'
            ? 'left-0 rounded-br-xl border-b-[1.5px] border-r-[1.5px]'
            : 'right-0 rounded-bl-xl border-b-[1.5px] border-l-[1.5px]'
        } border-[#eab308] bg-gradient-to-br from-[#8b1523] via-[#a61c2b] to-[#6e0f1a] text-[#fef08a] shadow-xs`}
        title={`क्रमांक ${serialLabel}`}
      >
        {serialLabel}
      </span>

      {/* Left Column: Photo Moved Higher + Candidate Name Directly Below Photo */}
      <div
        style={{ width: `${leftColW}px` }}
        className={`flex shrink-0 flex-col items-center justify-center ${
          design.serialPosition === 'top-left' ? 'pt-3.5 pb-0.5' : 'py-0.5'
        }`}
      >
        <div
          style={{ width: `${photoW}px` }}
          className={`aspect-[4/5] overflow-hidden border-2 shadow-2xs ${design.photoShape} ${theme.photo}`}
        >
          {resolvedPhotoUrl ? (
            <img
              src={resolvedPhotoUrl}
              alt={displayName}
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-amber-50/90 px-1.5 text-center text-amber-900">
              <User className="h-5 w-5 text-amber-700/70" />
              <span className="mt-1 text-[9px] font-black leading-tight">
                फ़ोटो उपलब्ध नहीं
              </span>
            </div>
          )}
        </div>

        <h4
          style={{
            fontSize: `${nameSize}px`,
            color: design.nameColorOverride || theme.nameColorHex,
          }}
          className="mt-2 w-full break-words px-0.5 text-center font-black leading-[1.32] tracking-tight"
        >
          {displayName}
        </h4>
      </div>

      {/* Right Column: Starts Directly with Father Name + Aligned Icon Rows */}
      <div
        style={{ fontSize: `${detailsSize}px` }}
        className={`flex min-h-0 min-w-0 flex-1 flex-col justify-center py-0.5 text-slate-900 ${lineHeightClass}`}
      >
        {fields.father && hasVal(m.fatherName) && (
          <p
            style={{ fontSize: `${fatherSize}px` }}
            className={`flex items-start gap-1 border-b border-amber-300/70 pb-0.5 font-extrabold leading-[1.32] text-slate-950 ${badgePadClass}`}
          >
            <User className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <span className={theme.icon}>पिता:</span> {displayFather}
            </span>
          </p>
        )}
        {fields.mother && hasVal(m.motherName) && (
          <p className="flex items-start gap-1.5 pt-[1px]">
            <Users className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>माता:</strong> {clean(m.motherName)}
            </span>
          </p>
        )}
        {fields.gotra && hasVal(m.gotraOrKul) && (
          <p className="flex items-start gap-1.5 pt-[1px]">
            <Sun className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>गोत्र:</strong> {clean(m.gotraOrKul)}
            </span>
          </p>
        )}
        {fields.mamaGotra && hasVal(m.mamaGotra) && (
          <p className="flex items-start gap-1.5 pt-[1px]">
            <Users className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>मामा गोत्र:</strong> {clean(m.mamaGotra)}
            </span>
          </p>
        )}
        {fields.dobHeight && dobHeightLine && (
          <p className="flex items-start gap-1.5 pt-[1px] font-semibold text-slate-900">
            <Calendar className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">{dobHeightLine}</span>
          </p>
        )}
        {fields.complexion && hasVal(m.complexion) && (
          <p className="flex items-start gap-1.5 pt-[1px]">
            <Sparkles className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>रंग:</strong> {clean(m.complexion)}
            </span>
          </p>
        )}
        {fields.education && hasVal(m.education) && (
          <p className="flex items-start gap-1.5 pt-[1px]">
            <GraduationCap className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>शिक्षा:</strong> {clean(m.education)}
            </span>
          </p>
        )}
        {fields.occupationIncome && (occPart || incPart) && (
          <p className="flex items-start gap-1.5 pt-[1px]">
            <Briefcase className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>कार्य:</strong> {occPart}{' '}
              {incPart && <span className="whitespace-nowrap font-bold">{incPart}</span>}
            </span>
          </p>
        )}
        {fields.address && compactAddr && (
          <p className="flex items-start gap-1.5 pt-[1px] text-slate-800">
            <MapPin className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>पता:</strong> {compactAddr}
            </span>
          </p>
        )}
        {fields.phone && hasVal(m.contactPhone) && (
          <p className="flex items-center gap-1.5 pt-0.5 font-extrabold text-slate-950">
            <Phone className={`h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>संपर्क:</strong> {normalizeMaxTwoPhones(m.contactPhone)}
            </span>
          </p>
        )}
        {fields.about && aboutText && (
          <p className="flex items-start gap-1.5 pt-[1px] text-slate-700">
            <FileText className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${theme.icon}`} />
            <span className="min-w-0 break-words">
              <strong className={theme.icon}>विवरण:</strong> {aboutText}
            </span>
          </p>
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
  const pendingProfiles = useMemo(
    () => profiles.filter((p) => p.status === 'pending' && p.matrimonial),
    [profiles]
  );
  const completeApprovedCount = useMemo(
    () =>
      approvedProfiles.filter((p) =>
        Boolean(p.matrimonial && computeBiodataCompleteness(p.matrimonial).isComplete)
      ).length,
    [approvedProfiles]
  );

  const [onlyComplete100, setOnlyComplete100] = useState(true);
  const [includePending, setIncludePending] = useState(false);
  const [locationSortEnabled, setLocationSortEnabled] = useState(true);
  const [regionFilter, setRegionFilter] = useState<BookletRegionFilter>('all');
  const [checklistStatusFilter, setChecklistStatusFilter] = useState<
    'all' | 'complete' | 'incomplete' | 'pending'
  >('all');
  const [cardsPerPage, setCardsPerPage] = useState<BookletCardsPerPage>(8);
  const [pageSize, setPageSize] = useState<BookletPageSize>(() => {
    try {
      const raw = localStorage.getItem(PAGE_SIZE_STORAGE_KEY);
      return isBookletPageSize(raw) ? raw : 'a4';
    } catch {
      return 'a4';
    }
  });
  const [sizeChooserOpen, setSizeChooserOpen] = useState(false);
  const wasModalOpenRef = useRef(false);
  const pageSpec = useMemo(() => getBookletPageSpec(pageSize), [pageSize]);
  const [genderScope, setGenderScope] = useState<BookletGenderScope>('both');
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [customOrderIds, setCustomOrderIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CARD_ORDER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [checklistSearch, setChecklistSearch] = useState('');
  const [checklistSearchMode, setChecklistSearchMode] = useState<DirectorySearchMode>('all');
  const [ignoredIds, setIgnoredIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(IGNORED_CARDS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [ignoreInput, setIgnoreInput] = useState('');
  const [showIgnorePanel, setShowIgnorePanel] = useState(false);
  const [manualPosMap, setManualPosMap] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(MANUAL_POS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const [draftPosMap, setDraftPosMap] = useState<Record<string, string>>({});
  const [fields, setFields] = useState<BookletFieldConfig>(() => {
    try {
      const raw = localStorage.getItem(FIELD_CONFIG_STORAGE_KEY);
      return raw ? { ...DEFAULT_FIELDS, ...(JSON.parse(raw) as Partial<BookletFieldConfig>) } : DEFAULT_FIELDS;
    } catch {
      return DEFAULT_FIELDS;
    }
  });
  const [cardDesign, setCardDesign] = useState<BookletCardDesignConfig>(() => {
    try {
      const raw = localStorage.getItem(CARD_DESIGN_STORAGE_KEY);
      return raw ? { ...DEFAULT_CARD_DESIGN, ...(JSON.parse(raw) as Partial<BookletCardDesignConfig>) } : DEFAULT_CARD_DESIGN;
    } catch {
      return DEFAULT_CARD_DESIGN;
    }
  });
  const [designerOpen, setDesignerOpen] = useState(false);
  const [zoomPct, setZoomPct] = useState(90);

  // Permanent Background Library (IndexedDB) + Lock
  const [bgLibrary, setBgLibrary] = useState<SavedBgAsset[]>([]);
  const bgHydratedRef = useRef(false);
  const [activeBgId, setActiveBgId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(BG_ACTIVE_KEY);
    } catch {
      return null;
    }
  });
  const [bgLocked, setBgLocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BG_LOCKED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const customBgUrl = useMemo(() => {
    if (!activeBgId) return null;
    return bgLibrary.find((b) => b.id === activeBgId)?.dataUrl || null;
  }, [bgLibrary, activeBgId]);

  useEffect(() => {
    let cancelled = false;
    void loadBookletBackgrounds().then((loaded) => {
      if (cancelled) return;
      setBgLibrary(loaded);
      bgHydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!bgHydratedRef.current) return;
    void saveBookletBackgrounds(bgLibrary);
  }, [bgLibrary]);

  useEffect(() => {
    try {
      localStorage.setItem(CARD_ORDER_STORAGE_KEY, JSON.stringify(customOrderIds));
    } catch {
      // ignore
    }
  }, [customOrderIds]);

  useEffect(() => {
    try {
      localStorage.setItem(IGNORED_CARDS_STORAGE_KEY, JSON.stringify(ignoredIds));
    } catch {
      // ignore
    }
  }, [ignoredIds]);

  useEffect(() => {
    try {
      localStorage.setItem(MANUAL_POS_STORAGE_KEY, JSON.stringify(manualPosMap));
    } catch {
      // ignore
    }
  }, [manualPosMap]);

  useEffect(() => {
    try {
      if (activeBgId) localStorage.setItem(BG_ACTIVE_KEY, activeBgId);
      else localStorage.removeItem(BG_ACTIVE_KEY);
    } catch {
      // ignore
    }
  }, [activeBgId]);

  useEffect(() => {
    try {
      localStorage.setItem(BG_LOCKED_KEY, String(bgLocked));
    } catch {
      // ignore
    }
  }, [bgLocked]);

  useEffect(() => {
    try {
      localStorage.setItem(CARD_DESIGN_STORAGE_KEY, JSON.stringify(cardDesign));
    } catch {
      // ignore
    }
  }, [cardDesign]);

  useEffect(() => {
    if (open && !wasModalOpenRef.current) {
      setSizeChooserOpen(true);
    }
    wasModalOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    try {
      localStorage.setItem(PAGE_SIZE_STORAGE_KEY, pageSize);
    } catch {
      // ignore
    }
  }, [pageSize]);

  useEffect(() => {
    try {
      localStorage.setItem(FIELD_CONFIG_STORAGE_KEY, JSON.stringify(fields));
    } catch {
      // ignore
    }
  }, [fields]);

  // Safe-Zone Marking + Size Lock
  const [sizeLocked, setSizeLocked] = useState(false);
  const [hideDefaultChrome, setHideDefaultChrome] = useState(true);
  const [showSafeZoneGuide, setShowSafeZoneGuide] = useState(true);
  const [isExportingNow, setIsExportingNow] = useState(false);
  const [safeZone, setSafeZone] = useState<SafeZoneMargins>({
    topPct: 23,
    bottomPct: 12,
    leftPct: 4,
    rightPct: 4,
  });

  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null);
  const [exportingPageIdx, setExportingPageIdx] = useState<number | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [qualityPrompt, setQualityPrompt] = useState<
    null | { mode: 'pdf' } | { mode: 'jpeg'; page: BookletPageChunk }
  >(null);

  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const ignoredIdSet = useMemo(() => new Set(ignoredIds), [ignoredIds]);

  const ignoredProfiles = useMemo(
    () => profiles.filter((p) => ignoredIdSet.has(p.id) && p.matrimonial),
    [profiles, ignoredIdSet]
  );

  const eligibleProfiles = useMemo(() => {
    const pool = includePending ? [...approvedProfiles, ...pendingProfiles] : approvedProfiles;
    return pool.filter((p) => {
      if (ignoredIdSet.has(p.id)) return false;
      if (!matchesBookletRegionFilter(p.matrimonial?.cityState, regionFilter)) return false;
      if (p.status === 'pending') return true;
      if (!onlyComplete100) return true;
      return Boolean(p.matrimonial && computeBiodataCompleteness(p.matrimonial).isComplete);
    });
  }, [approvedProfiles, pendingProfiles, ignoredIdSet, includePending, onlyComplete100, regionFilter]);

  const orderedEligibleProfiles = useMemo(() => {
    const base = locationSortEnabled
      ? sortBookletByLocationAndSurname(eligibleProfiles)
      : eligibleProfiles;
    let customSorted = base;
    if (customOrderIds.length > 0) {
      const rank = new Map<string, number>();
      customOrderIds.forEach((id, idx) => rank.set(id, idx));
      customSorted = [...base].sort((a, b) => {
        const ra = rank.get(a.id);
        const rb = rank.get(b.id);
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return -1;
        if (rb !== undefined) return 1;
        return 0;
      });
    }
    return sortByManualPositions(customSorted, manualPosMap);
  }, [eligibleProfiles, customOrderIds, manualPosMap, locationSortEnabled]);

  const scopedProfiles = useMemo(() => {
    return orderedEligibleProfiles.filter((p) => {
      if (genderScope === 'both') return true;
      return p.matrimonial?.gender === genderScope;
    });
  }, [orderedEligibleProfiles, genderScope]);

  const checklistFilteredProfiles = useMemo(() => {
    const statusFiltered = scopedProfiles.filter((p) => {
      if (checklistStatusFilter === 'all') return true;
      if (checklistStatusFilter === 'pending') return p.status === 'pending';
      const isComplete = Boolean(p.matrimonial && computeBiodataCompleteness(p.matrimonial).isComplete);
      if (checklistStatusFilter === 'complete') return p.status === 'approved' && isComplete;
      return p.status === 'approved' && !isComplete;
    });
    const q = checklistSearch.trim();
    if (!q) return statusFiltered;
    return statusFiltered.filter((p) =>
      matchesDirectorySearchMode(p, q, checklistSearchMode, true)
    );
  }, [scopedProfiles, checklistStatusFilter, checklistSearch, checklistSearchMode]);

  const moveCardOrder = (id: string, direction: 'up' | 'down') => {
    const visibleIdx = checklistFilteredProfiles.findIndex((p) => p.id === id);
    if (visibleIdx < 0) return;
    const targetVisibleIdx = direction === 'up' ? visibleIdx - 1 : visibleIdx + 1;
    if (targetVisibleIdx < 0 || targetVisibleIdx >= checklistFilteredProfiles.length) return;
    const swapId = checklistFilteredProfiles[targetVisibleIdx].id;

    const baseIds = orderedEligibleProfiles.map((p) => p.id);
    // Merge any missing IDs from full pool so order remains consistent across filters
    const fullIds = [
      ...baseIds,
      ...profiles.map((p) => p.id).filter((pid) => !baseIds.includes(pid)),
    ];
    const idxA = fullIds.indexOf(id);
    const idxB = fullIds.indexOf(swapId);
    if (idxA < 0 || idxB < 0) return;
    const next = [...fullIds];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
    setCustomOrderIds(next);
  };

  const effectiveSelectedIds = useMemo(() => {
    if (selectedIds) return selectedIds;
    return new Set(scopedProfiles.map((p) => p.id));
  }, [selectedIds, scopedProfiles]);

  const selectedProfiles = useMemo(
    () => scopedProfiles.filter((p) => effectiveSelectedIds.has(p.id)),
    [scopedProfiles, effectiveSelectedIds]
  );

  const { pages, bookletSerialMap } = useMemo(() => {
    const grooms = selectedProfiles.filter((p) => p.matrimonial?.gender === 'groom');
    const brides = selectedProfiles.filter((p) => p.matrimonial?.gender === 'bride');
    const serialMap = new Map<string, string>();
    grooms.forEach((p, idx) => serialMap.set(p.id, String(idx + 1).padStart(2, '0')));
    brides.forEach((p, idx) => serialMap.set(p.id, String(idx + 1).padStart(2, '0')));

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
    return { pages: result, bookletSerialMap: serialMap };
  }, [selectedProfiles, genderScope, cardsPerPage]);

  if (!open) return null;

  const handleBgUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const newAsset: SavedBgAsset = {
        id: `bg-${Date.now()}`,
        name: file.name.slice(0, 22),
        dataUrl: String(reader.result),
      };
      setBgLibrary((prev) => [newAsset, ...prev].slice(0, 8));
      if (!bgLocked) {
        setActiveBgId(newAsset.id);
        setHideDefaultChrome(true);
      }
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

  const downloadSinglePageJpeg = async (
    page: BookletPageChunk,
    qualityMode: BookletExportQuality
  ) => {
    const node = pageRefs.current[page.pageNumber];
    if (!node) return;
    setQualityPrompt(null);
    setExportingPageIdx(page.pageNumber);
    setIsExportingNow(true);
    setExportNotice(null);
    try {
      await waitFrame();
      const dataUrl = await capturePageJpeg(node, qualityMode, false, pageSpec);
      const link = document.createElement('a');
      link.download = `suryapunj-${pageSize}-${page.gender}-page-${String(page.pageNumber).padStart(2, '0')}-${qualityMode}.jpg`;
      link.href = dataUrl;
      link.click();
      setExportNotice(
        qualityMode === 'print'
          ? `${pageSpec.shortLabel} पेज #${page.pageNumber} की हाई प्रिंट क्वालिटी JPG डाउनलोड हो गई।`
          : `${pageSpec.shortLabel} पेज #${page.pageNumber} की स्टैंडर्ड (व्यूअर) JPG डाउनलोड हो गई।`
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'JPEG export failed');
    } finally {
      setIsExportingNow(false);
      setExportingPageIdx(null);
    }
  };

  const downloadAllPdf = async (qualityMode: BookletExportQuality) => {
    if (pages.length === 0) return;
    setQualityPrompt(null);
    setExportingPdf(true);
    setIsExportingNow(true);
    setExportNotice(null);
    setPdfProgress({ current: 0, total: pages.length });
    try {
      await waitFrame();
      const pdf = new jsPDF({
        orientation: pageSpec.orientation,
        unit: 'mm',
        format: pageSpec.jsPdfFormat,
        compress: qualityMode === 'standard',
      });
      let addedPages = 0;
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const node = pageRefs.current[page.pageNumber];
        if (!node) continue;
        setPdfProgress({ current: i + 1, total: pages.length });
        const dataUrl = await capturePageJpeg(node, qualityMode, true, pageSpec);
        if (addedPages > 0) pdf.addPage(pageSpec.jsPdfFormat, pageSpec.orientation);
        pdf.addImage(
          dataUrl,
          'JPEG',
          0,
          0,
          pageSpec.widthMm,
          pageSpec.heightMm,
          undefined,
          qualityMode === 'standard' ? 'MEDIUM' : 'FAST'
        );
        addedPages++;
        // Yield briefly so browser releases previous page canvas memory
        await new Promise((r) => setTimeout(r, 40));
      }
      if (addedPages === 0) {
        throw new Error(`कोई भी ${pageSpec.shortLabel} पेज रेंडर नहीं हो सका।`);
      }
      pdf.save(`suryapunj-parichay-booklet-${pageSize}-${cardsPerPage}perpage-${qualityMode}.pdf`);
      setExportNotice(
        qualityMode === 'print'
          ? `प्रिंट-रेडी ${addedPages} ${pageSpec.shortLabel} पेजों की हाई-क्वालिटी PDF डाउनलोड हो गई।`
          : `स्टैंडर्ड (व्यूअर) क्वालिटी की ${addedPages} ${pageSpec.shortLabel} पेजों की PDF डाउनलोड हो गई।`
      );
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setPdfProgress(null);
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
    ['complexion', 'रंग'],
    ['education', 'शिक्षा'],
    ['occupationIncome', 'कार्य / व्यवसाय'],
    ['showIncome', 'मासिक आय (₹)'],
    ['address', 'पता / ग्राम'],
    ['phone', 'संपर्क नं.'],
    ['about', 'अतिरिक्त विवरण'],
  ];

  const useDefaultChrome = !customBgUrl || !hideDefaultChrome;
  const previewScale = zoomPct / 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-1 sm:p-3 backdrop-blur-xs">
      <div className="flex h-[96dvh] w-full max-w-[97vw] flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-2.5 text-white">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-black sm:text-base">
                {lang === 'hi'
                  ? `परिचय बुकलेट स्टूडियो (${pageSpec.shortLabel} • Approved + 100% पूर्ण • प्रिंट क्वालिटी)`
                  : `Matrimonial Booklet Studio (${pageSpec.shortLabel} • Print Quality)`}
              </h2>
              <p className="text-[11px] font-medium text-amber-200">
                Approved: {approvedProfiles.length} | 100% पूर्ण: {completeApprovedCount} | Pending:{' '}
                {pendingProfiles.length} | चयनित: {selectedProfiles.length} | {pageSpec.shortLabel} पेज:{' '}
                {pages.length} ({pageSpec.dimensionsText})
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-white px-4 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-amber-300 bg-amber-50/70 p-0.5 text-xs font-extrabold">
              {(
                [
                  ['both', 'दोनों (युवक + युवती)'],
                  ['groom', 'केवल युवक'],
                  ['bride', 'केवल युवती'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setGenderScope(val);
                    setSelectedIds(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    genderScope === val
                      ? 'bg-[#0b2c5d] text-white'
                      : 'text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Page Size Switcher (A4 / 8×10) */}
            <div
              className="inline-flex rounded-xl border border-[#0b2c5d]/30 bg-sky-50/80 p-0.5 text-xs font-extrabold"
              aria-label="पेज साइज चुनें"
            >
              {BOOKLET_PAGE_SIZE_LIST.map((spec) => (
                <button
                  key={spec.id}
                  type="button"
                  data-testid={`booklet-size-btn-${spec.id}`}
                  onClick={() => setPageSize(spec.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                    pageSize === spec.id
                      ? 'bg-[#0b2c5d] text-white shadow-2xs'
                      : 'text-[#0b2c5d] hover:bg-sky-100'
                  }`}
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>{spec.shortLabel}</span>
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl border border-amber-300 bg-amber-50/70 p-0.5 text-xs font-extrabold">
              {([4, 6, 8] as BookletCardsPerPage[]).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setCardsPerPage(count)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    cardsPerPage === count
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-700 hover:bg-amber-100'
                  }`}
                >
                  {count} कार्ड / पेज
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-950">
              <input
                type="checkbox"
                checked={onlyComplete100}
                onChange={(e) => {
                  setOnlyComplete100(e.target.checked);
                  setSelectedIds(null);
                }}
                className="h-3.5 w-3.5 accent-emerald-700"
              />
              <span>केवल 100% पूर्ण ({completeApprovedCount}/{approvedProfiles.length})</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-950">
              <input
                type="checkbox"
                checked={includePending}
                onChange={(e) => {
                  setIncludePending(e.target.checked);
                  setSelectedIds(null);
                }}
                className="h-3.5 w-3.5 accent-amber-700"
              />
              <span>+ पेंडिंग कार्ड ({pendingProfiles.length})</span>
            </label>

            <label
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-extrabold transition ${
                locationSortEnabled
                  ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                  : 'border-sky-300 bg-sky-50 text-[#0b2c5d]'
              }`}
              title="कोर स्कोर नियम: फ़ोटो वाले सामान्य (बुरहानपुर → मप्र → अन्य) → कुशवाहा/पाटिल सेकंड लास्ट → फ़ोटो उपलब्ध नहीं सबसे अंत में"
            >
              <input
                type="checkbox"
                checked={locationSortEnabled}
                onChange={(e) => {
                  setLocationSortEnabled(e.target.checked);
                  setCustomOrderIds([]);
                }}
                className="h-3.5 w-3.5 accent-amber-400"
              />
              <span>कोर स्कोर क्रम (फ़ोटो + कुशवाहा/पाटिल सेकंड लास्ट)</span>
            </label>

            <select
              value={regionFilter}
              onChange={(e) => {
                setRegionFilter(e.target.value as BookletRegionFilter);
                setSelectedIds(null);
              }}
              aria-label="लोकेशन फ़िल्टर"
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-extrabold text-slate-800 outline-none focus:border-amber-600"
            >
              <option value="all">सभी स्थान</option>
              <option value="burhanpur">केवल बुरहानपुर</option>
              <option value="mp_other">मध्य प्रदेश (अन्य ज़िले)</option>
              <option value="maharashtra_other">महाराष्ट्र व अन्य राज्य</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Zoom Controls */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-extrabold text-slate-700">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(55, z - 15))}
                className="rounded p-0.5 hover:bg-slate-200"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                className="min-w-10 text-center text-[11px]"
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(150, z + 15))}
                className="rounded p-0.5 hover:bg-slate-200"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDesignerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-950 shadow-2xs hover:bg-amber-100"
            >
              <Palette className="h-3.5 w-3.5 text-amber-700" />
              <span>कार्ड डिज़ाइनर</span>
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#0b2c5d]/30 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-[#0b2c5d] hover:bg-sky-100">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>बैकग्राउंड जोड़ें</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
            </label>

            <button
              type="button"
              disabled={exportingPdf || pages.length === 0}
              onClick={() => setQualityPrompt({ mode: 'pdf' })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-black text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
            >
              {exportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              <span>
                {pdfProgress
                  ? `PDF तैयार (${pdfProgress.current}/${pdfProgress.total})...`
                  : `${pageSpec.shortLabel} PDF डाउनलोड (${pages.length} पेज)`}
              </span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-1.5 text-xs font-bold text-emerald-900">
            {exportNotice}
          </div>
        )}

        {/* Workspace */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Panel */}
          <div className="flex flex-col gap-2.5 overflow-y-auto border-b border-amber-200 bg-white p-3 lg:col-span-3 lg:border-r lg:border-b-0">
            {/* Safe Zone Marking + Lock */}
            <div className="rounded-2xl border border-amber-300 bg-[#fdf8eb] p-2.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-xs font-black text-[#0b2c5d]">
                  <Sliders className="h-3.5 w-3.5 text-amber-700" />
                  सेफ ज़ोन (%)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSizeLocked((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-black transition ${
                      sizeLocked
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-amber-400 bg-white text-amber-900 hover:bg-amber-50'
                    }`}
                  >
                    {sizeLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{sizeLocked ? 'साइज लॉक' : 'लॉक करें'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={sizeLocked}
                    onClick={() => {
                      const avgLR = Number(((safeZone.leftPct + safeZone.rightPct) / 2).toFixed(1));
                      setSafeZone((prev) => ({
                        ...prev,
                        leftPct: avgLR,
                        rightPct: avgLR,
                      }));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#0b2c5d]/30 bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#0b2c5d] hover:bg-sky-50 disabled:opacity-50"
                  >
                    <AlignCenter className="h-3 w-3" />
                    <span>सेंटर</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSafeZoneGuide((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700"
                  >
                    {showSafeZoneGuide ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-bold text-slate-700">
                <label>
                  ऊपर: {safeZone.topPct}%
                  <input
                    type="range"
                    disabled={sizeLocked}
                    min={1}
                    max={30}
                    step={0.5}
                    value={safeZone.topPct}
                    onChange={(e) => setSafeZone({ ...safeZone, topPct: Number(e.target.value) })}
                    className="w-full accent-[#0b2c5d] disabled:opacity-50"
                  />
                </label>
                <label>
                  नीचे: {safeZone.bottomPct}%
                  <input
                    type="range"
                    disabled={sizeLocked}
                    min={1}
                    max={25}
                    step={0.5}
                    value={safeZone.bottomPct}
                    onChange={(e) =>
                      setSafeZone({ ...safeZone, bottomPct: Number(e.target.value) })
                    }
                    className="w-full accent-[#0b2c5d] disabled:opacity-50"
                  />
                </label>
                <label>
                  बाएँ: {safeZone.leftPct}%
                  <input
                    type="range"
                    disabled={sizeLocked}
                    min={1}
                    max={15}
                    step={0.5}
                    value={safeZone.leftPct}
                    onChange={(e) => setSafeZone({ ...safeZone, leftPct: Number(e.target.value) })}
                    className="w-full accent-[#0b2c5d] disabled:opacity-50"
                  />
                </label>
                <label>
                  दाएँ: {safeZone.rightPct}%
                  <input
                    type="range"
                    disabled={sizeLocked}
                    min={1}
                    max={15}
                    step={0.5}
                    value={safeZone.rightPct}
                    onChange={(e) =>
                      setSafeZone({ ...safeZone, rightPct: Number(e.target.value) })
                    }
                    className="w-full accent-[#0b2c5d] disabled:opacity-50"
                  />
                </label>
              </div>
              {customBgUrl && (
                <label className="mt-1.5 flex cursor-pointer items-center gap-1.5 text-[10.5px] font-bold text-slate-800">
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

            {/* Background Asset Library + Background Lock */}
            {bgLibrary.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black text-[#0b2c5d]">
                    बैकग्राउंड लाइब्रेरी ({bgLibrary.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setBgLocked((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-black ${
                      bgLocked
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {bgLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{bgLocked ? 'बैकग्राउंड लॉक' : 'लॉक करें'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={bgLocked}
                    onClick={() => setActiveBgId(null)}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-bold disabled:opacity-50 ${
                      !activeBgId
                        ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    डिफ़ॉल्ट
                  </button>
                  {bgLibrary.map((bg) => (
                    <div key={bg.id} className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={bgLocked}
                        onClick={() => setActiveBgId(bg.id)}
                        className={`max-w-24 truncate rounded-lg border px-2 py-1 text-[10px] font-bold disabled:opacity-50 ${
                          activeBgId === bg.id
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {bg.name}
                      </button>
                      {!bgLocked && (
                        <button
                          type="button"
                          onClick={() => {
                            setBgLibrary((prev) => prev.filter((item) => item.id !== bg.id));
                            if (activeBgId === bg.id) setActiveBgId(null);
                          }}
                          className="rounded p-0.5 text-red-600 hover:bg-red-50"
                          title="Delete Background"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Field Tick-Marks */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5">
              <p className="mb-1 text-xs font-black text-[#0b2c5d]">
                कार्ड जानकारियाँ (टिक करें)
              </p>
              <div className="grid grid-cols-2 gap-1">
                {FIELD_LABELS.map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-bold text-slate-800"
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

            {/* Candidate Selection Checklist + Sheet Serial Search */}
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-xs font-black text-[#0b2c5d]">
                  कार्ड चुनें ({selectedProfiles.length}/{scopedProfiles.length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {(customOrderIds.length > 0 || Object.keys(manualPosMap).length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomOrderIds([]);
                        setManualPosMap({});
                        setDraftPosMap({});
                      }}
                      className="inline-flex items-center gap-0.5 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900"
                      title="क्रम रीसेट करें"
                    >
                      <RotateCcw className="h-2.5 w-2.5" /> क्रम रीसेट
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowIgnorePanel((v) => !v)}
                    className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${
                      showIgnorePanel || ignoredIds.length > 0
                        ? 'border-red-300 bg-red-50 text-red-800'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <Ban className="h-3 w-3" /> इग्नोर ({ignoredIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Set(effectiveSelectedIds);
                      checklistFilteredProfiles.forEach((p) => next.add(p.id));
                      setSelectedIds(next);
                    }}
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

              {showIgnorePanel && (
                <div className="space-y-1.5 rounded-xl border border-red-200 bg-red-50/70 p-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-black text-red-900">
                      कार्ड इग्नोर लिस्ट ({ignoredProfiles.length})
                    </span>
                    {selectedProfiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const toIgnore = selectedProfiles.map((p) => p.id);
                          setIgnoredIds((prev) => Array.from(new Set([...prev, ...toIgnore])));
                          setSelectedIds(new Set());
                        }}
                        className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[9.5px] font-extrabold text-red-800 hover:bg-red-100"
                      >
                        चयनित ({selectedProfiles.length}) इग्नोर करें
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <input
                      value={ignoreInput}
                      onChange={(e) => setIgnoreInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && ignoreInput.trim()) {
                          e.preventDefault();
                          const matchedIds = profiles
                            .filter((p) =>
                              matchesDirectorySearchMode(p, ignoreInput, 'all', true)
                            )
                            .map((p) => p.id);
                          if (matchedIds.length > 0) {
                            setIgnoredIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
                            setIgnoreInput('');
                          }
                        }
                      }}
                      placeholder="नंबर डालें (05, 11, 2665, JSPMAT2665)..."
                      className="h-7 min-w-0 flex-1 rounded-lg border border-red-200 bg-white px-2 text-[10.5px] font-semibold outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!ignoreInput.trim()) return;
                        const matchedIds = profiles
                          .filter((p) =>
                            matchesDirectorySearchMode(p, ignoreInput, 'all', true)
                          )
                          .map((p) => p.id);
                        if (matchedIds.length > 0) {
                          setIgnoredIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
                          setIgnoreInput('');
                        }
                      }}
                      className="shrink-0 rounded-lg bg-red-700 px-2 py-1 text-[10px] font-extrabold text-white hover:bg-red-800"
                    >
                      इग्नोर करें
                    </button>
                  </div>
                  {ignoredProfiles.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
                        {ignoredProfiles.map((ip) => (
                          <span
                            key={ip.id}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-red-900"
                          >
                            <span>
                              #{extractSheetSerial(ip)}{' '}
                              {formatCandidateDisplayName(ip.matrimonial?.candidateName || '').slice(0, 14)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setIgnoredIds((prev) => prev.filter((id) => id !== ip.id))
                              }
                              className="text-red-600 hover:text-red-900"
                              title="वापस लाएं"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIgnoredIds([])}
                        className="text-[9.5px] font-extrabold text-red-800 underline"
                      >
                        सभी इग्नोर कार्ड वापस लाएं
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', 'सभी'],
                    ['complete', '100% पूर्ण'],
                    ['incomplete', 'अपूर्ण (185 में से)'],
                    ['pending', 'Pending'],
                  ] as const
                ).map(([fVal, fLabel]) => (
                  <button
                    key={fVal}
                    type="button"
                    onClick={() => {
                      setChecklistStatusFilter(fVal);
                      if (fVal === 'incomplete' && onlyComplete100) {
                        setOnlyComplete100(false);
                      } else if (fVal === 'pending' && !includePending) {
                        setIncludePending(true);
                      }
                    }}
                    className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-extrabold transition ${
                      checklistStatusFilter === fVal
                        ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
                    }`}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', 'सभी'],
                    ['name', 'नाम'],
                    ['card_no', 'कार्ड नं. (JSP-MAT)'],
                    ['serial_no', 'क्रमांक'],
                  ] as const
                ).map(([mVal, mLabel]) => (
                  <button
                    key={mVal}
                    type="button"
                    onClick={() => setChecklistSearchMode(mVal)}
                    className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-extrabold transition ${
                      checklistSearchMode === mVal
                        ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-amber-50'
                    }`}
                  >
                    {mLabel}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={checklistSearch}
                  onChange={(e) => setChecklistSearch(e.target.value)}
                  placeholder={
                    checklistSearchMode === 'card_no'
                      ? 'कार्ड नं. (JSPMAT2665, 2665, 5962)...'
                      : checklistSearchMode === 'serial_no'
                        ? 'क्रमांक (01, 108, 109)...'
                        : checklistSearchMode === 'name'
                          ? 'नाम से खोजें...'
                          : 'कार्ड नं. (JSPMAT2665), क्रमांक (108) या नाम...'
                  }
                  className="h-8 w-full rounded-xl border border-slate-300 bg-white pl-8 pr-7 text-[11px] font-semibold outline-none focus:border-amber-600"
                />
                {checklistSearch && (
                  <button
                    type="button"
                    onClick={() => setChecklistSearch('')}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {checklistFilteredProfiles.map((p, idx) => {
                  const checked = effectiveSelectedIds.has(p.id);
                  const isGroom = p.matrimonial?.gender === 'groom';
                  const sno = extractSheetSerial(p);
                  const isPendingCard = p.status === 'pending';
                  const isCompleteCard = Boolean(
                    p.matrimonial && computeBiodataCompleteness(p.matrimonial).isComplete
                  );
                  return (
                    <div
                      key={p.id}
                      className={`flex w-full items-center gap-1 rounded-xl border px-1.5 py-1 text-left text-xs transition ${
                        checked
                          ? isGroom
                            ? 'border-sky-300 bg-sky-50/70'
                            : 'border-rose-300 bg-rose-50/70'
                          : 'border-slate-200 bg-slate-50/60 opacity-65'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelect(p.id)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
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
                        <span className="shrink-0 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-black text-amber-950">
                          #{sno}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-bold text-slate-900">
                          {formatCandidateDisplayName(p.matrimonial?.candidateName || '')}
                        </span>
                        {isPendingCard ? (
                          <span className="shrink-0 rounded bg-amber-200 px-1 py-0.5 text-[8.5px] font-black text-amber-950">
                            Pending
                          </span>
                        ) : !isCompleteCard ? (
                          <span className="shrink-0 rounded bg-slate-200 px-1 py-0.5 text-[8.5px] font-extrabold text-slate-700">
                            अपूर्ण
                          </span>
                        ) : null}
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 text-[8.5px] font-extrabold ${
                            isGroom ? 'bg-sky-100 text-sky-900' : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {isGroom ? 'युवक' : 'युवती'}
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <input
                          type="number"
                          min={1}
                          value={
                            draftPosMap[p.id] !== undefined
                              ? draftPosMap[p.id]
                              : manualPosMap[p.id] !== undefined
                                ? String(manualPosMap[p.id])
                                : ''
                          }
                          onChange={(e) =>
                            setDraftPosMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          onBlur={() => {
                            const raw = draftPosMap[p.id];
                            if (raw === undefined) return;
                            const num = Number(raw.trim());
                            setManualPosMap((prev) => {
                              const next = { ...prev };
                              if (!raw.trim() || !Number.isFinite(num) || num < 1) {
                                delete next[p.id];
                              } else {
                                next[p.id] = Math.floor(num);
                              }
                              return next;
                            });
                            setDraftPosMap((prev) => {
                              const next = { ...prev };
                              delete next[p.id];
                              return next;
                            });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              (e.currentTarget as HTMLInputElement).blur();
                            }
                          }}
                          placeholder="#"
                          title="मैन्युअल क्रम संख्या (1, 2, 3...)"
                          className={`h-6 w-9 rounded border text-center text-[10px] font-black outline-none focus:border-amber-600 ${
                            manualPosMap[p.id] !== undefined
                              ? 'border-amber-500 bg-amber-50 text-amber-950'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setIgnoredIds((prev) =>
                              prev.includes(p.id) ? prev : [...prev, p.id]
                            )
                          }
                          title="इस कार्ड को इग्नोर करें"
                          className="rounded border border-slate-200 bg-white p-0.5 text-red-600 hover:bg-red-50"
                        >
                          <Ban className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCardOrder(p.id, 'up')}
                          title="ऊपर ले जाएँ"
                          className="rounded border border-slate-200 bg-white p-0.5 text-slate-700 hover:bg-amber-100 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === checklistFilteredProfiles.length - 1}
                          onClick={() => moveCardOrder(p.id, 'down')}
                          title="नीचे ले जाएँ"
                          className="rounded border border-slate-200 bg-white p-0.5 text-slate-700 hover:bg-amber-100 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Zoomable A4 Page Previews */}
          <div className="overflow-auto bg-slate-200/80 p-4 lg:col-span-9">
            {pages.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-white p-10 text-center text-sm font-bold text-slate-600">
                प्रिंट हेतु योग्य (Approved + 100% पूर्ण) कोई कार्ड चयनित नहीं है।
              </div>
            ) : (
              <div className="space-y-8">
                {pages.map((page) => {
                  const isGroomPage = page.gender === 'groom';
                  const isLandscapePage = pageSpec.orientation === 'landscape';
                  const gridCols = isLandscapePage && cardsPerPage === 6 ? 'grid-cols-3' : 'grid-cols-2';
                  const gridRows =
                    cardsPerPage === 4
                      ? 'grid-rows-2'
                      : cardsPerPage === 6
                        ? isLandscapePage
                          ? 'grid-rows-2'
                          : 'grid-rows-3'
                        : 'grid-rows-4';

                  return (
                    <div key={page.pageNumber} className="flex flex-col items-center gap-2">
                      <div
                        style={{ maxWidth: `${pageSpec.widthPx}px` }}
                        className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-2 shadow-xs"
                      >
                        <span className="text-xs font-black text-slate-800">
                          पेज #{page.pageNumber} ({pageSpec.shortLabel}) —{' '}
                          {isGroomPage ? 'युवक परिचय' : 'युवती परिचय'} ({page.items.length} कार्ड)
                        </span>
                        <button
                          type="button"
                          disabled={exportingPageIdx === page.pageNumber}
                          onClick={() => setQualityPrompt({ mode: 'jpeg', page })}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2c5d] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#133c7a] disabled:opacity-50"
                        >
                          {exportingPageIdx === page.pageNumber ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileImage className="h-3.5 w-3.5 text-amber-300" />
                          )}
                          <span>{pageSpec.shortLabel} JPEG डाउनलोड</span>
                          <Download className="h-3 w-3" />
                        </button>
                      </div>

                      {/* Zoom Wrapper (never affects capture dimensions) */}
                      <div
                        style={{
                          width: isExportingNow
                            ? pageSpec.widthPx
                            : Math.round(pageSpec.widthPx * previewScale),
                          height: isExportingNow
                            ? pageSpec.heightPx
                            : Math.round(pageSpec.heightPx * previewScale),
                        }}
                        className="mx-auto shrink-0 overflow-hidden shadow-xl"
                      >
                        <div
                          style={{
                            width: `${pageSpec.widthPx}px`,
                            height: `${pageSpec.heightPx}px`,
                            transform: isExportingNow ? 'none' : `scale(${previewScale})`,
                            transformOrigin: 'top left',
                          }}
                        >
                          <div
                            ref={(el) => {
                              pageRefs.current[page.pageNumber] = el;
                            }}
                            style={{
                              width: `${pageSpec.widthPx}px`,
                              height: `${pageSpec.heightPx}px`,
                              fontFamily: `'${cardDesign.fontFamily}', 'Noto Sans Devanagari', sans-serif`,
                              backgroundImage: customBgUrl ? `url(${customBgUrl})` : undefined,
                              backgroundSize: '100% 100%',
                              backgroundPosition: 'center',
                              paddingTop: `${Math.round((pageSpec.heightPx * safeZone.topPct) / 100)}px`,
                              paddingBottom: `${Math.round((pageSpec.heightPx * safeZone.bottomPct) / 100)}px`,
                              paddingLeft: `${Math.round((pageSpec.widthPx * safeZone.leftPct) / 100)}px`,
                              paddingRight: `${Math.round((pageSpec.widthPx * safeZone.rightPct) / 100)}px`,
                            }}
                            className={`relative flex flex-col justify-between ${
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
                                    {isGroomPage ? 'युवक परिचय पुस्तिका' : 'युवती परिचय पुस्तिका'}
                                  </h3>
                                </div>
                                <span className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-extrabold">
                                  पृष्ठ {String(page.pageNumber).padStart(2, '0')}
                                </span>
                              </div>
                            )}

                            {/* Fixed-Row Safe-Zone Grid (locked cell heights) */}
                            <div
                              className={`grid min-h-0 flex-1 ${gridCols} gap-2.5 ${gridRows} ${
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
                                    pageSize={pageSize}
                                    fields={fields}
                                    design={cardDesign}
                                    showBoxSafeGuide={showSafeZoneGuide && !isExportingNow}
                                    bookletSerial={bookletSerialMap.get(item.id)}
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

      {/* Single-Card Live Designer Modal (applies uniformly to all cards) */}
      {designerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-2 sm:p-4 backdrop-blur-xs">
          <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-300 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-300" />
                <div>
                  <h3 className="text-sm font-black sm:text-base">
                    सिंगल कार्ड डिज़ाइनर (सभी {selectedProfiles.length} कार्ड्स पर लागू होगा)
                  </h3>
                  <p className="text-[11px] text-amber-200">
                    यहाँ एक कार्ड के हर एलिमेंट (फ़ॉन्ट, फ़ोटो, क्रमांक गोला, नाम, पिता, विवरण) को सेट करें — यही डिज़ाइन पूरी पुस्तिका पर लागू होगा।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDesignerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
              {/* Controls */}
              <div className="space-y-3 overflow-y-auto border-b border-amber-200 bg-white p-4 text-xs lg:col-span-5 lg:border-r lg:border-b-0">
                <div>
                  <label className="mb-1 block font-black text-[#0b2c5d]">
                    देवनागरी यूनिकोड फ़ॉन्ट चुनें
                  </label>
                  <select
                    value={cardDesign.fontFamily}
                    onChange={(e) =>
                      setCardDesign((prev) => ({
                        ...prev,
                        fontFamily: e.target.value as BookletFontFamily,
                      }))
                    }
                    className="w-full rounded-xl border border-amber-300 bg-[#fdf8eb] px-3 py-2 text-xs font-bold text-slate-900"
                  >
                    {BOOKLET_FONT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Serial Circle */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-[#0b2c5d]">क्रमांक गोलाकार बैज</span>
                    <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[10px] font-bold">
                      {(
                        [
                          ['top-right', 'ऊपर दाएँ'],
                          ['top-left', 'ऊपर बाएँ'],
                        ] as const
                      ).map(([pos, lbl]) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => setCardDesign((p) => ({ ...p, serialPosition: pos }))}
                          className={`rounded-md px-2 py-0.5 ${
                            cardDesign.serialPosition === pos
                              ? 'bg-[#0b2c5d] text-white'
                              : 'text-slate-700'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="block text-[11px] font-bold text-slate-700">
                    गोले का साइज़: {cardDesign.serialSizePx}px
                    <input
                      type="range"
                      min={22}
                      max={42}
                      value={cardDesign.serialSizePx}
                      onChange={(e) =>
                        setCardDesign((p) => ({ ...p, serialSizePx: Number(e.target.value) }))
                      }
                      className="w-full accent-[#0b2c5d]"
                    />
                  </label>
                </div>

                {/* Photo Settings */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-[#0b2c5d]">फ़ोटो साइज़ व आकार</span>
                    <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[10px] font-bold">
                      {(
                        [
                          ['rounded-xl', 'क्लासिक'],
                          ['rounded-2xl', 'सॉफ्ट'],
                          ['rounded-full', 'गोल'],
                        ] as const
                      ).map(([shape, lbl]) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => setCardDesign((p) => ({ ...p, photoShape: shape }))}
                          className={`rounded-md px-2 py-0.5 ${
                            cardDesign.photoShape === shape
                              ? 'bg-[#0b2c5d] text-white'
                              : 'text-slate-700'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="block text-[11px] font-bold text-slate-700">
                    फ़ोटो चौड़ाई: {cardDesign.photoWidthPx === 0 ? 'ऑटो' : `${cardDesign.photoWidthPx}px`}
                    <input
                      type="range"
                      min={70}
                      max={150}
                      value={cardDesign.photoWidthPx || (cardsPerPage === 8 ? 88 : cardsPerPage === 6 ? 108 : 134)}
                      onChange={(e) =>
                        setCardDesign((p) => ({ ...p, photoWidthPx: Number(e.target.value) }))
                      }
                      className="w-full accent-[#0b2c5d]"
                    />
                  </label>
                </div>

                {/* Typography Sizes */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <span className="block font-black text-[#0b2c5d]">अक्षर व विवरण का साइज़</span>
                  <label className="block text-[11px] font-bold text-slate-700">
                    नाम का साइज़: {cardDesign.nameSizePx === 0 ? 'ऑटो' : `${cardDesign.nameSizePx}px`}
                    <input
                      type="range"
                      min={13}
                      max={24}
                      step={0.5}
                      value={cardDesign.nameSizePx || (cardsPerPage === 8 ? 15.5 : cardsPerPage === 6 ? 17 : 19)}
                      onChange={(e) =>
                        setCardDesign((p) => ({ ...p, nameSizePx: Number(e.target.value) }))
                      }
                      className="w-full accent-[#0b2c5d]"
                    />
                  </label>
                  <label className="block text-[11px] font-bold text-slate-700">
                    पिता का नाम साइज़: {cardDesign.fatherSizePx === 0 ? 'ऑटो' : `${cardDesign.fatherSizePx}px`}
                    <input
                      type="range"
                      min={9}
                      max={17}
                      step={0.5}
                      value={cardDesign.fatherSizePx || (cardsPerPage === 8 ? 10.8 : cardsPerPage === 6 ? 11.8 : 13.5)}
                      onChange={(e) =>
                        setCardDesign((p) => ({ ...p, fatherSizePx: Number(e.target.value) }))
                      }
                      className="w-full accent-[#0b2c5d]"
                    />
                  </label>
                  <label className="block text-[11px] font-bold text-slate-700">
                    बाकी विवरण साइज़: {cardDesign.detailsSizePx === 0 ? 'ऑटो' : `${cardDesign.detailsSizePx}px`}
                    <input
                      type="range"
                      min={8.5}
                      max={15}
                      step={0.5}
                      value={cardDesign.detailsSizePx || (cardsPerPage === 8 ? 9.8 : cardsPerPage === 6 ? 10.8 : 12.2)}
                      onChange={(e) =>
                        setCardDesign((p) => ({ ...p, detailsSizePx: Number(e.target.value) }))
                      }
                      className="w-full accent-[#0b2c5d]"
                    />
                  </label>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-bold text-slate-700">लाइन स्पेसिंग:</span>
                    <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[10px] font-bold">
                      {(
                        [
                          ['tight', 'सघन'],
                          ['normal', 'संतुलित'],
                          ['relaxed', 'खुला'],
                        ] as const
                      ).map(([sp, lbl]) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setCardDesign((p) => ({ ...p, lineSpacing: sp }))}
                          className={`rounded-md px-2 py-0.5 ${
                            cardDesign.lineSpacing === sp
                              ? 'bg-[#0b2c5d] text-white'
                              : 'text-slate-700'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-700">नाम का रंग:</span>
                    {[
                      { val: '', label: 'थीम', hex: '#94a3b8' },
                      { val: '#0b2c5d', label: 'नेवी', hex: '#0b2c5d' },
                      { val: '#7c1218', label: 'मरून', hex: '#7c1218' },
                      { val: '#92400e', label: 'गोल्ड', hex: '#92400e' },
                      { val: '#065f46', label: 'हरा', hex: '#065f46' },
                      { val: '#111827', label: 'ब्लैक', hex: '#111827' },
                    ].map((c) => (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => setCardDesign((p) => ({ ...p, nameColorOverride: c.val }))}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          cardDesign.nameColorOverride === c.val
                            ? 'border-amber-600 bg-amber-100 text-slate-950'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Single-Card Preview */}
              <div className="flex flex-col justify-between bg-[#e2e8f0] p-4 sm:p-6 lg:col-span-7 overflow-y-auto">
                <div>
                  <p className="mb-2 text-xs font-black text-slate-700">
                    लाइव सिंगल कार्ड प्रीव्यू ({cardDesign.fontFamily}):
                  </p>
                  <div className="mx-auto max-w-lg rounded-2xl bg-white/60 p-4 shadow-md">
                    {selectedProfiles[0] || approvedProfiles[0] || profiles[0] ? (
                      <div className="min-h-[210px]">
                        <RoyalHeritageBookletCard
                          submission={selectedProfiles[0] || approvedProfiles[0] || profiles[0]}
                          cardsPerPage={cardsPerPage}
                          pageSize={pageSize}
                          fields={fields}
                          design={cardDesign}
                        />
                      </div>
                    ) : (
                      <p className="py-10 text-center text-xs text-slate-500">
                        प्रीव्यू के लिए कोई प्रोफ़ाइल उपलब्ध नहीं है।
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 pt-3">
                  <button
                    type="button"
                    onClick={() => setCardDesign(DEFAULT_CARD_DESIGN)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>डिफ़ॉल्ट रीसेट करें</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesignerOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-black text-white shadow hover:bg-emerald-800"
                  >
                    <Check className="h-4 w-4" />
                    <span>सभी कार्ड्स पर लागू करें</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Quality Selection Modal (Standard Viewer vs High Print Quality) */}
      {qualityPrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-300 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3 text-white">
              <div className="flex items-center gap-2">
                {qualityPrompt.mode === 'pdf' ? (
                  <FileText className="h-5 w-5 text-amber-300" />
                ) : (
                  <FileImage className="h-5 w-5 text-amber-300" />
                )}
                <h4 className="text-sm font-black">
                  {qualityPrompt.mode === 'pdf'
                    ? `${pageSpec.shortLabel} PDF डाउनलोड क्वालिटी चुनें (${pages.length} पेज)`
                    : `${pageSpec.shortLabel} पेज #${qualityPrompt.page.pageNumber} JPG क्वालिटी चुनें`}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setQualityPrompt(null)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <p className="text-xs font-bold text-slate-700">
                कृपया चुनें कि आपको किस उद्देश्य के लिए फ़ाइल डाउनलोड करनी है:
              </p>

              <button
                type="button"
                onClick={() =>
                  qualityPrompt.mode === 'pdf'
                    ? void downloadAllPdf('standard')
                    : void downloadSinglePageJpeg(qualityPrompt.page, 'standard')
                }
                className="flex w-full items-start gap-3 rounded-2xl border-2 border-sky-300 bg-white p-3.5 text-left shadow-2xs transition hover:border-sky-500 hover:bg-sky-50/70"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-[#0b2c5d]">
                  <Eye className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-[#0b2c5d]">
                      {qualityPrompt.mode === 'pdf'
                        ? 'स्टैंडर्ड क्वालिटी PDF (व्यूअर)'
                        : 'रेगुलर JPG (व्यूअर)'}
                    </span>
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-900">
                      तेज़ • हल्की फ़ाइल
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-slate-600">
                    मोबाइल, कंप्यूटर स्क्रीन पर देखने और WhatsApp / ईमेल शेयरिंग के लिए उत्तम।
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  qualityPrompt.mode === 'pdf'
                    ? void downloadAllPdf('print')
                    : void downloadSinglePageJpeg(qualityPrompt.page, 'print')
                }
                className="flex w-full items-start gap-3 rounded-2xl border-2 border-amber-400 bg-white p-3.5 text-left shadow-2xs transition hover:border-emerald-600 hover:bg-emerald-50/60"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <Download className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-emerald-900">
                      {qualityPrompt.mode === 'pdf'
                        ? 'हाई प्रिंट क्वालिटी PDF'
                        : 'हाई प्रिंट क्वालिटी JPG'}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                      HD प्रिंटिंग
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-slate-600">
                    पुस्तिका छपाई, प्रिंटिंग प्रेस और क्रिस्टल-क्लियर बड़े प्रिंट के लिए उच्च रेज़ोल्यूशन।
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Open Page Size Chooser Modal (A4 vs 8×10) */}
      {sizeChooserOpen && (
        <div
          data-testid="booklet-size-chooser-modal"
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-300 bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <Maximize2 className="h-5 w-5 text-amber-300" />
                <div>
                  <h3 className="text-sm font-black sm:text-base">
                    {lang === 'hi' ? 'बुकलेट पेज साइज़ चुनें' : 'Choose Booklet Page Size'}
                  </h3>
                  <p className="text-[11px] text-amber-200">
                    {lang === 'hi'
                      ? 'सभी कार्ड लेआउट (4/6/8), बैकग्राउंड व हाई-क्वालिटी PDF/JPG दोनों में समान रहेंगे'
                      : 'All card layouts (4/6/8), backgrounds, and HD exports work identically'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSizeChooserOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 p-5 sm:grid-cols-3">
              {BOOKLET_PAGE_SIZE_LIST.map((spec) => {
                const isSelected = pageSize === spec.id;
                const boxWidth = spec.id === '8x10-landscape' ? 80 : spec.id === '8x10' ? 60 : 54;
                const boxHeight = spec.id === '8x10-landscape' ? 64 : spec.id === '8x10' ? 75 : 76;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    data-testid={`choose-size-${spec.id}`}
                    onClick={() => {
                      setPageSize(spec.id);
                      setSizeChooserOpen(false);
                    }}
                    className={`group flex flex-col items-center rounded-2xl border-2 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md ${
                      isSelected
                        ? 'border-[#0b2c5d] bg-white shadow-sm ring-2 ring-amber-400/60'
                        : 'border-amber-300 bg-white/90 hover:border-[#0b2c5d]'
                    }`}
                  >
                    {/* Visual Paper Aspect Ratio Preview */}
                    <div className="mb-3 flex h-24 items-center justify-center">
                      <div
                        style={{
                          width: boxWidth,
                          height: boxHeight,
                        }}
                        className={`flex flex-col items-center justify-center rounded-lg border-2 shadow-xs transition ${
                          isSelected
                            ? 'border-[#0b2c5d] bg-sky-50 text-[#0b2c5d]'
                            : 'border-amber-400 bg-amber-50/70 text-amber-900 group-hover:border-[#0b2c5d]'
                        }`}
                      >
                        <span className="text-xs font-black">{spec.shortLabel}</span>
                      </div>
                    </div>

                    <span className="text-sm font-black text-slate-900">
                      {lang === 'hi' ? spec.labelHi : spec.labelEn}
                    </span>
                    <span className="mt-1 text-[11px] font-bold text-slate-600">
                      {spec.dimensionsText}
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-[10px] font-extrabold text-amber-950">
                      {isSelected
                        ? lang === 'hi'
                          ? 'चयनित • स्टूडियो खोलें'
                          : 'Selected • Open'
                        : lang === 'hi'
                          ? 'इस साइज़ में खोलें'
                          : 'Open in this size'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
