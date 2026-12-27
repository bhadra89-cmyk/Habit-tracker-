import { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Leaf, LogOut, Moon, Sun, User as UserIcon } from 'lucide-react';
import { AppView, ThemeMode } from '../types/habit';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  user: User | null;
  authLoading: boolean;
  signingIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'tracker', label: '12 Months' },
  { id: 'charts', label: 'Charts' },
  { id: 'habits', label: 'Habits' },
];

export function TopBar({
  activeView,
  onSelectView,
  user,
  authLoading,
  signingIn,
  onSignIn,
  onSignOut,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md border-b border-light-outline-variant/80 dark:border-dark-outline-variant">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand wordmark (single line) */}
        <button
          type="button"
          onClick={() => onSelectView('today')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-lg py-1"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shrink-0">
            <Leaf className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-headline text-lg font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
            Anchor
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded ${
                  active
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-[17px] sm:-bottom-[21px] h-0.5 bg-light-primary dark:bg-dark-primary"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action / Account */}
        <div className="flex items-center shrink-0 relative" ref={menuRef}>
          {authLoading ? (
            <div className="w-20 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container animate-pulse" />
          ) : user ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="Account menu"
                className="inline-flex items-center gap-2 min-h-[40px] pl-1.5 pr-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-md object-cover shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                    <UserIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                )}
                <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface max-w-[110px] truncate hidden sm:inline">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-60 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-lg p-2 z-50">
                  <div className="px-3 py-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 mb-1">
                    <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {user.displayName || 'Signed in'}
                    </p>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-lg flex items-center gap-2.5 text-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                  >
                    {theme === 'light' ? (
                      <Moon className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                    ) : (
                      <Sun className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                    )}
                    <span>{theme === 'light' ? 'Dark theme' : 'Light theme'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-lg flex items-center gap-2.5 text-sm text-light-error dark:text-red-300 hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="min-h-[40px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2"
            >
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
