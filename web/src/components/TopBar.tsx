import {
  ArrowLeft,
  BookUser,
  ClipboardList,
  Globe,
  LogIn,
  Newspaper,
  PlaySquare,
  ShieldCheck,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();
  const isKarmaRoute = location.pathname.startsWith('/karma');

  const webHeaderNavItems = [
    { to: '/karma/feed', label: t.tabs.feed, icon: Newspaper },
    { to: '/karma/videos', label: t.tabs.videos, icon: PlaySquare },
    { to: '/karma/forms', label: t.tabs.forms, icon: ClipboardList },
    { to: '/karma/directory', label: t.tabs.directory, icon: BookUser },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack ? (
            <button
              type="button"
              onClick={() => navigate(backTo)}
              className="flex min-h-11 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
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

        {user && isKarmaRoute && (
          <nav
            data-testid="desktop-primary-nav"
            aria-label="Primary Header Navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {webHeaderNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                      isActive
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          {(isKarmaAdmin || isMasterAdmin) && (
            <button
              type="button"
              aria-label={isMasterAdmin ? 'Master Admin Panel' : 'Admin Panel'}
              onClick={() => navigate('/admin')}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full bg-red-800 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-red-900"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isMasterAdmin ? 'Master' : 'Admin'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle language"
            className="flex min-h-11 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
          >
            <Globe className="h-3.5 w-3.5 text-amber-700" />
            <span>{lang === 'hi' ? 'EN' : 'हिंदी'}</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => navigate('/karma/profile')}
              data-testid="desktop-profile-link"
              className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-amber-200 bg-white py-1 px-2 sm:pl-1.5 sm:pr-3 shadow-sm transition hover:border-amber-400"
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
              <span className="hidden max-w-28 truncate text-xs font-semibold text-slate-700 sm:inline">
                {user.displayName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openLoginModal()}
              className="flex min-h-11 items-center gap-1 rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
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
