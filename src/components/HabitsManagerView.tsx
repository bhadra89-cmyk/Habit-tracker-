import { FormEvent, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Download,
  Moon,
  Pencil,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  HABIT_CONSTRAINTS,
  Habit,
  HabitCategory,
  MonthLog,
  ThemeMode,
  UserProfile,
} from '../types/habit';
import { exportYearToCsv } from '../lib/habitService';

interface HabitsManagerViewProps {
  profile: UserProfile;
  habits: Habit[];
  monthLogs: Record<string, MonthLog>;
  year: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAddHabit: () => void;
  onOpenEditHabit: (habit: Habit) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onToggleArchive: (habit: Habit) => void;
  onDeleteHabit: (habit: Habit) => void;
  onSaveSettings: (patch: { identityStatement?: string; hardDayReminder?: string }) => void;
  onLoadStarterHabits?: () => void;
}

export function HabitsManagerView({
  profile,
  habits,
  monthLogs,
  year,
  theme,
  onToggleTheme,
  onOpenAddHabit,
  onOpenEditHabit,
  onReorderHabit,
  onToggleArchive,
  onDeleteHabit,
  onSaveSettings,
  onLoadStarterHabits,
}: HabitsManagerViewProps) {
  const [filterMode, setFilterMode] = useState<'active' | 'archived'>('active');
  const [categoryFilter, setCategoryFilter] = useState<'all' | HabitCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [identityDraft, setIdentityDraft] = useState(profile.identityStatement);
  const [reminderDraft, setReminderDraft] = useState(profile.hardDayReminder);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setIdentityDraft(profile.identityStatement);
    setReminderDraft(profile.hardDayReminder);
  }, [profile.identityStatement, profile.hardDayReminder]);

  const visibleHabits = habits.filter((h) => {
    const matchesArchive = filterMode === 'active' ? !h.archived : h.archived;
    const matchesCat = categoryFilter === 'all' || h.category === categoryFilter;
    return matchesArchive && matchesCat;
  });

  const activeCount = habits.filter((h) => !h.archived).length;
  const archivedCount = habits.filter((h) => h.archived).length;

  function handleSavePreferences(e: FormEvent) {
    e.preventDefault();
    const idClean = identityDraft.trim();
    const remClean = reminderDraft.trim();
    if (!idClean || !remClean) return;
    onSaveSettings({
      identityStatement: idClean,
      hardDayReminder: remClean,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2200);
  }

  function handleDownloadCsv() {
    const csv = exportYearToCsv(year, habits.filter((h) => !h.archived), monthLogs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `anchor-habits-${year}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-light-on-surface dark:text-dark-on-surface">
            Manage habits
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Edit names, cues, hard-day floors, order, and weekly targets anytime
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddHabit}
          className="min-h-[44px] px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add habit</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Habits List */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              className="inline-flex items-center p-1 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'active'}
                onClick={() => setFilterMode('active')}
                className={`min-h-[34px] px-3 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                  filterMode === 'active'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                Active ({activeCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'archived'}
                onClick={() => setFilterMode('archived')}
                className={`min-h-[34px] px-3 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                  filterMode === 'archived'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                Archived ({archivedCount})
              </button>
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | HabitCategory)}
              className="min-h-[40px] px-3 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              <option value="all">All categories</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {visibleHabits.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {filterMode === 'active'
                  ? 'No active habits match this filter.'
                  : 'No archived habits yet.'}
              </p>
              {filterMode === 'active' && habits.length === 0 && onLoadStarterHabits && (
                <button
                  type="button"
                  onClick={onLoadStarterHabits}
                  className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant cursor-pointer"
                >
                  Load 4 starter habits
                </button>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {visibleHabits.map((habit, idx) => {
                const cat = CATEGORY_OPTIONS.find((c) => c.value === habit.category);
                const confirming = confirmDeleteId === habit.id;
                return (
                  <li
                    key={habit.id}
                    className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                          {habit.name}
                        </h3>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                          {cat?.label ?? 'Other'}
                          <span aria-hidden="true"> · </span>
                          {habit.targetPerWeek} days / week
                          {habit.cue ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              Cue: {habit.cue}
                            </>
                          ) : null}
                        </p>
                        {habit.hardDayVersion && (
                          <p className="text-xs text-light-secondary dark:text-dark-secondary mt-1">
                            Floor version: {habit.hardDayVersion}
                          </p>
                        )}
                      </div>

                      {filterMode === 'active' && categoryFilter === 'all' && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onReorderHabit(habit.id, 'up')}
                            aria-label={`Move ${habit.name} up`}
                            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === visibleHabits.length - 1}
                            onClick={() => onReorderHabit(habit.id, 'down')}
                            aria-label={`Move ${habit.name} down`}
                            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                      <button
                        type="button"
                        onClick={() => onOpenEditHabit(habit)}
                        className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs sm:text-sm font-medium text-light-primary dark:text-dark-primary hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleArchive(habit)}
                        className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs sm:text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {habit.archived ? (
                          <>
                            <ArchiveRestore className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5" />
                            <span>Archive</span>
                          </>
                        )}
                      </button>

                      {confirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteHabit(habit);
                            }}
                            className="min-h-[38px] px-3 rounded-lg bg-light-error text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-2.5 rounded-lg text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(habit.id)}
                          className="min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium text-light-error dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right: Identity, Reminder, Appearance & Export */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          <form
            onSubmit={handleSavePreferences}
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
              Anchors &amp; reminders
            </h2>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                I am becoming someone who...
              </span>
              <textarea
                rows={2}
                maxLength={HABIT_CONSTRAINTS.identityMaxLength}
                value={identityDraft}
                onChange={(e) => setIdentityDraft(e.target.value)}
                className="w-full p-3 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none resize-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                Hard day reminder
              </span>
              <textarea
                rows={3}
                maxLength={HABIT_CONSTRAINTS.reminderMaxLength}
                value={reminderDraft}
                onChange={(e) => setReminderDraft(e.target.value)}
                className="w-full p-3 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none resize-none"
              />
            </label>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {savedBanner ? 'Saved' : ''}
              </span>
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Save anchors
              </button>
            </div>
          </form>

          <section className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
            <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              Appearance &amp; export
            </h2>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                className="w-full min-h-[44px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-sm font-medium text-light-on-surface dark:text-dark-on-surface flex items-center justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
              >
                <span>Theme</span>
                <span className="inline-flex items-center gap-1.5 text-light-primary dark:text-dark-primary font-semibold">
                  {theme === 'light' ? (
                    <>
                      <Sun className="w-4 h-4" /> Light
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4" /> Dark
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full min-h-[44px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-sm font-medium text-light-on-surface dark:text-dark-on-surface flex items-center justify-between hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
              >
                <span>Export {year} history (CSV)</span>
                <Download className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
