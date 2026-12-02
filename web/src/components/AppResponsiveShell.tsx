import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Film,
  Globe,
  Home,
  LayoutGrid,
  LogIn,
  Newspaper,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getStaffAdminLandingRoute, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PRIMARY_SANSTHA } from '../data/organizations';
import { isStagingEnv } from '../lib/firebase';

export interface AppResponsiveShellProps {
  title?: string;
  showBack?: boolean;
  backTo?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

interface NavItemConfig {
  id: string;
  labelHi: string;
  labelEn: string;
  to?: string;
  onClick?: () => void;
  end?: boolean;
  icon: typeof Home;
}

const MOBILE_GRID_COLS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
};

export function AppResponsiveShell({
  title,
  showBack = false,
  backTo = '/',
  maxWidthClass = 'max-w-6xl',
  children,
}: AppResponsiveShellProps) {
  const { lang, toggleLang, t } = useLanguage();
  const { user, openLoginModal, isKarmaAdmin, isMasterAdmin, effectiveRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const pathname = location.pathname;
  const isKarmaRoute = pathname.startsWith('/karma');
  const isAdminRoute = pathname.startsWith('/admin');
  const isSegmentRoute = pathname.startsWith('/segment/');
  const currentSegmentId = isSegmentRoute ? pathname.replace('/segment/', '').split('/')[0] : '';

  const canOpenAdmin = Boolean(user && (isKarmaAdmin || isMasterAdmin));
  const workspaceRoute = user ? getStaffAdminLandingRoute(user) : '/';
  const adminWorkspaceTarget =
    workspaceRoute !== '/admin' ? workspaceRoute : '/karma/feed';

  const desktopNavItems: NavItemConfig[] = (() => {
    if (isKarmaRoute) {
      const items: NavItemConfig[] = [
        { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
        { id: 'feed', labelHi: 'फ़ीड', labelEn: 'Feed', to: '/karma/feed', icon: Newspaper },
        { id: 'videos', labelHi: 'वीडियोज़', labelEn: 'Videos', to: '/karma/videos', icon: Film },
        { id: 'forms', labelHi: 'फ़ॉर्म', labelEn: 'Forms', to: '/karma/forms', icon: ClipboardList },
        {
          id: 'directory',
          labelHi: 'डायरेक्टरी',
          labelEn: 'Directory',
          to: '/karma/directory',
          icon: BookOpen,
        },
      ];
      if (canOpenAdmin) {
        items.push({
          id: 'admin',
          labelHi: 'एडमिन',
          labelEn: 'Admin',
          to: '/admin',
          icon: ShieldCheck,
        });
      }
      return items;
    }

    if (isSegmentRoute && currentSegmentId) {
      const items: NavItemConfig[] = [
        { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
        {
          id: 'workspace',
          labelHi: 'कार्यक्षेत्र',
          labelEn: 'Workspace',
          to: `/segment/${currentSegmentId}`,
          icon: LayoutGrid,
        },
      ];
      if (canOpenAdmin) {
        items.push({
          id: 'admin',
          labelHi: 'एडमिन',
          labelEn: 'Admin',
          to: '/admin',
          icon: ShieldCheck,
        });
      }
      return items;
    }

    if (isAdminRoute) {
      return [
        { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
        {
          id: 'workspace',
          labelHi: 'कार्यक्षेत्र',
          labelEn: 'Workspace',
          to: adminWorkspaceTarget,
          icon: LayoutGrid,
        },
        { id: 'admin', labelHi: 'एडमिन', labelEn: 'Admin', to: '/admin', icon: ShieldCheck },
      ];
    }

    const homeItems: NavItemConfig[] = [
      { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
    ];
    if (canOpenAdmin) {
      homeItems.push({
        id: 'admin',
        labelHi: 'एडमिन',
        labelEn: 'Admin',
        to: '/admin',
        icon: ShieldCheck,
      });
    }
    return homeItems;
  })();

  const mobileFooterItems: NavItemConfig[] = (() => {
    const accountItem: NavItemConfig = user
      ? {
          id: 'profile',
          labelHi: 'प्रोफ़ाइल',
          labelEn: 'Profile',
          to: '/karma/profile',
          icon: User,
        }
      : {
          id: 'login',
          labelHi: 'लॉगिन',
          labelEn: 'Login',
          onClick: () => openLoginModal(),
          icon: LogIn,
        };

    if (isKarmaRoute) {
      return [
        { id: 'feed', labelHi: 'फ़ीड', labelEn: 'Feed', to: '/karma/feed', icon: Newspaper },
        { id: 'videos', labelHi: 'वीडियोज़', labelEn: 'Videos', to: '/karma/videos', icon: Film },
        { id: 'forms', labelHi: 'फ़ॉर्म', labelEn: 'Forms', to: '/karma/forms', icon: ClipboardList },
        {
          id: 'directory',
          labelHi: 'डायरेक्टरी',
          labelEn: 'Directory',
          to: '/karma/directory',
          icon: BookOpen,
        },
        accountItem,
      ];
    }

    if (isSegmentRoute && currentSegmentId) {
      const items: NavItemConfig[] = [
        { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
        {
          id: 'workspace',
          labelHi: 'कार्यक्षेत्र',
          labelEn: 'Workspace',
          to: `/segment/${currentSegmentId}`,
          icon: LayoutGrid,
        },
      ];
      if (canOpenAdmin) {
        items.push({
          id: 'admin',
          labelHi: 'एडमिन',
          labelEn: 'Admin',
          to: '/admin',
          icon: ShieldCheck,
        });
      }
      items.push(accountItem);
      return items;
    }

    if (isAdminRoute) {
      return [
        { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
        {
          id: 'workspace',
          labelHi: 'कार्यक्षेत्र',
          labelEn: 'Workspace',
          to: adminWorkspaceTarget,
          icon: LayoutGrid,
        },
        { id: 'admin', labelHi: 'एडमिन', labelEn: 'Admin', to: '/admin', icon: ShieldCheck },
        accountItem,
      ];
    }

    const homeItems: NavItemConfig[] = [
      { id: 'home', labelHi: 'होम', labelEn: 'Home', to: '/', end: true, icon: Home },
    ];
    if (canOpenAdmin) {
      homeItems.push({
        id: 'admin',
        labelHi: 'एडमिन',
        labelEn: 'Admin',
        to: '/admin',
        icon: ShieldCheck,
      });
    }
    homeItems.push(accountItem);
    return homeItems;
  })();

  const desktopAccountBadge = (() => {
    if (!user) return null;
    if (effectiveRole === 'master_admin') return lang === 'hi' ? 'मास्टर' : 'Master';
    if (effectiveRole === 'admin') return lang === 'hi' ? 'एडमिन' : 'Admin';
    if (effectiveRole === 'staff') return lang === 'hi' ? 'स्टाफ' : 'Staff';
    return null;
  })();

  const brandTitle =
    title ||
    (lang === 'hi'
      ? 'जयतु सूर्य पुंज संस्था, शाहपुर'
      : 'Jayatu Surya Punj Sanstha, Shahpur');

  return (
    <div className="min-h-dvh bg-sanstha-pattern text-slate-900 overflow-x-hidden">
      {isStagingEnv && (
        <div
          role="status"
          data-testid="staging-banner"
          className="bg-red-800 px-3 py-1 text-center text-[11px] font-extrabold tracking-wide text-white"
        >
          STAGING (/testing/) • SYNTHETIC READ-ONLY SANDBOX • PRODUCTION UNTOUCHED
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/95 backdrop-blur">
        <div className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-2 px-3 py-2 sm:px-5`}>
          <div className="flex min-w-0 items-center gap-2">
            {showBack && pathname !== '/' && (
              <button
                type="button"
                onClick={() => navigate(backTo)}
                aria-label={lang === 'hi' ? 'वापस जाएँ' : 'Go Back'}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50/80 text-amber-900 transition hover:bg-amber-100 md:hidden"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex min-h-11 min-w-0 items-center gap-2 rounded-xl pr-1 text-left transition hover:opacity-90"
            >
              <img
                src={PRIMARY_SANSTHA.logo}
                alt={t.appTitle}
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-amber-200"
              />
              <span className="truncate text-sm font-extrabold text-amber-950 sm:text-base">
                {brandTitle}
              </span>
            </button>
          </div>

          <nav
            data-testid="desktop-primary-nav"
            aria-label="Primary Header Navigation"
            className="hidden md:flex items-center gap-1"
          >
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              if (!item.to) return null;
              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      isActive
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{lang === 'hi' ? item.labelHi : item.labelEn}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'hi' ? 'EN' : 'हिंदी'}</span>
            </button>

            {user ? (
              <NavLink
                to="/karma/profile"
                data-testid="desktop-profile-link"
                className={({ isActive }) =>
                  `hidden md:inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                    isActive
                      ? 'border-amber-700 bg-amber-700 text-white shadow-sm'
                      : 'border-amber-200 bg-white text-slate-800 hover:bg-amber-50'
                  }`
                }
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}</span>
                {desktopAccountBadge && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                    {desktopAccountBadge}
                  </span>
                )}
              </NavLink>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                data-testid="desktop-login-button"
                className="hidden md:inline-flex min-h-11 items-center gap-1.5 rounded-full bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-800"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'hi' ? 'लॉगिन' : 'Login'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="pb-24 md:pb-10">{children}</div>

      <nav
        data-testid="mobile-bottom-nav"
        aria-label="Mobile Footer Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-amber-200/80 bg-white/95 backdrop-blur md:hidden"
      >
        <div
          className={`mx-auto grid min-h-13 max-w-3xl pb-[env(safe-area-inset-bottom)] ${
            MOBILE_GRID_COLS[mobileFooterItems.length] || 'grid-cols-3'
          }`}
        >
          {mobileFooterItems.map((item) => {
            const Icon = item.icon;
            if (item.to) {
              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-bold transition ${
                      isActive ? 'text-amber-700' : 'text-slate-500 hover:text-slate-800'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'stroke-[2.5]' : ''}`} />
                      <span className="truncate max-w-full">
                        {lang === 'hi' ? item.labelHi : item.labelEn}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-bold text-amber-800 transition hover:text-amber-950"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-full">
                  {lang === 'hi' ? item.labelHi : item.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
