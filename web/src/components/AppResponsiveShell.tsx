import {
  ArrowLeft,
  BookUser,
  Building2,
  ChevronDown,
  ClipboardList,
  Globe,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  PlaySquare,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import sansthaLogo from '../assets/logos/sanstha_primary.png';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { KARMA_SEGMENT, OTHER_SEGMENTS } from '../data/organizations';
import { isStagingEnv, isStagingReadOnly } from '../lib/firebase';

export interface AppResponsiveShellProps {
  title?: string;
  showBack?: boolean;
  backTo?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
}

export function AppResponsiveShell({
  title,
  showBack = false,
  backTo = '/',
  maxWidthClass = 'max-w-5xl',
  children,
}: AppResponsiveShellProps) {
  const { lang, toggleLang, t } = useLanguage();
  const { user, openLoginModal, isKarmaAdmin, isMasterAdmin, isStaffOrAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [openMenu, setOpenMenu] = useState<{
    kind: 'karma' | 'prakalp' | 'more';
    path: string;
  } | null>(null);

  const karmaMenuOpen = openMenu?.kind === 'karma' && openMenu.path === location.pathname;
  const prakalpMenuOpen = openMenu?.kind === 'prakalp' && openMenu.path === location.pathname;
  const mobileMoreOpen = openMenu?.kind === 'more' && openMenu.path === location.pathname;

  const karmaDropdownRef = useRef<HTMLDivElement>(null);
  const prakalpDropdownRef = useRef<HTMLDivElement>(null);
  const karmaMenuId = useId();
  const prakalpMenuId = useId();

  const isKarmaRoute = location.pathname.startsWith('/karma');

  const karmaSubItems: NavItem[] = [
    { to: '/karma/feed', label: t.tabs.feed, icon: Home },
    { to: '/karma/videos', label: t.tabs.videos, icon: PlaySquare },
    { to: '/karma/forms', label: t.tabs.forms, icon: ClipboardList },
    { to: '/karma/directory', label: t.tabs.directory, icon: BookUser },
    { to: '/karma/profile', label: t.tabs.profile, icon: UserCircle2 },
  ];

  const seaSegment = OTHER_SEGMENTS.find((s) => s.id === 'sea');
  const mothersLapSegment = OTHER_SEGMENTS.find((s) => s.id === 'mothers-lap');

  const prakalpItems = [
    {
      id: 'karma',
      to: '/karma/feed',
      label: lang === 'hi' ? KARMA_SEGMENT.nameHi : KARMA_SEGMENT.nameEn,
      shortLabel: lang === 'hi' ? 'कर्मा' : 'Karma',
    },
    {
      id: 'sea',
      to: '/segment/sea',
      label: lang === 'hi' ? seaSegment?.nameHi || 'SEA' : seaSegment?.nameEn || 'SEA',
      shortLabel: 'SEA',
    },
    {
      id: 'mothers-lap',
      to: '/segment/mothers-lap',
      label:
        lang === 'hi'
          ? mothersLapSegment?.nameHi || "Mother's Lap"
          : mothersLapSegment?.nameEn || "Mother's Lap",
      shortLabel: lang === 'hi' ? 'मदर्स लैप' : "Mother's Lap",
    },
  ];

  // Close desktop dropdowns on Escape or outside click
  useEffect(() => {
    if (!karmaMenuOpen && !prakalpMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (karmaMenuOpen && karmaDropdownRef.current && !karmaDropdownRef.current.contains(target)) {
        setOpenMenu(null);
      }
      if (
        prakalpMenuOpen &&
        prakalpDropdownRef.current &&
        !prakalpDropdownRef.current.contains(target)
      ) {
        setOpenMenu(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [karmaMenuOpen, prakalpMenuOpen]);

  // Close mobile More drawer on Escape
  useEffect(() => {
    if (!mobileMoreOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMoreOpen]);

  const handleProtectedNavigate = (to: string) => {
    setOpenMenu(null);
    if (!user && to.startsWith('/karma')) {
      openLoginModal(() => navigate(to));
      return;
    }
    navigate(to);
  };

  // Mobile bottom navigation items (max 5 items: 4 primary + More sheet trigger)
  const mobileBottomItems: NavItem[] = isKarmaRoute
    ? [
        { to: '/karma/feed', label: t.tabs.feed, icon: Home },
        { to: '/karma/videos', label: t.tabs.videos, icon: PlaySquare },
        { to: '/karma/forms', label: t.tabs.forms, icon: ClipboardList },
        { to: '/karma/directory', label: t.tabs.directory, icon: BookUser },
      ]
    : [
        { to: '/', label: t.backHome, icon: Home },
        { to: '/karma/feed', label: lang === 'hi' ? 'कर्मा' : 'Karma', icon: Sparkles },
        { to: '/segment/sea', label: 'SEA', icon: Building2 },
        { to: '/karma/profile', label: t.tabs.profile, icon: UserCircle2 },
      ];

  return (
    <div className="min-h-dvh bg-sanstha-pattern">
      {/* Top Header: Compact on mobile, full horizontal primary nav + dropdowns on tablet/desktop */}
      <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/95 backdrop-blur-md pt-safe">
        {isStagingEnv && (
          <div
            role="status"
            data-testid="staging-banner"
            className="border-b border-red-900/20 bg-red-700 px-3 py-1 text-center text-[11px] font-extrabold tracking-wide text-white"
          >
            {isStagingReadOnly
              ? 'STAGING (/testing/) • SYNTHETIC READ-ONLY SANDBOX • PRODUCTION UNTOUCHED'
              : 'STAGING ENVIRONMENT • SYNTHETIC TEST DATA ONLY • NOT PRODUCTION (suryapunj.org)'}
          </div>
        )}
        <div
          className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-3 px-3 py-2.5 sm:px-5`}
        >
          {/* Left: Brand / Back */}
          <div className="flex min-w-0 items-center gap-2.5">
            {showBack && (
              <button
                type="button"
                onClick={() => navigate(backTo)}
                className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 md:hidden"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t.backHome}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex min-h-11 min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
            >
              <img
                src={sansthaLogo}
                alt="SuryaPunj"
                className="h-9 w-9 shrink-0 rounded-full border border-amber-200 bg-white object-contain p-0.5"
              />
              <div className="min-w-0">
                <span className="block truncate text-sm font-extrabold tracking-tight text-amber-950 sm:text-base">
                  {title || t.appTitle}
                </span>
              </div>
            </button>
          </div>

          {/* Center: Desktop & Tablet Horizontal Primary Navigation (hidden on mobile) */}
          <nav
            aria-label="Primary Desktop Navigation"
            data-testid="desktop-primary-nav"
            className="hidden items-center gap-1 md:flex"
          >
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-amber-600 lg:text-sm ${
                  isActive
                    ? 'bg-amber-100 text-amber-950 ring-1 ring-amber-300'
                    : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                }`
              }
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{t.backHome}</span>
            </NavLink>

            {/* Karma Portal Dropdown */}
            <div ref={karmaDropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={karmaMenuOpen}
                aria-controls={karmaMenuId}
                onClick={() => {
                  setOpenMenu((prev) =>
                    prev?.kind === 'karma' && prev.path === location.pathname
                      ? null
                      : { kind: 'karma', path: location.pathname }
                  );
                }}
                className={`inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-amber-600 lg:text-sm ${
                  isKarmaRoute
                    ? 'bg-amber-100 text-amber-950 ring-1 ring-amber-300'
                    : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                }`}
              >
                <Sparkles className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>{lang === 'hi' ? 'कर्मा पोर्टल' : 'Karma'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${karmaMenuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {karmaMenuOpen && (
                <ul
                  id={karmaMenuId}
                  className="absolute left-0 top-full z-50 mt-2 w-52 rounded-2xl border border-amber-200 bg-white p-1.5 shadow-xl"
                >
                  {karmaSubItems.map((item) => {
                    const Icon = item.icon;
                    const active = location.pathname === item.to;
                    return (
                      <li key={item.to}>
                        <button
                          type="button"
                          onClick={() => handleProtectedNavigate(item.to)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                            active
                              ? 'bg-amber-100 text-amber-950'
                              : 'text-slate-700 hover:bg-amber-50'
                          }`}
                        >
                          <Icon className="h-4 w-4 text-amber-700" aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Prakalp / Projects Dropdown */}
            <div ref={prakalpDropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={prakalpMenuOpen}
                aria-controls={prakalpMenuId}
                onClick={() => {
                  setOpenMenu((prev) =>
                    prev?.kind === 'prakalp' && prev.path === location.pathname
                      ? null
                      : { kind: 'prakalp', path: location.pathname }
                  );
                }}
                className={`inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-amber-600 lg:text-sm ${
                  location.pathname.startsWith('/segment')
                    ? 'bg-amber-100 text-amber-950 ring-1 ring-amber-300'
                    : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                }`}
              >
                <LayoutGrid className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>{lang === 'hi' ? 'प्रकल्प' : 'Projects'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${prakalpMenuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {prakalpMenuOpen && (
                <ul
                  id={prakalpMenuId}
                  className="absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border border-amber-200 bg-white p-1.5 shadow-xl"
                >
                  {prakalpItems.map((item) => {
                    const active = location.pathname === item.to;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleProtectedNavigate(item.to)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                            active
                              ? 'bg-amber-100 text-amber-950'
                              : 'text-slate-700 hover:bg-amber-50'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                            {item.shortLabel}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {isStaffOrAdmin && (
              <NavLink
                to="/segment/sea"
                className={({ isActive }) =>
                  `hidden min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition lg:inline-flex lg:text-sm ${
                    isActive
                      ? 'bg-sky-100 text-sky-950 ring-1 ring-sky-300'
                      : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                  }`
                }
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>SEA</span>
              </NavLink>
            )}

            {(isKarmaAdmin || isMasterAdmin) && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition lg:text-sm ${
                    isActive
                      ? 'bg-red-800 text-white shadow-sm'
                      : 'bg-red-50 text-red-800 hover:bg-red-100'
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{isMasterAdmin ? 'Master' : 'Admin'}</span>
              </NavLink>
            )}
          </nav>

          {/* Right: Utilities (Language + Account/Login) */}
          <div className="flex shrink-0 items-center gap-1.5">
            {(isKarmaAdmin || isMasterAdmin) && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="flex min-h-11 items-center gap-1 rounded-full bg-red-800 px-3 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-red-900 md:hidden"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isMasterAdmin ? 'Master' : 'Admin'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="flex min-h-11 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
            >
              <Globe className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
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
                <span className="hidden max-w-28 truncate text-xs font-semibold text-slate-700 lg:inline">
                  {user.displayName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="flex min-h-11 items-center gap-1 rounded-full bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'hi' ? 'लॉगिन' : 'Login'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Desktop & Tablet Contextual Sub-Navigation Bar for Karma Portal */}
        {isKarmaRoute && user && (
          <div className="hidden border-t border-amber-100 bg-amber-50/60 md:block">
            <nav
              aria-label="Karma Section Navigation"
              className={`mx-auto flex ${maxWidthClass} items-center gap-1 px-3 py-1.5 sm:px-5`}
            >
              {karmaSubItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        isActive
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-amber-950 hover:bg-amber-100/80'
                      }`
                    }
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content with bottom clearance for mobile bottom bar only */}
      <div className="pb-[calc(5.25rem+var(--safe-bottom))] md:pb-12">{children}</div>

      {/* Mobile Bottom Navigation Bar (hidden on tablet & desktop via md:hidden) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        data-testid="mobile-bottom-nav"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-200 bg-white/95 backdrop-blur-md pb-safe shadow-[0_-4px_20px_rgba(180,83,9,0.08)] md:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex min-h-13 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition ${
                    isActive
                      ? 'text-amber-700 [&>span.indicator]:opacity-100'
                      : 'text-slate-500 hover:text-amber-700 [&>span.indicator]:opacity-0'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`indicator mb-0.5 h-1 w-6 rounded-full bg-amber-600 transition-opacity ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />
                    <span className="max-w-full truncate px-1">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            aria-expanded={mobileMoreOpen}
            onClick={() => setOpenMenu({ kind: 'more', path: location.pathname })}
            className={`flex min-h-13 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition ${
              mobileMoreOpen ? 'text-amber-700' : 'text-slate-500 hover:text-amber-700'
            }`}
          >
            <span
              aria-hidden="true"
              className={`mb-0.5 h-1 w-6 rounded-full bg-amber-600 transition-opacity ${
                mobileMoreOpen ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <Menu className="h-5 w-5" />
            <span className="truncate px-1">{lang === 'hi' ? 'अधिक' : 'More'}</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet Drawer */}
      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/50 backdrop-blur-xs md:hidden"
          onClick={() => setOpenMenu(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'hi' ? 'अतिरिक्त नेविगेशन' : 'More Navigation'}
            className="w-full rounded-t-3xl border-t border-amber-200 bg-white p-5 pb-safe shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-amber-100 pb-3">
              <span className="text-sm font-extrabold text-amber-950">
                {lang === 'hi' ? 'सूर्यपुंज नेविगेशन एवं प्रकल्प' : 'SuryaPunj Navigation & Projects'}
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpenMenu(null)}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-[65dvh] overflow-y-auto">
              <button
                type="button"
                onClick={() => handleProtectedNavigate('/')}
                className="flex w-full items-center gap-2.5 rounded-2xl border border-amber-100 bg-amber-50/50 px-3.5 py-2.5 text-left text-xs font-bold text-slate-800"
              >
                <Home className="h-4 w-4 text-amber-700" />
                <span>{lang === 'hi' ? 'मुख्य पृष्ठ (संस्था परिचय)' : 'Home (Sanstha Intro)'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleProtectedNavigate('/karma/profile')}
                className="flex w-full items-center gap-2.5 rounded-2xl border border-amber-100 bg-amber-50/50 px-3.5 py-2.5 text-left text-xs font-bold text-slate-800"
              >
                <UserCircle2 className="h-4 w-4 text-amber-700" />
                <span>{t.tabs.profile}</span>
              </button>

              <div className="pt-1">
                <p className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {lang === 'hi' ? 'प्रकल्प कार्यक्षेत्र' : 'Project Workspaces'}
                </p>
                <div className="space-y-1.5">
                  {prakalpItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleProtectedNavigate(item.to)}
                      className="flex w-full items-center justify-between rounded-2xl border border-slate-100 bg-white px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-amber-50"
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                        {item.shortLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {(isKarmaAdmin || isMasterAdmin) && (
                <button
                  type="button"
                  onClick={() => handleProtectedNavigate('/admin')}
                  className="flex w-full items-center gap-2.5 rounded-2xl bg-red-800 px-3.5 py-2.5 text-left text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{isMasterAdmin ? t.admin.masterTitle : t.admin.title}</span>
                </button>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleLang();
                    setOpenMenu(null);
                  }}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 py-2.5 text-xs font-bold text-amber-900"
                >
                  <Globe className="h-4 w-4" />
                  <span>{lang === 'hi' ? 'English' : 'हिंदी'}</span>
                </button>

                {user ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setOpenMenu(null);
                      await signOut();
                      navigate('/');
                    }}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-800"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.profile.signOut}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      openLoginModal();
                    }}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-amber-600 py-2.5 text-xs font-bold text-white"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{lang === 'hi' ? 'लॉगिन' : 'Login'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
