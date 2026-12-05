import {
  AlertCircle,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  History,
  ImagePlus,
  Mail,
  MapPin,
  Medal,
  Newspaper,
  Phone,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import seaLogo from '../../assets/logos/sea.png';
import { useAuth } from '../../context/AuthContext';
import { useEditorMode } from '../../context/EditorModeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  createInitialSeaBundle,
  SEA_ACADEMIC_FEATURES_HI,
  SEA_ACADEMIC_WINGS,
  SEA_BOARD_RESULTS_2023,
  SEA_CONTACT_INFO,
  SEA_CURRICULUM_ATTRIBUTES,
  SEA_DISTINCTIVE_POINTS,
  SEA_EDUCATION_PRINCIPLES,
  SEA_FOUR_PILLARS,
  SEA_LEADERSHIP_MESSAGES,
  SEA_PATRONS,
  SEA_PRESS_CLIPPINGS,
  SEA_SECTION_ORDER,
  SEA_SPECIAL_FACILITIES,
  SEA_VALUES_ATTRIBUTES,
} from '../../data/seaProfileSeed';
import {
  listSeaAuditLogs,
  loadDraftSeaBundle,
  loadPublishedSeaBundle,
  publishSeaBundle,
  saveSeaDraftBundle,
} from '../../lib/seaCmsService';
import type {
  SeaAcademicWing,
  SeaAuditLogEntry,
  SeaDocumentBundle,
  SeaMediaItem,
  SeaSectionId,
  SeaSectionRecord,
} from '../../types/seaCms';
import { SeaPhotoManagerModal } from './SeaPhotoManagerModal';
import { SeaSectionEditorModal } from './SeaSectionEditorModal';

interface SeaProfileViewProps {
  onScrollToWorkspace?: () => void;
}

const CROP_POSITION_CLASS: Record<string, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

const QUICK_NAV_ITEMS: Array<{ id: SeaSectionId; labelHi: string; labelEn: string }> = [
  { id: 'sea_hero', labelHi: 'परिचय', labelEn: 'About' },
  { id: 'sea_pitrupurush', labelHi: 'पितृपुरुष', labelEn: 'Patrons' },
  { id: 'sea_guru_ashirvachan', labelHi: 'आशीर्वचन', labelEn: 'Blessings' },
  { id: 'sea_vision_mission', labelHi: 'विज़न व मूल्य', labelEn: 'Vision' },
  { id: 'sea_leadership', labelHi: 'नेतृत्व', labelEn: 'Leadership' },
  { id: 'sea_academic_wings', labelHi: 'शैक्षणिक प्रभाग', labelEn: 'Academics' },
  { id: 'sea_sports_ncc_shooting', labelHi: 'शूटिंग व NCC', labelEn: 'Shooting & NCC' },
  { id: 'sea_board_results', labelHi: 'परिणाम 2023', labelEn: 'Results 2023' },
  { id: 'sea_facilities_features', labelHi: 'सुविधाएँ', labelEn: 'Facilities' },
  { id: 'sea_media_coverage', labelHi: 'मीडिया', labelEn: 'Media' },
  { id: 'sea_contact', labelHi: 'संपर्क', labelEn: 'Contact' },
];

export function SeaProfileView({ onScrollToWorkspace }: SeaProfileViewProps) {
  const { user } = useAuth();
  const { canUseEditorMode, editorMode, setEditorMode, previewMode, setPreviewMode } =
    useEditorMode();
  const { lang } = useLanguage();

  const [publishedBundle, setPublishedBundle] = useState<SeaDocumentBundle>(() =>
    createInitialSeaBundle()
  );
  const [draftBundle, setDraftBundle] = useState<SeaDocumentBundle>(() =>
    createInitialSeaBundle()
  );
  const [hasDirtyChanges, setHasDirtyChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editingSection, setEditingSection] = useState<SeaSectionRecord | null>(null);
  const [photoSection, setPhotoSection] = useState<SeaSectionRecord | null>(null);
  const [auditLogs, setAuditLogs] = useState<SeaAuditLogEntry[]>([]);
  const [showAuditLogs, setShowAuditLogs] = useState(false);

  const [activeWingId, setActiveWingId] = useState<SeaAcademicWing['id']>('pre_primary');
  const [activeResultTab, setActiveResultTab] = useState<'class12' | 'class10'>('class12');

  const isEditing = canUseEditorMode && editorMode && !previewMode;
  const activeBundle =
    canUseEditorMode && (editorMode || previewMode) ? draftBundle : publishedBundle;

  const reloadBundles = useCallback(async () => {
    const pub = await loadPublishedSeaBundle();
    setPublishedBundle(pub);
    if (canUseEditorMode) {
      const drf = await loadDraftSeaBundle();
      setDraftBundle(drf);
      setHasDirtyChanges(Boolean(drf.meta.hasUnpublishedChanges));
    } else {
      setDraftBundle(pub);
      setHasDirtyChanges(false);
    }
  }, [canUseEditorMode]);

  useEffect(() => {
    void reloadBundles();
  }, [reloadBundles]);

  useEffect(() => {
    if (canUseEditorMode && editorMode && showAuditLogs) {
      void listSeaAuditLogs(15).then(setAuditLogs);
    }
  }, [canUseEditorMode, editorMode, showAuditLogs]);

  const orderedSections = useMemo(() => {
    return SEA_SECTION_ORDER.map((id) => activeBundle.sections[id])
      .filter((s): s is SeaSectionRecord => Boolean(s))
      .sort((a, b) => a.order - b.order);
  }, [activeBundle]);

  const updateDraftSection = (
    sectionId: SeaSectionId,
    updater: (prev: SeaSectionRecord) => SeaSectionRecord
  ) => {
    setDraftBundle((prev) => ({
      ...prev,
      meta: { ...prev.meta, hasUnpublishedChanges: true },
      sections: {
        ...prev.sections,
        [sectionId]: updater(prev.sections[sectionId]),
      },
    }));
    setHasDirtyChanges(true);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleSaveDraft = async () => {
    if (!user || !canUseEditorMode) return;
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const saved = await saveSeaDraftBundle(
        draftBundle,
        { uid: user.uid, email: user.email },
        'SEA प्रोफ़ाइल ड्राफ़्ट सहेजा गया'
      );
      setDraftBundle(saved);
      setHasDirtyChanges(true);
      setStatusMessage('SEA ड्राफ़्ट सुरक्षित सहेजा गया।');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ड्राफ़्ट सहेजने में त्रुटि हुई।');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!user || !canUseEditorMode) return;
    setIsPublishing(true);
    setErrorMessage(null);
    try {
      const published = await publishSeaBundle(
        draftBundle,
        { uid: user.uid, email: user.email },
        'सूर्यपुंज एजुकेशनल एकेडमी प्रोफ़ाइल प्रकाशित'
      );
      setPublishedBundle(published);
      setDraftBundle(published);
      setHasDirtyChanges(false);
      setStatusMessage(`संस्करण v${published.meta.version} सफलतापूर्वक लाइव प्रकाशित हुआ।`);
      if (showAuditLogs) {
        void listSeaAuditLogs(15).then(setAuditLogs);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'प्रकाशन विफल रहा।');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDiscardDraft = () => {
    setDraftBundle(publishedBundle);
    setHasDirtyChanges(false);
    setStatusMessage('अप्रकाशित बदलाव रद्द कर दिए गए।');
  };

  const scrollToSection = (id: SeaSectionId) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderSectionAdminBar = (sec: SeaSectionRecord) => {
    if (!isEditing) return null;
    return (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/90 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-blue-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
            {sec.sourcePageRef}
          </span>
          {!sec.visible && (
            <span className="rounded-lg bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-white">
              छुपा हुआ (Hidden)
            </span>
          )}
          {sec.needsConfirmation && (
            <span className="rounded-lg bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-950">
              पुष्टि प्रतीक्षित
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              updateDraftSection(sec.id, (prev) => ({ ...prev, visible: !prev.visible }))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 font-bold text-blue-900 hover:bg-blue-100"
          >
            {sec.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{sec.visible ? 'छुपाएँ' : 'दिखाएँ'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPhotoSection(sec)}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 font-bold text-blue-900 hover:bg-blue-100"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>फोटो ({sec.media.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setEditingSection(sec)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-800 px-2.5 py-1 font-bold text-white hover:bg-blue-900"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>संपादित करें</span>
          </button>
        </div>
      </div>
    );
  };

  const renderSectionMedia = (media: SeaMediaItem[]) => {
    if (!media || media.length === 0) return null;
    const sorted = [...media].sort((a, b) => a.order - b.order);
    return (
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((item) => (
          <figure
            key={item.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm"
          >
            <img
              src={item.url}
              alt={lang === 'hi' ? item.altHi : item.altEn || item.altHi}
              loading="lazy"
              className={`h-48 w-full object-cover ${CROP_POSITION_CLASS[item.cropFocus || 'center']}`}
            />
            {(item.captionHi || item.captionEn) && (
              <figcaption className="px-3 py-2 text-xs font-semibold text-slate-700">
                {lang === 'hi' ? item.captionHi : item.captionEn || item.captionHi}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    );
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent,
    ids: string[],
    currentId: string,
    onSelect: (id: string) => void
  ) => {
    const idx = ids.indexOf(currentId);
    if (idx < 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelect(ids[(idx + 1) % ids.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelect(ids[(idx - 1 + ids.length) % ids.length]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Master Admin SEA Editor Mode Toolbar */}
      {canUseEditorMode && (
        <div className="sticky top-16 z-20 rounded-3xl border border-blue-300 bg-blue-950 p-3.5 text-white shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-extrabold">
                SEA Master Admin Editor Mode
              </span>
              <span className="rounded-full bg-blue-800 px-2.5 py-0.5 text-[11px] font-bold">
                v{activeBundle.meta.version}
              </span>
              {hasDirtyChanges && (
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                  अप्रकाशित ड्राफ़्ट बदलाव
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditorMode(!editorMode)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  editorMode
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'border border-blue-700 bg-blue-900 text-white hover:bg-blue-800'
                }`}
              >
                {editorMode ? 'Editor Mode: चालू' : 'Editor Mode चालू करें'}
              </button>

              {editorMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(!previewMode)}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-700 bg-blue-900 px-3 py-1.5 text-xs font-bold hover:bg-blue-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{previewMode ? 'संपादन पर लौटें' : 'पूर्वावलोकन'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSaving || !hasDirtyChanges}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isSaving ? 'सहेजा जा रहा है...' : 'ड्राफ़्ट सहेजें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isPublishing}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{isPublishing ? 'प्रकाशन...' : 'पब्लिश करें'}</span>
                  </button>
                  {hasDirtyChanges && (
                    <button
                      type="button"
                      onClick={handleDiscardDraft}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-400/50 bg-red-900/60 px-2.5 py-1.5 text-xs font-bold hover:bg-red-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>रद्द</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAuditLogs((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-700 bg-blue-900 px-2.5 py-1.5 text-xs font-bold hover:bg-blue-800"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>लॉग</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {(statusMessage || errorMessage) && (
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold">
              {errorMessage ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              )}
              <span>{errorMessage || statusMessage}</span>
            </div>
          )}

          {showAuditLogs && editorMode && (
            <div className="mt-2.5 max-h-40 overflow-y-auto rounded-xl bg-slate-950/70 p-2.5 text-[11px]">
              {auditLogs.length === 0 ? (
                <p className="text-slate-300">कोई ऑडिट लॉग उपलब्ध नहीं है।</p>
              ) : (
                <ul className="space-y-1">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="flex flex-wrap justify-between gap-2 border-b border-white/10 pb-1">
                      <span className="font-semibold text-amber-200">{log.summaryHi}</span>
                      <span className="text-slate-300">
                        {log.actorEmail} • {new Date(log.timestamp).toLocaleString('hi-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Section Jump Pills */}
      <nav
        aria-label="SEA अनुभाग नेविगेशन"
        className="flex gap-2 overflow-x-auto rounded-2xl border border-blue-200/80 bg-white/95 px-3 py-2.5 shadow-sm"
      >
        {QUICK_NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => scrollToSection(item.id)}
            className="shrink-0 rounded-full border border-blue-200 bg-blue-50/70 px-3.5 py-1.5 text-xs font-bold text-blue-900 transition hover:bg-blue-800 hover:text-white"
          >
            {lang === 'hi' ? item.labelHi : item.labelEn}
          </button>
        ))}
      </nav>

      {/* Render All 18 Sections in Configured Order */}
      {orderedSections.map((sec) => {
        if (!sec.visible && !isEditing) return null;

        const sectionWrapperClass = `scroll-mt-24 rounded-3xl border bg-white p-5 shadow-sm sm:p-7 ${
          !sec.visible && isEditing
            ? 'border-dashed border-slate-300 opacity-65'
            : 'border-blue-100'
        }`;

        const headingText = lang === 'hi' ? sec.titleHi : sec.titleEn;
        const subtitleText = lang === 'hi' ? sec.subtitleHi : sec.subtitleEn || sec.subtitleHi;
        const bodyText = lang === 'hi' ? sec.bodyHi : sec.bodyEn || sec.bodyHi;

        if (sec.id === 'sea_hero') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 p-6 text-white shadow-xl sm:p-8"
            >
              {renderSectionAdminBar(sec)}
              <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col items-center text-center md:items-start md:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                    <span className="rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/40">
                      ॥ अवधूत चिंतन गुरुदेव दत्त ॥
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-blue-100">
                      {SEA_CONTACT_INFO.milestoneBadge}
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {headingText}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-amber-300">
                    ‘{SEA_CONTACT_INFO.sanskritMotto}’ • {SEA_CONTACT_INFO.englishMotto}
                  </p>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100">
                    {bodyText}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2.5 md:justify-start">
                    <button
                      type="button"
                      onClick={() => scrollToSection('sea_board_results')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-300"
                    >
                      <Trophy className="h-4 w-4" />
                      <span>
                        {lang === 'hi' ? 'बोर्ड परीक्षा परिणाम 2023' : 'Board Results 2023'}
                      </span>
                    </button>
                    {onScrollToWorkspace && (
                      <button
                        type="button"
                        onClick={onScrollToWorkspace}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                      >
                        <Building2 className="h-4 w-4" />
                        <span>
                          {lang === 'hi' ? 'प्रवेश पूछताछ एवं सूचनाएँ' : 'Notices & Enquiry'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
                  <img
                    src={seaLogo}
                    alt="Surya Punj Educational Academy Shahpur Logo"
                    className="h-28 w-28 rounded-2xl bg-white p-2 object-contain shadow-lg"
                  />
                  <span className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                    MP Board • Shahpur
                  </span>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_pitrupurush') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="text-center">
                <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
                {subtitleText && <p className="mt-1 text-xs font-semibold text-slate-600">{subtitleText}</p>}
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {SEA_PATRONS.map((patron) => (
                  <div
                    key={patron.id}
                    className="flex flex-col items-center rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50/70 to-white p-5 text-center shadow-sm"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <span className="mt-3 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-900">
                      {lang === 'hi' ? patron.roleTitleHi : patron.roleTitleEn}
                    </span>
                    <h3 className="mt-2 text-base font-extrabold text-slate-900">
                      {lang === 'hi' ? patron.nameHi : patron.nameEn}
                    </h3>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_guru_ashirvachan') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 sm:p-6">
                <div className="flex items-center gap-2 text-amber-900">
                  <BookOpen className="h-5 w-5" />
                  <h2 className="text-lg font-extrabold sm:text-xl">{headingText}</h2>
                </div>
                <blockquote className="mt-3 rounded-xl border-l-4 border-amber-600 bg-white px-4 py-3 text-sm font-bold text-amber-950 shadow-sm">
                  {sec.subtitleHi}
                </blockquote>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {bodyText}
                </p>
                <p className="mt-3 text-xs font-extrabold text-blue-950">
                  — श्री अजित दादा तुकदेव (अध्यक्ष, वेद वासुदेव प्रतिष्ठान) • शुभं भवतु
                </p>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_welcome_values') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              {subtitleText && <p className="mt-1 text-xs font-semibold text-blue-800">{subtitleText}</p>}
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {bodyText}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {SEA_VALUES_ATTRIBUTES.map((val, idx) => (
                  <div
                    key={val.id}
                    className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 px-3 py-2.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-800 text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        {lang === 'hi' ? val.labelHi : val.labelEn}
                      </p>
                      <p className="text-[10px] font-medium text-slate-500">
                        {lang === 'hi' ? val.labelEn : val.labelHi}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_vision_mission') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-800" />
                <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
                  <h3 className="text-sm font-extrabold text-blue-900">
                    {lang === 'hi' ? 'हमारा विज़न (Our Vision)' : 'Our Vision'}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {lang === 'hi'
                      ? 'भारतीय मन, भारतीय हृदय और भारतीय आत्मा के साथ विश्व-स्तरीय शैक्षणिक अनुभव प्रदान करना, जो बच्चों को 21वीं सदी की चुनौतियों के लिए आत्मविश्वास व चरित्र बल से तैयार करे।'
                      : 'We recognize the imperative of imparting an educational experience that is world-class in every aspect and prepares children for global citizenship with an Indian mind, heart, and soul.'}
                  </p>
                </div>
                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
                  <h3 className="text-sm font-extrabold text-blue-900">
                    {lang === 'hi' ? 'हमारा मिशन (Our Mission)' : 'Our Mission'}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {lang === 'hi'
                      ? 'ऐसा शिक्षण वातावरण देना जो बच्चों को अपनी सर्वश्रेष्ठ क्षमता प्रकट करने के लिए प्रेरित करे और आनंदमय शिक्षण, शाश्वत मूल्यों व विविधता के उत्सव द्वारा सर्वांगीण विकास करे।'
                      : "To provide a learning environment that encourages children to bring out the best in themselves and enables their all-round development through the joy of learning, enduring values and celebration of diversity."}
                  </p>
                </div>
                <div className="flex flex-col justify-center rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 text-center">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Our Motto
                  </span>
                  <p className="mt-1.5 text-base font-extrabold text-blue-950">
                    “MODERN EDUCATION WITH CULTURE.”
                  </p>
                  <p className="mt-1 text-xs font-bold text-amber-800">
                    ‘{SEA_CONTACT_INFO.sanskritMotto}’
                  </p>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_leadership') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-800" />
                <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              </div>
              {subtitleText && <p className="mt-1 text-xs font-semibold text-slate-600">{subtitleText}</p>}
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {SEA_LEADERSHIP_MESSAGES.map((leader) => (
                  <article
                    key={leader.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-blue-950">
                          {lang === 'hi' ? leader.nameHi : leader.nameEn}
                        </h3>
                        <span className="rounded-full bg-blue-100 px-3 py-0.5 text-[11px] font-extrabold text-blue-900">
                          {lang === 'hi' ? leader.designationHi : leader.designationEn}
                        </span>
                      </div>
                      {(leader.quoteHi || leader.quoteEn) && (
                        <blockquote className="mt-2.5 rounded-xl border-l-4 border-blue-700 bg-white px-3 py-2 text-xs font-semibold italic text-slate-700">
                          “{lang === 'hi' ? leader.quoteHi : leader.quoteEn}”
                        </blockquote>
                      )}
                      <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-sm">
                        {lang === 'hi' ? leader.messageHi : leader.messageEn}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_four_pillars') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SEA_FOUR_PILLARS.map((pillar, idx) => (
                  <div
                    key={pillar.id}
                    className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/60 to-white p-4"
                  >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-900 text-xs font-extrabold text-white">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                      {lang === 'hi' ? pillar.titleHi : pillar.titleEn}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {lang === 'hi' ? pillar.descriptionHi : pillar.descriptionEn}
                    </p>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_curriculum') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{bodyText}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SEA_CURRICULUM_ATTRIBUTES.map((attr) => (
                  <span
                    key={attr.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-900"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>{lang === 'hi' ? attr.labelHi : attr.labelEn}</span>
                  </span>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_distinctive') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SEA_DISTINCTIVE_POINTS.map((pt) => (
                  <div key={pt.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <h3 className="text-sm font-extrabold text-blue-950">
                      {lang === 'hi' ? pt.titleHi : pt.titleEn}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{pt.descHi}</p>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_principles') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {SEA_EDUCATION_PRINCIPLES.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm"
                  >
                    <p className="text-xs font-extrabold uppercase tracking-wider text-blue-800">
                      {item.titleEn}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-900">{item.titleHi}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {lang === 'hi' ? item.descriptionHi : item.descriptionEn}
                    </p>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_academic_wings') {
          const wingIds = SEA_ACADEMIC_WINGS.map((w) => w.id);
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-800" />
                <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              </div>
              {subtitleText && <p className="mt-1 text-xs font-semibold text-slate-600">{subtitleText}</p>}

              {/* Accessible single-row horizontal scrollable tablist */}
              <div
                role="tablist"
                aria-label="Academic Wings"
                className="mt-4 flex gap-2 overflow-x-auto border-b border-slate-200"
              >
                {SEA_ACADEMIC_WINGS.map((wing) => {
                  const isSelected = activeWingId === wing.id;
                  return (
                    <button
                      key={wing.id}
                      id={`wing-tab-${wing.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveWingId(wing.id)}
                      onKeyDown={(e) =>
                        handleTabKeyDown(e, wingIds, wing.id, (nextId) =>
                          setActiveWingId(nextId as SeaAcademicWing['id'])
                        )
                      }
                      className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-extrabold transition ${
                        isSelected
                          ? 'border-blue-800 bg-blue-50/70 text-blue-950'
                          : 'border-transparent text-slate-600 hover:text-blue-900'
                      }`}
                    >
                      {lang === 'hi' ? wing.titleHi : wing.titleEn}
                    </button>
                  );
                })}
              </div>

              {SEA_ACADEMIC_WINGS.map((wing) => {
                const isSelected = activeWingId === wing.id;
                return (
                  <div
                    key={wing.id}
                    role="tabpanel"
                    aria-labelledby={`wing-tab-${wing.id}`}
                    hidden={!isSelected}
                  >
                    <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-blue-900 px-3 py-1 text-[11px] font-bold text-white">
                          {lang === 'hi' ? wing.badgeHi : wing.badgeEn}
                        </span>
                        <span className="text-xs font-extrabold uppercase text-amber-800">
                          {lang === 'hi' ? wing.taglineHi : wing.taglineEn}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">
                        {lang === 'hi' ? wing.descriptionHi : wing.descriptionEn}
                      </p>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
                        {(lang === 'hi' ? wing.highlightsHi : wing.highlightsEn).map((h) => (
                          <li
                            key={h}
                            className="flex items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_facilities_features') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:p-5">
                  <h3 className="text-sm font-extrabold text-blue-950">
                    {lang === 'hi' ? 'विशेष सुविधाएँ (Special Facilities)' : 'Special Facilities'}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {SEA_SPECIAL_FACILITIES.map((fac, idx) => (
                      <li
                        key={fac.id}
                        className="flex items-start gap-2.5 rounded-xl bg-white p-3 text-xs font-bold text-slate-800 shadow-xs"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-800 text-[10px] text-white">
                          {idx + 1}
                        </span>
                        <span>{lang === 'hi' ? fac.titleHi : fac.titleEn}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                  <h3 className="text-sm font-extrabold text-blue-950">
                    {lang === 'hi' ? 'हमारी 16 एकेडमिक विशेषताएँ' : '16 Academic Highlights'}
                  </h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {SEA_ACADEMIC_FEATURES_HI.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_sports_ncc_shooting') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 rounded-3xl border border-blue-200 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-5 text-white shadow-lg sm:p-7"
            >
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2 text-amber-300">
                <Award className="h-5 w-5" />
                <h2 className="text-xl font-extrabold sm:text-2xl">{headingText}</h2>
              </div>
              {subtitleText && <p className="mt-1 text-xs font-bold text-amber-200">{subtitleText}</p>}
              <p className="mt-3 text-sm leading-relaxed text-blue-100">{bodyText}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <p className="text-xs font-extrabold text-amber-300">राइफल शूटिंग रेंज</p>
                  <p className="mt-1 text-xs text-blue-100">
                    जिले का एकमात्र सर्वसुविधायुक्त इनडोर/आउटडोर शूटिंग रेंज एवं विशेष कोचिंग।
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <p className="text-xs font-extrabold text-amber-300">NCC 36 बटालियन खंडवा</p>
                  <p className="mt-1 text-xs text-blue-100">
                    अनुशासन, राष्ट्रभक्ति एवं आर्मी/NCC प्रशिक्षकों द्वारा नियमित परेड व प्रशिक्षण।
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <p className="text-xs font-extrabold text-amber-300">राज्य व राष्ट्रीय स्तर खेल</p>
                  <p className="mt-1 text-xs text-blue-100">
                    ताइक्वांडो, तीरंदाजी, कबड्डी, खो-खो, गोला फेंक व भाला फेंक का नियमित अभ्यास।
                  </p>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_board_results') {
          const resultTabs = ['class12', 'class10'];
          const toppers =
            activeResultTab === 'class12'
              ? SEA_BOARD_RESULTS_2023.class12
              : SEA_BOARD_RESULTS_2023.class10;

          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-600" />
                  <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                  {lang === 'hi' ? 'जिला प्रथम: 94.2%' : 'District Topper: 94.2%'}
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{bodyText}</p>

              {/* Accessible single-row tablist for Class 12 vs Class 10 */}
              <div
                role="tablist"
                aria-label="Board Exam Results 2023"
                className="mt-4 flex gap-2 overflow-x-auto border-b border-slate-200"
              >
                <button
                  id="res-tab-class12"
                  type="button"
                  role="tab"
                  aria-selected={activeResultTab === 'class12'}
                  onClick={() => setActiveResultTab('class12')}
                  onKeyDown={(e) =>
                    handleTabKeyDown(e, resultTabs, 'class12', (id) =>
                      setActiveResultTab(id as 'class12' | 'class10')
                    )
                  }
                  className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-extrabold transition ${
                    activeResultTab === 'class12'
                      ? 'border-blue-800 bg-blue-50/70 text-blue-950'
                      : 'border-transparent text-slate-600 hover:text-blue-900'
                  }`}
                >
                  {lang === 'hi' ? 'कक्षा 12वीं मेधावी (6)' : 'Class 12th Toppers (6)'}
                </button>
                <button
                  id="res-tab-class10"
                  type="button"
                  role="tab"
                  aria-selected={activeResultTab === 'class10'}
                  onClick={() => setActiveResultTab('class10')}
                  onKeyDown={(e) =>
                    handleTabKeyDown(e, resultTabs, 'class10', (id) =>
                      setActiveResultTab(id as 'class12' | 'class10')
                    )
                  }
                  className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-extrabold transition ${
                    activeResultTab === 'class10'
                      ? 'border-blue-800 bg-blue-50/70 text-blue-950'
                      : 'border-transparent text-slate-600 hover:text-blue-900'
                  }`}
                >
                  {lang === 'hi' ? 'कक्षा 10वीं मेधावी (11)' : 'Class 10th Toppers (11)'}
                </button>
              </div>

              <div
                role="tabpanel"
                aria-labelledby={
                  activeResultTab === 'class12' ? 'res-tab-class12' : 'res-tab-class10'
                }
                className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                {toppers.map((student) => (
                  <div
                    key={student.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      student.rank === 1
                        ? 'border-amber-300 bg-gradient-to-r from-amber-50 to-white shadow-sm'
                        : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          student.rank === 1
                            ? 'bg-amber-500 text-white'
                            : 'bg-blue-900 text-white'
                        }`}
                      >
                        {student.rank === 1 ? <Medal className="h-4 w-4" /> : `#${student.rank}`}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {lang === 'hi' ? student.nameHi : student.nameEn}
                        </p>
                        {(student.distinctionHi || student.distinctionEn) && (
                          <p className="text-[11px] font-bold text-amber-800">
                            {lang === 'hi' ? student.distinctionHi : student.distinctionEn}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="rounded-xl bg-blue-950 px-2.5 py-1 text-xs font-extrabold text-white">
                      {student.percentage}
                    </span>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_media_coverage') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Newspaper className="h-5 w-5 text-blue-800" />
                <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SEA_PRESS_CLIPPINGS.map((clip) => (
                  <article
                    key={clip.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-blue-800">
                        <span>{clip.outletHi}</span>
                        <span className="text-slate-500">{clip.dateText}</span>
                      </div>
                      <h3 className="mt-2 text-sm font-extrabold text-slate-900">
                        {clip.headlineHi}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {clip.summaryHi}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'sea_contact') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 rounded-3xl border border-blue-200 bg-blue-950 p-6 text-white shadow-lg sm:p-7"
            >
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2 text-amber-300">
                <HeartHandshake className="h-5 w-5" />
                <h2 className="text-xl font-extrabold sm:text-2xl">{headingText}</h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                    <MapPin className="h-4 w-4" />
                    <span>{lang === 'hi' ? 'विद्यालय पता' : 'School Address'}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-blue-100">
                    {lang === 'hi' ? SEA_CONTACT_INFO.addressHi : SEA_CONTACT_INFO.addressEn}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                    <Phone className="h-4 w-4" />
                    <span>{lang === 'hi' ? 'संपर्क सूत्र' : 'Phone Numbers'}</span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs font-bold text-white">
                    {SEA_CONTACT_INFO.phones.map((ph) => (
                      <p key={ph}>
                        <a href={`tel:${ph}`} className="hover:text-amber-300">
                          +91 {ph}
                        </a>
                      </p>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                    <Mail className="h-4 w-4" />
                    <span>{lang === 'hi' ? 'आधिकारिक ईमेल' : 'Official Email'}</span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-white">
                    <a
                      href={`mailto:${SEA_CONTACT_INFO.email}`}
                      className="break-all hover:text-amber-300"
                    >
                      {SEA_CONTACT_INFO.email}
                    </a>
                  </p>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        // Default clean card for sea_science_activities & sea_notices_enquiry
        return (
          <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
            {renderSectionAdminBar(sec)}
            <h2 className="text-xl font-extrabold text-blue-950 sm:text-2xl">{headingText}</h2>
            {subtitleText && <p className="mt-1 text-xs font-semibold text-blue-800">{subtitleText}</p>}
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {bodyText}
            </p>
            {renderSectionMedia(sec.media)}
          </section>
        );
      })}

      {/* Master Admin Editor Modals */}
      <SeaSectionEditorModal
        section={editingSection}
        onClose={() => setEditingSection(null)}
        onApplyDraft={(updated) => {
          updateDraftSection(updated.id, () => updated);
          setStatusMessage(`"${updated.titleHi}" ड्राफ़्ट में अपडेट किया गया।`);
        }}
      />

      <SeaPhotoManagerModal
        section={photoSection}
        onClose={() => setPhotoSection(null)}
        onUpdateMedia={(media) => {
          if (!photoSection) return;
          updateDraftSection(photoSection.id, (prev) => ({ ...prev, media }));
          setPhotoSection((prev) => (prev ? { ...prev, media } : null));
        }}
      />
    </div>
  );
}
