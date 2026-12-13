import {
  AlertCircle,
  Award,
  Camera,
  CheckCircle2,
  CheckSquare,
  GraduationCap,
  HeartHandshake,
  MessageSquareHeart,
  Square,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { INDIA_STATES_DISTRICTS } from '../data/indianLocations';
import {
  DuplicateSubmissionError,
  submitKarmaForm,
  uploadPublicOrUserRegistrationMedia,
} from '../lib/storeService';
import type { SubmissionType, SubmitterRelation } from '../types/models';

export const PUBLIC_GUEST_UID = 'public-guest';
export const PUBLIC_GUEST_EMAIL = 'guest-signup@suryapunj.org';

export interface RegistrationFormPanelProps {
  allowGuest?: boolean;
  forcePending?: boolean;
  initialType?: SubmissionType;
  requirePhotoForMatrimonial?: boolean;
  onSubmitted?: () => Promise<void> | void;
}

export function RegistrationFormPanel({
  allowGuest = false,
  forcePending = false,
  initialType = 'matrimonial',
  requirePhotoForMatrimonial = true,
  onSubmitted,
}: RegistrationFormPanelProps) {
  const { lang, t } = useLanguage();
  const { user, isMasterAdmin } = useAuth();
  const [formType, setFormType] = useState<SubmissionType>(initialType);
  const [submitting, setSubmitting] = useState(false);
  const [successRef, setSuccessRef] = useState<string | null>(null);
  const [lastWasDirectPublished, setLastWasDirectPublished] = useState(false);
  const [lastWasPendingSync, setLastWasPendingSync] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [duplicateBlocked, setDuplicateBlocked] = useState(false);
  const [copiedBackup, setCopiedBackup] = useState(false);

  // Matrimonial state
  const [relation, setRelation] = useState<SubmitterRelation>('father');
  const [gender, setGender] = useState<'groom' | 'bride'>('groom');
  const [candidateName, setCandidateName] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  const dobIso = dobYear && dobMonth && dobDay ? `${dobYear}-${dobMonth}-${dobDay}` : '';
  const [birthHour, setBirthHour] = useState('');
  const [birthMinute, setBirthMinute] = useState('00');
  const [birthAmPm, setBirthAmPm] = useState<'AM' | 'PM'>('AM');
  const birthTime = birthHour ? `${birthHour}:${birthMinute || '00'} ${birthAmPm}` : '';
  const [birthPlace, setBirthPlace] = useState('');
  const [height, setHeight] = useState('');
  const [heightUnit, setHeightUnit] = useState<'inch' | 'feet'>('inch');
  const [complexion, setComplexion] = useState('गोरा');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [gotraOrKul, setGotraOrKul] = useState('');
  const [mamaGotra, setMamaGotra] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [selectedState, setSelectedState] = useState('मध्य प्रदेश');
  const [selectedDistrict, setSelectedDistrict] = useState('बुरहानपुर (Burhanpur)');
  const [customDistrict, setCustomDistrict] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactPhone2, setContactPhone2] = useState('');
  const [about, setAbout] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoMissingError, setPhotoMissingError] = useState(false);

  const activeStateObj = useMemo(
    () => INDIA_STATES_DISTRICTS.find((s) => s.stateHi === selectedState),
    [selectedState]
  );
  const stateDistricts = activeStateObj?.districts ?? [];
  const effectiveDistrict =
    stateDistricts.length === 0 || selectedDistrict === '__OTHER__'
      ? customDistrict.trim()
      : selectedDistrict;

  // Meritorious student state
  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState<'10th' | '12th'>('12th');
  const [percentage, setPercentage] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [studentDistrict, setStudentDistrict] = useState('बुरहानपुर');
  const [parentName, setParentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [marksheetFile, setMarksheetFile] = useState<File | null>(null);
  const [studentPhotoFile, setStudentPhotoFile] = useState<File | null>(null);

  // Samaj Gaurav state
  const [nomineeName, setNomineeName] = useState('');
  const [gauravField, setGauravField] = useState('');
  const [gauravDistrict, setGauravDistrict] = useState('बुरहानपुर');
  const [achievements, setAchievements] = useState('');
  const [gauravPhone, setGauravPhone] = useState('');
  const [gauravPhotoFile, setGauravPhotoFile] = useState<File | null>(null);

  // General enquiry state
  const [enqName, setEnqName] = useState(user?.displayName || '');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqCity, setEnqCity] = useState('');
  const [enqInterest, setEnqInterest] = useState('सम्मेलन सहयोग / स्वयंसेवक');
  const [enqMessage, setEnqMessage] = useState('');

  useEffect(() => {
    setFormType(initialType);
  }, [initialType]);

  useEffect(() => {
    if (user?.displayName && !enqName) {
      setEnqName(user.displayName);
    }
  }, [user?.displayName, enqName]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const handlePhotoChange = (file: File | null) => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoMissingError(false);
    setSubmitError(null);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const categories: {
    id: SubmissionType;
    label: string;
    subtitleHi: string;
    subtitleEn: string;
    icon: typeof HeartHandshake;
  }[] = [
    {
      id: 'matrimonial',
      label: t.forms.categories.matrimonial,
      subtitleHi: 'वर-वधू परिचय व फ़ोटो (अनिवार्य)',
      subtitleEn: 'Groom/Bride biodata + photo',
      icon: HeartHandshake,
    },
    {
      id: 'meritorious_student',
      label: t.forms.categories.meritorious_student,
      subtitleHi: 'कक्षा 10वीं / 12वीं (75%+)',
      subtitleEn: '10th / 12th (75%+ marks)',
      icon: GraduationCap,
    },
    {
      id: 'samaj_gaurav',
      label: t.forms.categories.samaj_gaurav,
      subtitleHi: 'उल्लेखनीय सामाजिक योगदान नामांकन',
      subtitleEn: 'Community achiever nomination',
      icon: Award,
    },
    {
      id: 'enquiry',
      label: t.forms.categories.enquiry,
      subtitleHi: 'स्वयंसेवक व सहयोग संपर्क',
      subtitleEn: 'Volunteer / general inquiry',
      icon: MessageSquareHeart,
    },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setPhotoMissingError(false);

    if (!user && !allowGuest) {
      setSubmitError(
        lang === 'hi'
          ? 'कृपया सबमिट करने के लिए लॉगिन करें।'
          : 'Please sign in before submitting.'
      );
      return;
    }

    if (formType === 'matrimonial' && requirePhotoForMatrimonial && !isMasterAdmin && !photoFile) {
      setPhotoMissingError(true);
      setSubmitError(
        lang === 'hi'
          ? 'विवाह परिचय सम्मेलन पंजीयन के लिए युवक/युवती की फ़ोटो अपलोड करना अनिवार्य है।'
          : 'Uploading a clear portrait photo is compulsory for Matrimonial Parichay registration.'
      );
      return;
    }

    setSubmitting(true);
    setSuccessRef(null);
    setDuplicateBlocked(false);
    setLastWasDirectPublished(false);

    const effectiveUid = user?.uid || PUBLIC_GUEST_UID;
    const effectiveEmail = user?.email || PUBLIC_GUEST_EMAIL;
    const directPublishMatrimonial =
      !forcePending && Boolean(user && isMasterAdmin && formType === 'matrimonial');
    const fallbackApplicantName =
      candidateName.trim() ||
      studentName.trim() ||
      nomineeName.trim() ||
      enqName.trim() ||
      'Guest Applicant';
    const effectiveSubmitterName = user?.displayName || fallbackApplicantName;

    try {
      if (formType === 'matrimonial') {
        let photoUrl: string | undefined;
        if (photoFile) {
          photoUrl = await uploadPublicOrUserRegistrationMedia(
            photoFile,
            user
              ? `karma/uploads/${user.uid}/biodata/${Date.now()}_${photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
              : undefined
          );
        }
        const formattedDob = dobIso.includes('-')
          ? dobIso.split('-').reverse().join('/')
          : dobIso.trim();
        const dobWithTime = birthTime.trim()
          ? `${formattedDob} (${birthTime.trim()})`
          : formattedDob;
        const heightFormatted = height.trim()
          ? /फीट|ft|इंच|inch/i.test(height)
            ? height.trim()
            : heightUnit === 'inch'
              ? `${height.trim()} इंच`
              : `${height.trim()} फीट`
          : '';
        const combinedAbout = [
          birthPlace.trim() ? `जन्म स्थान: ${birthPlace.trim()}` : '',
          about.trim(),
        ]
          .filter(Boolean)
          .join(' | ');
        const combinedCityState = [fullAddress.trim(), effectiveDistrict, selectedState.trim()]
          .filter(Boolean)
          .join(', ');
        const combinedPhones = contactPhone2.trim()
          ? `${contactPhone.trim()}, ${contactPhone2.trim()}`
          : contactPhone.trim();

        const res = await submitKarmaForm(
          {
            formType,
            submittedByUid: effectiveUid,
            submittedByEmail: effectiveEmail,
            submittedByName: effectiveSubmitterName,
            matrimonial: {
              submittedByRelation: relation,
              gender,
              candidateName: candidateName.trim(),
              dobOrAge: dobWithTime,
              height: heightFormatted,
              complexion: complexion.trim() || undefined,
              education: education.trim(),
              occupation: occupation.trim(),
              monthlyIncome: monthlyIncome.trim() || undefined,
              gotraOrKul: gotraOrKul.trim(),
              mamaGotra: mamaGotra.trim() || undefined,
              fatherName: fatherName.trim(),
              motherName: motherName.trim() || '—',
              cityState: combinedCityState,
              state: selectedState.trim() || undefined,
              district: effectiveDistrict || undefined,
              contactPhone: combinedPhones,
              about: combinedAbout,
              photoUrl,
            },
          },
          { initialStatus: directPublishMatrimonial ? 'approved' : 'pending' }
        );
        setLastWasDirectPublished(res.status === 'approved');
        setLastWasPendingSync(Boolean(res.pendingSync));
        setSuccessRef(res.refCode);
        await onSubmitted?.();
        setCandidateName('');
        setDobDay('');
        setDobMonth('');
        setDobYear('');
        setBirthHour('');
        setBirthMinute('00');
        setBirthAmPm('AM');
        setBirthPlace('');
        setHeight('');
        setHeightUnit('inch');
        setEducation('');
        setOccupation('');
        setMonthlyIncome('');
        setGotraOrKul('');
        setMamaGotra('');
        setFatherName('');
        setMotherName('');
        setFullAddress('');
        setCustomDistrict('');
        setContactPhone('');
        setContactPhone2('');
        setAbout('');
        handlePhotoChange(null);
      } else if (formType === 'meritorious_student') {
        let marksheetUrl: string | undefined;
        let studentPhotoUrl: string | undefined;
        if (marksheetFile) {
          marksheetUrl = await uploadPublicOrUserRegistrationMedia(
            marksheetFile,
            user
              ? `karma/uploads/${user.uid}/marksheet/${Date.now()}_${marksheetFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
              : undefined
          );
        }
        if (studentPhotoFile) {
          studentPhotoUrl = await uploadPublicOrUserRegistrationMedia(
            studentPhotoFile,
            user
              ? `karma/uploads/${user.uid}/student-photo/${Date.now()}_${studentPhotoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
              : undefined
          );
        }
        const res = await submitKarmaForm({
          formType,
          submittedByUid: effectiveUid,
          submittedByEmail: effectiveEmail,
          submittedByName: effectiveSubmitterName,
          studentAward: {
            studentName: studentName.trim(),
            className,
            percentage: Number(percentage),
            schoolName: schoolName.trim(),
            district: studentDistrict.trim(),
            parentName: parentName.trim(),
            contactPhone: studentPhone.trim(),
            marksheetUrl,
            photoUrl: studentPhotoUrl,
          },
        });
        setLastWasPendingSync(Boolean(res.pendingSync));
        setSuccessRef(res.refCode);
        setStudentName('');
        setPercentage('');
        setSchoolName('');
        setParentName('');
        setStudentPhone('');
        setMarksheetFile(null);
        setStudentPhotoFile(null);
      } else if (formType === 'samaj_gaurav') {
        let gauravPhotoUrl: string | undefined;
        if (gauravPhotoFile) {
          gauravPhotoUrl = await uploadPublicOrUserRegistrationMedia(
            gauravPhotoFile,
            user
              ? `karma/uploads/${user.uid}/gaurav-photo/${Date.now()}_${gauravPhotoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
              : undefined
          );
        }
        const res = await submitKarmaForm({
          formType,
          submittedByUid: effectiveUid,
          submittedByEmail: effectiveEmail,
          submittedByName: effectiveSubmitterName,
          samajGaurav: {
            nomineeName: nomineeName.trim(),
            field: gauravField.trim(),
            district: gauravDistrict.trim(),
            achievements: achievements.trim(),
            contactPhone: gauravPhone.trim(),
            photoUrl: gauravPhotoUrl,
          },
        });
        setLastWasPendingSync(Boolean(res.pendingSync));
        setSuccessRef(res.refCode);
        setNomineeName('');
        setGauravField('');
        setAchievements('');
        setGauravPhone('');
        setGauravPhotoFile(null);
      } else {
        const res = await submitKarmaForm({
          formType,
          submittedByUid: effectiveUid,
          submittedByEmail: effectiveEmail,
          submittedByName: effectiveSubmitterName,
          enquiry: {
            fullName: enqName.trim(),
            phone: enqPhone.trim(),
            city: enqCity.trim(),
            interest: enqInterest.trim(),
            message: enqMessage.trim(),
          },
        });
        setLastWasPendingSync(Boolean(res.pendingSync));
        setSuccessRef(res.refCode);
        setEnqPhone('');
        setEnqCity('');
        setEnqMessage('');
      }
    } catch (err) {
      if (err instanceof DuplicateSubmissionError) {
        setDuplicateBlocked(true);
        const fieldsText = (lang === 'hi' ? err.matchedFieldsHi : err.matchedFieldsEn).join(', ');
        setSubmitError(
          err.matchedStatus === 'approved'
            ? lang === 'hi'
              ? `यह जानकारी पहले से ही डायरेक्टरी में दर्ज एवं स्वीकृत (Approved) है! (${err.percent}% मिलान${fieldsText ? `: ${fieldsText}` : ''} • संदर्भ क्र.: ${err.matchedRefCode})। कृपया दोबारा न भरें।`
              : `This information is already registered and approved in the directory! (${err.percent}% match${fieldsText ? `: ${fieldsText}` : ''}, Ref: ${err.matchedRefCode}).`
            : lang === 'hi'
              ? `यह जानकारी पहले से ही भरी हुई है और अभी एडमिन स्वीकृति (Pending) में है! (${err.percent}% मिलान${fieldsText ? `: ${fieldsText}` : ''} • संदर्भ क्र.: ${err.matchedRefCode})। कृपया एक ही जानकारी दोबारा न भरें।`
              : `This information is already filled and currently pending Admin approval! (${err.percent}% match${fieldsText ? `: ${fieldsText}` : ''}, Ref: ${err.matchedRefCode}).`
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : lang === 'hi'
              ? 'पंजीयन सबमिट करने में समस्या आई। कृपया पुनः प्रयास करें।'
              : 'Submission failed. Please retry.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{t.forms.heading}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.forms.subtext}</p>
          </div>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-extrabold text-amber-950">
            {lang === 'hi' ? 'टिक कर श्रेणी चुनें' : 'Tick Subject Below'}
          </span>
        </div>

        {/* 4 Checkable Subject Cards */}
        <div role="radiogroup" aria-label={t.forms.heading} className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = formType === cat.id;
            const TickIcon = active ? CheckSquare : Square;
            return (
              <button
                key={cat.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`subject-option-${cat.id}`}
                onClick={() => {
                  setFormType(cat.id);
                  setSuccessRef(null);
                  setSubmitError(null);
                  setDuplicateBlocked(false);
                  setPhotoMissingError(false);
                }}
                className={`flex min-h-14 items-start gap-2.5 rounded-2xl border-2 p-3 text-left transition ${
                  active
                    ? 'border-[#0b2c5d] bg-gradient-to-r from-[#fdf8eb] to-amber-50 text-[#0b2c5d] shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300'
                }`}
              >
                <TickIcon
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    active ? 'text-emerald-700' : 'text-slate-300'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-black sm:text-sm">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-amber-700' : 'text-slate-400'}`} />
                    <span className="leading-snug">{cat.label}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {lang === 'hi' ? cat.subtitleHi : cat.subtitleEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {successRef && (
        <div
          data-testid="registration-success-banner"
          className="rounded-3xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <h3 className="text-sm font-extrabold">
                {lastWasDirectPublished
                  ? lang === 'hi'
                    ? 'प्रोफ़ाइल सीधे डायरेक्टरी में लाइव प्रकाशित हुई!'
                    : 'Profile Published Directly to Directory!'
                  : t.forms.submitSuccessTitle}
              </h3>
              <p className="mt-0.5 text-xs text-emerald-800">
                {lastWasDirectPublished
                  ? lang === 'hi'
                    ? 'मास्टर एडमिन द्वारा जोड़ने के कारण यह कार्ड बिना पेंडिंग कतार के सीधे डायरेक्टरी में सबसे ऊपर लाइव हो गया है।'
                    : 'Added by Master Admin — published immediately at the top of the Directory.'
                  : t.forms.submitSuccessDesc}
              </p>
              <span className="mt-2 inline-block rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-emerald-900 shadow-xs">
                Ref ID: {successRef}
              </span>
              {lastWasPendingSync && (
                <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950">
                  {lang === 'hi'
                    ? 'सर्वर डेटाबेस की दैनिक सीमा पूरी होने के कारण यह प्रविष्टि अभी सुरक्षित रूप से लोकल कतार में सेव कर ली गई है — सीमा रीसेट होते ही यह स्वतः लाइव सर्वर पर सिंक हो जाएगी।'
                    : 'Server daily quota is currently full, so this entry is safely saved in the local sync queue and will auto-sync to the live server once quota resets.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          data-testid={
            duplicateBlocked
              ? 'duplicate-blocked-banner'
              : photoMissingError
                ? 'photo-required-error'
                : 'registration-error-banner'
          }
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-bold shadow-xs ${
            duplicateBlocked
              ? 'border-amber-500 bg-amber-50 text-amber-950'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          <AlertCircle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              duplicateBlocked ? 'text-amber-700' : 'text-red-700'
            }`}
          />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
        {formType === 'matrimonial' && (
          <>
            <div className="rounded-2xl bg-amber-50/70 p-3">
              <label className="mb-1.5 block text-xs font-extrabold text-amber-950">
                {lang === 'hi' ? 'आप किस रूप में जानकारी भर रहे हैं?' : 'Submitting on behalf of'}
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['self', 'father', 'mother', 'relative'] as SubmitterRelation[]).map((rel) => (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => setRelation(rel)}
                    className={`min-h-11 rounded-xl border px-2.5 py-2 text-xs font-bold ${
                      relation === rel
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-amber-200 bg-white text-slate-700'
                    }`}
                  >
                    {t.forms.relationLabels[rel]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGender('groom')}
                className={`min-h-11 rounded-xl border py-2.5 text-xs font-extrabold ${
                  gender === 'groom'
                    ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {lang === 'hi' ? 'युवक (वर) — कुंवर' : 'Groom (Male)'}
              </button>
              <button
                type="button"
                onClick={() => setGender('bride')}
                className={`min-h-11 rounded-xl border py-2.5 text-xs font-extrabold ${
                  gender === 'bride'
                    ? 'border-rose-800 bg-rose-800 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {lang === 'hi' ? 'युवती (वधू) — कुमारी' : 'Bride (Female)'}
              </button>
            </div>

            {/* Compulsory Portrait Photo Upload with Live Preview */}
            <div
              className={`rounded-2xl border-2 border-dashed p-3.5 transition ${
                photoMissingError
                  ? 'border-red-500 bg-red-50/70'
                  : 'border-amber-400 bg-amber-50/50'
              }`}
            >
              <div className="flex flex-col items-center gap-3 sm:flex-row">
                {photoPreviewUrl ? (
                  <div className="aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-xl border-2 border-amber-500 bg-white shadow-xs">
                    <img
                      src={photoPreviewUrl}
                      alt={candidateName || 'Preview'}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[4/5] w-20 shrink-0 flex-col items-center justify-center rounded-xl border border-amber-300 bg-white text-amber-800">
                    <Camera className="h-6 w-6" />
                    <span className="mt-1 text-[10px] font-bold">4:5</span>
                  </div>
                )}

                <label className="flex min-h-11 flex-1 cursor-pointer flex-col items-start justify-center gap-1 text-left">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0b2c5d] sm:text-sm">
                    <Upload className="h-4 w-4 text-red-700" />
                    {photoFile
                      ? photoFile.name
                      : lang === 'hi'
                        ? 'युवक / युवती की साफ़ फ़ोटो अपलोड करें * (अनिवार्य)'
                        : 'Upload Candidate Portrait Photo * (Compulsory)'}
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">
                    {lang === 'hi'
                      ? 'सीधा व साफ़ चेहरा दिखने वाला फ़ोटो चुनें (JPG/PNG)। एडमिन सत्यापन के बाद लाइव होगा।'
                      : 'Choose a clear JPG/PNG portrait. Profiles are verified by Admin before going live.'}
                  </span>
                  <input
                    data-testid="matrimonial-photo-input"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handlePhotoChange(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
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
                  placeholder={lang === 'hi' ? 'जैसे: गौरव सिंह / नम्रता ठाकुर (बिना श्री के)' : 'Full name'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जन्मतिथि (दिन / महीना / साल) *' : 'Date of Birth *'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    required
                    aria-label={lang === 'hi' ? 'जन्म दिन' : 'Birth Day'}
                    value={dobDay}
                    onChange={(e) => setDobDay(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold outline-none focus:border-amber-500"
                  >
                    <option value="">{lang === 'hi' ? 'दिन' : 'Day'}</option>
                    {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    aria-label={lang === 'hi' ? 'जन्म महीना' : 'Birth Month'}
                    value={dobMonth}
                    onChange={(e) => setDobMonth(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold outline-none focus:border-amber-500"
                  >
                    <option value="">{lang === 'hi' ? 'महीना' : 'Month'}</option>
                    {[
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
                    ].map(([val, hiLabel, enLabel]) => (
                      <option key={val} value={val}>
                        {lang === 'hi' ? hiLabel : enLabel}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    aria-label={lang === 'hi' ? 'जन्म साल' : 'Birth Year'}
                    value={dobYear}
                    onChange={(e) => setDobYear(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold outline-none focus:border-amber-500"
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
                  {lang === 'hi' ? 'जन्म का समय (AM / PM) *' : 'Birth Time (AM / PM) *'}
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    required
                    aria-label={lang === 'hi' ? 'जन्म घंटा' : 'Birth Hour'}
                    value={birthHour}
                    onChange={(e) => setBirthHour(e.target.value)}
                    className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold outline-none focus:border-amber-500"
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
                    className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold outline-none focus:border-amber-500"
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
                            ? 'bg-[#0b2c5d] text-white shadow-xs'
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
                  {lang === 'hi' ? 'जन्म स्थान (Birth Place) *' : 'Birth Place *'}
                </label>
                <input
                  required
                  maxLength={80}
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  placeholder={lang === 'hi' ? 'जैसे: बुरहानपुर (मप्र)' : 'e.g. Burhanpur (MP)'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi'
                    ? heightUnit === 'inch'
                      ? 'कद / ऊंचाई (इंच में, जैसे 68) *'
                      : 'कद / ऊंचाई (फीट में, जैसे 5.8) *'
                    : heightUnit === 'inch'
                      ? 'Height (in Inches, e.g. 68) *'
                      : 'Height (in Feet, e.g. 5.8) *'}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    required
                    type="number"
                    inputMode="decimal"
                    step={heightUnit === 'inch' ? '1' : '0.1'}
                    min={heightUnit === 'inch' ? '40' : '4.0'}
                    max={heightUnit === 'inch' ? '96' : '7.5'}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder={heightUnit === 'inch' ? '68' : '5.8'}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                  <div className="inline-flex shrink-0 rounded-xl border border-amber-300 bg-amber-50 p-0.5 text-xs font-extrabold">
                    <button
                      type="button"
                      onClick={() => setHeightUnit('inch')}
                      className={`min-h-9 rounded-lg px-2.5 py-1 transition ${
                        heightUnit === 'inch'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-amber-100'
                      }`}
                    >
                      {lang === 'hi' ? 'इंच' : 'Inch'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeightUnit('feet')}
                      className={`min-h-9 rounded-lg px-2.5 py-1 transition ${
                        heightUnit === 'feet'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-amber-100'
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
                  placeholder="गोरा"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'मामा का गोत्र' : 'Mama Gotra'}
                </label>
                <input
                  value={mamaGotra}
                  onChange={(e) => setMamaGotra(e.target.value)}
                  placeholder={lang === 'hi' ? 'उदा. बैस, वत्स' : 'e.g. Bais, Vats'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>{lang === 'hi' ? 'शिक्षा (Education) *' : 'Education *'}</span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    अधिकतम 8 शब्द ({education.length}/60)
                  </span>
                </label>
                <input
                  required
                  maxLength={60}
                  value={education}
                  onChange={(e) => {
                    const val = e.target.value;
                    const words = val.trim().split(/\s+/).filter(Boolean);
                    if (words.length <= 8 || val.length < education.length) {
                      setEducation(val);
                    }
                  }}
                  placeholder={lang === 'hi' ? 'जैसे: बी.ई. (सिविल), एम.बी.ए.' : 'e.g. B.E. (Civil), MBA'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>{lang === 'hi' ? 'व्यवसाय / नौकरी *' : 'Occupation *'}</span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    अधिकतम 8 शब्द ({occupation.length}/60)
                  </span>
                </label>
                <input
                  required
                  maxLength={60}
                  value={occupation}
                  onChange={(e) => {
                    const val = e.target.value;
                    const words = val.trim().split(/\s+/).filter(Boolean);
                    if (words.length <= 8 || val.length < occupation.length) {
                      setOccupation(val);
                    }
                  }}
                  placeholder={lang === 'hi' ? 'जैसे: सॉफ्टवेयर इंजीनियर — पुणे' : 'e.g. Software Engineer, Pune'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  placeholder={lang === 'hi' ? 'श्री ... सिंह' : "Father's Name"}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  placeholder={lang === 'hi' ? 'श्रीमती ...' : "Mother's Name"}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                    placeholder={lang === 'hi' ? 'जिले का नाम लिखें' : 'Enter district name'}
                    className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                )}
              </div>
              {(stateDistricts.length > 0 && selectedDistrict === '__OTHER__') && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === 'hi' ? 'अन्य जिले का नाम *' : 'Other District Name *'}
                  </label>
                  <input
                    required
                    value={customDistrict}
                    onChange={(e) => setCustomDistrict(e.target.value)}
                    placeholder={lang === 'hi' ? 'अपने जिले का नाम लिखें' : 'Enter district'}
                    className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'पूरा पता (शहर / गाँव / वार्ड / मकान नं.) *' : 'Complete Address (City / Village / Ward) *'}
                </label>
                <input
                  required
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder={lang === 'hi' ? 'जैसे: सावतामाली वार्ड, शाहपुर' : 'e.g. Ward No. 9, Shahpur'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={lang === 'hi' ? '10 अंकों का मोबाइल नंबर (अनिवार्य)' : 'Primary mobile number'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi'
                    ? 'अभिभावक संपर्क मोबाइल नंबर 2 (वैकल्पिक)'
                    : 'Guardian Mobile Number 2 (Optional)'}
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  value={contactPhone2}
                  onChange={(e) => setContactPhone2(e.target.value)}
                  placeholder={lang === 'hi' ? 'अतिरिक्त नंबर (वैकल्पिक)' : 'Alternate number (optional)'}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </>
        )}

        {formType === 'meritorious_student' && (
          <>
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3 text-xs font-medium text-blue-900">
              {lang === 'hi'
                ? 'पात्रता: कक्षा 10वीं या 12वीं में 75% या अधिक अंक प्राप्त करने वाले विद्यार्थी (नोट: अभी केवल बुरहानपुर जिले के लिए)।'
                : 'Eligibility: 75% or above in Class 10th or 12th (Currently for Burhanpur District).'}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'विद्यार्थी का नाम *' : 'Student Name *'}
                </label>
                <input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'कक्षा *' : 'Class *'}
                </label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value as '10th' | '12th')}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                >
                  <option value="10th">{lang === 'hi' ? 'कक्षा 10वीं' : 'Class 10th'}</option>
                  <option value="12th">{lang === 'hi' ? 'कक्षा 12वीं' : 'Class 12th'}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'प्राप्त प्रतिशत (न्यूनतम 75%) *' : 'Percentage (Min 75%) *'}
                </label>
                <input
                  required
                  type="number"
                  min={75}
                  max={100}
                  step="0.01"
                  value={percentage}
                  onChange={(e) => setPercentage(e.target.value)}
                  placeholder="86.5"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'विद्यालय का नाम *' : 'School Name *'}
                </label>
                <input
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जिला *' : 'District *'}
                </label>
                <input
                  required
                  value={studentDistrict}
                  onChange={(e) => setStudentDistrict(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'अभिभावक का नाम *' : 'Parent Name *'}
                </label>
                <input
                  required
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'संपर्क मोबाइल नंबर *' : 'Contact Phone *'}
              </label>
              <input
                required
                type="tel"
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs font-bold text-amber-900">
                <Camera className="h-4 w-4" />
                <span>
                  {studentPhotoFile
                    ? studentPhotoFile.name
                    : lang === 'hi'
                      ? 'विद्यार्थी की पासपोर्ट फ़ोटो अपलोड करें'
                      : 'Upload Student Portrait Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setStudentPhotoFile(e.target.files?.[0] || null)}
                />
              </label>

              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs font-bold text-amber-900">
                <Upload className="h-4 w-4" />
                <span>
                  {marksheetFile
                    ? marksheetFile.name
                    : lang === 'hi'
                      ? 'अंकसूची (Marksheet) फोटो अपलोड करें'
                      : 'Upload Marksheet Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setMarksheetFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </>
        )}

        {formType === 'samaj_gaurav' && (
          <>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-950">
              {lang === 'hi'
                ? 'बुरहानपुर जिले में विभिन्न क्षेत्रों में उल्लेखनीय योगदान देकर समाज का गौरव बढ़ाने वाले समाजजनों हेतु नामांकन।'
                : 'Nomination for community members in Burhanpur who have made notable contributions.'}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'नामांकित व्यक्ति का नाम *' : 'Nominee Name *'}
                </label>
                <input
                  required
                  value={nomineeName}
                  onChange={(e) => setNomineeName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'कार्य क्षेत्र (शिक्षा, समाज सेवा, कला आदि) *' : 'Field of Contribution *'}
                </label>
                <input
                  required
                  value={gauravField}
                  onChange={(e) => setGauravField(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जिला / क्षेत्र *' : 'District / Area *'}
                </label>
                <input
                  required
                  value={gauravDistrict}
                  onChange={(e) => setGauravDistrict(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'संपर्क नंबर *' : 'Contact Phone *'}
                </label>
                <input
                  required
                  type="tel"
                  value={gauravPhone}
                  onChange={(e) => setGauravPhone(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'उल्लेखनीय कार्य व उपलब्धियां *' : 'Achievements & Summary *'}
              </label>
              <textarea
                required
                rows={3}
                value={achievements}
                onChange={(e) => setAchievements(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs font-bold text-amber-900">
              <Camera className="h-4 w-4" />
              <span>
                {gauravPhotoFile
                  ? gauravPhotoFile.name
                  : lang === 'hi'
                    ? 'सम्माननीय व्यक्ति की फ़ोटो अपलोड करें (वैकल्पिक)'
                    : 'Upload Nominee Photo (Optional)'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setGauravPhotoFile(e.target.files?.[0] || null)}
              />
            </label>
          </>
        )}

        {formType === 'enquiry' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'आपका नाम *' : 'Your Name *'}
                </label>
                <input
                  required
                  value={enqName}
                  onChange={(e) => setEnqName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'मोबाइल नंबर *' : 'Phone Number *'}
                </label>
                <input
                  required
                  type="tel"
                  value={enqPhone}
                  onChange={(e) => setEnqPhone(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'शहर / ग्राम *' : 'City / Village *'}
                </label>
                <input
                  required
                  value={enqCity}
                  onChange={(e) => setEnqCity(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जुड़ने का उद्देश्य' : 'Purpose'}
                </label>
                <input
                  value={enqInterest}
                  onChange={(e) => setEnqInterest(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'संदेश / विवरण *' : 'Message *'}
              </label>
              <textarea
                required
                rows={3}
                value={enqMessage}
                onChange={(e) => setEnqMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </>
        )}

        {submitError && (
          <div
            role="alert"
            className="space-y-2 rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span>{submitError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const backup =
                  formType === 'matrimonial'
                    ? {
                        formType,
                        gender,
                        candidateName,
                        dobIso,
                        height,
                        complexion,
                        education,
                        occupation,
                        monthlyIncome,
                        gotraOrKul,
                        mamaGotra,
                        fatherName,
                        motherName,
                        address: [fullAddress, effectiveDistrict, selectedState].filter(Boolean).join(', '),
                        contactPhone,
                        contactPhone2,
                        about,
                      }
                    : formType === 'meritorious_student'
                      ? { formType, studentName, className, percentage, schoolName, studentDistrict, parentName, studentPhone }
                      : formType === 'samaj_gaurav'
                        ? { formType, nomineeName, gauravField, gauravDistrict, achievements, gauravPhone }
                        : { formType, enqName, enqPhone, enqCity, enqInterest, enqMessage };
                navigator.clipboard.writeText(JSON.stringify(backup, null, 2));
                setCopiedBackup(true);
                setTimeout(() => setCopiedBackup(false), 2500);
              }}
              className="inline-flex items-center rounded-xl border border-red-300 bg-white px-3 py-1.5 text-[11px] font-extrabold text-red-800 hover:bg-red-100"
            >
              {copiedBackup
                ? lang === 'hi'
                  ? 'बैकअप कॉपी हो गया!'
                  : 'Backup Copied!'
                : lang === 'hi'
                  ? 'प्रविष्टि बैकअप कॉपी करें'
                  : 'Copy Form Backup'}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          data-testid="registration-submit-btn"
          className="min-h-11 w-full rounded-2xl bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-red-800 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
        >
          {submitting
            ? lang === 'hi'
              ? 'जमा हो रहा है...'
              : 'Submitting...'
            : isMasterAdmin && formType === 'matrimonial'
              ? lang === 'hi'
                ? 'सीधे पब्लिश करें (डायरेक्टरी में लाइव)'
                : 'Publish Directly to Directory'
              : t.forms.submitBtn}
        </button>
      </form>
    </div>
  );
}
