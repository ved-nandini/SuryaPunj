import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  HeartHandshake,
  History,
  ImagePlus,
  Mail,
  MapPin,
  Newspaper,
  Phone,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import sahyogImg from '../../assets/logos/val_sahyog.png';
import samarpanImg from '../../assets/logos/val_samarpan.png';
import sankalpImg from '../../assets/logos/val_sankalp.png';
import sevaImg from '../../assets/logos/val_seva.png';
import { useEditorMode } from '../../context/EditorModeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  KARMA_SEGMENT,
  OTHER_SEGMENTS,
  PRIMARY_SANSTHA,
} from '../../data/organizations';
import {
  VERIFIED_ACTIVITIES,
  VERIFIED_ELDERS,
  VERIFIED_OFFICES,
  VERIFIED_OFFICER_MESSAGES,
  VERIFIED_PRESS_CLIPPINGS,
  VERIFIED_SANKALP_NODES,
  VERIFIED_TIMELINE,
} from '../../data/sansthaAboutSeed';
import { listSansthaAuditLogs } from '../../lib/sansthaCmsService';
import type {
  ElderProfile,
  OfficerMessage,
  PressClippingItem,
  SankalpNode,
  SansthaAuditLogEntry,
  SansthaMediaItem,
  SansthaOfficeInfo,
  SansthaSectionId,
  SansthaSectionRecord,
  TimelineEventItem,
  WelfareActivityItem,
} from '../../types/sansthaCms';
import { SansthaPhotoManagerModal } from './SansthaPhotoManagerModal';
import { SansthaSectionEditorModal } from './SansthaSectionEditorModal';

interface SansthaAboutViewProps {
  onOpenAllPrakalp: () => void;
  onOpenKarma: () => void;
  onOpenSegment: (segmentId: string) => void;
}

const PILLAR_ICONS: Record<string, string> = {
  seva: sevaImg,
  sankalp: sankalpImg,
  sahyog: sahyogImg,
  samarpan: samarpanImg,
};

const QUICK_NAV_ITEMS: Array<{ id: SansthaSectionId; labelHi: string }> = [
  { id: 'prastavana', labelHi: 'प्रस्तावना' },
  { id: 'pitrupurush', labelHi: 'पितृपुरुष' },
  { id: 'sankalp', labelHi: 'संकल्प' },
  { id: 'vision_mission', labelHi: 'विजन व उद्देश्य' },
  { id: 'guru_ashirvachan', labelHi: 'गुरु आशीर्वचन' },
  { id: 'leadership_messages', labelHi: 'संदेश' },
  { id: 'projects_overview', labelHi: 'प्रमुख प्रकल्प' },
  { id: 'activities', labelHi: 'गतिविधियां' },
  { id: 'media_coverage', labelHi: 'मीडिया कवरेज' },
  { id: 'timeline', labelHi: 'विकास यात्रा' },
  { id: 'contact', labelHi: 'संपर्क' },
];

const CROP_POSITION_CLASS: Record<string, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

export function SansthaAboutView({
  onOpenAllPrakalp,
  onOpenKarma,
  onOpenSegment,
}: SansthaAboutViewProps) {
  const { lang } = useLanguage();
  const {
    canUseEditorMode,
    editorMode,
    setEditorMode,
    previewMode,
    setPreviewMode,
    activeBundle,
    hasDirtyChanges,
    isSaving,
    isPublishing,
    statusMessage,
    errorMessage,
    updateDraftSection,
    saveDraft,
    publishDraft,
    discardDraftChanges,
  } = useEditorMode();

  const [editingSectionId, setEditingSectionId] = useState<SansthaSectionId | null>(null);
  const [photoManagerSectionId, setPhotoManagerSectionId] = useState<SansthaSectionId | null>(null);
  const [activityCategoryFilter, setActivityCategoryFilter] = useState<string>('ALL');
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [auditLogs, setAuditLogs] = useState<SansthaAuditLogEntry[]>([]);

  const publishDialogRef = useRef<HTMLDialogElement | null>(null);
  const publishTitleId = useId();

  const isEditingActive = canUseEditorMode && editorMode && !previewMode;
  const sections = activeBundle.sections;
  const meta = activeBundle.meta;

  useEffect(() => {
    const dialog = publishDialogRef.current;
    if (!dialog) return;
    if (showPublishDialog) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [showPublishDialog]);

  useEffect(() => {
    if (showAuditLog && canUseEditorMode) {
      void listSansthaAuditLogs(20).then(setAuditLogs);
    }
  }, [showAuditLog, canUseEditorMode]);

  const featuredSegments = useMemo(() => {
    const wanted = new Set(['sea', 'mothers-lap', 'vasudev-gaushala', 'ved-nandini']);
    return OTHER_SEGMENTS.filter((seg) => wanted.has(seg.id));
  }, []);

  const heroSection = sections.hero;
  const prastavanaSection = sections.prastavana;
  const pitrupurushSection = sections.pitrupurush;
  const sankalpSection = sections.sankalp;
  const visionSection = sections.vision_mission;
  const guruSection = sections.guru_ashirvachan;
  const leadershipSection = sections.leadership_messages;
  const projectsSection = sections.projects_overview;
  const activitiesSection = sections.activities;
  const mediaSection = sections.media_coverage;
  const timelineSection = sections.timeline;
  const contactSection = sections.contact;

  const elders =
    (pitrupurushSection.structuredData?.elders as ElderProfile[] | undefined) ?? VERIFIED_ELDERS;
  const sankalpNodes =
    (sankalpSection.structuredData?.nodes as SankalpNode[] | undefined) ?? VERIFIED_SANKALP_NODES;
  const focusAreas =
    (visionSection.structuredData?.verifiedFocusAreas as string[] | undefined) ?? [];
  const officers =
    (leadershipSection.structuredData?.officers as OfficerMessage[] | undefined) ??
    VERIFIED_OFFICER_MESSAGES;
  const activities =
    (activitiesSection.structuredData?.activities as WelfareActivityItem[] | undefined) ??
    VERIFIED_ACTIVITIES;
  const pressClippings =
    (mediaSection.structuredData?.clippings as PressClippingItem[] | undefined) ??
    VERIFIED_PRESS_CLIPPINGS;
  const timelineEvents =
    (timelineSection.structuredData?.events as TimelineEventItem[] | undefined) ??
    VERIFIED_TIMELINE;
  const offices =
    (contactSection.structuredData?.offices as SansthaOfficeInfo[] | undefined) ??
    VERIFIED_OFFICES;
  const contactEmail =
    (contactSection.structuredData?.email as string | undefined) ?? 'jayatusuryapunj171@gmail.com';
  const contactPhones =
    (contactSection.structuredData?.phones as string[] | undefined) ?? [
      '+91 94250 85379',
      '+91 93001 42171',
      '+91 98273 91061',
    ];

  const activityCategories = useMemo(() => {
    const unique = Array.from(new Set(activities.map((a) => a.categoryHi)));
    return ['ALL', ...unique];
  }, [activities]);

  const filteredActivities = useMemo(() => {
    if (activityCategoryFilter === 'ALL') return activities;
    return activities.filter((a) => a.categoryHi === activityCategoryFilter);
  }, [activities, activityCategoryFilter]);

  const renderSectionEditControls = (section: SansthaSectionRecord) => {
    if (!isEditingActive) return null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setEditingSectionId(section.id)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
        >
          <Edit3 className="h-3.5 w-3.5" />
          <span>संपादित करें</span>
        </button>
        <button
          type="button"
          onClick={() => setPhotoManagerSectionId(section.id)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-900 hover:bg-sky-100"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>फोटो ({section.media.length})</span>
        </button>
      </div>
    );
  };

  const renderSectionGallery = (section: SansthaSectionRecord) => {
    const sorted = [...section.media].sort((a, b) => a.order - b.order);
    if (sorted.length === 0) {
      if (!isEditingActive) return null;
      return (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 px-4 py-3 text-xs text-amber-900">
          <span>
            इस अनुभाग में अभी कोई वास्तविक फोटो अपलोड नहीं है (पुस्तिका स्कैन स्वतः प्रकाशित नहीं किए जाते)।
          </span>
          <button
            type="button"
            onClick={() => setPhotoManagerSectionId(section.id)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-700"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>फोटो जोड़ें</span>
          </button>
        </div>
      );
    }

    return (
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((item: SansthaMediaItem) => (
          <figure
            key={item.id}
            className="overflow-hidden rounded-2xl border border-amber-200/80 bg-amber-50/30"
          >
            <img
              src={item.url}
              alt={item.altHi}
              loading="lazy"
              className={`h-48 w-full object-cover ${
                CROP_POSITION_CLASS[item.cropFocus || 'center'] || 'object-center'
              }`}
            />
            {item.captionHi && (
              <figcaption className="px-3 py-2 text-xs font-semibold text-slate-700">
                {item.captionHi}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    );
  };

  const canRenderSection = (sec: SansthaSectionRecord) => sec.visible || isEditingActive;

  return (
    <div className="space-y-6">
      {/* Sticky Master Admin Editor Bar */}
      {canUseEditorMode && editorMode && (
        <aside
          data-testid="sanstha-sticky-editor-bar"
          className="sticky top-16 z-30 rounded-2xl border-2 border-amber-500 bg-white/95 p-3.5 shadow-lg backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-900 px-3 py-1 text-xs font-extrabold text-amber-100">
                <Edit3 className="h-3.5 w-3.5" />
                <span>{previewMode ? 'पूर्वावलोकन मोड (Preview)' : 'एडिटर मोड सक्रिय'}</span>
              </span>
              <span className="text-xs font-bold text-slate-700">
                संस्करण v{meta.version}
                {hasDirtyChanges ? ' • अप्रकाशित बदलाव' : ' • सिंक'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft()}
                disabled={isSaving || isPublishing}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isSaving ? 'सहेज रहा है...' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewMode(!previewMode)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  previewMode
                    ? 'bg-sky-700 text-white hover:bg-sky-800'
                    : 'border border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{previewMode ? 'संपादन पर लौटें' : 'Preview'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPublishDialog(true)}
                disabled={isPublishing}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Publish Changes</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAuditLog((prev) => !prev)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <History className="h-3.5 w-3.5" />
                <span>Audit Log</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  discardDraftChanges();
                  setEditorMode(false);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Cancel / बंद करें</span>
              </button>
            </div>
          </div>

          {statusMessage && (
            <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p
              role="alert"
              className="mt-2 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800"
            >
              {errorMessage}
            </p>
          )}

          {showAuditLog && (
            <div className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-extrabold text-slate-800">संशोधन इतिहास (Audit Log)</p>
              {auditLogs.length === 0 ? (
                <p className="mt-1 text-[11px] text-slate-500">
                  अभी कोई सर्वर ऑडिट लॉग उपलब्ध नहीं है।
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-[11px] text-slate-700">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="flex flex-wrap justify-between gap-2">
                      <span className="font-semibold">{log.summary}</span>
                      <span className="text-slate-500">
                        {log.actorEmail} • {new Date(log.timestamp).toLocaleString('hi-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      )}

      {/* Quick Section Jump Navigation */}
      <nav
        aria-label="संस्था परिचय अनुभाग नेविगेशन"
        className="flex gap-2 overflow-x-auto rounded-2xl border border-amber-200/80 bg-white/90 px-3 py-2.5 shadow-xs"
      >
        {QUICK_NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={`#sanstha-${item.id}`}
            className="shrink-0 rounded-full border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
          >
            {item.labelHi}
          </a>
        ))}
      </nav>

      {/* SECTION A: Hero & Institutional Cover Identity */}
      {canRenderSection(heroSection) && (
        <section
          id="sanstha-hero"
          className="relative overflow-hidden rounded-3xl border border-amber-200/90 bg-white p-6 text-center shadow-lg sm:p-10"
        >
          <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-amber-300/20 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-red-900">
            <span>{meta.invocationHi}</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] text-amber-950">
                पं.क्र.: {meta.regNumber}
              </span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] text-amber-950">
                स्थापना: {meta.estDateHi}
              </span>
            </div>
          </div>

          <div className="relative mt-4 flex flex-col items-center">
            <img
              src={PRIMARY_SANSTHA.logo}
              alt={meta.orgNameHi}
              className="h-28 w-28 object-contain drop-shadow-md sm:h-36 sm:w-36"
            />
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1 text-[11px] font-extrabold text-amber-900">
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              <span>ध्येय वाक्य: &ldquo;{meta.mottoHi}&rdquo;</span>
            </span>

            <h1 className="font-display-hi mt-3 text-2xl font-bold tracking-tight text-red-950 sm:text-4xl">
              {lang === 'hi' ? heroSection.titleHi : heroSection.titleEn}
            </h1>
            <p className="prose-hi mt-2.5 max-w-[65ch] text-sm text-slate-700 sm:text-base">
              {lang === 'hi' ? heroSection.bodyHi : heroSection.bodyEn || heroSection.bodyHi}
            </p>

            {/* 4 Institutional Pillars (labels are already rendered inside each graphic) */}
            <div className="mt-6 grid w-full max-w-xl grid-cols-4 gap-3 border-t border-amber-100 pt-5">
              {meta.pillars.map((pillar) => (
                <div
                  key={pillar.id}
                  className="flex flex-col items-center justify-center"
                  title={pillar.labelHi}
                >
                  <img
                    src={PILLAR_ICONS[pillar.id] || sevaImg}
                    alt={pillar.labelHi}
                    className="h-14 w-14 object-contain sm:h-16 sm:w-16"
                  />
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#sanstha-projects_overview"
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-red-800 px-6 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:opacity-95"
              >
                <span>प्रमुख प्रकल्प व सेवाएँ</span>
                <ChevronRight className="h-4 w-4" />
              </a>
              {renderSectionEditControls(heroSection)}
            </div>
          </div>

          {renderSectionGallery(heroSection)}
        </section>
      )}

      {/* SECTION B: प्रस्तावना एवं संस्था परिचय */}
      {canRenderSection(prastavanaSection) && (
        <section
          id="sanstha-prastavana"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <BookOpen className="h-4 w-4" />
                <span>{isEditingActive ? prastavanaSection.sourcePageRef : 'संस्थागत परिचय'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {prastavanaSection.titleHi}
              </h2>
              {prastavanaSection.subtitleHi && (
                <p className="mt-0.5 text-xs font-bold text-amber-800">
                  {prastavanaSection.subtitleHi}
                </p>
              )}
            </div>
            {renderSectionEditControls(prastavanaSection)}
          </div>

          <div className="mt-4 max-w-[68ch] space-y-3 text-pretty text-sm leading-[1.8] text-slate-800 sm:text-base">
            {prastavanaSection.bodyHi.split('\n\n').map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {renderSectionGallery(prastavanaSection)}
        </section>
      )}

      {/* SECTION C: संस्था के पितृपुरुष, आदर्श एवं प्रेरणास्त्रोत */}
      {canRenderSection(pitrupurushSection) && (
        <section
          id="sanstha-pitrupurush"
          className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/70 p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Users className="h-4 w-4" />
                <span>{isEditingActive ? pitrupurushSection.sourcePageRef : 'आदर्श एवं प्रेरणा'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {pitrupurushSection.titleHi}
              </h2>
              {pitrupurushSection.subtitleHi && (
                <p className="mt-0.5 text-xs font-semibold text-slate-600">
                  {pitrupurushSection.subtitleHi}
                </p>
              )}
            </div>
            {renderSectionEditControls(pitrupurushSection)}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {elders.map((elder, idx) => {
              const matchedMedia = pitrupurushSection.media[idx];
              return (
                <article
                  key={elder.id}
                  className="flex flex-col items-center rounded-2xl border border-amber-200 bg-white p-5 text-center shadow-xs"
                >
                  <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-amber-200 bg-amber-50/60 shadow-inner">
                    {matchedMedia?.url ? (
                      <img
                        src={matchedMedia.url}
                        alt={matchedMedia.altHi || elder.nameHi}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-2 text-[11px] font-bold text-amber-800">
                        {elder.roleTitleHi}
                      </span>
                    )}
                  </div>
                  <span className="mt-3 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-900">
                    {elder.roleTitleHi}
                  </span>
                  <h3 className="font-display-hi mt-2 text-base font-bold text-red-950">
                    {elder.nameHi}
                  </h3>
                  {isEditingActive && (
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      {elder.sourcePageRef}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION D: संस्था के संकल्प (6-Node Hierarchy Diagram from Page 4) */}
      {canRenderSection(sankalpSection) && (
        <section
          id="sanstha-sankalp"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <ShieldCheck className="h-4 w-4" />
                <span>{isEditingActive ? sankalpSection.sourcePageRef : 'मूल संकल्प'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {sankalpSection.titleHi}
              </h2>
              <p className="mt-1 max-w-[65ch] text-pretty text-sm text-slate-700">
                {sankalpSection.bodyHi}
              </p>
            </div>
            {renderSectionEditControls(sankalpSection)}
          </div>

          <div className="mt-6 flex flex-col items-center gap-2.5">
            {sankalpNodes
              .filter((n) => n.level === 'apex')
              .map((node) => (
                <div
                  key={node.id}
                  className="w-full max-w-xs rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-red-900 to-amber-800 px-5 py-3 text-center text-sm font-black text-white shadow-md"
                >
                  {node.labelHi}
                </div>
              ))}

            <div className="text-xs font-extrabold text-amber-700">▲ समर्पण एवं संरक्षण ▲</div>

            <div className="grid w-full max-w-lg grid-cols-2 gap-3">
              {sankalpNodes
                .filter((n) => n.level === 'branch')
                .map((node) => (
                  <div
                    key={node.id}
                    className="rounded-2xl border border-sky-300 bg-sky-900 px-4 py-3 text-center text-xs font-extrabold text-white shadow-xs sm:text-sm"
                  >
                    {node.labelHi}
                  </div>
                ))}
            </div>

            <div className="text-xs font-extrabold text-amber-700">▲</div>

            {sankalpNodes
              .filter((n) => n.level === 'humanity' || n.level === 'culture' || n.level === 'foundation')
              .reverse()
              .map((node, index) => (
                <div key={node.id} className="flex w-full max-w-xs flex-col items-center gap-2">
                  <div className="w-full rounded-2xl border border-sky-200 bg-sky-800 px-5 py-2.5 text-center text-xs font-extrabold text-white shadow-xs sm:text-sm">
                    {node.labelHi}
                  </div>
                  {index < 2 && <span className="text-xs font-extrabold text-amber-700">▲</span>}
                </div>
              ))}
          </div>

          {renderSectionGallery(sankalpSection)}
        </section>
      )}

      {/* SECTION E: विजन, मिशन एवं 26 विशेष उद्देश्य */}
      {canRenderSection(visionSection) && (
        <section
          id="sanstha-vision_mission"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Award className="h-4 w-4" />
                <span>{isEditingActive ? visionSection.sourcePageRef : 'दृष्टि एवं उद्देश्य'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {visionSection.titleHi}
              </h2>
            </div>
            {renderSectionEditControls(visionSection)}
          </div>

          <div className="mt-4 max-w-[68ch] space-y-3 text-pretty text-sm leading-relaxed text-slate-800">
            {visionSection.bodyHi.split('\n\n').map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {focusAreas.length > 0 && (
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {focusAreas.map((area) => (
                <div
                  key={area}
                  className="flex items-start gap-2 rounded-2xl border border-amber-100 bg-amber-50/50 px-3.5 py-2.5 text-xs font-bold text-slate-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{area}</span>
                </div>
              ))}
            </div>
          )}

          {isEditingActive && visionSection.needsConfirmation && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="text-pretty">
                {visionSection.confirmationNote ||
                  '[पुष्टि आवश्यक]: 26 विशेष उद्देश्यों की पूर्ण सूची पुस्तिका से सत्यापित कर जोड़ी जाएगी।'}
              </p>
            </div>
          )}

          {renderSectionGallery(visionSection)}
        </section>
      )}

      {/* SECTION F: गुरु आशीर्वचन */}
      {canRenderSection(guruSection) && (
        <section
          id="sanstha-guru_ashirvachan"
          className="rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5 shadow-md sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-red-900">
                <Sparkles className="h-4 w-4 text-amber-700" />
                <span>
                  {String(guruSection.structuredData?.invocationHi || '॥ श्रीराम प्रसन्न ॥')}
                  {isEditingActive ? ` • ${guruSection.sourcePageRef}` : ''}
                </span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {guruSection.titleHi}
              </h2>
              <p className="mt-0.5 text-xs font-extrabold text-amber-900">
                {guruSection.subtitleHi}
              </p>
            </div>
            {renderSectionEditControls(guruSection)}
          </div>

          <blockquote className="font-display-hi mt-4 rounded-2xl border border-amber-200 bg-white/90 px-4 py-3 text-sm font-bold text-red-900 sm:text-base">
            {String(
              guruSection.structuredData?.sanskritVerseHi ||
                'उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः। न हि सुप्तस्य सिंहस्य प्रविशन्ति मुखे मृगाः।।'
            )}
          </blockquote>

          <div className="mt-4 max-w-[68ch] space-y-3 text-pretty text-sm leading-[1.8] text-slate-800">
            {guruSection.bodyHi.split('\n\n').map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <p className="mt-4 text-xs font-extrabold text-red-900">
            — {String(guruSection.structuredData?.closingBlessingHi || 'शुभं भवतु — अजित दादा तुकदेव')}
          </p>

          {renderSectionGallery(guruSection)}
        </section>
      )}

      {/* SECTION G: पदाधिकारियों के संदेश */}
      {canRenderSection(leadershipSection) && (
        <section
          id="sanstha-leadership_messages"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Users className="h-4 w-4" />
                <span>{isEditingActive ? leadershipSection.sourcePageRef : 'नेतृत्व एवं मार्गदर्शन'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {leadershipSection.titleHi}
              </h2>
              {leadershipSection.subtitleHi && (
                <p className="mt-0.5 text-xs font-semibold text-slate-600">
                  {leadershipSection.subtitleHi}
                </p>
              )}
            </div>
            {renderSectionEditControls(leadershipSection)}
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {officers.map((officer, idx) => {
              const matchedPhoto = leadershipSection.media[idx];
              return (
                <article
                  key={officer.id}
                  className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-amber-50/30 p-4"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-100 to-orange-100 text-lg font-extrabold text-red-900">
                        {matchedPhoto?.url ? (
                          <img
                            src={matchedPhoto.url}
                            alt={officer.nameHi}
                            className="h-full w-full object-cover"
                          />
                        ) : isEditingActive ? (
                          <span className="text-[10px] font-bold text-amber-900">फोटो स्लॉट</span>
                        ) : (
                          <span aria-hidden="true" className="font-display-hi">
                            {officer.nameHi.replace(/^(श्री|श्रीमती|सुश्री)\s*/, '').trim().slice(0, 1)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-red-950 sm:text-base">
                          {officer.nameHi}
                        </h3>
                        <p className="text-[11px] font-bold text-amber-900">
                          {officer.designationHi}
                        </p>
                      </div>
                    </div>

                    <blockquote className="font-display-hi mt-3 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-red-900">
                      {officer.sanskritVerseHi}
                    </blockquote>

                    <p className="prose-hi mt-3 text-xs text-slate-700 sm:text-sm">
                      {officer.messageHi}
                    </p>
                  </div>

                  {isEditingActive && (
                    <p className="mt-3 text-[11px] font-semibold text-slate-500">
                      {officer.sourcePageRef}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION H: संस्था के प्रमुख प्रकल्प परिचय */}
      {canRenderSection(projectsSection) && (
        <section
          id="sanstha-projects_overview"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <HeartHandshake className="h-4 w-4" />
                <span>{isEditingActive ? projectsSection.sourcePageRef : 'प्रमुख प्रकल्प'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {projectsSection.titleHi}
              </h2>
              <p className="mt-1 max-w-[65ch] text-pretty text-sm text-slate-700">
                {projectsSection.bodyHi}
              </p>
            </div>
            {renderSectionEditControls(projectsSection)}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {/* Highlighted Karma Project */}
            <button
              type="button"
              onClick={onOpenKarma}
              className="flex items-center gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-600 to-red-800 p-4 text-left text-white shadow-md transition hover:opacity-95"
            >
              <img
                src={KARMA_SEGMENT.logo || ''}
                alt={KARMA_SEGMENT.nameHi}
                className="h-14 w-14 shrink-0 rounded-xl bg-white p-1 object-contain"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  सक्रिय प्रकल्प • Phase 1
                </span>
                <h3 className="text-sm font-black">{KARMA_SEGMENT.nameHi}</h3>
                <p className="line-clamp-1 text-xs text-amber-100">{KARMA_SEGMENT.taglineHi}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            {featuredSegments.map((seg) => (
              <div
                key={seg.id}
                onClick={seg.clickable ? () => onOpenSegment(seg.id) : undefined}
                role={seg.clickable ? 'button' : undefined}
                tabIndex={seg.clickable ? 0 : undefined}
                className={`flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4 ${
                  seg.clickable ? 'cursor-pointer transition hover:border-amber-400 hover:bg-amber-50' : ''
                }`}
              >
                {seg.logo && (
                  <img
                    src={seg.logo}
                    alt={seg.nameHi}
                    className="h-14 w-14 shrink-0 rounded-xl border border-amber-100 bg-white p-1 object-contain"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-slate-900">{seg.nameHi}</h3>
                  <p className="text-xs font-semibold text-amber-800">{seg.locationHi}</p>
                  <p className="text-[11px] text-slate-600">{seg.categoryHi}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={onOpenAllPrakalp}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
            >
              <span>सभी 11+ प्रकल्प व इकाइयाँ देखें</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* SECTION I: जन-कल्याणकारी एवं सामाजिक गतिविधियां (12 Activities) */}
      {canRenderSection(activitiesSection) && (
        <section
          id="sanstha-activities"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <HeartHandshake className="h-4 w-4" />
                <span>{isEditingActive ? activitiesSection.sourcePageRef : 'सामाजिक सेवा'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {activitiesSection.titleHi}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-slate-600">
                {activitiesSection.subtitleHi}
              </p>
            </div>
            {renderSectionEditControls(activitiesSection)}
          </div>

          {/* Filter pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {activityCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActivityCategoryFilter(cat)}
                className={`min-h-9 rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                  activityCategoryFilter === cat
                    ? 'bg-red-900 text-white shadow-xs'
                    : 'border border-amber-200 bg-amber-50/70 text-amber-950 hover:bg-amber-100'
                }`}
              >
                {cat === 'ALL' ? `सभी (${activities.length})` : cat}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredActivities.map((act) => (
              <article
                key={act.id}
                className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-amber-50/20 p-4"
              >
                <div>
                  <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                    {act.categoryHi}
                  </span>
                  <h3 className="mt-2 text-balance text-sm font-black text-red-950">
                    {act.titleHi}
                  </h3>
                  <p className="mt-1.5 text-pretty text-xs leading-relaxed text-slate-700">
                    {act.descriptionHi}
                  </p>
                  <ul className="mt-2.5 space-y-1 text-[11px] font-semibold text-slate-700">
                    {act.highlightsHi.map((hl) => (
                      <li key={hl} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {isEditingActive && (
                  <p className="mt-3 text-[10px] font-semibold text-slate-500">
                    {act.sourcePageRef}
                  </p>
                )}
              </article>
            ))}
          </div>

          {renderSectionGallery(activitiesSection)}
        </section>
      )}

      {/* SECTION I.2: समाचार-पत्र कवरेज एवं मीडिया झलकियाँ */}
      {canRenderSection(mediaSection) && (
        <section
          id="sanstha-media_coverage"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Newspaper className="h-4 w-4" />
                <span>{isEditingActive ? mediaSection.sourcePageRef : 'मीडिया कवरेज'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {mediaSection.titleHi}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-slate-600">
                {mediaSection.subtitleHi}
              </p>
            </div>
            {renderSectionEditControls(mediaSection)}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pressClippings.map((clip) => (
              <article
                key={clip.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-900">
                  <span>{clip.outletHi}</span>
                  <span>{clip.dateText}</span>
                </div>
                <h3 className="mt-1.5 text-balance text-sm font-black text-slate-900">
                  {clip.headlineHi}
                </h3>
                <p className="mt-1.5 text-pretty text-xs leading-relaxed text-slate-700">
                  {clip.summaryHi}
                </p>
                {isEditingActive && (
                  <p className="mt-2 text-[10px] font-semibold text-slate-500">
                    {clip.sourcePageRef}
                  </p>
                )}
              </article>
            ))}
          </div>

          {renderSectionGallery(mediaSection)}
        </section>
      )}

      {/* SECTION J: संस्थागत विकास यात्रा टाइमलाइन */}
      {canRenderSection(timelineSection) && (
        <section
          id="sanstha-timeline"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Calendar className="h-4 w-4" />
                <span>{isEditingActive ? timelineSection.sourcePageRef : 'विकास यात्रा'}</span>
              </span>
              <h2 className="font-display-hi mt-1 text-xl font-bold text-red-950 sm:text-2xl">
                {timelineSection.titleHi}
              </h2>
            </div>
            {renderSectionEditControls(timelineSection)}
          </div>

          <ol className="mt-5 space-y-3 border-l-2 border-amber-300 pl-4">
            {timelineEvents.map((ev) => (
              <li key={ev.id} className="relative rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-red-900">
                  <Clock className="h-3 w-3 text-amber-700" />
                  <span>{ev.dateLabelHi}</span>
                </span>
                <h3 className="mt-1 text-sm font-black text-slate-900">{ev.titleHi}</h3>
                <p className="mt-1 text-pretty text-xs leading-relaxed text-slate-700">
                  {ev.descriptionHi}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* SECTION K: संपर्क एवं कार्यालय विवरण */}
      {canRenderSection(contactSection) && (
        <section
          id="sanstha-contact"
          className="rounded-3xl border border-amber-200 bg-gradient-to-br from-sky-950 via-slate-900 to-red-950 p-6 text-white shadow-lg sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {isEditingActive && (
                <span className="text-xs font-bold text-amber-300">
                  {contactSection.sourcePageRef}
                </span>
              )}
              <h2 className="font-display-hi mt-1 text-xl font-bold text-amber-200 sm:text-2xl">
                {contactSection.titleHi}
              </h2>
            </div>
            {renderSectionEditControls(contactSection)}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {offices.map((office) => (
              <div
                key={office.id}
                className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs"
              >
                <p className="text-xs font-extrabold text-amber-300">{office.labelHi}</p>
                <p className="mt-1.5 flex items-start gap-2 text-xs leading-relaxed text-slate-100 sm:text-sm">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>{office.addressHi}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${contactEmail}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-300/40 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              <Mail className="h-4 w-4 text-amber-300" />
              <span>{contactEmail}</span>
            </a>

            {contactPhones.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-300/40 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <Phone className="h-4 w-4 text-amber-300" />
                <span>{phone}</span>
              </a>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <span className="rounded-xl bg-amber-300 px-4 py-2 text-sm font-black text-red-950">
              {contactSection.subtitleHi || '--: धन्यवाद :-- जयतु प्रणाम'}
            </span>

            <button
              type="button"
              onClick={onOpenAllPrakalp}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-md hover:opacity-95"
            >
              <span>सभी प्रकल्प देखें</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* Section Text Editor Modal */}
      <SansthaSectionEditorModal
        section={editingSectionId ? sections[editingSectionId] : null}
        onClose={() => setEditingSectionId(null)}
        onApplyDraft={(updated) => {
          updateDraftSection(updated.id, () => updated);
        }}
      />

      {/* Section Photo Manager Modal */}
      <SansthaPhotoManagerModal
        section={photoManagerSectionId ? sections[photoManagerSectionId] : null}
        onClose={() => setPhotoManagerSectionId(null)}
        onUpdateMedia={(media) => {
          if (!photoManagerSectionId) return;
          updateDraftSection(photoManagerSectionId, (prev) => ({ ...prev, media }));
        }}
      />

      {/* Publish Confirmation Dialog */}
      <dialog
        ref={publishDialogRef}
        aria-labelledby={publishTitleId}
        onClose={() => {
          if (publishDialogRef.current) publishDialogRef.current.returnValue = '';
          setShowPublishDialog(false);
        }}
        className="m-auto w-[min(92vw,28rem)] rounded-3xl border border-amber-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
      >
        <h1 id={publishTitleId} className="text-base font-black text-red-950">
          क्या आप सभी बदलाव लाइव प्रकाशित (Publish) करना चाहते हैं?
        </h1>
        <p className="mt-2 text-pretty text-xs leading-relaxed text-slate-600">
          प्रकाशित करने पर मुख्य संस्था परिचय पृष्ठ पर किए गए सभी ड्राफ्ट बदलाव सभी विज़िटर्स के लिए तुरंत लाइव हो जाएंगे और ऑडिट लॉग में दर्ज होंगे।
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setShowPublishDialog(false)}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            रद्द करें
          </button>
          <button
            type="button"
            disabled={isPublishing}
            onClick={async () => {
              const ok = await publishDraft();
              if (ok) setShowPublishDialog(false);
            }}
            className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {isPublishing ? 'प्रकाशित हो रहा है...' : 'हाँ, लाइव करें (Publish)'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
