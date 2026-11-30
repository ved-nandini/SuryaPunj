import { ArrowLeft, Globe, LogIn, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import sansthaLogo from '../assets/logos/sanstha_primary.png';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface TopBarProps {
  title?: string;
  showBack?: boolean;
  backTo?: string;
}

export function TopBar({ title, showBack = false, backTo = '/' }: TopBarProps) {
  const { lang, toggleLang, t } = useLanguage();
  const { user, openLoginModal, isKarmaAdmin, isMasterAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/90 backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack ? (
            <button
              type="button"
              onClick={() => navigate(backTo)}
              className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.backHome}</span>
            </button>
          ) : (
            <img
              src={sansthaLogo}
              alt="SuryaPunj"
              className="h-9 w-9 shrink-0 rounded-full border border-amber-200 bg-white object-contain p-0.5"
            />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-sm font-extrabold tracking-tight text-amber-950 sm:text-base">
              {title || t.appTitle}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {(isKarmaAdmin || isMasterAdmin) && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="flex items-center gap-1 rounded-full bg-red-800 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-red-900"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isMasterAdmin ? 'Master' : 'Admin'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle language"
            className="flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
          >
            <Globe className="h-3.5 w-3.5 text-amber-700" />
            <span>{lang === 'hi' ? 'EN' : 'हिंदी'}</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => navigate('/karma/profile')}
              className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-white py-1 pl-1 pr-2.5 shadow-sm transition hover:border-amber-400"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-[11px] font-bold text-white">
                  {user.displayName.charAt(0)}
                </span>
              )}
              <span className="hidden max-w-24 truncate text-xs font-semibold text-slate-700 sm:inline">
                {user.displayName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openLoginModal()}
              className="flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'लॉगिन' : 'Login'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
