import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { TopBar } from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function KarmaLayout() {
  const { user, loading, openLoginModal, firestoreQuotaLimited } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      openLoginModal();
    }
  }, [loading, user, openLoginModal]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-sanstha-pattern">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh bg-sanstha-pattern">
        <TopBar showBack title={lang === 'hi' ? 'कर्म — लॉगिन आवश्यक' : 'Karm — Sign In Required'} />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="rounded-3xl border border-amber-200 bg-white p-6 shadow-md">
            <h2 className="text-lg font-extrabold text-slate-800">
              {lang === 'hi' ? 'आगे बढ़ने के लिए Google लॉगिन करें' : 'Sign in with Google to continue'}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {lang === 'hi'
                ? 'कर्म प्रकल्प में प्रवेश के लिए एक बार Google लॉगिन आवश्यक है।'
                : 'One-time Google Sign-In is required before entering the Karm portal.'}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="rounded-2xl bg-amber-600 px-4 py-3 text-sm font-bold text-white shadow hover:bg-amber-700"
              >
                {lang === 'hi' ? 'लॉगिन विकल्प खोलें' : 'Open Sign-In'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                {lang === 'hi' ? 'होम पर वापस जाएं' : 'Back to Home'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-sanstha-pattern pb-24 md:pb-10">
      <TopBar
        showBack
        backTo="/"
        title={lang === 'hi' ? 'कर्म • क्षत्रिय राजपूत एकता सम्मेलन' : 'Karm • Kshatriya Rajput Ekta Sammelan'}
      />
      <main className="mx-auto max-w-6xl px-3.5 pt-4 sm:px-6">
        {firestoreQuotaLimited && (
          <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 shadow-xs">
            {lang === 'hi'
              ? 'आप सफलतापूर्वक लॉगिन हैं। सर्वर डेटाबेस की दैनिक फ्री रीड सीमा पूरी होने के कारण अभी कैश्ड/लोकल प्रोफ़ाइल दिखाई जा रही है — सीमा रीसेट होते ही लाइव डेटा स्वतः सिंक हो जाएगा।'
              : 'You are signed in. Live database daily read quota is currently exhausted, so cached/session profile data is active until quota resets.'}
          </div>
        )}
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
