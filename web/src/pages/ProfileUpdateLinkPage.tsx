import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Home,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import sansthaLogo from '../assets/logos/sanstha_primary.png';
import { INDIA_STATES_DISTRICTS } from '../data/indianLocations';
import { resolveDirectoryPhotoUrl } from '../data/sammelanDirectory2026';
import { useLanguage } from '../context/LanguageContext';
import { NOT_AVAILABLE_TEXT, stripLegacySheetSerialAbout } from '../lib/biodataCompleteness';
import { extractProfileStateDistrict } from '../lib/locationMatcher';
import {
  PROFILE_UPDATE_MAX_OPENS,
  PROFILE_UPDATE_MAX_PHOTOS,
  computeRemainingOpens,
  extractInitialProfilePhotos,
  mergeUpdatedPhotosWithPrimary,
  parseBirthPlaceAndAboutForForm,
  parseDobAndBirthTimeForForm,
  parseHeightForForm,
} from '../lib/profileUpdateLinks';
import {
  compressImageToDataUrl,
  openAndConsumeProfileUpdateLink,
  submitCandidateProfileUpdate,
  type OpenProfileUpdateLinkResult,
} from '../lib/storeService';
import type { KarmaProfileUpdateLink, MatrimonialDetails, SubmitterRelation } from '../types/models';

const RELATION_OPTIONS: { id: SubmitterRelation; labelHi: string; labelEn: string }[] = [
  { id: 'self', labelHi: 'स्वयं', labelEn: 'Self' },
  { id: 'father', labelHi: 'पिता', labelEn: 'Father' },
  { id: 'mother', labelHi: 'माता', labelEn: 'Mother' },
  { id: 'relative', labelHi: 'रिश्तेदार / परिवार', labelEn: 'Relative' },
];

const MONTHS_HI_EN: [string, string, string][] = [
  ['01', 'जनवरी (01)', 'Jan (01)'],
  ['02', 'फ़रवरी (02)', 'Feb (02)'],
  ['03', 'मार्च (03)', 'Mar (03)'],
  ['04', 'अप्रैल (04)', 'Apr (04)'],
  ['05', 'मई (05)', 'May (05)'],
  ['06', 'जून (06)', 'Jun (06)'],
  ['07', 'जुलाई (07)', 'Jul (07)'],
  ['08', 'अगस्त (08)', 'Aug (08)'],
  ['09', 'सितंबर (09)', 'Sep (09)'],
  ['10', 'अक्टूबर (10)', 'Oct (10)'],
  ['11', 'नवंबर (11)', 'Nov (11)'],
  ['12', 'दिसंबर (12)', 'Dec (12)'],
];

const cleanPrefill = (val?: string) => {
  const v = (val || '').trim();
  if (!v || v === NOT_AVAILABLE_TEXT || v === '—' || v === '-') return '';
  return v;
};

export function ProfileUpdateLinkPage() {
  const { token = '' } = useParams<{ token: string }>();
  const { lang, setLang } = useLanguage();

  const [loadState, setLoadState] = useState<'loading' | OpenProfileUpdateLinkResult['state']>('loading');
  const [linkDoc, setLinkDoc] = useState<KarmaProfileUpdateLink | null>(null);
  const [submittedDone, setSubmittedDone] = useState(false);

  // Photos state (max 3 + primary selector)
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [primaryIdx, setPrimaryIdx] = useState(0);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form state matching current Matrimonial Registration Form
  const [relation, setRelation] = useState<SubmitterRelation>('father');
  const [gender, setGender] = useState<'groom' | 'bride'>('groom');
  const [candidateName, setCandidateName] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  const [birthHour, setBirthHour] = useState('');
  const [birthMinute, setBirthMinute] = useState('00');
  const [birthAmPm, setBirthAmPm] = useState<'AM' | 'PM'>('AM');
  const [birthPlace, setBirthPlace] = useState('');
  const [height, setHeight] = useState('');
  const [heightUnit, setHeightUnit] = useState<'inch' | 'feet'>('inch');
  const [complexion, setComplexion] = useState('');
  const [gotraOrKul, setGotraOrKul] = useState('');
  const [mamaGotra, setMamaGotra] = useState('');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [selectedState, setSelectedState] = useState('मध्य प्रदेश');
  const [selectedDistrict, setSelectedDistrict] = useState('बुरहानपुर');
  const [customDistrict, setCustomDistrict] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [contactPhone1, setContactPhone1] = useState('');
  const [contactPhone2, setContactPhone2] = useState('');
  const [about, setAbout] = useState('');
  const [changeNote, setChangeNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const hydrateFormFromSnapshot = (snap: MatrimonialDetails) => {
    const initialPhotos = extractInitialProfilePhotos(snap);
    setPhotoUrls(initialPhotos);
    setPrimaryIdx(0);

    setRelation(snap.submittedByRelation || 'father');
    setGender(snap.gender === 'bride' ? 'bride' : 'groom');
    setCandidateName(cleanPrefill(snap.candidateName));

    const dobParsed = parseDobAndBirthTimeForForm(cleanPrefill(snap.dobOrAge));
    setDobDay(dobParsed.dobDay);
    setDobMonth(dobParsed.dobMonth);
    setDobYear(dobParsed.dobYear);
    setBirthHour(dobParsed.birthHour);
    setBirthMinute(dobParsed.birthMinute);
    setBirthAmPm(dobParsed.birthAmPm);

    const aboutParsed = parseBirthPlaceAndAboutForForm(
      cleanPrefill(stripLegacySheetSerialAbout(snap.about))
    );
    setBirthPlace(aboutParsed.birthPlace);
    setAbout(aboutParsed.remainingAbout);

    const hParsed = parseHeightForForm(cleanPrefill(snap.height));
    setHeight(hParsed.heightValue);
    setHeightUnit(hParsed.heightUnit);

    setComplexion(cleanPrefill(snap.complexion));
    setGotraOrKul(cleanPrefill(snap.gotraOrKul));
    setMamaGotra(cleanPrefill(snap.mamaGotra));
    setEducation(cleanPrefill(snap.education));
    setOccupation(cleanPrefill(snap.occupation));
    setMonthlyIncome(cleanPrefill(snap.monthlyIncome));
    setFatherName(cleanPrefill(snap.fatherName));
    setMotherName(cleanPrefill(snap.motherName));

    const loc = extractProfileStateDistrict(snap);
    const targetState = snap.state || loc.stateHi || '';
    const matchedState =
      INDIA_STATES_DISTRICTS.find(
        (s) => s.stateHi === targetState || s.stateEn === targetState
      ) || INDIA_STATES_DISTRICTS[0];
    setSelectedState(matchedState.stateHi);
    const rawDistrict = cleanPrefill(snap.district || loc.district);
    if (rawDistrict && matchedState.districts.includes(rawDistrict)) {
      setSelectedDistrict(rawDistrict);
      setCustomDistrict('');
    } else if (rawDistrict) {
      setSelectedDistrict('__OTHER__');
      setCustomDistrict(rawDistrict);
    } else {
      setSelectedDistrict(matchedState.districts[0] || '__OTHER__');
      setCustomDistrict('');
    }

    setFullAddress(cleanPrefill(snap.cityState));
    const phones = cleanPrefill(snap.contactPhone)
      .split(/[,/]/)
      .map((p) => p.trim())
      .filter(Boolean);
    setContactPhone1(phones[0] || '');
    setContactPhone2(phones[1] || '');
  };

  useEffect(() => {
    let active = true;
    setLoadState('loading');
    setSubmittedDone(false);
    setFormError(null);

    void openAndConsumeProfileUpdateLink(token)
      .then((res) => {
        if (!active) return;
        setLoadState(res.state);
        if ('link' in res && res.link) {
          setLinkDoc(res.link);
          hydrateFormFromSnapshot(res.link.updatedMatrimonial || res.link.candidateSnapshot);
        } else {
          setLinkDoc(null);
        }
      })
      .catch(() => {
        if (active) setLoadState('not_found');
      });

    return () => {
      active = false;
    };
  }, [token]);

  const currentStateMeta = useMemo(
    () => INDIA_STATES_DISTRICTS.find((st) => st.stateHi === selectedState),
    [selectedState]
  );
  const stateDistricts = currentStateMeta?.districts || [];

  const handlePhotoUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = PROFILE_UPDATE_MAX_PHOTOS - photoUrls.length;
    if (remainingSlots <= 0) {
      setFormError(
        lang === 'hi'
          ? 'अधिकतम 3 फ़ोटो ही अपलोड किए जा सकते हैं। नया फ़ोटो जोड़ने के लिए पहले एक हटाएं।'
          : 'Maximum 3 photos allowed. Remove one before adding another.'
      );
      return;
    }

    setUploadingPhoto(true);
    setFormError(null);
    try {
      const selectedFiles = Array.from(files).slice(0, remainingSlots);
      const encoded: string[] = [];
      for (const file of selectedFiles) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageToDataUrl(file, 190_000);
        encoded.push(dataUrl);
      }
      if (encoded.length > 0) {
        setPhotoUrls((prev) => [...prev, ...encoded].slice(0, PROFILE_UPDATE_MAX_PHOTOS));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleReplacePhotoAt = async (slotIndex: number, file: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingPhoto(true);
    setFormError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 190_000);
      setPhotoUrls((prev) => {
        const next = [...prev];
        next[slotIndex] = dataUrl;
        return next;
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhotoAt = (slotIndex: number) => {
    setPhotoUrls((prev) => {
      const next = prev.filter((_, idx) => idx !== slotIndex);
      if (next.length === 0) {
        setPrimaryIdx(0);
      } else if (primaryIdx === slotIndex) {
        setPrimaryIdx(0);
      } else if (primaryIdx > slotIndex) {
        setPrimaryIdx(primaryIdx - 1);
      }
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!linkDoc) return;
    setFormError(null);

    if (!candidateName.trim() || !fatherName.trim() || !contactPhone1.trim()) {
      setFormError(
        lang === 'hi'
          ? 'कृपया नाम, पिता का नाम और अभिभावक मोबाइल नंबर अनिवार्य रूप से भरें।'
          : 'Please fill Candidate Name, Father Name, and Guardian Mobile Number.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const effectiveDistrict =
        selectedDistrict === '__OTHER__' || stateDistricts.length === 0
          ? customDistrict.trim()
          : selectedDistrict.trim();

      const formattedDob =
        dobDay && dobMonth && dobYear
          ? `${dobDay}/${dobMonth}/${dobYear}`
          : cleanPrefill(linkDoc.candidateSnapshot.dobOrAge) || NOT_AVAILABLE_TEXT;
      const formattedTime = birthHour ? `${birthHour}:${birthMinute || '00'} ${birthAmPm}` : '';
      const dobWithTime =
        formattedDob !== NOT_AVAILABLE_TEXT && formattedTime
          ? `${formattedDob} (${formattedTime})`
          : formattedDob;

      const heightTrimmed = height.trim();
      const heightFormatted = heightTrimmed
        ? heightUnit === 'inch'
          ? `${heightTrimmed} इंच`
          : `${heightTrimmed} फीट`
        : cleanPrefill(linkDoc.candidateSnapshot.height);

      const combinedAbout = [
        birthPlace.trim() ? `जन्म स्थान: ${birthPlace.trim()}` : '',
        about.trim(),
      ]
        .filter(Boolean)
        .join(' | ');

      const combinedAddress =
        fullAddress.trim() || [effectiveDistrict, selectedState].filter(Boolean).join(', ');
      const combinedPhones = contactPhone2.trim()
        ? `${contactPhone1.trim()}, ${contactPhone2.trim()}`
        : contactPhone1.trim();

      const mergedPhotos = mergeUpdatedPhotosWithPrimary(photoUrls, primaryIdx);

      const updatedMatrimonial: MatrimonialDetails = {
        ...linkDoc.candidateSnapshot,
        submittedByRelation: relation,
        gender,
        candidateName: candidateName.trim(),
        dobOrAge: dobWithTime,
        height: heightFormatted,
        complexion: complexion.trim() || undefined,
        gotraOrKul: gotraOrKul.trim() || NOT_AVAILABLE_TEXT,
        mamaGotra: mamaGotra.trim() || undefined,
        education: education.trim() || NOT_AVAILABLE_TEXT,
        occupation: occupation.trim() || NOT_AVAILABLE_TEXT,
        monthlyIncome: monthlyIncome.trim() || undefined,
        fatherName: fatherName.trim(),
        motherName: motherName.trim() || NOT_AVAILABLE_TEXT,
        state: selectedState.trim() || undefined,
        district: effectiveDistrict || undefined,
        cityState: combinedAddress || NOT_AVAILABLE_TEXT,
        contactPhone: combinedPhones,
        about: combinedAbout || undefined,
        photoUrl: mergedPhotos.primaryPhotoUrl,
        galleryUrls: mergedPhotos.galleryUrls.length > 0 ? mergedPhotos.galleryUrls : undefined,
      };

      await submitCandidateProfileUpdate({
        token: linkDoc.token,
        updatedMatrimonial,
        submittedPhotoUrls: photoUrls,
        selectedPrimaryPhotoIndex: primaryIdx,
        changeNote,
      });

      setSubmittedDone(true);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'hi'
            ? 'अपडेट सेव करने में समस्या आई। कृपया पुनः प्रयास करें।'
            : 'Could not submit update. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const remainingOpens = linkDoc ? computeRemainingOpens(linkDoc) : 0;

  return (
    <div
      data-testid="profile-update-popup-overlay"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0b2c5d]/80 p-2.5 backdrop-blur-xs sm:items-center sm:p-5"
    >
      <div className="my-2 flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400 bg-[#fdf8eb] shadow-2xl">
        {/* Top Heritage Popup Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-amber-300/60 bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] px-4 py-3 text-white sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={sansthaLogo}
              alt="Jayatu Surya Punj"
              className="h-9 w-9 shrink-0 rounded-full border border-amber-300 bg-white object-contain p-0.5"
            />
            <div className="min-w-0">
              <div className="text-xs font-black leading-tight text-amber-300 sm:text-sm">
                {lang === 'hi'
                  ? 'विवाह परिचय — व्यक्तिगत फ़ोटो व जानकारी अपडेट'
                  : 'Vivah Parichay — Personal Profile Update'}
              </div>
              <div className="truncate text-[11px] font-semibold text-amber-100/90">
                {linkDoc
                  ? `${linkDoc.candidateSnapshot.candidateName} (${linkDoc.refCode})`
                  : lang === 'hi'
                    ? 'बिना Google लॉगिन सुरक्षित लिंक'
                    : 'Direct Link (No Google Login Required)'}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl border border-amber-300/60 bg-white/10 px-3 py-1 text-xs font-extrabold text-amber-200 hover:bg-white/20"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'EN' : 'हिं'}</span>
            </button>
            <Link
              to="/"
              aria-label={lang === 'hi' ? 'होम पेज' : 'Home Page'}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl bg-amber-500 px-3 py-1 text-xs font-black text-[#0b2c5d] shadow-xs hover:bg-amber-400"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'होम पेज' : 'Home'}</span>
            </Link>
          </div>
        </header>

        {/* Popup Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loadState === 'loading' && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-[#0b2c5d]" />
              <p className="text-sm font-bold text-[#0b2c5d]">
                {lang === 'hi' ? 'आपकी प्रोफ़ाइल लिंक लोड हो रही है...' : 'Loading your profile link...'}
              </p>
            </div>
          )}

          {loadState === 'not_found' && (
            <div
              data-testid="profile-link-invalid-card"
              className="mx-auto max-w-md space-y-4 rounded-3xl border-2 border-red-300 bg-white p-6 text-center shadow-sm"
            >
              <AlertTriangle className="mx-auto h-11 w-11 text-red-700" />
              <h2 className="text-lg font-black text-slate-900">
                {lang === 'hi' ? 'अमान्य लिंक (Invalid Link)' : 'Invalid Profile Link'}
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                {lang === 'hi'
                  ? 'यह प्रोफ़ाइल लिंक मान्य नहीं है या हटा दी गई है। कृपया संस्था / एडमिन से नई लिंक मांगें।'
                  : 'This profile update link is invalid or unavailable. Please ask the organizer for a fresh link.'}
              </p>
              <Link
                to="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[#0b2c5d] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#133c7a]"
              >
                <Home className="h-4 w-4" />
                <span>{lang === 'hi' ? 'मुख्य वेबसाइट देखें' : 'Go to Main Website'}</span>
              </Link>
            </div>
          )}

          {loadState === 'expired' && (
            <div
              data-testid="profile-link-expired-card"
              className="mx-auto max-w-md space-y-4 rounded-3xl border-2 border-amber-400 bg-white p-6 text-center shadow-sm"
            >
              <Clock className="mx-auto h-12 w-12 text-amber-700" />
              <h2 className="text-lg font-black text-slate-900">
                {lang === 'hi' ? 'यह लिंक एक्सपायर हो चुकी है' : 'Update Link Expired'}
              </h2>
              <p className="text-xs leading-relaxed text-slate-700">
                {lang === 'hi'
                  ? `सुरक्षा कारणों से यह व्यक्तिगत लिंक केवल ${linkDoc?.maxOpens || PROFILE_UPDATE_MAX_OPENS} बार ही खुलने के लिए मान्य थी। कृपया एडमिन / संस्था टीम से नई लिंक प्राप्त करें।`
                  : `For privacy protection, this personal update link can only be opened ${linkDoc?.maxOpens || PROFILE_UPDATE_MAX_OPENS} times and has now expired. Please request a new link from the admin team.`}
              </p>
              <Link
                to="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[#0b2c5d] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#133c7a]"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{lang === 'hi' ? 'मुख्य वेबसाइट पर जाएं' : 'Open Main Website'}</span>
              </Link>
            </div>
          )}

          {(loadState === 'already_submitted' || submittedDone) && (
            <div
              data-testid={submittedDone ? 'profile-update-success-card' : 'profile-link-already-submitted-card'}
              className="mx-auto max-w-lg space-y-4 rounded-3xl border-2 border-emerald-400 bg-white p-6 text-center shadow-sm"
            >
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
              <h2 className="text-lg font-black text-emerald-950">
                {submittedDone
                  ? lang === 'hi'
                    ? 'आपका फ़ोटो व बायोडाटा अपडेट सबमिट हो गया!'
                    : 'Your Photo & Biodata Update is Submitted!'
                  : lang === 'hi'
                    ? 'यह अपडेट पहले ही भेजा जा चुका है'
                    : 'Update Already Submitted'}
              </h2>
              <p className="text-xs leading-relaxed text-slate-700">
                {lang === 'hi'
                  ? 'आपकी नई फ़ोटो व जानकारी हमारे एडमिन पैनल में "लंबित (Pending)" सूची में पहुंच गई है। टीम द्वारा क्रॉस-चेक व सत्यापन के बाद आपकी बेहतर जानकारी डायरेक्टरी में लाइव हो जाएगी।'
                  : 'Your updated photos and details are now in the Admin Pending Review queue. Once cross-checked and approved, your updated profile will go live in the directory.'}
              </p>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[11px] font-bold text-amber-950">
                {lang === 'hi'
                  ? 'यदि आप पूरी वेबसाइट और अन्य परिचय देखना चाहते हैं, तो नीचे बटन से होम पेज खोलें (वहां Google लॉगिन मॉड्यूल उपलब्ध रहेगा)।'
                  : 'To explore the main website and directory, open Home below (standard Google Login module applies there).'}
              </div>
              <Link
                to="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0b2c5d] to-[#133c7a] px-6 py-3 text-xs font-black text-white shadow-md hover:brightness-110"
              >
                <Home className="h-4 w-4 text-amber-300" />
                <span>{lang === 'hi' ? 'मुख्य वेबसाइट (होम पेज) देखें' : 'Go to Main Website'}</span>
              </Link>
            </div>
          )}

          {loadState === 'active' && !submittedDone && linkDoc && (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Privacy & Open-Limit Indicator Strip */}
              <div
                data-testid="link-open-counter-banner"
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-white px-4 py-2.5 shadow-2xs"
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0b2c5d]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    {lang === 'hi'
                      ? 'बिना Google लॉगिन सीधा अपडेट — एडमिन अप्रूवल के बाद लाइव होगा'
                      : 'Direct No-Login Update — Goes live after Admin review'}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black ${
                    remainingOpens === 0
                      ? 'bg-rose-100 text-rose-900'
                      : 'bg-amber-100 text-amber-950'
                  }`}
                >
                  <Clock className="h-3 w-3" />
                  {lang === 'hi'
                    ? `खुलने की सीमा: ${linkDoc.openCount}/${linkDoc.maxOpens} बार (${remainingOpens} शेष)`
                    : `Opens Used: ${linkDoc.openCount}/${linkDoc.maxOpens} (${remainingOpens} left)`}
                </span>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-extrabold text-red-900"
                >
                  {formError}
                </div>
              )}

              {/* TOP SECTION: Upload Up to 3 Photos + Tap to Choose Primary Photo */}
              <section className="space-y-3 rounded-3xl border-2 border-amber-300 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-black text-[#0b2c5d] sm:text-base">
                      <Camera className="h-4 w-4 text-amber-600" />
                      <span>
                        {lang === 'hi'
                          ? '1. फ़ोटो अपडेट करें (अधिकतम 3 फ़ोटो + प्राइमरी फ़ोटो चुनें)'
                          : '1. Update Photos (Up to 3 Photos + Choose Primary)'}
                      </span>
                    </h2>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                      {lang === 'hi'
                        ? 'अपनी 3 फ़ोटो अपलोड करें और जिस फ़ोटो को कार्ड पर मुख्य (Profile Photo) दिखाना है, उस पर टच करें।'
                        : 'Upload up to 3 photos and tap one to set it as your Primary / Profile Photo.'}
                    </p>
                  </div>
                  {photoUrls.length < PROFILE_UPDATE_MAX_PHOTOS && (
                    <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b2c5d] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#133c7a]">
                      <ImagePlus className="h-4 w-4 text-amber-300" />
                      <span>
                        {uploadingPhoto
                          ? lang === 'hi'
                            ? 'लोड हो रहा है...'
                            : 'Uploading...'
                          : lang === 'hi'
                            ? `फ़ोटो जोड़ें (${photoUrls.length}/${PROFILE_UPDATE_MAX_PHOTOS})`
                            : `Add Photos (${photoUrls.length}/${PROFILE_UPDATE_MAX_PHOTOS})`}
                      </span>
                      <input
                        data-testid="magic-link-multi-photo-input"
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={(e) => {
                          void handlePhotoUploadFiles(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[0, 1, 2].map((slot) => {
                    const url = photoUrls[slot];
                    const resolved = url ? resolveDirectoryPhotoUrl(url) : undefined;
                    const isPrimary = Boolean(url) && primaryIdx === slot;
                    return (
                      <div
                        key={slot}
                        data-testid={`magic-photo-slot-${slot}`}
                        className={`flex flex-col overflow-hidden rounded-2xl border-2 transition ${
                          isPrimary
                            ? 'border-amber-500 bg-amber-50/70 shadow-md ring-2 ring-amber-400/40'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <div
                          onClick={() => url && setPrimaryIdx(slot)}
                          className={`relative aspect-[4/5] w-full overflow-hidden bg-white ${
                            url ? 'cursor-pointer' : ''
                          }`}
                        >
                          {resolved ? (
                            <>
                              <img
                                src={resolved}
                                alt={`Photo ${slot + 1}`}
                                className="h-full w-full object-cover object-top"
                              />
                              {isPrimary && (
                                <span
                                  data-testid="primary-photo-badge"
                                  className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow"
                                >
                                  <Star className="h-3 w-3 fill-current" />
                                  {lang === 'hi' ? 'प्राइमरी फ़ोटो' : 'Primary Photo'}
                                </span>
                              )}
                            </>
                          ) : (
                            <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1.5 p-3 text-center text-slate-500 hover:bg-amber-50/50">
                              <ImagePlus className="h-7 w-7 text-amber-600" />
                              <span className="text-xs font-bold text-[#0b2c5d]">
                                {lang === 'hi' ? `फ़ोटो ${slot + 1} चुनें` : `Choose Photo ${slot + 1}`}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  void handlePhotoUploadFiles(e.target.files);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>

                        {url && (
                          <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200 bg-white p-2">
                            <button
                              type="button"
                              data-testid={`select-primary-photo-${slot}`}
                              onClick={() => setPrimaryIdx(slot)}
                              className={`min-h-10 flex-1 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                                isPrimary
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                              }`}
                            >
                              {isPrimary
                                ? lang === 'hi'
                                  ? '✓ प्राइमरी चयनित'
                                  : '✓ Primary Selected'
                                : lang === 'hi'
                                  ? 'प्राइमरी बनाएं'
                                  : 'Set Primary'}
                            </button>

                            <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                              <span>{lang === 'hi' ? 'बदलें' : 'Replace'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  void handleReplacePhotoAt(slot, e.target.files?.[0] || null);
                                  e.target.value = '';
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              aria-label={lang === 'hi' ? 'फ़ोटो हटाएं' : 'Remove photo'}
                              onClick={() => handleRemovePhotoAt(slot)}
                              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* MIDDLE SECTION: Pre-filled Matrimonial Details Matching Registration Form */}
              <section className="space-y-4 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-black text-[#0b2c5d] sm:text-base">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  <span>
                    {lang === 'hi'
                      ? '2. भरी हुई जानकारी जांचें व अपडेट करें'
                      : '2. Review & Update Your Filled Details'}
                  </span>
                </h2>

                <div className="rounded-2xl bg-amber-50/70 p-3">
                  <label className="mb-1.5 block text-xs font-extrabold text-amber-950">
                    {lang === 'hi' ? 'जानकारी भरने वाले का संबंध' : 'Submitting Relation'}
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {RELATION_OPTIONS.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => setRelation(rel.id)}
                        className={`min-h-10 rounded-xl border px-2 py-1.5 text-xs font-bold ${
                          relation === rel.id
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-amber-200 bg-white text-slate-700'
                        }`}
                      >
                        {lang === 'hi' ? rel.labelHi : rel.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGender('groom')}
                    className={`min-h-11 rounded-xl border py-2 text-xs font-extrabold ${
                      gender === 'groom'
                        ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {lang === 'hi' ? 'युवक — कुंवर' : 'Male (Yuvak)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('bride')}
                    className={`min-h-11 rounded-xl border py-2 text-xs font-extrabold ${
                      gender === 'bride'
                        ? 'border-rose-800 bg-rose-800 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {lang === 'hi' ? 'युवती — कुमारी' : 'Female (Yuvati)'}
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'युवक / युवती का पूरा नाम *' : 'Full Name *'}
                    </label>
                    <input
                      required
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'जन्मतिथि (दिन / महीना / साल)' : 'Date of Birth'}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <select
                        aria-label={lang === 'hi' ? 'जन्म दिन' : 'Birth Day'}
                        value={dobDay}
                        onChange={(e) => setDobDay(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-xs font-semibold outline-none focus:border-amber-500"
                      >
                        <option value="">{lang === 'hi' ? 'दिन' : 'Day'}</option>
                        {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={lang === 'hi' ? 'जन्म महीना' : 'Birth Month'}
                        value={dobMonth}
                        onChange={(e) => setDobMonth(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-xs font-semibold outline-none focus:border-amber-500"
                      >
                        <option value="">{lang === 'hi' ? 'महीना' : 'Month'}</option>
                        {MONTHS_HI_EN.map(([val, hiLabel, enLabel]) => (
                          <option key={val} value={val}>
                            {lang === 'hi' ? hiLabel : enLabel}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={lang === 'hi' ? 'जन्म साल' : 'Birth Year'}
                        value={dobYear}
                        onChange={(e) => setDobYear(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2 text-xs font-semibold outline-none focus:border-amber-500"
                      >
                        <option value="">{lang === 'hi' ? 'साल' : 'Year'}</option>
                        {Array.from({ length: 39 }, (_, i) => String(2008 - i)).map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'जन्म का समय (AM / PM)' : 'Birth Time (AM / PM)'}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={lang === 'hi' ? 'जन्म घंटा' : 'Birth Hour'}
                        value={birthHour}
                        onChange={(e) => setBirthHour(e.target.value)}
                        className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-2 text-xs font-semibold outline-none focus:border-amber-500"
                      >
                        <option value="">{lang === 'hi' ? 'घंटा' : 'Hr'}</option>
                        {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <span className="text-sm font-black text-slate-500">:</span>
                      <select
                        aria-label={lang === 'hi' ? 'जन्म मिनट' : 'Birth Minute'}
                        value={birthMinute}
                        onChange={(e) => setBirthMinute(e.target.value)}
                        className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-2 text-xs font-semibold outline-none focus:border-amber-500"
                      >
                        {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <div className="inline-flex shrink-0 rounded-xl border border-amber-300 bg-amber-50 p-0.5 text-xs font-extrabold">
                        {(['AM', 'PM'] as const).map((period) => (
                          <button
                            key={period}
                            type="button"
                            onClick={() => setBirthAmPm(period)}
                            className={`min-h-9 rounded-lg px-2.5 py-1 transition ${
                              birthAmPm === period
                                ? 'bg-[#0b2c5d] text-white'
                                : 'text-slate-700 hover:bg-amber-100'
                            }`}
                          >
                            {period}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'जन्म स्थान (Birth Place)' : 'Birth Place'}
                    </label>
                    <input
                      maxLength={80}
                      value={birthPlace}
                      onChange={(e) => setBirthPlace(e.target.value)}
                      placeholder={lang === 'hi' ? 'जैसे: बुरहानपुर (मप्र)' : 'e.g. Burhanpur (MP)'}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi'
                        ? heightUnit === 'inch'
                          ? 'कद / ऊंचाई (इंच में, जैसे 68)'
                          : 'कद / ऊंचाई (फीट में, जैसे 5.8)'
                        : 'Height'}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        inputMode="decimal"
                        step={heightUnit === 'inch' ? '1' : '0.1'}
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        placeholder={heightUnit === 'inch' ? '68' : '5.8'}
                        className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                      <div className="inline-flex shrink-0 rounded-xl border border-amber-300 bg-amber-50 p-0.5 text-xs font-extrabold">
                        <button
                          type="button"
                          onClick={() => setHeightUnit('inch')}
                          className={`min-h-9 rounded-lg px-2.5 py-1 ${
                            heightUnit === 'inch' ? 'bg-amber-600 text-white' : 'text-slate-700'
                          }`}
                        >
                          {lang === 'hi' ? 'इंच' : 'Inch'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeightUnit('feet')}
                          className={`min-h-9 rounded-lg px-2.5 py-1 ${
                            heightUnit === 'feet' ? 'bg-amber-600 text-white' : 'text-slate-700'
                          }`}
                        >
                          {lang === 'hi' ? 'फीट' : 'Feet'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'रंग (Complexion)' : 'Complexion'}
                    </label>
                    <input
                      value={complexion}
                      onChange={(e) => setComplexion(e.target.value)}
                      placeholder={lang === 'hi' ? 'जैसे: गोरा / गेहुँआ' : 'Complexion'}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'गोत्र / कुल *' : 'Gotra / Kul *'}
                    </label>
                    <input
                      required
                      value={gotraOrKul}
                      onChange={(e) => setGotraOrKul(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'मामा का गोत्र' : 'Mama Gotra'}
                    </label>
                    <input
                      value={mamaGotra}
                      onChange={(e) => setMamaGotra(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'शिक्षा (Education) *' : 'Education *'}
                    </label>
                    <input
                      required
                      maxLength={60}
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'व्यवसाय / नौकरी *' : 'Occupation *'}
                    </label>
                    <input
                      required
                      maxLength={60}
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'मासिक आय (Monthly Income)' : 'Monthly Income'}
                    </label>
                    <input
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      placeholder="₹ 50,000"
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'पिता का नाम *' : "Father's Name *"}
                    </label>
                    <input
                      required
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'माता का नाम *' : "Mother's Name *"}
                    </label>
                    <input
                      required
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'राज्य (State) *' : 'State *'}
                    </label>
                    <select
                      required
                      value={selectedState}
                      onChange={(e) => {
                        const nextState = e.target.value;
                        setSelectedState(nextState);
                        const found = INDIA_STATES_DISTRICTS.find((s) => s.stateHi === nextState);
                        setSelectedDistrict(found?.districts[0] || '__OTHER__');
                        setCustomDistrict('');
                      }}
                      className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-amber-500"
                    >
                      {INDIA_STATES_DISTRICTS.map((st) => (
                        <option key={st.stateHi} value={st.stateHi}>
                          {lang === 'hi' ? `${st.stateHi} (${st.stateEn})` : st.stateEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'जिला (District) *' : 'District *'}
                    </label>
                    {stateDistricts.length > 0 ? (
                      <select
                        required
                        value={selectedDistrict}
                        onChange={(e) => setSelectedDistrict(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-amber-500"
                      >
                        {stateDistricts.map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                        <option value="__OTHER__">
                          {lang === 'hi' ? 'अन्य जिला (स्वयं लिखें)' : 'Other District (Type)'}
                        </option>
                      </select>
                    ) : (
                      <input
                        required
                        value={customDistrict}
                        onChange={(e) => setCustomDistrict(e.target.value)}
                        placeholder={lang === 'hi' ? 'जिले का नाम लिखें' : 'Enter district'}
                        className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                    )}
                  </div>

                  {stateDistricts.length > 0 && selectedDistrict === '__OTHER__' && (
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {lang === 'hi' ? 'अन्य जिले का नाम *' : 'Other District Name *'}
                      </label>
                      <input
                        required
                        value={customDistrict}
                        onChange={(e) => setCustomDistrict(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'पूरा पता (शहर / गाँव / वार्ड / मकान नं.) *' : 'Full Home Address *'}
                    </label>
                    <input
                      required
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'अभिभावक संपर्क मोबाइल नंबर 1 *' : 'Guardian Mobile Number 1 *'}
                    </label>
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={contactPhone1}
                      onChange={(e) => setContactPhone1(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === 'hi' ? 'अभिभावक मोबाइल नंबर 2 (वैकल्पिक)' : 'Guardian Mobile Number 2 (Optional)'}
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={contactPhone2}
                      onChange={(e) => setContactPhone2(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === 'hi' ? 'परिवार व अतिरिक्त जानकारी' : 'Family & Additional Details'}
                  </label>
                  <textarea
                    rows={2}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                </div>
              </section>

              {/* BOTTOM SECTION: Dedicated Changes / Remarks Column */}
              <section className="rounded-3xl border-2 border-amber-400 bg-amber-50/70 p-4 shadow-xs sm:p-5">
                <label
                  htmlFor="candidate-change-note"
                  className="mb-1.5 block text-xs font-black text-[#0b2c5d] sm:text-sm"
                >
                  {lang === 'hi'
                    ? '3. कोई अन्य बदलाव / सुधार विवरण (यदि कुछ और बदलवाना चाहते हैं)'
                    : '3. Requested Changes / Corrections Note (Optional)'}
                </label>
                <p className="mb-2 text-[11px] font-medium text-amber-950/85">
                  {lang === 'hi'
                    ? 'यदि आपने ऊपर कोई जानकारी बदली है या एडमिन टीम को कोई विशेष संशोधन बताना चाहते हैं, तो यहाँ लिखें:'
                    : 'Write any specific corrections or notes you want our Admin team to cross-check before publishing:'}
                </p>
                <textarea
                  id="candidate-change-note"
                  data-testid="profile-update-change-note"
                  rows={2}
                  maxLength={2000}
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'जैसे: नई प्राइमरी फ़ोटो सेट की है, शिक्षा व व्यवसाय अपडेट किया है...'
                      : 'e.g., Updated primary photo, education, and phone number...'
                  }
                  className="w-full rounded-2xl border border-amber-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-400/30"
                />
              </section>

              <div className="sticky bottom-0 z-20 -mx-4 -mb-4 border-t border-amber-300/80 bg-[#fdf8eb]/95 px-4 py-3 backdrop-blur-sm pb-safe sm:-mx-6 sm:-mb-6 sm:px-6">
                <button
                  type="submit"
                  data-testid="submit-profile-update-btn"
                  disabled={submitting || uploadingPhoto}
                  className="min-h-12 w-full rounded-2xl bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] px-6 py-3.5 text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                >
                  {submitting
                    ? lang === 'hi'
                      ? 'अपडेट भेजा जा रहा है...'
                      : 'Submitting Update...'
                    : lang === 'hi'
                      ? 'अपनी फ़ोटो व जानकारी अपडेट सबमिट करें'
                      : 'Submit Updated Photos & Biodata'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
