import { CheckCircle2, MapPin, Phone, Sparkles, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import sansthaLogo from '../assets/logos/sanstha_primary.png';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { INDIA_STATES_DISTRICTS, getDistrictsForState } from '../data/indiaLocations';
import { KARMA_SEGMENT, OTHER_SEGMENTS } from '../data/organizations';

export function UserOnboardingModal() {
  const { user, needsOnboarding, completeUserOnboarding, signOut } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [district, setDistrict] = useState('Burhanpur');
  const [city, setCity] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [interestedSegment, setInterestedSegment] = useState('karma');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const districts = useMemo(() => getDistrictsForState(stateName), [stateName]);
  const allSegments = useMemo(() => [KARMA_SEGMENT, ...OTHER_SEGMENTS], []);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setPhone(user.phone || '');
    if (user.state) {
      setStateName(user.state);
      const list = getDistrictsForState(user.state);
      setDistrict(user.district && list.includes(user.district) ? user.district : list[0] || '');
    }
    setCity(user.city || '');
    setFullAddress(user.fullAddress || '');
    setInterestedSegment(user.interestedSegment || 'karma');
  }, [user]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (needsOnboarding && !dialog.open) {
      dialog.showModal();
    } else if (!needsOnboarding && dialog.open) {
      dialog.close();
    }
  }, [needsOnboarding]);

  if (!user || !needsOnboarding) return null;

  const handleStateChange = (nextState: string) => {
    setStateName(nextState);
    const nextDistricts = getDistrictsForState(nextState);
    setDistrict(nextDistricts[0] || '');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = displayName.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanCity = city.trim();
    const cleanAddress = fullAddress.trim();

    if (cleanName.length < 2) {
      setError(lang === 'hi' ? 'कृपया अपना पूरा नाम दर्ज करें।' : 'Please enter your full name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setError(
        lang === 'hi'
          ? 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit mobile number.'
      );
      return;
    }
    if (!stateName || !district) {
      setError(
        lang === 'hi'
          ? 'कृपया अपना राज्य और जिला चुनें।'
          : 'Please select your state and district.'
      );
      return;
    }
    if (!cleanCity || !cleanAddress) {
      setError(
        lang === 'hi'
          ? 'कृपया शहर/ग्राम का नाम और पूरा पता भरें।'
          : 'Please enter your city/town name and complete address.'
      );
      return;
    }

    setBusy(true);
    try {
      await completeUserOnboarding({
        displayName: cleanName,
        phone: cleanPhone,
        state: stateName,
        district,
        city: cleanCity,
        fullAddress: cleanAddress,
        interestedSegment,
      });
      if (interestedSegment === 'karma') {
        navigate('/karma/feed');
      } else if (interestedSegment && interestedSegment !== 'sanstha') {
        navigate(`/segment/${interestedSegment}`);
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile details');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="onboarding-modal-title"
      onCancel={(e) => e.preventDefault()}
      className="my-4 w-full max-w-lg rounded-3xl bg-white p-0 shadow-2xl"
    >
      <div className="overflow-hidden rounded-3xl border border-amber-200 bg-white">
        <div className="bg-gradient-to-br from-amber-600 via-orange-600 to-red-800 px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={sansthaLogo}
                alt="SuryaPunj"
                className="h-12 w-12 rounded-full border-2 border-amber-200 bg-white object-contain p-0.5 shadow"
              />
              <div>
                <h2 id="onboarding-modal-title" className="text-base font-extrabold leading-snug sm:text-lg">
                  {lang === 'hi' ? 'सदस्य पंजीयन पूरा करें' : 'Complete Member Registration'}
                </h2>
                <p className="text-xs text-amber-100">
                  {lang === 'hi'
                    ? 'प्रकल्पों में प्रवेश के लिए कृपया अपनी जानकारी भरें'
                    : 'Please complete your details to continue'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
            >
              {lang === 'hi' ? 'लॉगआउट' : 'Sign Out'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[78dvh] space-y-4 overflow-y-auto p-5">
          {/* Verified Email Badge */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
            <div className="min-w-0">
              <span className="block text-[11px] font-bold text-emerald-800">
                {lang === 'hi' ? 'सत्यापित ईमेल (Google Verified)' : 'Verified Email (Google)'}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-800">{user.email}</span>
            </div>
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="onb-name" className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <UserCheck className="h-3.5 w-3.5 text-amber-700" />
              <span>{lang === 'hi' ? 'पूरा नाम / यूज़रनेम *' : 'Full Name / Username *'}</span>
            </label>
            <input
              id="onb-name"
              type="text"
              required
              autoComplete="name"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                setError(null);
              }}
              placeholder={lang === 'hi' ? 'अपना पूरा नाम लिखें' : 'Enter your full name'}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="onb-phone" className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Phone className="h-3.5 w-3.5 text-amber-700" />
              <span>{lang === 'hi' ? 'मोबाइल नंबर *' : 'Mobile Number *'}</span>
            </label>
            <input
              id="onb-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              required
              maxLength={15}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError(null);
              }}
              placeholder={lang === 'hi' ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="onb-state" className="block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'राज्य (State) *' : 'State *'}
              </label>
              <select
                id="onb-state"
                required
                value={stateName}
                onChange={(e) => handleStateChange(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
              >
                {INDIA_STATES_DISTRICTS.map((item) => (
                  <option key={item.state} value={item.state}>
                    {item.state}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="onb-district" className="block text-xs font-bold text-slate-700">
                {lang === 'hi' ? 'जिला (District) *' : 'District *'}
              </label>
              <select
                id="onb-district"
                required
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
              >
                {districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="onb-city" className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-amber-700" />
              <span>{lang === 'hi' ? 'शहर / ग्राम का नाम *' : 'City / Town / Village *'}</span>
            </label>
            <input
              id="onb-city"
              type="text"
              required
              autoComplete="address-level2"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setError(null);
              }}
              placeholder={lang === 'hi' ? 'जैसे: शाहपुर / बुरहानपुर / इंदौर' : 'e.g. Shahpur / Burhanpur / Indore'}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="onb-address" className="block text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'पूरा पता (Complete Address) *' : 'Complete Address *'}
            </label>
            <textarea
              id="onb-address"
              required
              rows={2}
              autoComplete="street-address"
              value={fullAddress}
              onChange={(e) => {
                setFullAddress(e.target.value);
                setError(null);
              }}
              placeholder={
                lang === 'hi'
                  ? 'मकान नं., वार्ड/मोहल्ला, रोड, पिनकोड सहित पूरा पता लिखें'
                  : 'House no., ward/street, landmark, PIN code'
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="onb-prakalp" className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              <span>
                {lang === 'hi'
                  ? 'आप किस प्रकल्प से जुड़ना चाहते हैं? *'
                  : 'Which Prakalp / Initiative do you want to join? *'}
              </span>
            </label>
            <select
              id="onb-prakalp"
              required
              value={interestedSegment}
              onChange={(e) => setInterestedSegment(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600"
            >
              {allSegments.map((seg) => (
                <option key={seg.id} value={seg.id}>
                  {lang === 'hi' ? seg.nameHi : seg.nameEn}
                </option>
              ))}
              <option value="sanstha">
                {lang === 'hi'
                  ? 'जयतु सूर्य पुंज मुख्य संस्था (सामान्य सदस्यता)'
                  : 'Jayatu Surya Punj Main Sanstha (General Membership)'}
              </option>
            </select>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-12 w-full rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-red-800 px-4 py-3 text-sm font-extrabold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
          >
            {busy
              ? lang === 'hi'
                ? 'सहेजा जा रहा है...'
                : 'Saving...'
              : lang === 'hi'
                ? 'जानकारी सेव करें और आगे बढ़ें'
                : 'Save & Continue'}
          </button>
        </form>
      </div>
    </dialog>
  );
}
