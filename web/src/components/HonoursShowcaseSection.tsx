import {
  Award,
  Calendar,
  Check,
  GraduationCap,
  Images,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MEDHAVI_STUDENTS_2026,
  resolveHonourPhotoUrl,
  SAMAJ_GAURAV_2026,
  type MedhaviStudentEntry,
  type SamajGauravEntry,
} from '../data/sammelanHonours2026';
import {
  extractAvailableHonourYears,
  filterAndSortMedhaviStudents,
  filterSamajGauravEntries,
  mergeMedhaviWithSubmissions,
  mergeSamajGauravWithSubmissions,
  type HonourYearFilter,
  type MedhaviClassFilter,
  type MedhaviSortMode,
} from '../lib/honoursUtils';
import { listApprovedHonoursSubmissions, listKarmaHonours } from '../lib/storeService';
import type { KarmaHonourRecord, KarmaSubmission, Language } from '../types/models';
import { HonourEditorModal } from './HonourEditorModal';

export type HonoursShowcaseMode = 'medhavi' | 'samaj_gaurav';

export interface HonoursShowcaseSectionProps {
  mode: HonoursShowcaseMode;
  lang: Language;
  initialClassFilter?: MedhaviClassFilter;
  onCountsChanged?: (counts: { medhavi: number; samajGaurav: number }) => void;
}

type SelectedItem =
  | { kind: 'medhavi'; item: MedhaviStudentEntry }
  | { kind: 'samaj_gaurav'; item: SamajGauravEntry };

function toHonourRecordFromMedhavi(item: MedhaviStudentEntry): KarmaHonourRecord {
  return {
    id: item.id,
    category: 'medhavi',
    year: item.year,
    bookletOrder: item.bookletOrder,
    nameHi: item.studentNameHi,
    nameEn: item.studentNameEn,
    className: item.className,
    percentage: item.percentage,
    schoolOrFieldHi: item.schoolName,
    district: item.district,
    photoUrl: item.photoUrl,
    galleryUrls: item.galleryUrls || [],
  };
}

function toHonourRecordFromSamajGaurav(item: SamajGauravEntry): KarmaHonourRecord {
  return {
    id: item.id,
    category: 'samaj_gaurav',
    year: item.year,
    bookletOrder: item.bookletOrder,
    nameHi: item.honoureeNameHi,
    nameEn: item.honoureeNameEn,
    designationHi: item.designationHi,
    designationEn: item.designationEn,
    district: item.district,
    isCouple: item.isCouple,
    photoUrl: item.photoUrl,
    galleryUrls: item.galleryUrls || [],
  };
}

export function HonoursShowcaseSection({
  mode,
  lang,
  initialClassFilter = 'all',
  onCountsChanged,
}: HonoursShowcaseSectionProps) {
  const { isMasterAdmin } = useAuth();
  const [liveSubmissions, setLiveSubmissions] = useState<KarmaSubmission[]>([]);
  const [masterHonours, setMasterHonours] = useState<KarmaHonourRecord[]>([]);
  const [query, setQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<HonourYearFilter>(2026);
  const [classFilter, setClassFilter] = useState<MedhaviClassFilter>(initialClassFilter);
  const [sortMode, setSortMode] = useState<MedhaviSortMode>('booklet');
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    record: KarmaHonourRecord | null;
    isSeeded: boolean;
  }>({ open: false, record: null, isSeeded: false });

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [live, overrides] = await Promise.all([
        listApprovedHonoursSubmissions(),
        listKarmaHonours(),
      ]);
      if (active) {
        setLiveSubmissions(live);
        setMasterHonours(overrides);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected && !dialog.open) dialog.showModal();
    else if (!selected && dialog.open) dialog.close();
  }, [selected]);

  const allMedhavi = useMemo(
    () => mergeMedhaviWithSubmissions(MEDHAVI_STUDENTS_2026, liveSubmissions, masterHonours),
    [liveSubmissions, masterHonours]
  );
  const allSamajGaurav = useMemo(
    () => mergeSamajGauravWithSubmissions(SAMAJ_GAURAV_2026, liveSubmissions, masterHonours),
    [liveSubmissions, masterHonours]
  );

  useEffect(() => {
    onCountsChanged?.({
      medhavi: allMedhavi.length,
      samajGaurav: allSamajGaurav.length,
    });
  }, [allMedhavi.length, allSamajGaurav.length, onCountsChanged]);

  const availableYears = useMemo(
    () =>
      extractAvailableHonourYears(
        mode === 'medhavi' ? allMedhavi : allSamajGaurav
      ),
    [mode, allMedhavi, allSamajGaurav]
  );

  const visibleMedhavi = useMemo(
    () => filterAndSortMedhaviStudents(allMedhavi, classFilter, query, sortMode, yearFilter),
    [allMedhavi, classFilter, query, sortMode, yearFilter]
  );
  const visibleSamajGaurav = useMemo(
    () => filterSamajGauravEntries(allSamajGaurav, query, yearFilter),
    [allSamajGaurav, query, yearFilter]
  );

  const yearScopedMedhavi = useMemo(
    () =>
      yearFilter === 'all'
        ? allMedhavi
        : allMedhavi.filter((s) => s.year === yearFilter),
    [allMedhavi, yearFilter]
  );

  const yearScopedSamajGaurav = useMemo(
    () =>
      yearFilter === 'all'
        ? allSamajGaurav
        : allSamajGaurav.filter((g) => g.year === yearFilter),
    [allSamajGaurav, yearFilter]
  );

  const count12 = useMemo(
    () => yearScopedMedhavi.filter((s) => s.className === '12th').length,
    [yearScopedMedhavi]
  );
  const count10 = useMemo(
    () => yearScopedMedhavi.filter((s) => s.className === '10th').length,
    [yearScopedMedhavi]
  );

  const group12 = useMemo(
    () => visibleMedhavi.filter((s) => s.className === '12th'),
    [visibleMedhavi]
  );
  const group10 = useMemo(
    () => visibleMedhavi.filter((s) => s.className === '10th'),
    [visibleMedhavi]
  );

  const seededIdsSet = useMemo(
    () =>
      new Set([
        ...MEDHAVI_STUDENTS_2026.map((s) => s.id),
        ...SAMAJ_GAURAV_2026.map((g) => g.id),
      ]),
    []
  );

  const openCardModal = (next: SelectedItem) => {
    setActivePhotoIndex(0);
    setSelected(next);
  };

  const openEditMedhavi = (student: MedhaviStudentEntry) => {
    setSelected(null);
    setEditorState({
      open: true,
      record: toHonourRecordFromMedhavi(student),
      isSeeded: seededIdsSet.has(student.id),
    });
  };

  const openEditSamajGaurav = (honouree: SamajGauravEntry) => {
    setSelected(null);
    setEditorState({
      open: true,
      record: toHonourRecordFromSamajGaurav(honouree),
      isSeeded: seededIdsSet.has(honouree.id),
    });
  };

  const openAddModal = () => {
    setEditorState({
      open: true,
      record: null,
      isSeeded: false,
    });
  };

  const handleEditorSaved = (saved: KarmaHonourRecord) => {
    setMasterHonours((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
    if (yearFilter !== 'all' && saved.year !== yearFilter) {
      setYearFilter(saved.year);
    }
  };

  const handleEditorDeleted = (deletedId: string) => {
    if (seededIdsSet.has(deletedId)) {
      const existing = masterHonours.find((m) => m.id === deletedId);
      const placeholder: KarmaHonourRecord = existing || {
        id: deletedId,
        category: mode,
        year: typeof yearFilter === 'number' ? yearFilter : 2026,
        bookletOrder: 999,
        nameHi: 'Deleted',
        nameEn: 'Deleted',
        deleted: true,
      };
      setMasterHonours((prev) => [
        { ...placeholder, deleted: true },
        ...prev.filter((item) => item.id !== deletedId),
      ]);
    } else {
      setMasterHonours((prev) => prev.filter((item) => item.id !== deletedId));
    }
  };

  const handleShare = async (sel: SelectedItem) => {
    const text =
      sel.kind === 'medhavi'
        ? lang === 'hi'
          ? `क्षत्रिय राजपूत एकता सम्मेलन ${sel.item.year} — मेधावी छात्र सम्मान\n${sel.item.studentNameHi} (${sel.item.className === '12th' ? 'कक्षा 12वीं' : 'कक्षा 10वीं'} • ${sel.item.percentage}%)\nहार्दिक बधाई एवं उज्ज्वल भविष्य की शुभकामनाएं!`
          : `Kshatriya Rajput Ekta Sammelan ${sel.item.year} — Meritorious Student Award\n${sel.item.studentNameEn} (${sel.item.className} • ${sel.item.percentage}%)`
        : lang === 'hi'
          ? `क्षत्रिय राजपूत एकता सम्मेलन ${sel.item.year} — समाज गौरव सम्मान\n${sel.item.honoureeNameHi}${sel.item.designationHi ? ` (${sel.item.designationHi})` : ''}\nसमाज गौरव सम्मान हेतु सादर अभिनंदन!`
          : `Kshatriya Rajput Ekta Sammelan ${sel.item.year} — Samaj Gaurav Honour\n${sel.item.honoureeNameEn}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: lang === 'hi' ? 'क्षत्रिय राजपूत एकता सम्मेलन' : 'SuryaPunj Sammelan',
          text,
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
      setCopiedId(sel.item.id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const yearHeadingSuffix =
    yearFilter === 'all'
      ? lang === 'hi'
        ? '(सभी वर्ष)'
        : '(All Years)'
      : String(yearFilter);

  const renderStudentCard = (student: MedhaviStudentEntry) => {
    const photoSrc = resolveHonourPhotoUrl(student.photoUrl);
    const is10th = student.className === '10th';
    const isTopper =
      (student.className === '10th' && student.percentage >= 93) ||
      (student.className === '12th' && student.percentage >= 85);
    const extraCount = (student.galleryUrls || []).length;

    return (
      <div
        key={student.id}
        className="group relative flex flex-col overflow-hidden rounded-2xl border-2 border-[#d4a353]/80 bg-[#fffdf7] shadow-sm transition hover:-translate-y-0.5 hover:border-amber-600 hover:shadow-md"
      >
        <button
          type="button"
          data-testid={`medhavi-card-${student.id}`}
          onClick={() => openCardModal({ kind: 'medhavi', item: student })}
          className="flex flex-1 flex-col text-left"
        >
          <div
            className={`relative aspect-[4/5] w-full overflow-hidden p-2 ${
              is10th ? 'bg-[#5c2520]' : 'bg-[#642824]'
            }`}
          >
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={lang === 'hi' ? student.studentNameHi : student.studentNameEn}
                loading="lazy"
                decoding="async"
                className="h-full w-full rounded-xl object-cover object-top transition duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-amber-950/30 text-amber-200">
                <User className="h-10 w-10" />
              </div>
            )}

            <span
              className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black shadow ${
                is10th ? 'bg-amber-400 text-red-950' : 'bg-white/95 text-[#7c1218]'
              }`}
            >
              {student.className} • {student.percentage}%
            </span>

            {isTopper && (
              <span
                title={lang === 'hi' ? 'शीर्ष मेधावी' : 'Top Achiever'}
                className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-300 text-red-950 shadow"
              >
                <Trophy className="h-3.5 w-3.5" />
              </span>
            )}

            {extraCount > 0 && (
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[9px] font-extrabold text-amber-200 shadow">
                <Images className="h-2.5 w-2.5" />
                +{extraCount}
              </span>
            )}
          </div>

          <div
            className={`flex w-full flex-1 flex-col justify-center px-2.5 py-2.5 text-center text-white ${
              is10th
                ? 'bg-gradient-to-r from-[#b45309] via-[#c26711] to-[#b45309]'
                : 'bg-gradient-to-r from-[#8b1512] via-[#a31d19] to-[#8b1512]'
            }`}
          >
            <p className="line-clamp-2 text-xs font-extrabold leading-snug sm:text-[13px]">
              {lang === 'hi' ? student.studentNameHi : student.studentNameEn}
            </p>
            <p className="mt-0.5 text-[11px] font-black text-amber-200">
              {student.className} ({student.percentage}%) • {student.year}
            </p>
          </div>
        </button>

        {isMasterAdmin && (
          <button
            type="button"
            data-testid={`edit-honour-btn-${student.id}`}
            onClick={() => openEditMedhavi(student)}
            title={lang === 'hi' ? 'कार्ड व फ़ोटो एडिट करें' : 'Edit Card & Photos'}
            className="inline-flex items-center justify-center gap-1 border-t border-amber-300 bg-amber-50 py-1.5 text-[11px] font-extrabold text-[#0b2c5d] hover:bg-amber-200"
          >
            <Pencil className="h-3 w-3" />
            <span>{lang === 'hi' ? 'एडिट / फ़ोटो जोड़ें' : 'Edit / Add Photos'}</span>
          </button>
        )}
      </div>
    );
  };

  const renderSamajGauravCard = (honouree: SamajGauravEntry) => {
    const photoSrc = resolveHonourPhotoUrl(honouree.photoUrl);
    const extraCount = (honouree.galleryUrls || []).length;

    return (
      <div
        key={honouree.id}
        className="group relative flex flex-col overflow-hidden rounded-2xl border-2 border-[#d4a353]/80 bg-gradient-to-b from-[#fffaf0] to-[#fff4dd] shadow-sm transition hover:-translate-y-0.5 hover:border-red-800 hover:shadow-md"
      >
        <button
          type="button"
          data-testid={`samaj-gaurav-card-${honouree.id}`}
          onClick={() => openCardModal({ kind: 'samaj_gaurav', item: honouree })}
          className="flex flex-1 flex-col text-left"
        >
          <div className="relative aspect-square w-full overflow-hidden bg-white p-1.5">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={lang === 'hi' ? honouree.honoureeNameHi : honouree.honoureeNameEn}
                loading="lazy"
                decoding="async"
                className={`h-full w-full rounded-xl transition duration-300 group-hover:scale-[1.03] ${
                  honouree.isCouple ? 'bg-[#fffaf0] object-contain' : 'object-cover object-top'
                }`}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Award className="h-10 w-10" />
              </div>
            )}

            {honouree.designationHi && (
              <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300 bg-[#fffdf7]/95 px-2 py-0.5 text-[10px] font-extrabold text-[#7c1218] shadow-xs">
                {honouree.isCouple && <Users className="h-2.5 w-2.5" />}
                <span>{lang === 'hi' ? honouree.designationHi : honouree.designationEn}</span>
              </span>
            )}

            {extraCount > 0 && (
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[9px] font-extrabold text-amber-200 shadow">
                <Images className="h-2.5 w-2.5" />
                +{extraCount}
              </span>
            )}
          </div>

          <div className="flex w-full flex-1 flex-col justify-center bg-gradient-to-r from-[#7c1218] via-[#991b1b] to-[#7c1218] px-2.5 py-2 text-center text-white">
            <p className="line-clamp-2 text-[11px] font-extrabold leading-snug sm:text-xs">
              {lang === 'hi' ? honouree.honoureeNameHi : honouree.honoureeNameEn}
            </p>
          </div>
        </button>

        {isMasterAdmin && (
          <button
            type="button"
            data-testid={`edit-honour-btn-${honouree.id}`}
            onClick={() => openEditSamajGaurav(honouree)}
            title={lang === 'hi' ? 'कार्ड व फ़ोटो एडिट करें' : 'Edit Card & Photos'}
            className="inline-flex items-center justify-center gap-1 border-t border-amber-300 bg-amber-50 py-1.5 text-[11px] font-extrabold text-[#0b2c5d] hover:bg-amber-200"
          >
            <Pencil className="h-3 w-3" />
            <span>{lang === 'hi' ? 'एडिट / फ़ोटो जोड़ें' : 'Edit / Add Photos'}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Section Hero Banner */}
      <section
        className={`overflow-hidden rounded-3xl border-2 border-amber-400/80 p-5 text-white shadow-lg ${
          mode === 'medhavi'
            ? 'bg-gradient-to-br from-[#7c1218] via-[#9a1f1b] to-[#b45309]'
            : 'bg-gradient-to-br from-[#581115] via-[#7c1218] to-[#0b2c5d]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-0.5 text-[11px] font-extrabold text-amber-200">
            <Sparkles className="h-3 w-3" />
            {lang === 'hi'
              ? `क्षत्रिय राजपूत एकता सम्मेलन ${yearHeadingSuffix} • निःशुल्क सम्मान दीर्घा`
              : `Kshatriya Rajput Ekta Sammelan ${yearHeadingSuffix} • Open Honours Gallery`}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {isMasterAdmin && (
              <button
                type="button"
                data-testid="add-honour-card-btn"
                onClick={openAddModal}
                className="inline-flex min-h-9 items-center gap-1 rounded-full bg-emerald-500 px-3.5 py-1 text-[11px] font-black text-white shadow-xs transition hover:bg-emerald-600"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {mode === 'medhavi'
                    ? lang === 'hi'
                      ? 'नया मेधावी कार्ड जोड़ें'
                      : 'Add Student Card'
                    : lang === 'hi'
                      ? 'नया समाज गौरव जोड़ें'
                      : 'Add Honouree Card'}
                </span>
              </button>
            )}

            <Link
              to={`/karma/forms?type=${mode === 'medhavi' ? 'meritorious_student' : 'samaj_gaurav'}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-black text-red-950 shadow-xs transition hover:bg-amber-200"
            >
              {mode === 'medhavi' ? (
                <GraduationCap className="h-3.5 w-3.5" />
              ) : (
                <Award className="h-3.5 w-3.5" />
              )}
              <span>
                {lang === 'hi'
                  ? mode === 'medhavi'
                    ? 'मेधावी छात्र पंजीयन करें'
                    : 'समाज गौरव नामांकन करें'
                  : mode === 'medhavi'
                    ? 'Submit Student Nomination'
                    : 'Nominate Samaj Gaurav'}
              </span>
            </Link>
          </div>
        </div>

        <h2 className="mt-2.5 text-center text-xl font-black tracking-wide text-amber-200 sm:text-2xl">
          {mode === 'medhavi'
            ? lang === 'hi'
              ? `मेधावी छात्र-छात्रा सम्मान सूची ${yearHeadingSuffix}`
              : `Meritorious Students Felicitation ${yearHeadingSuffix}`
            : lang === 'hi'
              ? `समाज गौरव सम्मान विभूतियाँ ${yearHeadingSuffix}`
              : `Samaj Gaurav Samman Honourees ${yearHeadingSuffix}`}
        </h2>
        <p className="mt-1 text-center text-xs text-amber-50">
          {mode === 'medhavi'
            ? lang === 'hi'
              ? `कक्षा 12वीं (${count12} विद्यार्थी) एवं कक्षा 10वीं (${count10} विद्यार्थी) • कुल ${yearScopedMedhavi.length} मेधावी छात्र-छात्राएं`
              : `Class 12th (${count12} students) & Class 10th (${count10} students) • Total ${yearScopedMedhavi.length} Achievers`
            : lang === 'hi'
              ? `समाज सेवा, शिक्षा, प्रशासन, चिकित्सा, पत्रकारिता, कला एवं उद्यम क्षेत्र की ${yearScopedSamajGaurav.length} सम्माननीय विभूतियाँ`
              : `${yearScopedSamajGaurav.length} Honoured Community Leaders, Academicians, Journalists & Achievers`}
        </p>

        {/* Year Filter + Search & Class Filters */}
        <div className="mt-4 space-y-2.5 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-inner">
          {/* Year Pills */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-amber-100 pb-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#7c1218]">
              <Calendar className="h-3.5 w-3.5 text-amber-700" />
              <span>{lang === 'hi' ? 'वर्ष चुनें:' : 'Year:'}</span>
            </span>
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                data-testid={`honour-year-filter-${yr}`}
                onClick={() => setYearFilter(yr)}
                className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-black transition ${
                  yearFilter === yr
                    ? 'border-[#7c1218] bg-[#7c1218] text-amber-200 shadow-2xs'
                    : 'border-amber-200 bg-amber-50/70 text-slate-800 hover:bg-amber-100'
                }`}
              >
                {yr}
              </button>
            ))}
            <button
              type="button"
              data-testid="honour-year-filter-all"
              onClick={() => setYearFilter('all')}
              className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                yearFilter === 'all'
                  ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
              }`}
            >
              {lang === 'hi' ? 'सभी वर्ष' : 'All Years'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === 'medhavi'
                    ? lang === 'hi'
                      ? 'विद्यार्थी का नाम या % खोजें (हिंदी / English)...'
                      : 'Search student name or percentage...'
                    : lang === 'hi'
                      ? 'विभूति का नाम या क्षेत्र (पत्रकार, पूर्व विधायक, डॉ.) खोजें...'
                      : 'Search honouree name or title...'
                }
                className="min-h-11 w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-600"
              />
            </div>

            {mode === 'medhavi' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['booklet', lang === 'hi' ? 'पुस्तिका क्रम' : 'Booklet Order'],
                    ['percentage_desc', lang === 'hi' ? 'सर्वाधिक % पहले' : 'Highest % First'],
                  ] as const
                ).map(([sVal, sLabel]) => (
                  <button
                    key={sVal}
                    type="button"
                    onClick={() => setSortMode(sVal)}
                    className={`min-h-10 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      sortMode === sVal
                        ? 'border-[#7c1218] bg-[#7c1218] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
                    }`}
                  >
                    {sLabel}
                  </button>
                ))}
              </div>
            )}
          </div>

          {mode === 'medhavi' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  [
                    'all',
                    lang === 'hi'
                      ? `सभी (${yearScopedMedhavi.length})`
                      : `All (${yearScopedMedhavi.length})`,
                  ],
                  ['12th', lang === 'hi' ? `कक्षा 12वीं (${count12})` : `Class 12th (${count12})`],
                  ['10th', lang === 'hi' ? `कक्षा 10वीं (${count10})` : `Class 10th (${count10})`],
                ] as const
              ).map(([cVal, cLabel]) => (
                <button
                  key={cVal}
                  type="button"
                  data-testid={`medhavi-filter-${cVal}`}
                  onClick={() => setClassFilter(cVal)}
                  className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    classFilter === cVal
                      ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950 hover:bg-amber-100'
                  }`}
                >
                  {cLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Gallery Body */}
      {mode === 'medhavi' ? (
        visibleMedhavi.length === 0 ? (
          <div className="rounded-3xl border border-amber-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
            {lang === 'hi'
              ? `वर्ष ${yearHeadingSuffix} के लिए अभी कोई विद्यार्थी प्रविष्टि उपलब्ध नहीं है।`
              : `No student records found for ${yearHeadingSuffix}.`}
          </div>
        ) : classFilter === 'all' && sortMode === 'booklet' ? (
          <div className="space-y-6">
            {group12.length > 0 && (
              <section className="space-y-3 rounded-3xl border-2 border-[#d4a353]/70 bg-gradient-to-b from-[#fffaf0] to-[#fff5df] p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-black text-[#7c1218] sm:text-base">
                    <GraduationCap className="h-5 w-5 text-amber-700" />
                    <span>
                      {lang === 'hi'
                        ? `12वीं में सम्मानित होने वाले मेधावी छात्र-छात्राएं ${yearHeadingSuffix}`
                        : `Class 12th Meritorious Achievers ${yearHeadingSuffix}`}
                    </span>
                  </h3>
                  <span className="rounded-full bg-[#7c1218] px-3 py-0.5 text-[11px] font-black text-amber-200">
                    {group12.length} {lang === 'hi' ? 'विद्यार्थी' : 'Students'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {group12.map(renderStudentCard)}
                </div>
              </section>
            )}

            {group10.length > 0 && (
              <section className="space-y-3 rounded-3xl border-2 border-[#d4a353]/70 bg-gradient-to-b from-[#fffaf0] to-[#fff5df] p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-black text-[#9a3412] sm:text-base">
                    <Trophy className="h-5 w-5 text-amber-600" />
                    <span>
                      {lang === 'hi'
                        ? `10वीं में सम्मानित होने वाले मेधावी छात्र-छात्राएं ${yearHeadingSuffix}`
                        : `Class 10th Meritorious Achievers ${yearHeadingSuffix}`}
                    </span>
                  </h3>
                  <span className="rounded-full bg-[#b45309] px-3 py-0.5 text-[11px] font-black text-amber-100">
                    {group10.length} {lang === 'hi' ? 'विद्यार्थी' : 'Students'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {group10.map(renderStudentCard)}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {visibleMedhavi.map(renderStudentCard)}
          </div>
        )
      ) : visibleSamajGaurav.length === 0 ? (
        <div className="rounded-3xl border border-amber-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
          {lang === 'hi'
            ? `वर्ष ${yearHeadingSuffix} के लिए अभी कोई समाज गौरव प्रविष्टि उपलब्ध नहीं है।`
            : `No Samaj Gaurav records found for ${yearHeadingSuffix}.`}
        </div>
      ) : (
        <section className="rounded-3xl border-2 border-[#d4a353]/70 bg-gradient-to-b from-[#fffaf0] to-[#fff5df] p-4 shadow-sm sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {visibleSamajGaurav.map(renderSamajGauravCard)}
          </div>
        </section>
      )}

      {/* Native <dialog> Multi-Photo Lightbox Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="honour-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelected(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setSelected(null);
          }
        }}
        className="w-[94vw] max-w-lg rounded-3xl bg-transparent p-0 shadow-2xl"
      >
        {selected && (() => {
          const isMedhavi = selected.kind === 'medhavi';
          const allPhotos = [
            ...(selected.item.photoUrl ? [selected.item.photoUrl] : []),
            ...(selected.item.galleryUrls || []),
          ];
          const safeIdx = activePhotoIndex < allPhotos.length ? activePhotoIndex : 0;
          const activePhotoSrc = resolveHonourPhotoUrl(allPhotos[safeIdx]);
          const title = isMedhavi
            ? lang === 'hi'
              ? selected.item.studentNameHi
              : selected.item.studentNameEn
            : lang === 'hi'
              ? selected.item.honoureeNameHi
              : selected.item.honoureeNameEn;
          const isCouple = !isMedhavi && Boolean(selected.item.isCouple) && safeIdx === 0;

          return (
            <div className="overflow-hidden rounded-3xl border-2 border-[#d4a353] bg-[#fffdf7] shadow-2xl">
              <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#7c1218] via-[#991b1b] to-[#b45309] px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  {isMedhavi ? (
                    <GraduationCap className="h-5 w-5 text-amber-300" />
                  ) : (
                    <Award className="h-5 w-5 text-amber-300" />
                  )}
                  <span className="text-xs font-black tracking-wide text-amber-200">
                    {isMedhavi
                      ? lang === 'hi'
                        ? `मेधावी छात्र सम्मान ${selected.item.year}`
                        : `Meritorious Student ${selected.item.year}`
                      : lang === 'hi'
                        ? `समाज गौरव सम्मान ${selected.item.year}`
                        : `Samaj Gaurav Samman ${selected.item.year}`}
                  </span>
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setSelected(null)}
                  aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-[78dvh] overflow-y-auto p-4 text-center sm:p-5">
                <div
                  className={`mx-auto aspect-[4/5] w-60 overflow-hidden rounded-2xl border-2 border-[#d4a353] shadow-md ${
                    isMedhavi && safeIdx === 0
                      ? 'bg-[#642824] p-2'
                      : isCouple
                        ? 'bg-[#fffaf0] p-1'
                        : 'bg-slate-950/5'
                  }`}
                >
                  {activePhotoSrc ? (
                    <img
                      src={activePhotoSrc}
                      alt={title}
                      className={`h-full w-full rounded-xl ${
                        isCouple || safeIdx > 0 ? 'object-contain bg-black/5' : 'object-cover object-top'
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-amber-700">
                      <User className="h-14 w-14" />
                    </div>
                  )}
                </div>

                {/* Primary + 4-5 Stage Felicitation Photo Strip */}
                {allPhotos.length > 1 && (
                  <div className="mt-3 space-y-1.5">
                    <p className="text-[11px] font-extrabold text-[#7c1218]">
                      {lang === 'hi'
                        ? `प्रोफाइल व मंच सम्मान फ़ोटो (${safeIdx + 1}/${allPhotos.length})`
                        : `Profile & Stage Photos (${safeIdx + 1}/${allPhotos.length})`}
                    </p>
                    <div className="flex justify-center gap-2 overflow-x-auto pb-1">
                      {allPhotos.map((pUrl, pIdx) => {
                        const thumb = resolveHonourPhotoUrl(pUrl);
                        return (
                          <button
                            key={`${pUrl}-${pIdx}`}
                            type="button"
                            onClick={() => setActivePhotoIndex(pIdx)}
                            className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                              safeIdx === pIdx
                                ? 'border-[#7c1218] ring-2 ring-amber-400'
                                : 'border-amber-200 opacity-75 hover:opacity-100'
                            }`}
                          >
                            {thumb && (
                              <img
                                src={thumb}
                                alt={`${title} ${pIdx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <h1 id="honour-modal-title" className="mt-4 text-lg font-black text-[#7c1218]">
                  {title}
                </h1>

                {isMedhavi ? (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-4 py-1 text-sm font-black text-red-950">
                    <Trophy className="h-4 w-4 text-amber-700" />
                    <span>
                      {selected.item.className === '12th'
                        ? lang === 'hi'
                          ? 'कक्षा 12वीं'
                          : 'Class 12th'
                        : lang === 'hi'
                          ? 'कक्षा 10वीं'
                          : 'Class 10th'}{' '}
                      • {selected.item.percentage}% • {selected.item.year}
                    </span>
                  </div>
                ) : (
                  selected.item.designationHi && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-red-950">
                      <Award className="h-3.5 w-3.5 text-amber-700" />
                      <span>
                        {lang === 'hi' ? selected.item.designationHi : selected.item.designationEn}
                      </span>
                    </div>
                  )
                )}

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {lang === 'hi'
                    ? `जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर एवं क्षत्रिय राजपूत एकता मंच, बुरहानपुर द्वारा (${selected.item.year}) हार्दिक सम्मान एवं अभिनंदन।`
                    : `Felicitated by Jayatu Surya Punj Jan Kalyan Sanstha, Shahpur & Kshatriya Rajput Ekta Manch, Burhanpur (${selected.item.year}).`}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleShare(selected)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-amber-700"
                  >
                    {copiedId === selected.item.id ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{lang === 'hi' ? 'संदेश कॉपी हुआ!' : 'Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        <span>{lang === 'hi' ? 'बधाई संदेश शेयर करें' : 'Share Honour'}</span>
                      </>
                    )}
                  </button>

                  {isMasterAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selected.kind === 'medhavi') openEditMedhavi(selected.item);
                        else openEditSamajGaurav(selected.item);
                      }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#0b2c5d] bg-[#0b2c5d] px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-[#133c7a]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>
                        {lang === 'hi' ? 'एडिट / 4–5 फ़ोटो जोड़ें' : 'Edit / Add Stage Photos'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </dialog>

      {/* Master Admin CRUD + Multi-Photo Editor Modal */}
      {isMasterAdmin && (
        <HonourEditorModal
          open={editorState.open}
          category={mode}
          initialRecord={editorState.record}
          defaultYear={typeof yearFilter === 'number' ? yearFilter : 2026}
          isSeededCard={editorState.isSeeded}
          availableYears={availableYears}
          lang={lang}
          onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
          onSaved={handleEditorSaved}
          onDeleted={handleEditorDeleted}
        />
      )}
    </div>
  );
}
