import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { TopBar } from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  flushPendingOutbox,
  getPendingOutboxCount,
  subscribeOutboxChanges,
} from '../lib/storeService';

export function KarmaLayout() {
  const { user, loading, openLoginModal, firestoreQuotaLimited } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [pendingOutboxCount, setPendingOutboxCount] = useState<number>(() => getPendingOutboxCount());
  const [syncingOutbox, setSyncingOutbox] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeOutboxChanges(() => {
      setPendingOutboxCount(getPendingOutboxCount());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user || firestoreQuotaLimited || pendingOutboxCount === 0) return;
    void flushPendingOutbox();
  }, [user, firestoreQuotaLimited, pendingOutboxCount]);

  const handleManualSync = async () => {
    setSyncingOutbox(true);
    setSyncStatusMsg(null);
    try {
      const res = await flushPendingOutbox();
      if (res.synced > 0 && res.remaining === 0) {
        setSyncStatusMsg(
          lang === 'hi'
            ? `${res.synced} पेंडिंग रिकॉर्ड सफलतापूर्वक सर्वर पर सिंक हो गए।`
            : `Synced ${res.synced} pending record(s) to server.`
        );
      } else if (res.remaining > 0) {
        setSyncStatusMsg(
          lang === 'hi'
            ? `सर्वर कोटा अभी उपलब्ध नहीं है (${res.remaining} रिकॉर्ड सुरक्षित कतार में हैं)।`
            : `Server quota still unavailable (${res.remaining} record(s) safely queued).`
        );
      }
    } finally {
      setSyncingOutbox(false);
    }
  };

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
        {pendingOutboxCount > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-950 shadow-xs">
            <span>
              {lang === 'hi'
                ? `${pendingOutboxCount} नई/अपडेट की गई एंट्री लोकल में सुरक्षित हैं और सर्वर से सिंक होने के लिए कतार में हैं।`
                : `${pendingOutboxCount} new/updated entry(s) saved locally and queued for server sync.`}
            </span>
            <button
              type="button"
              disabled={syncingOutbox}
              onClick={() => void handleManualSync()}
              className="rounded-xl bg-[#0b2c5d] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#133c7a] disabled:opacity-50"
            >
              {syncingOutbox
                ? lang === 'hi'
                  ? 'सिंक हो रहा है...'
                  : 'Syncing...'
                : lang === 'hi'
                  ? 'अभी सिंक करें'
                  : 'Sync Now'}
            </button>
          </div>
        )}
        {syncStatusMsg && (
          <div className="mb-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-950 shadow-xs">
            {syncStatusMsg}
          </div>
        )}
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
