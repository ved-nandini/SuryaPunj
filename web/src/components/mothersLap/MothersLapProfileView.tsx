import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  Heart,
  History,
  ImagePlus,
  Mail,
  MapPin,
  Palette,
  Phone,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import mothersLapLogo from '../../assets/logos/mothers_lap.png';
import { useAuth } from '../../context/AuthContext';
import { useEditorMode } from '../../context/EditorModeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  createInitialMothersLapBundle,
  MOTHERS_LAP_ACTIVITIES,
  MOTHERS_LAP_CONTACT,
  MOTHERS_LAP_CURRICULUM_ATTRIBUTES,
  MOTHERS_LAP_DISTINCTIVE_POINTS,
  MOTHERS_LAP_KINDERGARTEN_PILLARS,
  MOTHERS_LAP_LEADERSHIP,
  MOTHERS_LAP_SECTION_ORDER,
  MOTHERS_LAP_VALUES,
} from '../../data/mothersLapProfileSeed';
import {
  listMothersLapAuditLogs,
  loadDraftMothersLapBundle,
  loadPublishedMothersLapBundle,
  publishMothersLapBundle,
  saveMothersLapDraftBundle,
} from '../../lib/mothersLapCmsService';
import type {
  MothersLapAuditLogEntry,
  MothersLapDocumentBundle,
  MothersLapMediaItem,
  MothersLapSectionId,
  MothersLapSectionRecord,
} from '../../types/mothersLapCms';
import { MothersLapPhotoManagerModal } from './MothersLapPhotoManagerModal';
import { MothersLapSectionEditorModal } from './MothersLapSectionEditorModal';

interface MothersLapProfileViewProps {
  onScrollToWorkspace?: () => void;
}

const CROP_POSITION_CLASS: Record<string, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

const QUICK_NAV_ITEMS: Array<{ id: MothersLapSectionId; labelHi: string; labelEn: string }> = [
  { id: 'ml_hero', labelHi: 'परिचय', labelEn: 'Home' },
  { id: 'ml_welcome', labelHi: 'स्वागत', labelEn: 'Welcome' },
  { id: 'ml_leadership', labelHi: 'नेतृत्व', labelEn: 'Leadership' },
  { id: 'ml_vision_mission', labelHi: 'विज़न व मूल्य', labelEn: 'Vision' },
  { id: 'ml_curriculum_model', labelHi: 'पाठ्यक्रम मॉडल', labelEn: 'Curriculum' },
  { id: 'ml_kindergarten_policy', labelHi: 'किंडरगार्टन', labelEn: 'Kindergarten' },
  { id: 'ml_infrastructure', labelHi: 'कैंपस', labelEn: 'Campus' },
  { id: 'ml_activities_gallery', labelHi: 'गतिविधियाँ (17)', labelEn: 'Activities' },
  { id: 'ml_contact', labelHi: 'संपर्क', labelEn: 'Contact' },
];

export function MothersLapProfileView({ onScrollToWorkspace }: MothersLapProfileViewProps) {
  const { user } = useAuth();
  const { canUseEditorMode, editorMode, setEditorMode, previewMode, setPreviewMode } =
    useEditorMode();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const [publishedBundle, setPublishedBundle] = useState<MothersLapDocumentBundle>(() =>
    createInitialMothersLapBundle()
  );
  const [draftBundle, setDraftBundle] = useState<MothersLapDocumentBundle>(() =>
    createInitialMothersLapBundle()
  );
  const [hasDirtyChanges, setHasDirtyChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editingSection, setEditingSection] = useState<MothersLapSectionRecord | null>(null);
  const [photoSection, setPhotoSection] = useState<MothersLapSectionRecord | null>(null);
  const [auditLogs, setAuditLogs] = useState<MothersLapAuditLogEntry[]>([]);
  const [showAuditLogs, setShowAuditLogs] = useState(false);

  // Interactive states for Play-School experience
  const [selectedCurriculumId, setSelectedCurriculumId] = useState<string>('creativity');
  const [activeKgTabId, setActiveKgTabId] = useState<string>('curiosity_play');
  const [selectedActivityId, setSelectedActivityId] = useState<string>('christmas');

  const isEditing = canUseEditorMode && editorMode && !previewMode;
  const activeBundle =
    canUseEditorMode && (editorMode || previewMode) ? draftBundle : publishedBundle;

  const reloadBundles = useCallback(async () => {
    const pub = await loadPublishedMothersLapBundle();
    setPublishedBundle(pub);
    if (canUseEditorMode) {
      const drf = await loadDraftMothersLapBundle();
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
      void listMothersLapAuditLogs(15).then(setAuditLogs);
    }
  }, [canUseEditorMode, editorMode, showAuditLogs]);

  const orderedSections = useMemo(() => {
    return MOTHERS_LAP_SECTION_ORDER.map((id) => activeBundle.sections[id])
      .filter((s): s is MothersLapSectionRecord => Boolean(s))
      .sort((a, b) => a.order - b.order);
  }, [activeBundle]);

  const updateDraftSection = (
    sectionId: MothersLapSectionId,
    updater: (prev: MothersLapSectionRecord) => MothersLapSectionRecord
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
      const saved = await saveMothersLapDraftBundle(
        draftBundle,
        { uid: user.uid, email: user.email },
        "Mother's Lap प्रोफ़ाइल ड्राफ़्ट सहेजा गया"
      );
      setDraftBundle(saved);
      setHasDirtyChanges(true);
      setStatusMessage("Mother's Lap ड्राफ़्ट सुरक्षित सहेजा गया।");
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
      const published = await publishMothersLapBundle(
        draftBundle,
        { uid: user.uid, email: user.email },
        "Mother's Lap इंटरनेशनल स्कूल प्रोफ़ाइल प्रकाशित"
      );
      setPublishedBundle(published);
      setDraftBundle(published);
      setHasDirtyChanges(false);
      setStatusMessage(`संस्करण v${published.meta.version} सफलतापूर्वक लाइव प्रकाशित हुआ।`);
      if (showAuditLogs) {
        void listMothersLapAuditLogs(15).then(setAuditLogs);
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

  const scrollToSection = (id: MothersLapSectionId) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  const renderSectionAdminBar = (sec: MothersLapSectionRecord) => {
    if (!isEditing) return null;
    return (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pink-200 bg-pink-50/90 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-pink-800 px-2 py-0.5 text-[10px] font-extrabold text-white">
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
            className="inline-flex items-center gap-1 rounded-lg border border-pink-200 bg-white px-2.5 py-1 font-bold text-pink-900 hover:bg-pink-100"
          >
            {sec.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{sec.visible ? 'छुपाएँ' : 'दिखाएँ'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPhotoSection(sec)}
            className="inline-flex items-center gap-1 rounded-lg border border-pink-200 bg-white px-2.5 py-1 font-bold text-pink-900 hover:bg-pink-100"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>फोटो ({sec.media.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setEditingSection(sec)}
            className="inline-flex items-center gap-1 rounded-lg bg-pink-700 px-2.5 py-1 font-bold text-white hover:bg-pink-800"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>संपादित करें</span>
          </button>
        </div>
      </div>
    );
  };

  const renderSectionMedia = (media: MothersLapMediaItem[]) => {
    if (!media || media.length === 0) return null;
    const sorted = [...media].sort((a, b) => a.order - b.order);
    return (
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((item) => (
          <figure
            key={item.id}
            className="overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
          >
            <img
              src={item.url}
              alt={lang === 'hi' ? item.altHi : item.altEn || item.altHi}
              loading="lazy"
              className={`h-48 w-full object-cover ${CROP_POSITION_CLASS[item.cropFocus || 'center']}`}
            />
            {(item.captionHi || item.captionEn) && (
              <figcaption className="px-3.5 py-2.5 text-xs font-bold text-slate-700">
                {lang === 'hi' ? item.captionHi : item.captionEn || item.captionHi}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    );
  };

  const selectedCurriculum =
    MOTHERS_LAP_CURRICULUM_ATTRIBUTES.find((a) => a.id === selectedCurriculumId) ||
    MOTHERS_LAP_CURRICULUM_ATTRIBUTES[0];

  const selectedActivity =
    MOTHERS_LAP_ACTIVITIES.find((a) => a.id === selectedActivityId) || MOTHERS_LAP_ACTIVITIES[0];

  return (
    <div className="space-y-6">
      {/* Master Admin Editor Mode Toolbar */}
      {canUseEditorMode && (
        <div className="sticky top-16 z-20 rounded-3xl border border-pink-300 bg-gradient-to-r from-pink-900 to-purple-900 p-3.5 text-white shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-extrabold">Mother&apos;s Lap Master Admin Editor Mode</span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
                v{activeBundle.meta.version}
              </span>
              {hasDirtyChanges && (
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                  अप्रकाशित बदलाव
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
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {editorMode ? 'Editor Mode: चालू' : 'Editor Mode चालू करें'}
              </button>

              {editorMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(!previewMode)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{previewMode ? 'संपादन पर लौटें' : 'पूर्वावलोकन'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSaving || !hasDirtyChanges}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-400 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isSaving ? 'सहेजा जा रहा है...' : 'ड्राफ़्ट सहेजें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isPublishing}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{isPublishing ? 'प्रकाशन...' : 'पब्लिश करें'}</span>
                  </button>
                  {hasDirtyChanges && (
                    <button
                      type="button"
                      onClick={handleDiscardDraft}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-300/50 bg-red-900/60 px-2.5 py-1.5 text-xs font-bold hover:bg-red-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>रद्द</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAuditLogs((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>लॉग</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {(statusMessage || errorMessage) && (
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold">
              {errorMessage ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              )}
              <span>{errorMessage || statusMessage}</span>
            </div>
          )}

          {showAuditLogs && editorMode && (
            <div className="mt-2.5 max-h-40 overflow-y-auto rounded-xl bg-slate-950/75 p-2.5 text-[11px]">
              {auditLogs.length === 0 ? (
                <p className="text-slate-300">कोई ऑडिट लॉग उपलब्ध नहीं है।</p>
              ) : (
                <ul className="space-y-1">
                  {auditLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-wrap justify-between gap-2 border-b border-white/10 pb-1"
                    >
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

      {/* Playful Floating Quick Navigation Pills */}
      <nav
        aria-label="Mother's Lap नेविगेशन"
        className="flex gap-2 overflow-x-auto rounded-3xl border border-pink-200 bg-white/95 px-3.5 py-2.5 shadow-sm"
      >
        {QUICK_NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => scrollToSection(item.id)}
            className="shrink-0 rounded-full border border-pink-200 bg-pink-50 px-3.5 py-1.5 text-xs font-extrabold text-pink-900 transition hover:-translate-y-0.5 hover:bg-gradient-to-r hover:from-pink-600 hover:to-purple-600 hover:text-white"
          >
            {lang === 'hi' ? item.labelHi : item.labelEn}
          </button>
        ))}
      </nav>

      {/* Render Sections */}
      {orderedSections.map((sec) => {
        if (!sec.visible && !isEditing) return null;

        const sectionWrapperClass = `scroll-mt-24 rounded-3xl border bg-white p-5 shadow-sm sm:p-7 ${
          !sec.visible && isEditing
            ? 'border-dashed border-slate-300 opacity-65'
            : 'border-pink-100'
        }`;

        const headingText = lang === 'hi' ? sec.titleHi : sec.titleEn;
        const subtitleText = lang === 'hi' ? sec.subtitleHi : sec.subtitleEn || sec.subtitleHi;
        const bodyText = lang === 'hi' ? sec.bodyHi : sec.bodyEn || sec.bodyHi;

        if (sec.id === 'ml_hero') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-br from-pink-700 via-purple-700 to-indigo-800 p-6 text-white shadow-xl sm:p-8"
            >
              {renderSectionAdminBar(sec)}
              <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col items-center text-center md:items-start md:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow-xs">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Est. {MOTHERS_LAP_CONTACT.establishedYear} • Burhanpur</span>
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-pink-100">
                      Playgroup • Nursery • LKG • UKG • Primary
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {headingText}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-amber-200">{subtitleText}</p>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pink-50">{bodyText}</p>

                  <div className="mt-5 flex flex-wrap justify-center gap-2.5 md:justify-start">
                    <button
                      type="button"
                      onClick={() => scrollToSection('ml_activities_gallery')}
                      className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-300 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:-translate-y-0.5 hover:bg-amber-200"
                    >
                      <Palette className="h-4 w-4" />
                      <span>
                        {lang === 'hi' ? '17+ खेल व उत्सव गतिविधियाँ' : 'Explore 17+ Activities'}
                      </span>
                    </button>
                    {onScrollToWorkspace && (
                      <button
                        type="button"
                        onClick={onScrollToWorkspace}
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/15 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/25"
                      >
                        <Building2 className="h-4 w-4" />
                        <span>
                          {lang === 'hi' ? 'प्रवेश पूछताछ / Parent Login' : 'Enquiry & Parent Login'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center rounded-3xl border-2 border-amber-200/60 bg-white p-4 shadow-lg">
                  <img
                    src={mothersLapLogo}
                    alt="Mother's Lap International School Logo"
                    className="h-28 w-28 object-contain"
                  />
                  <span className="mt-2 rounded-full bg-pink-100 px-3 py-0.5 text-[10px] font-extrabold text-pink-900">
                    Modern Education with Culture
                  </span>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'ml_heritage_strip') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-rose-50/60 to-amber-50 p-4 shadow-xs sm:p-5"
            >
              {renderSectionAdminBar(sec)}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
                    {headingText}
                  </p>
                  <p className="text-xs font-bold text-slate-800 sm:text-sm">{bodyText}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-extrabold text-amber-950 shadow-xs hover:bg-amber-100"
                >
                  <span>{lang === 'hi' ? 'मुख्य संस्था विरासत देखें' : 'View Parent Sanstha'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          );
        }

        if (sec.id === 'ml_leadership') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-pink-700" />
                <h2 className="text-xl font-extrabold text-pink-950 sm:text-2xl">{headingText}</h2>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {MOTHERS_LAP_LEADERSHIP.map((leader) => (
                  <article
                    key={leader.id}
                    className="rounded-3xl border border-pink-100 bg-gradient-to-b from-pink-50/40 to-white p-5 shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">
                        {lang === 'hi' ? leader.nameHi : leader.nameEn}
                      </h3>
                      <span
                        className={`rounded-full bg-gradient-to-r ${leader.accentColor} px-3 py-0.5 text-[11px] font-extrabold text-white`}
                      >
                        {lang === 'hi' ? leader.designationHi : leader.designationEn}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                      {lang === 'hi' ? leader.messageHi : leader.messageEn}
                    </p>
                  </article>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'ml_vision_mission') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-pink-700" />
                <h2 className="text-xl font-extrabold text-pink-950 sm:text-2xl">{headingText}</h2>
              </div>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {bodyText}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {MOTHERS_LAP_VALUES.map((val, idx) => (
                  <div
                    key={val.id}
                    className="flex items-center gap-2.5 rounded-2xl border border-purple-100 bg-gradient-to-r from-pink-50/60 to-purple-50/60 px-3 py-2.5 transition-transform duration-150 hover:scale-[1.02]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-600 to-purple-600 text-[11px] font-extrabold text-white">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        {lang === 'hi' ? val.labelHi : val.labelEn}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500">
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

        if (sec.id === 'ml_distinctive') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-pink-950 sm:text-2xl">{headingText}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MOTHERS_LAP_DISTINCTIVE_POINTS.map((pt) => (
                  <div
                    key={pt.id}
                    className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4"
                  >
                    <h3 className="text-sm font-extrabold text-pink-950">
                      {lang === 'hi' ? pt.titleHi : pt.titleEn}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{pt.descHi}</p>
                  </div>
                ))}
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'ml_curriculum_model') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 rounded-3xl border-2 border-purple-200 bg-gradient-to-b from-purple-50/60 via-white to-pink-50/50 p-5 shadow-sm sm:p-7"
            >
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-purple-700" />
                <h2 className="text-xl font-extrabold text-purple-950 sm:text-2xl">{headingText}</h2>
              </div>
              {subtitleText && <p className="mt-1 text-xs font-bold text-purple-700">{subtitleText}</p>}

              <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-center">
                {/* Interactive Concentric Rings Representation */}
                <div className="flex flex-col items-center justify-center rounded-3xl border border-purple-100 bg-white p-5 shadow-inner lg:col-span-5">
                  <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-br from-sky-600 to-blue-700 text-center text-white shadow-lg">
                    <Star className="h-5 w-5 text-amber-300" />
                    <span className="mt-1 text-xs font-extrabold tracking-wider">THE LEARNER</span>
                    <span className="text-[10px] text-sky-100">केंद्र में विद्यार्थी</span>
                  </div>
                  <p className="mt-3 text-center text-[11px] font-bold text-slate-600">
                    {lang === 'hi'
                      ? 'नीचे दिए किसी भी गुण पर टैप करके विवरण देखें:'
                      : 'Tap any learning attribute to explore:'}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {MOTHERS_LAP_CURRICULUM_ATTRIBUTES.map((attr) => {
                      const active = attr.id === selectedCurriculumId;
                      return (
                        <button
                          key={attr.id}
                          type="button"
                          onClick={() => setSelectedCurriculumId(attr.id)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                            active
                              ? 'scale-105 border-purple-800 bg-purple-800 text-white shadow-sm'
                              : `${attr.colorClass} hover:scale-105`
                          }`}
                        >
                          {lang === 'hi' ? attr.titleHi : attr.titleEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Attribute Detail Card */}
                <div className="rounded-3xl border border-purple-200 bg-white p-5 shadow-sm lg:col-span-7">
                  <span className="rounded-full bg-purple-100 px-3 py-1 text-[11px] font-extrabold text-purple-900">
                    {selectedCurriculum.titleEn}
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold text-slate-900">
                    {lang === 'hi' ? selectedCurriculum.titleHi : selectedCurriculum.titleEn}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {lang === 'hi' ? selectedCurriculum.descHi : selectedCurriculum.descEn}
                  </p>
                  <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                    {bodyText}
                  </p>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'ml_kindergarten_policy') {
          const tabIds = MOTHERS_LAP_KINDERGARTEN_PILLARS.map((p) => p.id);
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-pink-700" />
                <h2 className="text-xl font-extrabold text-pink-950 sm:text-2xl">{headingText}</h2>
              </div>
              {subtitleText && <p className="mt-1 text-xs font-bold text-pink-800">{subtitleText}</p>}

              <div
                role="tablist"
                aria-label="Kindergarten Learning Pillars"
                className="mt-4 flex gap-2 overflow-x-auto border-b border-pink-100"
              >
                {MOTHERS_LAP_KINDERGARTEN_PILLARS.map((pillar) => {
                  const isSelected = activeKgTabId === pillar.id;
                  return (
                    <button
                      key={pillar.id}
                      id={`kg-tab-${pillar.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveKgTabId(pillar.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, tabIds, pillar.id, setActiveKgTabId)}
                      className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-extrabold transition ${
                        isSelected
                          ? 'border-pink-700 bg-pink-50 text-pink-950'
                          : 'border-transparent text-slate-600 hover:text-pink-800'
                      }`}
                    >
                      {lang === 'hi' ? pillar.tabLabelHi : pillar.tabLabelEn}
                    </button>
                  );
                })}
              </div>

              {MOTHERS_LAP_KINDERGARTEN_PILLARS.map((pillar) => {
                const isSelected = activeKgTabId === pillar.id;
                return (
                  <div
                    key={pillar.id}
                    role="tabpanel"
                    aria-labelledby={`kg-tab-${pillar.id}`}
                    hidden={!isSelected}
                  >
                    <div className="mt-4 rounded-3xl border border-pink-100 bg-gradient-to-r from-pink-50/70 to-amber-50/60 p-5">
                      <h3 className="text-base font-extrabold text-pink-950">
                        {lang === 'hi' ? pillar.titleHi : pillar.titleEn}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">
                        {lang === 'hi' ? pillar.descHi : pillar.descEn}
                      </p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        {(lang === 'hi' ? pillar.activitiesHi : pillar.activitiesEn).map((act) => (
                          <div
                            key={act}
                            className="flex items-center gap-2 rounded-2xl border border-pink-100 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-pink-600" />
                            <span>{act}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'ml_activities_gallery') {
          return (
            <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
              {renderSectionAdminBar(sec)}
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-pink-700" />
                <h2 className="text-xl font-extrabold text-pink-950 sm:text-2xl">{headingText}</h2>
              </div>
              {subtitleText && <p className="mt-1 text-xs font-bold text-slate-600">{subtitleText}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                {MOTHERS_LAP_ACTIVITIES.map((act) => {
                  const active = act.id === selectedActivityId;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setSelectedActivityId(act.id)}
                      className={`rounded-2xl border px-3 py-2 text-xs font-extrabold transition ${
                        active
                          ? 'scale-105 border-pink-700 bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-sm'
                          : `${act.colorClass} hover:scale-105`
                      }`}
                    >
                      {lang === 'hi' ? act.titleHi : act.titleEn}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-3xl border border-pink-200 bg-gradient-to-r from-amber-50/70 via-white to-pink-50/70 p-5">
                <h3 className="text-base font-extrabold text-pink-950">
                  {lang === 'hi' ? selectedActivity.titleHi : selectedActivity.titleEn}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {lang === 'hi' ? selectedActivity.descHi : selectedActivity.descEn}
                </p>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        if (sec.id === 'ml_contact') {
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 rounded-3xl border border-pink-200 bg-gradient-to-br from-purple-950 via-pink-950 to-slate-900 p-6 text-white shadow-lg sm:p-7"
            >
              {renderSectionAdminBar(sec)}
              <h2 className="text-xl font-extrabold text-amber-300 sm:text-2xl">{headingText}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                    <MapPin className="h-4 w-4" />
                    <span>{lang === 'hi' ? 'पता (बुरहानपुर)' : 'Campus Address'}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-pink-100">
                    {lang === 'hi' ? MOTHERS_LAP_CONTACT.addressHi : MOTHERS_LAP_CONTACT.addressEn}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                    <Phone className="h-4 w-4" />
                    <span>{lang === 'hi' ? 'संपर्क नंबर' : 'Phone Numbers'}</span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs font-bold text-white">
                    {MOTHERS_LAP_CONTACT.phones.map((ph) => (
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
                    <span>{lang === 'hi' ? 'ईमेल' : 'Email'}</span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-white">
                    <a
                      href={`mailto:${MOTHERS_LAP_CONTACT.email}`}
                      className="break-all hover:text-amber-300"
                    >
                      {MOTHERS_LAP_CONTACT.email}
                    </a>
                  </p>
                </div>
              </div>
              {renderSectionMedia(sec.media)}
            </section>
          );
        }

        // Default clean card for ml_welcome, ml_holistic_development, ml_infrastructure, ml_notices_enquiry
        return (
          <section key={sec.id} id={sec.id} className={sectionWrapperClass}>
            {renderSectionAdminBar(sec)}
            <h2 className="text-xl font-extrabold text-pink-950 sm:text-2xl">{headingText}</h2>
            {subtitleText && <p className="mt-1 text-xs font-bold text-pink-700">{subtitleText}</p>}
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {bodyText}
            </p>
            {renderSectionMedia(sec.media)}
          </section>
        );
      })}

      {/* Master Admin Modals */}
      <MothersLapSectionEditorModal
        section={editingSection}
        onClose={() => setEditingSection(null)}
        onApplyDraft={(updated) => {
          updateDraftSection(updated.id, () => updated);
          setStatusMessage(`"${updated.titleHi}" ड्राफ़्ट में अपडेट किया गया।`);
        }}
      />

      <MothersLapPhotoManagerModal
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
