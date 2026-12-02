import { Award, CheckCircle2, GraduationCap, HeartHandshake, MessageSquareHeart, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { fileToUploadUrl, submitKarmaForm } from '../../lib/storeService';
import type { SubmissionType, SubmitterRelation } from '../../types/models';

export function KarmaFormsPage() {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const [formType, setFormType] = useState<SubmissionType>('matrimonial');
  const [submitting, setSubmitting] = useState(false);
  const [successRef, setSuccessRef] = useState<string | null>(null);

  // Matrimonial state
  const [relation, setRelation] = useState<SubmitterRelation>('father');
  const [gender, setGender] = useState<'groom' | 'bride'>('groom');
  const [candidateName, setCandidateName] = useState('');
  const [dobOrAge, setDobOrAge] = useState('');
  const [height, setHeight] = useState('');
  const [complexion, setComplexion] = useState('गोरा');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [gotraOrKul, setGotraOrKul] = useState('');
  const [mamaGotra, setMamaGotra] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [cityState, setCityState] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [about, setAbout] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  // Meritorious student state
  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState<'10th' | '12th'>('12th');
  const [percentage, setPercentage] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [studentDistrict, setStudentDistrict] = useState('बुरहानपुर');
  const [parentName, setParentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [marksheetFile, setMarksheetFile] = useState<File | null>(null);

  // Samaj Gaurav state
  const [nomineeName, setNomineeName] = useState('');
  const [gauravField, setGauravField] = useState('');
  const [gauravDistrict, setGauravDistrict] = useState('बुरहानपुर');
  const [achievements, setAchievements] = useState('');
  const [gauravPhone, setGauravPhone] = useState('');

  // General enquiry state
  const [enqName, setEnqName] = useState(user?.displayName || '');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqCity, setEnqCity] = useState('');
  const [enqInterest, setEnqInterest] = useState('सम्मेलन सहयोग / स्वयंसेवक');
  const [enqMessage, setEnqMessage] = useState('');

  const categories: { id: SubmissionType; label: string; icon: typeof HeartHandshake }[] = [
    { id: 'matrimonial', label: t.forms.categories.matrimonial, icon: HeartHandshake },
    { id: 'meritorious_student', label: t.forms.categories.meritorious_student, icon: GraduationCap },
    { id: 'samaj_gaurav', label: t.forms.categories.samaj_gaurav, icon: Award },
    { id: 'enquiry', label: t.forms.categories.enquiry, icon: MessageSquareHeart },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setSuccessRef(null);

    try {
      if (formType === 'matrimonial') {
        let photoUrl: string | undefined;
        if (photoFile) {
          photoUrl = await fileToUploadUrl(
            photoFile,
            `karma/uploads/${user.uid}/biodata/${Date.now()}_${photoFile.name}`
          );
        }
        const res = await submitKarmaForm({
          formType,
          submittedByUid: user.uid,
          submittedByEmail: user.email,
          submittedByName: user.displayName,
          matrimonial: {
            submittedByRelation: relation,
            gender,
            candidateName,
            dobOrAge,
            height,
            complexion: complexion.trim() || undefined,
            education,
            occupation,
            monthlyIncome: monthlyIncome.trim() || undefined,
            gotraOrKul,
            mamaGotra: mamaGotra.trim() || undefined,
            fatherName,
            motherName: motherName.trim() || '—',
            cityState,
            contactPhone,
            about,
            photoUrl,
          },
        });
        setSuccessRef(res.refCode);
        setCandidateName('');
        setDobOrAge('');
        setEducation('');
        setOccupation('');
        setMonthlyIncome('');
        setGotraOrKul('');
        setMamaGotra('');
        setAbout('');
        setPhotoFile(null);
      } else if (formType === 'meritorious_student') {
        let marksheetUrl: string | undefined;
        if (marksheetFile) {
          marksheetUrl = await fileToUploadUrl(
            marksheetFile,
            `karma/uploads/${user.uid}/marksheet/${Date.now()}_${marksheetFile.name}`
          );
        }
        const res = await submitKarmaForm({
          formType,
          submittedByUid: user.uid,
          submittedByEmail: user.email,
          submittedByName: user.displayName,
          studentAward: {
            studentName,
            className,
            percentage: Number(percentage),
            schoolName,
            district: studentDistrict,
            parentName,
            contactPhone: studentPhone,
            marksheetUrl,
          },
        });
        setSuccessRef(res.refCode);
        setStudentName('');
        setPercentage('');
        setSchoolName('');
        setMarksheetFile(null);
      } else if (formType === 'samaj_gaurav') {
        const res = await submitKarmaForm({
          formType,
          submittedByUid: user.uid,
          submittedByEmail: user.email,
          submittedByName: user.displayName,
          samajGaurav: {
            nomineeName,
            field: gauravField,
            district: gauravDistrict,
            achievements,
            contactPhone: gauravPhone,
          },
        });
        setSuccessRef(res.refCode);
        setNomineeName('');
        setAchievements('');
      } else {
        const res = await submitKarmaForm({
          formType,
          submittedByUid: user.uid,
          submittedByEmail: user.email,
          submittedByName: user.displayName,
          enquiry: {
            fullName: enqName,
            phone: enqPhone,
            city: enqCity,
            interest: enqInterest,
            message: enqMessage,
          },
        });
        setSuccessRef(res.refCode);
        setEnqMessage('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{t.forms.heading}</h2>
        <p className="mt-0.5 text-xs text-slate-500">{t.forms.subtext}</p>

        {/* 4 Category Pills */}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = formType === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFormType(cat.id);
                  setSuccessRef(null);
                }}
                className={`flex items-center gap-2 rounded-2xl border p-2.5 text-left text-xs font-bold transition ${
                  active
                    ? 'border-amber-500 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-950 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-amber-600' : 'text-slate-400'}`} />
                <span className="leading-tight">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {successRef && (
        <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 shadow-sm">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <h3 className="text-sm font-extrabold">{t.forms.submitSuccessTitle}</h3>
              <p className="mt-0.5 text-xs text-emerald-800">{t.forms.submitSuccessDesc}</p>
              <span className="mt-2 inline-block rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-emerald-900 shadow-xs">
                Ref ID: {successRef}
              </span>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
        {formType === 'matrimonial' && (
          <>
            <div className="rounded-2xl bg-amber-50/70 p-3">
              <label className="mb-1.5 block text-xs font-extrabold text-amber-950">
                {lang === 'hi' ? 'आप किस रूप में जानकारी भर रहे हैं?' : 'Submitting on behalf of'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['self', 'father', 'mother', 'relative'] as SubmitterRelation[]).map((rel) => (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => setRelation(rel)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-bold ${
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
                className={`rounded-xl border py-2.5 text-xs font-extrabold ${
                  gender === 'groom'
                    ? 'border-red-800 bg-red-800 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {lang === 'hi' ? 'युवक (वर)' : 'Groom (Male)'}
              </button>
              <button
                type="button"
                onClick={() => setGender('bride')}
                className={`rounded-xl border py-2.5 text-xs font-extrabold ${
                  gender === 'bride'
                    ? 'border-red-800 bg-red-800 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {lang === 'hi' ? 'युवती (वधू)' : 'Bride (Female)'}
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जन्मतिथि / आयु *' : 'DOB / Age *'}
                </label>
                <input
                  required
                  value={dobOrAge}
                  onChange={(e) => setDobOrAge(e.target.value)}
                  placeholder={lang === 'hi' ? 'उदा. 25 वर्ष (12/04/2001)' : 'e.g. 25 yrs (12/04/2001)'}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'ऊंचाई (कद)' : 'Height'}
                </label>
                <input
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="5.8 फीट"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'रंग (Complexion)' : 'Complexion'}
                </label>
                <input
                  value={complexion}
                  onChange={(e) => setComplexion(e.target.value)}
                  placeholder="गोरा"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'शिक्षा (Education) *' : 'Education *'}
                </label>
                <input
                  required
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'व्यवसाय / नौकरी *' : 'Occupation *'}
                </label>
                <input
                  required
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'माता का नाम' : "Mother's Name"}
                </label>
                <input
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder={lang === 'hi' ? 'माता का नाम (अथवा —)' : "Mother's Name (or —)"}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'शहर व राज्य *' : 'City & State *'}
                </label>
                <input
                  required
                  value={cityState}
                  onChange={(e) => setCityState(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'संपर्क मोबाइल नंबर *' : 'Contact Mobile *'}
                </label>
                <input
                  required
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs font-bold text-amber-900">
              <Upload className="h-4 w-4" />
              <span>
                {photoFile
                  ? photoFile.name
                  : lang === 'hi'
                    ? 'फोटो अपलोड करें (वैकल्पिक)'
                    : 'Upload Photo (Optional)'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              />
            </label>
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'कक्षा *' : 'Class *'}
                </label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value as '10th' | '12th')}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs font-bold text-amber-900">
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'जुड़ने का उद्देश्य' : 'Purpose'}
                </label>
                <input
                  value={enqInterest}
                  onChange={(e) => setEnqInterest(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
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

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-gradient-to-r from-amber-600 to-red-800 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
        >
          {submitting ? (lang === 'hi' ? 'जमा हो रहा है...' : 'Submitting...') : t.forms.submitBtn}
        </button>
      </form>
    </div>
  );
}
