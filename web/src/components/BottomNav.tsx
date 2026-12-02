import { BookUser, ClipboardList, Home, PlaySquare, UserCircle2 } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export function BottomNav() {
  const { t } = useLanguage();

  const items = [
    { to: '/karma/feed', label: t.tabs.feed, icon: Home },
    { to: '/karma/videos', label: t.tabs.videos, icon: PlaySquare },
    { to: '/karma/forms', label: t.tabs.forms, icon: ClipboardList },
    { to: '/karma/directory', label: t.tabs.directory, icon: BookUser },
    { to: '/karma/profile', label: t.tabs.profile, icon: UserCircle2 },
  ];

  return (
    <nav
      data-testid="mobile-bottom-nav"
      aria-label="Karm Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-200 bg-white/95 backdrop-blur-md pb-safe shadow-[0_-4px_20px_rgba(180,83,9,0.08)] md:hidden"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex min-h-11 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition sm:text-xs ${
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
                  <span className="truncate px-1">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
