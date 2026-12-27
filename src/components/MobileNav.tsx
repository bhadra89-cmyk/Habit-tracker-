import { BarChart3, CalendarDays, CheckSquare, SlidersHorizontal } from 'lucide-react';
import { AppView } from '../types/habit';

interface MobileNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const TABS: Array<{ id: AppView; label: string; icon: typeof CheckSquare }> = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'tracker', label: '12 Months', icon: CalendarDays },
  { id: 'charts', label: 'Charts', icon: BarChart3 },
  { id: 'habits', label: 'Habits', icon: SlidersHorizontal },
];

export function MobileNav({ activeView, onSelectView }: MobileNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant pb-safe"
    >
      <div className="grid grid-cols-4 h-[60px] items-center">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                active
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
              <span className={`text-[11px] leading-tight whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
