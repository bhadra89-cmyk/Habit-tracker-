import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Pencil,
  Plus,
  Table2,
} from 'lucide-react';
import { Habit, MonthLog } from '../types/habit';
import {
  getCompletionFieldKey,
  getDaysInMonth,
  getElapsedDaysInMonth,
  getFirstWeekdayMondayIndex,
  getMonthKey,
  isSameDay,
  MONTH_NAMES_FULL,
  MONTH_NAMES_SHORT,
  pad2,
} from '../lib/dateUtils';

interface Tracker12MonthViewProps {
  habits: Habit[];
  monthLogs: Record<string, MonthLog>;
  year: number;
  today: Date;
  onChangeYear: (year: number) => void;
  onToggleCompletion: (habitId: string, date: Date) => void;
  onToggleHardDay: (date: Date) => void;
  onOpenAddHabit: () => void;
  onOpenEditHabit: (habit: Habit) => void;
}

type TrackerSubView = 'month' | 'year';

export function Tracker12MonthView({
  habits,
  monthLogs,
  year,
  today,
  onChangeYear,
  onToggleCompletion,
  onToggleHardDay,
  onOpenAddHabit,
  onOpenEditHabit,
}: Tracker12MonthViewProps) {
  const [subView, setSubView] = useState<TrackerSubView>('year');
  const [selectedMonth, setSelectedMonth] = useState<number>(
    year === today.getFullYear() ? today.getMonth() : 0
  );

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const monthlyStats = useMemo(() => {
    return Array.from({ length: 12 }, (_, mIdx) => {
      const days = getDaysInMonth(year, mIdx);
      const mKey = getMonthKey(year, mIdx);
      const log = monthLogs[mKey];
      const completions = log?.completions ?? {};
      const hardDays = log?.hardDays ?? {};

      let done = 0;
      let activeDays = 0;
      const dailyCounts: number[] = [];

      for (let d = 1; d <= days; d++) {
        const dStr = pad2(d);
        let dayDone = 0;
        for (const h of activeHabits) {
          if (completions[getCompletionFieldKey(h.id, dStr)]) {
            dayDone += 1;
          }
        }
        dailyCounts.push(dayDone);
        done += dayDone;
        if (dayDone > 0) activeDays += 1;
      }

      const elapsedDays = getElapsedDaysInMonth(year, mIdx, today);
      const possibleTotal = activeHabits.length * days;
      const possibleElapsed = activeHabits.length * Math.max(elapsedDays, 1);
      const pct =
        activeHabits.length > 0 && elapsedDays > 0
          ? Math.min(100, Math.round((done / possibleElapsed) * 100))
          : 0;
      const fullMonthPct =
        possibleTotal > 0 ? Math.round((done / possibleTotal) * 100) : 0;

      const hardCount = Object.values(hardDays).filter(Boolean).length;

      return {
        monthIndex: mIdx,
        monthKey: mKey,
        days,
        done,
        possibleTotal,
        activeDays,
        dailyCounts,
        pct,
        fullMonthPct,
        hardCount,
        hardDays,
      };
    });
  }, [activeHabits, monthLogs, year, today]);

  const totalYearDone = monthlyStats.reduce((sum, m) => sum + m.done, 0);
  const totalYearActiveDays = monthlyStats.reduce((sum, m) => sum + m.activeDays, 0);
  const currMonthStat = monthlyStats[selectedMonth];
  const currMonthDays = Array.from({ length: currMonthStat.days }, (_, i) => i + 1);

  function getCellIntensityClass(doneCount: number, maxCount: number): string {
    if (maxCount === 0 || doneCount === 0) {
      return 'bg-light-surface-container dark:bg-dark-surface-container';
    }
    const ratio = doneCount / maxCount;
    if (ratio >= 0.85) return 'bg-light-primary dark:bg-dark-primary';
    if (ratio >= 0.55) return 'bg-light-primary-container dark:bg-[#5E9977]';
    if (ratio >= 0.25) return 'bg-[#6F9B82] dark:bg-[#3B6B51]';
    return 'bg-[#B9D1C2] dark:bg-[#234332]';
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-light-on-surface dark:text-dark-on-surface">
            12-month tracker
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 tabular-nums">
            {totalYearDone} check-offs
            <span aria-hidden="true"> · </span>
            {totalYearActiveDays} active days in {year}
            <span aria-hidden="true"> · </span>
            {activeHabits.length} active habits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Year switcher */}
          <div className="inline-flex items-center rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => onChangeYear(Math.max(2020, year - 1))}
              aria-label="Previous year"
              className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-sm font-semibold tabular-nums px-2.5 text-light-on-surface dark:text-dark-on-surface">
              {year}
            </span>
            <button
              type="button"
              onClick={() => onChangeYear(Math.min(2100, year + 1))}
              aria-label="Next year"
              className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Sub-view segmented control */}
          <div
            role="tablist"
            aria-label="Tracker layout"
            className="inline-flex items-center p-1 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'year'}
              onClick={() => setSubView('year')}
              className={`min-h-[34px] px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                subView === 'year'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Year</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'month'}
              onClick={() => setSubView('month')}
              className={`min-h-[34px] px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                subView === 'month'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Month</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAddHabit}
            className="min-h-[42px] px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add habit</span>
          </button>
        </div>
      </div>

      {subView === 'year' ? (
        <>
          {/* 12 Month Mini Calendar Heatmap Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {monthlyStats.map((stat) => {
              const firstOffset = getFirstWeekdayMondayIndex(year, stat.monthIndex);
              const isCurrentMonth =
                year === today.getFullYear() && stat.monthIndex === today.getMonth();
              return (
                <button
                  key={stat.monthKey}
                  type="button"
                  onClick={() => {
                    setSelectedMonth(stat.monthIndex);
                    setSubView('month');
                  }}
                  className={`text-left rounded-2xl border p-4 flex flex-col gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    isCurrentMonth
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-primary/60 dark:border-dark-primary/60'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {MONTH_NAMES_FULL[stat.monthIndex]}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                      {stat.done > 0 ? `${stat.pct}%` : '—'}
                    </span>
                  </div>

                  {/* Mini Mon-Sun Heatmap */}
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: firstOffset }).map((_, i) => (
                      <span key={`empty-${i}`} className="aspect-square" />
                    ))}
                    {Array.from({ length: stat.days }, (_, idx) => {
                      const d = idx + 1;
                      const count = stat.dailyCounts[idx];
                      const dStr = pad2(d);
                      const isHard = Boolean(stat.hardDays[dStr]);
                      const isTodayCell =
                        year === today.getFullYear() &&
                        stat.monthIndex === today.getMonth() &&
                        d === today.getDate();

                      return (
                        <span
                          key={d}
                          title={`${MONTH_NAMES_SHORT[stat.monthIndex]} ${d}: ${count}/${activeHabits.length}`}
                          className={`aspect-square rounded-[3px] ${getCellIntensityClass(
                            count,
                            activeHabits.length
                          )} ${
                            isTodayCell
                              ? 'ring-1.5 ring-light-primary dark:ring-dark-primary ring-offset-1 ring-offset-light-surface-container-lowest dark:ring-offset-dark-surface-container-low'
                              : isHard
                                ? 'ring-1 ring-light-secondary dark:ring-dark-secondary'
                                : ''
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 tabular-nums">
                    <span>
                      {stat.activeDays} / {stat.days} days
                    </span>
                    <span>
                      {stat.done} done
                      {stat.hardCount > 0 ? ` · ${stat.hardCount} floor` : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Per-Habit 12-Month Breakdown Strip */}
          {activeHabits.length > 0 && (
            <section className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Habits across {year}
                  </h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    Monthly completion density for each habit · Click a month to open grid
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto -mx-1 px-1">
                <div className="min-w-[680px] flex flex-col gap-2">
                  <div className="grid grid-cols-[minmax(160px,1.4fr)_repeat(12,1fr)_56px] gap-1.5 items-center pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Habit
                    </span>
                    {MONTH_NAMES_SHORT.map((m, idx) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSelectedMonth(idx);
                          setSubView('month');
                        }}
                        className="text-xs font-mono font-medium text-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                      >
                        {m}
                      </button>
                    ))}
                    <span className="text-xs font-mono text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Total
                    </span>
                  </div>

                  {activeHabits.map((habit) => {
                    let habitTotal = 0;
                    return (
                      <div
                        key={habit.id}
                        className="grid grid-cols-[minmax(160px,1.4fr)_repeat(12,1fr)_56px] gap-1.5 items-center py-1"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenEditHabit(habit)}
                          className="text-left text-sm font-medium text-light-on-surface dark:text-dark-on-surface truncate hover:text-light-primary dark:hover:text-dark-primary pr-2 cursor-pointer"
                        >
                          {habit.name}
                        </button>
                        {MONTH_NAMES_SHORT.map((m, mIdx) => {
                          const days = getDaysInMonth(year, mIdx);
                          const log = monthLogs[getMonthKey(year, mIdx)];
                          const completions = log?.completions ?? {};
                          let count = 0;
                          for (let d = 1; d <= days; d++) {
                            if (completions[getCompletionFieldKey(habit.id, pad2(d))]) {
                              count += 1;
                            }
                          }
                          habitTotal += count;
                          const ratio = days > 0 ? count / days : 0;
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => {
                                setSelectedMonth(mIdx);
                                setSubView('month');
                              }}
                              title={`${habit.name} · ${MONTH_NAMES_FULL[mIdx]} ${year}: ${count}/${days} days`}
                              className={`h-8 rounded-md font-mono text-[11px] tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                                ratio >= 0.75
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                  : ratio >= 0.4
                                    ? 'bg-light-primary-container dark:bg-[#5E9977] text-white dark:text-dark-on-primary'
                                    : ratio > 0
                                      ? 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary'
                                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant/60 dark:text-dark-on-surface-variant/60'
                              }`}
                            >
                              {count > 0 ? count : '·'}
                            </button>
                          );
                        })}
                        <span className="font-mono text-xs font-semibold tabular-nums text-right text-light-on-surface dark:text-dark-on-surface">
                          {habitTotal}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        /* Month Detail Grid View */
        <section className="flex flex-col gap-4">
          {/* 12-Month Horizontal Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {MONTH_NAMES_SHORT.map((m, idx) => {
              const active = idx === selectedMonth;
              const stat = monthlyStats[idx];
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMonth(idx)}
                  className={`min-h-[48px] px-3.5 rounded-xl border flex flex-col items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  <span className="text-xs font-semibold whitespace-nowrap">{m}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active
                        ? 'text-light-on-primary/85 dark:text-dark-on-primary/85'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {stat.done > 0 ? `${stat.pct}%` : '—'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-xl sm:text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {MONTH_NAMES_FULL[selectedMonth]} {year}
                </h2>
                <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 tabular-nums">
                  {currMonthStat.done} check-offs
                  <span aria-hidden="true"> · </span>
                  {currMonthStat.activeDays} / {currMonthStat.days} active days
                  <span aria-hidden="true"> · </span>
                  Scroll horizontally on phone to reach all days
                </p>
              </div>
              <span className="font-mono text-xl font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                {currMonthStat.done > 0 ? `${currMonthStat.pct}%` : '0%'}
              </span>
            </div>

            {activeHabits.length === 0 ? (
              <div className="py-10 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Add a habit to start tracking {MONTH_NAMES_FULL[selectedMonth]}.
              </div>
            ) : (
              <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                <table className="w-full border-separate border-spacing-1 min-w-[920px]">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-left text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant pr-3 py-2 min-w-[155px] max-w-[200px]">
                        Habit
                      </th>
                      {currMonthDays.map((day) => {
                        const dateObj = new Date(year, selectedMonth, day);
                        const isTodayCell = isSameDay(dateObj, today);
                        const isHard = Boolean(currMonthStat.hardDays[pad2(day)]);
                        return (
                          <th key={day} className="p-0 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleHardDay(dateObj)}
                              title={`Day ${day}${isHard ? ' (Hard day floor active — click to switch)' : ' (Click to mark hard day floor)'}`}
                              className={`w-7 h-8 rounded-md font-mono text-[11px] font-semibold tabular-nums flex flex-col items-center justify-center mx-auto transition-colors cursor-pointer ${
                                isTodayCell
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                  : isHard
                                    ? 'bg-light-secondary-container/60 dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                              }`}
                            >
                              {day}
                            </button>
                          </th>
                        );
                      })}
                      <th className="text-right text-xs font-mono font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant pl-3 min-w-[60px]">
                        Done
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeHabits.map((habit) => {
                      const completions =
                        monthLogs[currMonthStat.monthKey]?.completions ?? {};
                      let rowCount = 0;

                      return (
                        <tr key={habit.id}>
                          <td className="sticky left-0 z-10 bg-light-surface-container-lowest dark:bg-dark-surface-container-low pr-3 py-1">
                            <button
                              type="button"
                              onClick={() => onOpenEditHabit(habit)}
                              className="w-full text-left flex items-center justify-between gap-1.5 text-sm font-medium text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
                            >
                              <span className="truncate max-w-[155px]">{habit.name}</span>
                              <Pencil className="w-3 h-3 opacity-45 shrink-0" aria-hidden="true" />
                            </button>
                          </td>
                          {currMonthDays.map((day) => {
                            const dStr = pad2(day);
                            const fKey = getCompletionFieldKey(habit.id, dStr);
                            const done = Boolean(completions[fKey]);
                            if (done) rowCount += 1;
                            const dateObj = new Date(year, selectedMonth, day);
                            const isHard = Boolean(currMonthStat.hardDays[dStr]);
                            return (
                              <td key={day} className="p-0 text-center">
                                <button
                                  type="button"
                                  onClick={() => onToggleCompletion(habit.id, dateObj)}
                                  aria-label={`${habit.name} ${MONTH_NAMES_SHORT[selectedMonth]} ${day} ${done ? 'completed' : 'incomplete'}`}
                                  className={`w-7 h-7 mx-auto rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                                    done
                                      ? isHard
                                        ? 'bg-light-secondary dark:bg-dark-secondary border-light-secondary dark:border-dark-secondary text-white dark:text-dark-on-secondary'
                                        : 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary text-light-on-primary dark:text-dark-on-primary'
                                      : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant/80 dark:border-dark-outline-variant text-transparent hover:border-light-primary dark:hover:border-dark-primary'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                                </button>
                              </td>
                            );
                          })}
                          <td className="font-mono text-xs font-semibold tabular-nums text-right pl-3 text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                            {rowCount}/{currMonthStat.days}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="sticky left-0 z-10 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-semibold text-light-on-surface dark:text-dark-on-surface pt-3 pr-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                        Done / day
                      </td>
                      {currMonthStat.dailyCounts.map((count, i) => (
                        <td
                          key={i}
                          className="font-mono text-[11px] font-semibold tabular-nums text-center pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
                        >
                          {count > 0 ? count : '·'}
                        </td>
                      ))}
                      <td className="font-mono text-xs font-semibold tabular-nums text-right pt-3 pl-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary">
                        {currMonthStat.done}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-light-primary dark:bg-dark-primary" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-light-secondary dark:bg-dark-secondary" />
                Completed on hard day floor
              </span>
              <span className="text-light-on-surface-variant/80">
                Tap any day number at the top to toggle hard day floor mode.
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
