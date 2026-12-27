import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  AppView,
  CATEGORY_OPTIONS,
  HABIT_CONSTRAINTS,
  Habit,
  MonthLog,
  UserProfile,
} from '../types/habit';
import {
  formatShortDateHeader,
  formatWeekRange,
  getWeekDates,
  isDateCompleted,
  isHardDayActive,
  isSameDay,
  WEEKDAY_LETTERS_MON,
} from '../lib/dateUtils';

interface TodayViewProps {
  profile: UserProfile;
  habits: Habit[];
  monthLogs: Record<string, MonthLog>;
  today: Date;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onToggleCompletion: (habitId: string, date: Date) => void;
  onToggleHardDay: (date: Date) => void;
  onSaveIdentity: (statement: string) => void;
  onOpenAddHabit: () => void;
  onOpenEditHabit: (habit: Habit) => void;
  onNavigateView: (view: AppView) => void;
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function TodayView({
  profile,
  habits,
  monthLogs,
  today,
  selectedDate,
  onSelectDate,
  onToggleCompletion,
  onToggleHardDay,
  onSaveIdentity,
  onOpenAddHabit,
  onOpenEditHabit,
  onNavigateView,
  isSignedIn,
  onSignIn,
}: TodayViewProps) {
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [identityDraft, setIdentityDraft] = useState(profile.identityStatement);

  const activeHabits = habits.filter((h) => !h.archived);
  const weekDates = getWeekDates(selectedDate);
  const isFloorMode = isHardDayActive(monthLogs, selectedDate);
  const isTodaySelected = isSameDay(selectedDate, today);

  const completedToday = activeHabits.filter((h) =>
    isDateCompleted(monthLogs, h.id, selectedDate)
  ).length;
  const totalPossibleWeek = activeHabits.length * 7;
  const totalDoneWeek = activeHabits.reduce((sum, h) => {
    return (
      sum +
      weekDates.reduce(
        (dSum, d) => dSum + (isDateCompleted(monthLogs, h.id, d) ? 1 : 0),
        0
      )
    );
  }, 0);
  const weeklyPct =
    totalPossibleWeek > 0 ? Math.round((totalDoneWeek / totalPossibleWeek) * 100) : 0;
  const activeDaysThisWeek = weekDates.filter((d) =>
    activeHabits.some((h) => isDateCompleted(monthLogs, h.id, d))
  ).length;

  function shiftWeek(days: number) {
    const next = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate() + days
    );
    onSelectDate(next);
  }

  function handleIdentitySubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = identityDraft.trim();
    if (cleaned) {
      onSaveIdentity(cleaned);
    }
    setEditingIdentity(false);
  }

  const cuesHabits = activeHabits.filter((h) => h.cue.trim().length > 0);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* Identity Anchor Hero */}
      <section
        aria-labelledby="identity-heading"
        className="rounded-2xl bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-7 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-light-primary dark:text-dark-primary">
            <span id="identity-heading">I am becoming someone who</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {formatShortDateHeader(selectedDate)}
            </span>
          </div>

          {!editingIdentity && (
            <button
              type="button"
              onClick={() => {
                setIdentityDraft(profile.identityStatement);
                setEditingIdentity(true);
              }}
              className="min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingIdentity ? (
          <form onSubmit={handleIdentitySubmit} className="flex flex-col gap-3">
            <input
              type="text"
              autoFocus
              maxLength={HABIT_CONSTRAINTS.identityMaxLength}
              value={identityDraft}
              onChange={(e) => setIdentityDraft(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-base text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingIdentity(false)}
                className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        ) : (
          <h1 className="font-headline text-2xl sm:text-[32px] leading-snug font-semibold text-light-on-surface dark:text-dark-on-surface text-balance max-w-3xl">
            {profile.identityStatement}
          </h1>
        )}

        {!isSignedIn && (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Saved on this device. Sign in with Google to sync your 12-month history across phone and desktop.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="text-xs sm:text-sm font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap cursor-pointer"
            >
              Sign in to sync
            </button>
          </div>
        )}
      </section>

      {/* Horizontal Week Date Scroller */}
      <section aria-label="Select day of week" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              aria-label="Previous week"
              className="min-w-[40px] min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatWeekRange(weekDates)}
            </span>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              aria-label="Next week"
              className="min-w-[40px] min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {!isTodaySelected && (
            <button
              type="button"
              onClick={() => onSelectDate(today)}
              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors cursor-pointer whitespace-nowrap"
            >
              Jump to today
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {weekDates.map((d, idx) => {
            const active = isSameDay(d, selectedDate);
            const isCurrToday = isSameDay(d, today);
            const doneCount = activeHabits.filter((h) =>
              isDateCompleted(monthLogs, h.id, d)
            ).length;
            const dayHard = isHardDayActive(monthLogs, d);
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => onSelectDate(d)}
                aria-label={`${d.toDateString()}, ${doneCount} of ${activeHabits.length} completed`}
                className={`min-h-[60px] sm:min-h-[64px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    active
                      ? 'text-light-on-primary/80 dark:text-dark-on-primary/80'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {WEEKDAY_LETTERS_MON[idx]}
                </span>
                <span className="font-mono text-sm sm:text-base font-semibold tabular-nums leading-none">
                  {d.getDate()}
                </span>
                <span
                  className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                    active
                      ? 'text-light-on-primary/90 dark:text-dark-on-primary/90'
                      : dayHard
                        ? 'text-light-secondary dark:text-dark-secondary'
                        : isCurrToday
                          ? 'text-light-primary dark:text-dark-primary font-semibold'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {activeHabits.length > 0 ? `${doneCount}/${activeHabits.length}` : '—'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Daily Checklist + Hard Day Floor */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section
            aria-labelledby="daily-habits-heading"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4"
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="daily-habits-heading"
                  className="font-headline text-xl sm:text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  Daily habits
                </h2>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isFloorMode
                    ? 'Hard day floor active · Showing minimum viable versions'
                    : isTodaySelected
                      ? "Today's steady anchors"
                      : `Check-offs for ${formatShortDateHeader(selectedDate)}`}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-base font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                  {completedToday} / {activeHabits.length}
                </span>
                <button
                  type="button"
                  onClick={onOpenAddHabit}
                  className="min-h-[40px] px-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add habit</span>
                </button>
              </div>
            </header>

            {activeHabits.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-3">
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
                  No active habits yet. Add your first daily anchor to start building your 12-month history.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddHabit}
                  className="min-h-[42px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add first habit</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {activeHabits.map((habit) => {
                  const checked = isDateCompleted(monthLogs, habit.id, selectedDate);
                  const displayName = isFloorMode
                    ? habit.hardDayVersion || habit.name
                    : habit.name;
                  const cat = CATEGORY_OPTIONS.find((c) => c.value === habit.category);

                  return (
                    <div
                      key={habit.id}
                      className={`group flex items-center justify-between gap-2 rounded-xl border transition-colors ${
                        checked
                          ? 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary/40 dark:border-dark-primary/45'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/70 dark:hover:border-dark-primary/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleCompletion(habit.id, selectedDate)}
                        aria-pressed={checked}
                        className="flex-1 min-w-0 min-h-[56px] px-4 py-3 flex items-center gap-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-l-xl"
                      >
                        <span
                          className={`w-6 h-6 rounded-md border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline dark:border-dark-outline text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[15px] font-medium truncate ${
                              checked
                                ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant line-through'
                                : 'text-light-on-surface dark:text-dark-on-surface'
                            }`}
                          >
                            {displayName}
                          </p>
                          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
                            {cat?.label ?? 'Habit'}
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{habit.targetPerWeek}d/wk</span>
                            {isFloorMode && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-light-secondary dark:text-dark-secondary font-medium">
                                  Floor version
                                </span>
                              </>
                            )}
                            {!isFloorMode && habit.cue && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span>{habit.cue}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenEditHabit(habit)}
                        aria-label={`Edit ${habit.name}`}
                        className="min-w-[44px] min-h-[44px] mr-1 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Hard Day Reminder Card */}
          <section
            aria-labelledby="hard-day-heading"
            className={`rounded-2xl border p-5 sm:p-6 flex flex-col gap-4 transition-colors ${
              isFloorMode
                ? 'bg-light-secondary-container/25 dark:bg-dark-secondary-container/30 border-light-secondary/60 dark:border-dark-secondary/50'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id="hard-day-heading"
                  className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  Hard day reminder
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Minimum viable day floor · {isFloorMode ? 'Active for this date' : 'Standard mode'}
                </p>
              </div>
            </div>

            <p className="text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              {profile.hardDayReminder}
            </p>

            <button
              type="button"
              onClick={() => onToggleHardDay(selectedDate)}
              className={`w-full min-h-[48px] px-4 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer ${
                isFloorMode
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-secondary dark:bg-dark-secondary text-white dark:text-dark-on-secondary'
              }`}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                {isFloorMode
                  ? 'Return to standard habits'
                  : 'Switch to hard day floor'}
              </span>
            </button>
          </section>
        </div>

        {/* Right Column: Weekly Matrix + Progress Summary + Cues */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Weekly Progress Summary */}
          <section
            aria-labelledby="progress-heading"
            className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="progress-heading"
                  className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  Weekly progress
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  7-day consistency snapshot
                </p>
              </div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                {weeklyPct}%
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all duration-300"
                style={{ width: `${weeklyPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Weekly check-offs
                </p>
                <p className="font-mono text-base font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {totalDoneWeek} / {totalPossibleWeek}
                </p>
              </div>
              <div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active days
                </p>
                <p className="font-mono text-base font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {activeDaysThisWeek} / 7 days
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateView('charts')}
              className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer pt-1"
            >
              <span>View 12-month progress charts</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </section>

          {/* 7-Day Quick Matrix */}
          <section
            aria-labelledby="quick-matrix-heading"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  id="quick-matrix-heading"
                  className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  Week tracker
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Tap any box to check off
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('tracker')}
                className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap cursor-pointer"
              >
                Full 12 months
              </button>
            </div>

            <div className="overflow-x-auto -mx-1 px-1">
              <div className="min-w-[300px] flex flex-col gap-2">
                <div className="grid grid-cols-[minmax(90px,1fr)_repeat(7,30px)] items-center gap-1 pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Habit
                  </span>
                  {weekDates.map((d, i) => {
                    const isSel = isSameDay(d, selectedDate);
                    return (
                      <span
                        key={d.toISOString()}
                        className={`font-mono text-xs font-semibold text-center rounded py-0.5 ${
                          isSel
                            ? 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {WEEKDAY_LETTERS_MON[i]}
                      </span>
                    );
                  })}
                </div>

                {activeHabits.map((habit) => (
                  <div
                    key={habit.id}
                    className="grid grid-cols-[minmax(90px,1fr)_repeat(7,30px)] items-center gap-1 py-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEditHabit(habit)}
                      className="text-left text-[13px] text-light-on-surface dark:text-dark-on-surface truncate pr-2 hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
                      title={`Edit ${habit.name}`}
                    >
                      {habit.name}
                    </button>
                    {weekDates.map((d) => {
                      const done = isDateCompleted(monthLogs, habit.id, d);
                      return (
                        <button
                          key={d.toISOString()}
                          type="button"
                          onClick={() => onToggleCompletion(habit.id, d)}
                          aria-label={`${habit.name} on ${d.toDateString()} ${done ? 'completed' : 'incomplete'}`}
                          className={`w-7 h-7 mx-auto rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                            done
                              ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-transparent hover:border-light-primary dark:hover:border-dark-primary'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                ))}

                {activeHabits.length > 0 && (
                  <div className="grid grid-cols-[minmax(90px,1fr)_repeat(7,30px)] items-center gap-1 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                      Done / day
                    </span>
                    {weekDates.map((d) => {
                      const count = activeHabits.filter((h) =>
                        isDateCompleted(monthLogs, h.id, d)
                      ).length;
                      const isSel = isSameDay(d, selectedDate);
                      return (
                        <span
                          key={d.toISOString()}
                          className={`font-mono text-xs font-semibold text-center tabular-nums ${
                            isSel
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {count}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* My Habit Cues */}
          <section
            aria-labelledby="cues-heading"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  id="cues-heading"
                  className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  My habit cues
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Tap any anchor to edit the cue or habit
                </p>
              </div>
              <Zap className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
            </div>

            {cuesHabits.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Add a trigger cue (like &ldquo;After morning coffee&rdquo;) inside any habit to see your cue map here.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {cuesHabits.map((habit) => (
                  <li key={habit.id}>
                    <button
                      type="button"
                      onClick={() => onOpenEditHabit(habit)}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant flex items-center justify-between gap-2 text-left hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-medium text-light-secondary dark:text-dark-secondary truncate">
                        {habit.cue}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface truncate text-right">
                        {habit.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
