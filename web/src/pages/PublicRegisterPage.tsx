import { ArrowLeft, Calendar, CheckCircle2, Globe, LogIn, MapPin, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import sansthaLogo from '../assets/logos/sanstha_primary.png';
import { RegistrationFormPanel } from '../components/RegistrationFormPanel';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { SubmissionType } from '../types/models';

const VALID_TYPES: SubmissionType[] = ['matrimonial', 'meritorious_student', 'samaj_gaurav', 'enquiry'];

export function PublicRegisterPage() {
  const { lang, setLang } = useLanguage();
  const { user, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const [skippedLogin, setSkippedLogin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const requestedType = searchParams.get('type') as SubmissionType | null;
  const initialType: SubmissionType =
    requestedType && VALID_TYPES.includes(requestedType) ? requestedType : 'matrimonial';

  const handleOptionalSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-In cancelled');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#fdf8eb] text-slate-900">
      {/* Clean Shareable Public Header */}
      <header className="sticky top-0 z-30 border-b border-amber-300/70 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2.5">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img src={sansthaLogo} alt="SuryaPunj" className="h-9 w-9 shrink-0 rounded-full object-contain" />
            <div className="min-w-0">
              <div className="truncate text-xs font-black text-[#0b2c5d] sm:text-sm">
                {lang === 'hi'
                  ? 'जयतु सूर्य पुंज संस्था • त्वरित पंजीयन पोर्टल'
                  : 'Jayatu Surya Punj • Quick Registration Portal'}
              </div>
              <div className="truncate text-[10px] font-semibold text-amber-800 sm:text-[11px]">
                {lang === 'hi' ? 'कर्म • क्षत्रिय राजपूत एकता सम्मेलन 2026' : 'Karm • Kshatriya Rajput Ekta Sammelan 2026'}
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'EN' : 'हिं'}</span>
            </button>
            <Link
              to="/karma/directory"
              className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#0b2c5d]/25 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0b2c5d] hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'डायरेक्टरी देखें' : 'View Directory'}</span>
              <span className="sm:hidden">{lang === 'hi' ? 'डायरेक्टरी' : 'Directory'}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 py-5 pb-12">
        {/* Royal Heritage Event Hero Strip */}
        <section className="overflow-hidden rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] p-5 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-0.5 text-[11px] font-extrabold text-amber-200">
              <Sparkles className="h-3 w-3" />
              {lang === 'hi' ? 'सरल एवं निःशुल्क ऑनलाइन पंजीयन' : 'Simple & Direct Online Registration'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-amber-100">
              <Calendar className="h-3 w-3" />
              {lang === 'hi' ? '13 दिसंबर 2026 • प्रातः 8:00 बजे' : '13 Dec 2026 • 8:00 AM'}
            </span>
          </div>

          <h1 className="mt-2.5 text-lg font-black tracking-wide text-amber-300 sm:text-2xl">
            {lang === 'hi'
              ? 'क्षत्रिय राजपूत एकता सम्मेलन 2026 — सीधा पंजीयन फॉर्म'
              : 'Kshatriya Rajput Ekta Sammelan 2026 — Direct Registration'}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-100">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              {lang === 'hi'
                ? 'स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर, जिला बुरहानपुर (म.प्र.)'
                : 'Swastik Mangal Parisar, Shahpur, Dist. Burhanpur (M.P.)'}
            </span>
          </p>
        </section>

        {/* Optional Google Login / Skip Login Bar */}
        <section
          data-testid="public-auth-choice-banner"
          className="rounded-3xl border border-amber-300/80 bg-white p-4 shadow-xs"
        >
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-emerald-800">
                <UserCheck className="h-4 w-4 text-emerald-700" />
                <span>
                  {lang === 'hi'
                    ? `लॉगिन सत्यापित: ${user.displayName} (${user.email})`
                    : `Signed in as: ${user.displayName} (${user.email})`}
                </span>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                {lang === 'hi' ? 'खाते से जुड़ा पंजीयन' : 'Linked Account'}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#0b2c5d] sm:text-sm">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  <span>
                    {lang === 'hi'
                      ? 'बिना लॉगिन सीधे पंजीयन करें (अथवा वैकल्पिक Google लॉगिन)'
                      : 'Register Directly Without Login (or Optional Google Sign-In)'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {skippedLogin
                    ? lang === 'hi'
                      ? 'गेस्ट मोड सक्रिय — आप सीधे नीचे फॉर्म भरकर सबमिट कर सकते हैं।'
                      : 'Guest mode active — fill the form below and submit directly.'
                    : lang === 'hi'
                      ? 'लॉगिन पूरी तरह वैकल्पिक है। यदि लॉगिन नहीं करना चाहते तो सीधे नीचे विषय चुनें।'
                      : 'Login is 100% optional. Skip below to submit your entry right away.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!skippedLogin && (
                  <button
                    type="button"
                    data-testid="skip-login-btn"
                    onClick={() => setSkippedLogin(true)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{lang === 'hi' ? 'बिना लॉगिन आगे बढ़ें' : 'Skip Login & Fill Form'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleOptionalSignIn}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#0b2c5d]/25 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b2c5d] hover:bg-slate-50 disabled:opacity-60"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>
                    {signingIn
                      ? lang === 'hi'
                        ? 'लॉगिन हो रहा है...'
                        : 'Signing in...'
                      : lang === 'hi'
                        ? 'Google लॉगिन (वैकल्पिक)'
                        : 'Google Sign-In (Optional)'}
                  </span>
                </button>
              </div>
            </div>
          )}
          {authError && <p className="mt-2 text-xs font-semibold text-red-700">{authError}</p>}
        </section>

        {/* Shared Interactive Registration Panel */}
        <RegistrationFormPanel allowGuest forcePending initialType={initialType} requirePhotoForMatrimonial />
      </main>
    </div>
  );
}
