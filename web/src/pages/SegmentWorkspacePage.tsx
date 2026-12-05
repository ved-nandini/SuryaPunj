import {
  Award,
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  Lock,
  MapPin,
  Megaphone,
  Palette,
  Phone,
  School,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { KARMA_SEGMENT, OTHER_SEGMENTS } from '../data/organizations';
import { createKarmaFeedPost, listKarmaFeed, submitKarmaForm } from '../lib/storeService';
import type { KarmaFeedPost } from '../types/models';

interface SegmentModuleCard {
  badgeHi: string;
  badgeEn: string;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  accentClass: string;
}

const SEA_MODULES: SegmentModuleCard[] = [
  {
    badgeHi: 'अकादमिक उत्कृष्टता',
    badgeEn: 'Academic Excellence',
    titleHi: 'प्राइमरी एवं मिडिल अकादमिक विंग (कक्षा 1 से 8)',
    titleEn: 'Primary & Middle Academic Wing (Classes I - VIII)',
    descHi: 'एनसीईआरटी/सीबीएसई पैटर्न पर आधारित मजबूत शैक्षणिक नींव, गणित व भाषा कौशल।',
    descEn: 'Strong NCERT/CBSE-aligned academic foundation in Mathematics, Science, and Languages.',
    accentClass: 'border-sky-200 bg-sky-50/70 text-[#0b2c5d]',
  },
  {
    badgeHi: 'STEM & Smart Lab',
    badgeEn: 'STEM & Smart Lab',
    titleHi: 'हाईस्कूल, विज्ञान एवं कंप्यूटर प्रयोगशाला',
    titleEn: 'High School, STEM & Computer Laboratories',
    descHi: 'स्मार्ट क्लासरूम, प्रैक्टिकल साइंस लैब, डिजिटल कोडिंग एवं प्रतियोगी परीक्षा मार्गदर्शन।',
    descEn: 'Smart classrooms, practical science labs, digital literacy, and scholarship exam prep.',
    accentClass: 'border-indigo-200 bg-indigo-50/70 text-indigo-950',
  },
  {
    badgeHi: 'संपूर्ण व्यक्तित्व विकास',
    badgeEn: 'Holistic Development',
    titleHi: 'अनुशासन, संस्कार एवं खेलकूद विकास',
    titleEn: 'Discipline, Values & Sports Leadership',
    descHi: 'नैतिक शिक्षा, योग, शारीरिक प्रशिक्षण एवं वार्षिक मेधावी छात्र सम्मान।',
    descEn: 'Value education, yoga, physical training, and annual meritorious student awards.',
    accentClass: 'border-amber-200 bg-amber-50/70 text-amber-950',
  },
];

const MOTHERS_LAP_MODULES: SegmentModuleCard[] = [
  {
    badgeHi: '2.5 - 4 वर्ष • प्लेग्रुप',
    badgeEn: 'Ages 2.5 - 4 • Playgroup',
    titleHi: 'प्लेग्रुप एवं नर्सरी जॉय ज़ोन',
    titleEn: 'Playgroup & Nursery Joy Zone',
    descHi: 'खेल-खेल में सीखने की रंगीन गतिविधियां, खिलौना लाइब्रेरी एवं सेंसरी लर्निंग।',
    descEn: 'Play-way sensory activities, colourful toy library, and joyful early childhood learning.',
    accentClass: 'border-pink-200 bg-pink-50/70 text-pink-950',
  },
  {
    badgeHi: 'LKG / UKG • स्मार्ट एक्टिविटी',
    badgeEn: 'LKG / UKG • Smart Activity',
    titleHi: 'फोनिक्स, कहानी एवं राइम्स स्टूडियो',
    titleEn: 'Phonics, Storytelling & Rhymes Studio',
    descHi: 'LKG व UKG के बच्चों के लिए इंटरएक्टिव ऑडियो-विजुअल भाषा विकास एवं आत्मविश्वास।',
    descEn: 'Interactive bilingual phonics, puppet storytelling, and stage confidence for LKG & UKG.',
    accentClass: 'border-purple-200 bg-purple-50/70 text-purple-950',
  },
  {
    badgeHi: 'क्रिएटिव स्टूडियो',
    badgeEn: 'Creative Studio',
    titleHi: 'आर्ट, क्राफ्ट एवं मोटर स्किल्स लैब',
    titleEn: 'Art, Craft & Motor Skills Lab',
    descHi: 'संगीत, चित्रकला, इनडोर गेम्स और सुरक्षित बाल-अनुकूल कैंपस।',
    descEn: 'Music, creative finger-painting, indoor play park, and safe child-friendly campus.',
    accentClass: 'border-cyan-200 bg-cyan-50/70 text-cyan-950',
  },
];

const SCHOOL_STAFF_ROLE_PRESETS = [
  'प्राचार्य / Principal',
  'वरिष्ठ शिक्षक / Senior Teacher',
  'प्लेग्रुप शिक्षिका / Playgroup Teacher',
  'प्रकल्प समन्वयक / Coordinator',
  'लेखापाल / Accountant',
  'कार्यालय व प्रवेश प्रभारी / Office & Admissions',
  'पर्यवेक्षक / Supervisor',
];

export function SegmentWorkspacePage() {
  const { segmentId } = useParams<{ segmentId: string }>();
  const { user, openLoginModal, isMasterAdmin } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const [posts, setPosts] = useState<KarmaFeedPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Master Admin school workspace states (Class Diary, Circular, Admission Enquiry)
  const [classDiaryNote, setClassDiaryNote] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [workspaceNotice, setWorkspaceNotice] = useState<string | null>(null);
  const [publishingWorkspace, setPublishingWorkspace] = useState(false);

  const [enqName, setEnqName] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqCity, setEnqCity] = useState('शाहपुर / बुरहानपुर');
  const [enqMsg, setEnqMsg] = useState('');
  const [submittingEnq, setSubmittingEnq] = useState(false);
  const [enqRefCode, setEnqRefCode] = useState<string | null>(null);

  const segment = [KARMA_SEGMENT, ...OTHER_SEGMENTS].find((s) => s.id === segmentId);
  const isSea = segmentId === 'sea';
  const isMothersLap = segmentId === 'mothers-lap';

  const loadFeed = useCallback(async () => {
    if (!user || !isMasterAdmin) {
      setLoading(false);
      return;
    }
    try {
      const feedData = await listKarmaFeed();
      setPosts(feedData);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [user, isMasterAdmin]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  if (!segment) {
    return (
      <div className="min-h-dvh bg-sanstha-pattern">
        <TopBar showBack backTo="/" title={lang === 'hi' ? 'प्रकल्प' : 'Prakalp'} />
        <main className="mx-auto max-w-3xl p-5 text-center">
          <p className="text-sm font-bold text-slate-700">
            {lang === 'hi' ? 'प्रकल्प नहीं मिला।' : 'Segment not found.'}
          </p>
        </main>
      </div>
    );
  }

  // Strict Access Gate: Non-Karm segments are ONLY visible to Master Admin right now
  if (!user || !isMasterAdmin) {
    return (
      <div className="min-h-dvh bg-sanstha-pattern pb-12">
        <TopBar
          showBack
          backTo="/"
          title={lang === 'hi' ? segment.nameHi : segment.nameEn}
        />
        <main className="mx-auto max-w-lg px-4 py-14 text-center">
          <div
            data-testid="segment-master-only-gate"
            className="space-y-4 rounded-3xl border-2 border-amber-300 bg-white p-6 shadow-md"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="text-base font-black text-slate-900 sm:text-lg">
              {lang === 'hi'
                ? 'यह प्रकल्प अभी केवल मास्टर एडमिन के लिए सक्रिय है'
                : 'Master Admin Preview Only'}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              {lang === 'hi'
                ? 'अभी सामान्य यूज़र्स के लिए केवल "कर्म — क्षत्रिय राजपूत एकता सम्मेलन" प्रकल्प सक्रिय है। अन्य प्रकल्प शीघ्र ही चरण 2 में लाइव किए जाएँगे।'
                : 'Currently, regular users can only access the Karm portal. Other initiatives will open in Phase 2.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {!user && (
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="min-h-11 rounded-2xl bg-amber-600 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-amber-700"
                >
                  {lang === 'hi' ? 'Google से लॉगिन करें' : 'Sign in with Google'}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/karma/feed')}
                className="min-h-11 rounded-2xl bg-[#0b2c5d] px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-[#133c7a]"
              >
                {lang === 'hi' ? 'कर्म प्रकल्प में जाएँ' : 'Open Karm Portal'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="min-h-11 rounded-2xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'hi' ? 'होम पर वापस जाएँ' : 'Back to Home'}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const handlePublishClassDiary = async (e: FormEvent) => {
    e.preventDefault();
    if (!classDiaryNote.trim()) return;
    setPublishingWorkspace(true);
    setWorkspaceNotice(null);
    try {
      const title = `${segment.nameHi} — कक्षा डायरी अपडेट`;
      const body = classDiaryNote.trim();
      await createKarmaFeedPost({
        titleHi: title,
        titleEn: title,
        bodyHi: body,
        bodyEn: body,
        tag: 'announcement',
        location: segment.locationHi,
        pinned: false,
        authorName: user.displayName,
      });
      setClassDiaryNote('');
      setWorkspaceNotice(
        lang === 'hi' ? 'कक्षा डायरी अपडेट सुरक्षित कर प्रकाशित किया गया।' : 'Class diary entry published.'
      );
      await loadFeed();
    } finally {
      setPublishingWorkspace(false);
    }
  };

  const handlePublishCircular = async (e: FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    setPublishingWorkspace(true);
    setWorkspaceNotice(null);
    try {
      const cleanTitle = `${segment.nameHi}: ${noticeTitle.trim()}`;
      const cleanBody = noticeBody.trim();
      await createKarmaFeedPost({
        titleHi: cleanTitle,
        titleEn: cleanTitle,
        bodyHi: cleanBody,
        bodyEn: cleanBody,
        tag: 'announcement',
        location: segment.locationHi,
        pinned: false,
        authorName: user.displayName,
      });
      setNoticeTitle('');
      setNoticeBody('');
      setWorkspaceNotice(lang === 'hi' ? 'आधिकारिक सूचना प्रकाशित हो गई!' : 'Circular published!');
      await loadFeed();
    } finally {
      setPublishingWorkspace(false);
    }
  };

  const handleAdmissionEnquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!enqName.trim() || !enqPhone.trim()) return;
    setSubmittingEnq(true);
    setEnqRefCode(null);
    try {
      const res = await submitKarmaForm({
        formType: 'enquiry',
        submittedByUid: user.uid,
        submittedByEmail: user.email,
        submittedByName: user.displayName,
        enquiry: {
          fullName: enqName.trim(),
          phone: enqPhone.trim(),
          city: enqCity.trim() || segment.locationHi,
          interest: segment.nameHi,
          message: enqMsg.trim() || 'प्रवेश पूछताछ (Admission Enquiry)',
        },
      });
      setEnqRefCode(res.refCode);
      setEnqName('');
      setEnqPhone('');
      setEnqMsg('');
    } finally {
      setSubmittingEnq(false);
    }
  };

  const modulesToShow = isSea ? SEA_MODULES : isMothersLap ? MOTHERS_LAP_MODULES : [];
  const heroGradient = isSea
    ? 'border-sky-300 bg-gradient-to-br from-[#0b2c5d] via-[#133c7a] to-slate-900 text-white'
    : isMothersLap
      ? 'border-pink-300 bg-gradient-to-br from-pink-700 via-purple-700 to-cyan-700 text-white'
      : 'border-amber-200 bg-white text-slate-900';

  return (
    <div className="min-h-dvh bg-sanstha-pattern pb-12">
      <TopBar
        showBack
        backTo="/"
        title={lang === 'hi' ? segment.nameHi : segment.nameEn}
      />

      <main className="mx-auto max-w-4xl space-y-5 px-3.5 pt-4 sm:px-5">
        {/* Master Admin Exclusive Preview Notice */}
        <div
          data-testid="master-only-segment-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-950"
        >
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <span>
              {lang === 'hi'
                ? 'मास्टर एडमिन लाइव प्रीव्यू — यह प्रकल्प अभी केवल मास्टर एडमिन को दिख रहा है (सामान्य यूज़र्स के लिए लॉक है)'
                : 'Master Admin Live Preview — Visible ONLY to Master Admin (Locked for regular users)'}
            </span>
          </span>
        </div>

        {/* Segment Hero Header */}
        <section className={`rounded-3xl border-2 p-5 shadow-md ${heroGradient}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {segment.logo && (
                <img
                  src={segment.logo}
                  alt={segment.nameEn}
                  className="h-18 w-18 shrink-0 rounded-2xl border border-white/40 bg-white object-contain p-1.5 shadow"
                />
              )}
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    isSea || isMothersLap
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {isSea ? <School className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                  {lang === 'hi' ? segment.categoryHi : segment.categoryEn}
                </span>
                <h2 className="mt-1.5 text-lg font-black leading-snug sm:text-xl">
                  {lang === 'hi' ? segment.nameHi : segment.nameEn}
                </h2>
                <p className={`text-xs font-medium ${isSea || isMothersLap ? 'text-white/90' : 'text-amber-800'}`}>
                  {lang === 'hi' ? segment.taglineHi : segment.taglineEn}
                </p>
                <p className={`mt-1 flex items-center gap-1 text-[11px] ${isSea || isMothersLap ? 'text-white/80' : 'text-slate-500'}`}>
                  <MapPin className="h-3 w-3" />
                  <span>{lang === 'hi' ? segment.locationHi : segment.locationEn}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {segment.externalUrl && (
                <a
                  href={segment.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'वेबसाइट खोलें' : 'Visit Website'}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate('/karma/feed')}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-amber-600"
              >
                <span>{lang === 'hi' ? 'कर्म फीड देखें' : 'Open Karm Feed'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex items-center gap-1 rounded-xl bg-red-800 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-900"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{lang === 'hi' ? 'एडमिन पैनल' : 'Admin Panel'}</span>
              </button>
            </div>
          </div>

          <div
            className={`mt-4 flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold ${
              isSea || isMothersLap
                ? 'border border-white/25 bg-white/15 text-white'
                : 'border border-sky-200 bg-sky-50 text-sky-900'
            }`}
          >
            <BadgeCheck className="h-4 w-4 shrink-0" />
            <span>
              {lang === 'hi'
                ? `आपकी भूमिका: master_admin (${user.displayName})`
                : `Role: master_admin (${user.displayName})`}
            </span>
          </div>
        </section>

        {/* Academic Wings (SEA) or Learning Zones (Mother's Lap) */}
        {modulesToShow.length > 0 && (
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 px-1 text-sm font-extrabold text-slate-900 sm:text-base">
              {isSea ? (
                <GraduationCap className="h-5 w-5 text-[#0b2c5d]" />
              ) : (
                <Palette className="h-5 w-5 text-pink-700" />
              )}
              <span>
                {isSea
                  ? lang === 'hi'
                    ? 'सूर्य पुंज एजुकेशनल एकेडमी — शैक्षणिक विभाग'
                    : 'Surya Punj Educational Academy — Academic Wings'
                  : lang === 'hi'
                    ? 'मदर्स लैप प्ले स्कूल — लर्निंग ज़ोन'
                    : "Mother's Lap Play School — Learning Zones"}
              </span>
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {modulesToShow.map((mod) => (
                <div key={mod.titleHi} className={`rounded-3xl border p-4 shadow-xs ${mod.accentClass}`}>
                  <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold shadow-2xs">
                    {lang === 'hi' ? mod.badgeHi : mod.badgeEn}
                  </span>
                  <h4 className="mt-2 text-sm font-black leading-snug">
                    {lang === 'hi' ? mod.titleHi : mod.titleEn}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed opacity-90">
                    {lang === 'hi' ? mod.descHi : mod.descEn}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* School / Segment Master Admin Workspace Tools */}
        {(isSea || isMothersLap) && (
          <section className="space-y-4 rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-[#0b2c5d]" />
                <div>
                  <h3 className="text-sm font-black text-slate-900 sm:text-base">
                    {isSea
                      ? 'सूर्य पुंज स्कूल प्रबंधन कार्यक्षेत्र (Master Admin)'
                      : 'मदर्स लैप स्कूल प्रबंधन कार्यक्षेत्र (Master Admin)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    कक्षा डायरी, आधिकारिक स्कूल नोटिस, स्टाफ भूमिकाएँ व प्रवेश पूछताछ प्रबंधन
                  </p>
                </div>
              </div>
            </div>

            {workspaceNotice && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                <span>{workspaceNotice}</span>
              </div>
            )}

            {/* Staff Role Presets Preview */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <Users className="h-4 w-4 text-[#0b2c5d]" />
                <span>निर्धारित स्टाफ भूमिकाएँ (Role Presets — Android व Web सिंक)</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SCHOOL_STAFF_ROLE_PRESETS.map((roleLabel) => (
                  <span
                    key={roleLabel}
                    className="rounded-full border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700"
                  >
                    {roleLabel}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Class Diary Log */}
              <form
                onSubmit={handlePublishClassDiary}
                className="space-y-2.5 rounded-2xl border border-sky-200 bg-sky-50/40 p-4"
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-[#0b2c5d]">
                  <BookOpen className="h-4 w-4" />
                  <span>
                    {isMothersLap
                      ? 'प्लेग्रुप / नर्सरी दैनिक एक्टिविटी डायरी'
                      : 'शैक्षणिक कक्षा रजिस्टर व दैनिक पाठ योजना'}
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  value={classDiaryNote}
                  onChange={(e) => setClassDiaryNote(e.target.value)}
                  placeholder="आज की कक्षा गतिविधि या होमवर्क नोट हिंदी में लिखें..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#0b2c5d]"
                />
                <button
                  type="submit"
                  disabled={publishingWorkspace}
                  className="min-h-10 w-full rounded-xl bg-[#0b2c5d] py-2 text-xs font-extrabold text-white hover:bg-[#133c7a] disabled:opacity-60"
                >
                  कक्षा डायरी अपडेट करें
                </button>
              </form>

              {/* School Circular / Notice Publisher */}
              <form
                onSubmit={handlePublishCircular}
                className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/40 p-4"
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-950">
                  <Megaphone className="h-4 w-4 text-amber-700" />
                  <span>आधिकारिक स्कूल सूचना / नोटिस प्रकाशित करें</span>
                </div>
                <input
                  required
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="सूचना का शीर्षक (हिंदी में)"
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                />
                <textarea
                  rows={2}
                  required
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="सूचना का विवरण (हिंदी में)..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                />
                <button
                  type="submit"
                  disabled={publishingWorkspace}
                  className="min-h-10 w-full rounded-xl bg-amber-600 py-2 text-xs font-extrabold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  सूचना सीधे प्रकाशित करें
                </button>
              </form>
            </div>

            {/* Admission Enquiry Preview Form */}
            <form
              onSubmit={handleAdmissionEnquiry}
              className="space-y-3 rounded-2xl border border-amber-200 bg-[#fdf8eb] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 sm:text-sm">
                  <ClipboardList className="h-4 w-4 text-red-800" />
                  <span>
                    {isMothersLap
                      ? 'मदर्स लैप प्ले स्कूल — प्रवेश पूछताछ फॉर्म'
                      : 'सूर्य पुंज एजुकेशनल एकेडमी — प्रवेश एवं छात्र पूछताछ फॉर्म'}
                  </span>
                </div>
                <Phone className="h-4 w-4 text-amber-700" />
              </div>

              {enqRefCode && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
                  ✓ पूछताछ दर्ज हुई! संदर्भ क्रमांक: {enqRefCode}
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  required
                  value={enqName}
                  onChange={(e) => setEnqName(e.target.value)}
                  placeholder="अभिभावक / विद्यार्थी का नाम *"
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                />
                <input
                  required
                  type="tel"
                  value={enqPhone}
                  onChange={(e) => setEnqPhone(e.target.value)}
                  placeholder="मोबाइल नंबर *"
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                />
                <input
                  value={enqCity}
                  onChange={(e) => setEnqCity(e.target.value)}
                  placeholder="शहर / ग्राम"
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                />
              </div>
              <input
                value={enqMsg}
                onChange={(e) => setEnqMsg(e.target.value)}
                placeholder="कक्षा / पूछताछ संदेश (जैसे Nursery, Class 5th, Admission)..."
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
              />
              <button
                type="submit"
                disabled={submittingEnq}
                className="min-h-10 rounded-xl bg-red-800 px-5 py-2 text-xs font-extrabold text-white hover:bg-red-900 disabled:opacity-60"
              >
                {submittingEnq ? 'भेजा जा रहा है...' : 'प्रवेश पूछताछ दर्ज करें'}
              </button>
            </form>
          </section>
        )}

        {/* Segment Feed Updates */}
        <section className="space-y-3">
          <h3 className="px-1 text-sm font-extrabold text-slate-800">
            {lang === 'hi' ? 'संस्था एवं प्रकल्प फीड अपडेट्स' : 'Sanstha & Prakalp Feed Updates'}
          </h3>
          {loading ? (
            <div className="rounded-2xl border border-amber-100 bg-white p-6 text-center text-xs text-slate-500">
              {lang === 'hi' ? 'फीड लोड हो रही है...' : 'Loading feed...'}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-amber-100 bg-white p-6 text-center text-xs text-slate-500">
              {lang === 'hi' ? 'अभी कोई अपडेट उपलब्ध नहीं है।' : 'No feed updates yet.'}
            </div>
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                className="overflow-hidden rounded-3xl border border-amber-200/80 bg-white p-4 shadow-sm sm:p-5"
              >
                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt={lang === 'hi' ? post.titleHi : post.titleEn}
                    className="mb-3 max-h-72 w-full rounded-2xl object-cover"
                  />
                )}
                <h4 className="text-base font-extrabold text-slate-900">
                  {lang === 'hi' ? post.titleHi : post.titleEn}
                </h4>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {lang === 'hi' ? post.bodyHi : post.bodyEn}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
                  <span>{post.authorName}</span>
                  {post.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {post.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
