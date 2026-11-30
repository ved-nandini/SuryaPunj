import { ArrowLeft, Globe, Home, LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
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
              className="flex min-h-11 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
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

        <nav aria-label="Primary Header Navigation" className="hidden items-center gap-2 md:flex">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                isActive ? 'bg-amber-100 text-amber-950' : 'text-slate-700 hover:bg-amber-50'
              }`
            }
          >
            <Home className="h-3.5 w-3.5" />
            <span>{t.backHome}</span>
          </NavLink>
          <NavLink
            to="/karma/feed"
            className={({ isActive }) =>
              `inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                isActive ? 'bg-amber-100 text-amber-950' : 'text-slate-700 hover:bg-amber-50'
              }`
            }
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{lang === 'hi' ? 'कर्मा' : 'Karma'}</span>
          </NavLink>
          <NavLink
            to="/segment/sea"
            className={({ isActive }) =>
              `inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                isActive ? 'bg-amber-100 text-amber-950' : 'text-slate-700 hover:bg-amber-50'
              }`
            }
          >
            <span>SEA</span>
          </NavLink>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {(isKarmaAdmin || isMasterAdmin) && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="flex min-h-11 items-center gap-1 rounded-full bg-red-800 px-3 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-red-900"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isMasterAdmin ? 'Master' : 'Admin'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle language"
            className="flex min-h-11 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
          >
            <Globe className="h-3.5 w-3.5 text-amber-700" />
            <span>{lang === 'hi' ? 'EN' : 'हिंदी'}</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => navigate('/karma/profile')}
              className="flex min-h-11 items-center gap-1.5 rounded-full border border-amber-200 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition hover:border-amber-400"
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
              className="flex min-h-11 items-center gap-1 rounded-full bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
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
