import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import sansthaLogo from '../assets/logos/sanstha_primary.png';
import { getStaffAdminLandingRoute, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { isStagingReadOnly, isStagingRestricted } from '../lib/firebase';

export function AuthGateModal() {
  const { loginModalOpen, closeLoginModal, signInWithGoogle, signInPreviewEmail, isPreviewMode } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewEmail, setPreviewEmail] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (loginModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!loginModalOpen && dialog.open) {
      dialog.close();
    }
  }, [loginModalOpen]);

  const handleClose = () => {
    setError(null);
    closeLoginModal();
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      const profile = await signInWithGoogle();
      if (profile && profile.role !== 'user') {
        navigate(getStaffAdminLandingRoute(profile), { replace: true });
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const rawMsg = err instanceof Error ? err.message : 'Google Sign-In failed';
      if (code === 'auth/internal-error' || /auth\/internal-error/i.test(rawMsg)) {
        setError(
          lang === 'hi'
            ? 'Google लॉगिन सर्वर से ब्लॉक हुआ (Firebase App Check लागू है)। कृपया Firebase Console → App Check → APIs में Firebase Authentication को Unenforce करें।'
            : 'Google Sign-In blocked by Firebase App Check (auth/internal-error). Please set Firebase Authentication App Check to Unenforced in Firebase Console.'
        );
      } else {
        setError(rawMsg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!previewEmail.trim()) return;
    signInPreviewEmail(previewEmail.trim());
    setPreviewEmail('');
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="auth-gate-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="w-full max-w-md rounded-3xl bg-white p-0 shadow-2xl"
    >
      <div className="relative overflow-hidden rounded-3xl border border-amber-200 bg-white">
        <div className="bg-gradient-to-br from-amber-600 via-orange-600 to-red-800 px-6 pb-6 pt-5 text-white">
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.cancel}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-3">
            <img
              src={sansthaLogo}
              alt="Jayatu Surya Punj"
              className="h-14 w-14 rounded-full border-2 border-amber-200 bg-white object-contain p-0.5 shadow-md"
            />
            <div>
              <h1 id="auth-gate-title" className="text-lg font-bold leading-snug">
                {t.signInGateTitle}
              </h1>
              <p className="text-xs text-amber-100">जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm leading-relaxed text-slate-600">{t.signInGateDesc}</p>

          {isStagingRestricted && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
              {isStagingReadOnly
                ? lang === 'hi'
                  ? 'प्रतिबंधित स्टैगिंग (/testing/): सिंथेटिक रीड-ओनली मोड सक्रिय है। भुगतान, अपलोड व डेटा बदलाव अक्षम हैं।'
                  : 'Restricted Staging (/testing/): Synthetic read-only mode active. Payments, uploads, and Production writes are disabled.'
                : lang === 'hi'
                  ? 'प्रतिबंधित स्टैगिंग परिवेश: केवल अधिकृत परीक्षक व सिंथेटिक खाते मान्य हैं। सार्वजनिक पंजीकरण बंद है।'
                  : 'Restricted Staging Environment: Authorized testers & synthetic test accounts only. Public registration is disabled.'}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {!isPreviewMode ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:border-amber-400 hover:bg-amber-50/50 active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{t.signInWithGoogle}</span>
            </button>
          ) : (
            <form onSubmit={handlePreviewSubmit} className="space-y-3">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                {t.previewModeNote}
              </div>

              <div>
                <label htmlFor="preview-google-email" className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'hi' ? 'अपना Google ईमेल दर्ज करें' : 'Enter your Google Email'}
                </label>
                <input
                  id="preview-google-email"
                  type="email"
                  required
                  value={previewEmail}
                  onChange={(e) => setPreviewEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:border-amber-400 hover:bg-amber-50/50 active:scale-[0.99]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{t.signInWithGoogle}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
