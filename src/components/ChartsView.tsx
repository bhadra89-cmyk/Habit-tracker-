import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppView, CATEGORY_OPTIONS, Habit, MonthLog, ThemeMode } from '../types/habit';
import {
  computeHabitStreaks,
  computeOverallActiveStreak,
  getCompletionFieldKey,
  getDaysInMonth,
  getElapsedDaysInMonth,
  getMonthKey,
  MONTH_NAMES_FULL,
  MONTH_NAMES_SHORT,
  pad2,
} from '../lib/dateUtils';

interface ChartsViewProps {
  habits: Habit[];
  monthLogs: Record<string, MonthLog>;
  year: number;
  today: Date;
  theme: ThemeMode;
  onChangeYear: (year: number) => void;
  onNavigateView: (view: AppView) => void;
  onOpenEditHabit: (habit: Habit) => void;
}

export function ChartsView({
  habits,
  monthLogs,
  year,
  today,
  theme,
  onChangeYear,
  onNavigateView,
  onOpenEditHabit,
}: ChartsViewProps) {
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [focusMonth, setFocusMonth] = useState<number>(
    year === today.getFullYear() ? today.getMonth() : 0
  );

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const filteredHabits = useMemo(() => {
    if (selectedHabitId === 'all') return activeHabits;
    const match = activeHabits.filter((h) => h.id === selectedHabitId);
    return match.length > 0 ? match : activeHabits;
  }, [activeHabits, selectedHabitId]);

  const isDark = theme === 'dark';
  const primaryColor = isDark ? '#A1D1B4' : '#14422D';
  const mutedBarColor = isDark ? '#3B5C49' : '#B9D1C2';
  const secondaryColor = isDark ? '#FFB691' : '#8E4D2A';
  const gridColor = isDark ? '#2B332D' : '#E3E2DF';
  const axisColor = isDark ? '#A6B0A8' : '#5B635D';
  const tooltipBg = isDark ? '#1B1D1B' : '#FFFFFF';
  const tooltipBorder = isDark ? '#38413A' : '#C0C9C1';
  const tooltipText = isDark ? '#E3E2DF' : '#1B1C1A';

  const monthlyChartData = useMemo(() => {
    return Array.from({ length: 12 }, (_, mIdx) => {
      const days = getDaysInMonth(year, mIdx);
      const elapsed = getElapsedDaysInMonth(year, mIdx, today);
      const mKey = getMonthKey(year, mIdx);
      const completions = monthLogs[mKey]?.completions ?? {};
      const hardDays = monthLogs[mKey]?.hardDays ?? {};

      let done = 0;
      for (let d = 1; d <= days; d++) {
        const dStr = pad2(d);
        for (const h of filteredHabits) {
          if (completions[getCompletionFieldKey(h.id, dStr)]) done += 1;
        }
      }

      const denom = filteredHabits.length * Math.max(elapsed, 1);
      const pct =
        filteredHabits.length > 0 && elapsed > 0
          ? Math.min(100, Math.round((done / denom) * 100))
          : 0;
      const hardCount = Object.values(hardDays).filter(Boolean).length;

      return {
        monthIndex: mIdx,
        month: MONTH_NAMES_SHORT[mIdx],
        fullMonth: MONTH_NAMES_FULL[mIdx],
        pct,
        done,
        hardCount,
        elapsed,
      };
    });
  }, [filteredHabits, monthLogs, year, today]);

  const dailyTrendData = useMemo(() => {
    const days = getDaysInMonth(year, focusMonth);
    const mKey = getMonthKey(year, focusMonth);
    const completions = monthLogs[mKey]?.completions ?? {};

    return Array.from({ length: days }, (_, idx) => {
      const day = idx + 1;
      const dStr = pad2(day);
      let done = 0;
      for (const h of filteredHabits) {
        if (completions[getCompletionFieldKey(h.id, dStr)]) done += 1;
      }
      const pct =
        filteredHabits.length > 0 ? Math.round((done / filteredHabits.length) * 100) : 0;
      return {
        day: String(day),
        done,
        pct,
        total: filteredHabits.length,
      };
    });
  }, [filteredHabits, monthLogs, year, focusMonth]);

  const habitStats = useMemo(() => {
    let elapsedDaysInYear = 0;
    for (let m = 0; m < 12; m++) {
      elapsedDaysInYear += getElapsedDaysInMonth(year, m, today);
    }

    return activeHabits
      .map((habit) => {
        const streaks = computeHabitStreaks(monthLogs, habit.id, year, today);
        const expected =
          elapsedDaysInYear > 0
            ? Math.max(1, Math.round((elapsedDaysInYear / 7) * habit.targetPerWeek))
            : 1;
        const pct = Math.min(100, Math.round((streaks.totalCompletions / expected) * 100));
        const cat = CATEGORY_OPTIONS.find((c) => c.value === habit.category);
        return {
          habit,
          name: habit.name,
          shortName:
            habit.name.length > 22 ? `${habit.name.slice(0, 21)}…` : habit.name,
          categoryLabel: cat?.label ?? 'Other',
          pct,
          total: streaks.totalCompletions,
          expected,
          currentStreak: streaks.currentStreak,
          bestStreak: streaks.bestStreak,
        };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [activeHabits, monthLogs, year, today]);

  const summary = useMemo(() => {
    const totalDone = monthlyChartData.reduce((s, m) => s + m.done, 0);
    const totalElapsedDays = monthlyChartData.reduce((s, m) => s + m.elapsed, 0);
    const totalPossible = filteredHabits.length * Math.max(totalElapsedDays, 1);
    const yearlyPct =
      filteredHabits.length > 0 && totalElapsedDays > 0
        ? Math.min(100, Math.round((totalDone / totalPossible) * 100))
        : 0;

    let activeDays = 0;
    let hardDaySaves = 0;
    for (let m = 0; m < 12; m++) {
      const mKey = getMonthKey(year, m);
      const log = monthLogs[mKey];
      const completions = log?.completions ?? {};
      const hardDays = log?.hardDays ?? {};
      const days = getDaysInMonth(year, m);
      for (let d = 1; d <= days; d++) {
        const dStr = pad2(d);
        const anyDone = filteredHabits.some(
          (h) => completions[getCompletionFieldKey(h.id, dStr)]
        );
        if (anyDone) {
          activeDays += 1;
          if (hardDays[dStr]) hardDaySaves += 1;
        }
      }
    }

    const currentStreak = computeOverallActiveStreak(
      monthLogs,
      filteredHabits.map((h) => h.id),
      today
    );

    const bestHabitStreak = habitStats.reduce(
      (max, item) => Math.max(max, item.bestStreak),
      0
    );

    const monthsWithData = monthlyChartData.filter((m) => m.done > 0);
    const avgMonthlyPct =
      monthsWithData.length > 0
        ? Math.round(
            monthsWithData.reduce((s, m) => s + m.pct, 0) / monthsWithData.length
          )
        : 0;

    return {
      totalDone,
      yearlyPct,
      activeDays,
      hardDaySaves,
      currentStreak,
      bestHabitStreak,
      avgMonthlyPct,
    };
  }, [monthlyChartData, filteredHabits, monthLogs, year, today, habitStats]);

  const hasAnyData = summary.totalDone > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-light-on-surface dark:text-dark-on-surface">
            Progress charts
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            12-month consistency trends, daily momentum, and streaks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          <select
            aria-label="Filter by habit"
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="min-h-[42px] px-3.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-sm font-medium text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none cursor-pointer max-w-[220px]"
          >
            <option value="all">All active habits ({activeHabits.length})</option>
            {activeHabits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5">
          <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Yearly consistency
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-light-primary dark:text-dark-primary mt-1">
            {summary.yearlyPct}%
          </p>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 tabular-nums">
            {summary.totalDone} total check-offs
          </p>
        </div>

        <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5">
          <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Current streak
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-1">
            {summary.currentStreak}d
          </p>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 tabular-nums">
            Best habit streak: {summary.bestHabitStreak}d
          </p>
        </div>

        <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5">
          <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Active days
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-1">
            {summary.activeDays}
          </p>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 tabular-nums">
            Days with ≥1 habit done
          </p>
        </div>

        <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-5">
          <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Hard-day saves
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-light-secondary dark:text-dark-secondary mt-1">
            {summary.hardDaySaves}
          </p>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Rhythm kept on floor mode
          </p>
        </div>
      </section>

      {!hasAnyData && (
        <div className="rounded-2xl bg-light-surface-variant/70 dark:bg-dark-surface-variant border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-light-on-surface dark:text-dark-on-surface">
            No check-offs recorded for {year} yet. Check off your first habit today and all 12-month charts will update live.
          </p>
          <button
            type="button"
            onClick={() => onNavigateView('today')}
            className="min-h-[40px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>Go to Today</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 12-Month Consistency Bar Chart */}
        <section className="xl:col-span-7 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
                Monthly consistency ({year})
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                Tap any month bar to inspect its daily trend below
              </p>
            </div>
            {summary.avgMonthlyPct > 0 && (
              <span className="font-mono text-xs font-semibold tabular-nums text-light-secondary dark:text-dark-secondary">
                Avg {summary.avgMonthlyPct}%
              </span>
            )}
          </div>

          <div className="w-full h-[270px] sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyChartData}
                margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                onClick={(state) => {
                  const activeIdx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : null;
                  if (activeIdx !== null && activeIdx >= 0 && activeIdx < 12) {
                    setFocusMonth(activeIdx);
                  }
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridColor}
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(20,66,45,0.05)' }}
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    fontSize: 13,
                    color: tooltipText,
                  }}
                  formatter={(value: unknown, _name: unknown, props: { payload?: { done?: number; fullMonth?: string } }) => [
                    `${String(value)}% (${props?.payload?.done ?? 0} check-offs)`,
                    props?.payload?.fullMonth ?? 'Month',
                  ]}
                />
                {summary.avgMonthlyPct > 0 && (
                  <ReferenceLine
                    y={summary.avgMonthlyPct}
                    stroke={secondaryColor}
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                )}
                <Bar dataKey="pct" radius={[6, 6, 0, 0]} maxBarSize={36} className="cursor-pointer">
                  {monthlyChartData.map((entry) => (
                    <Cell
                      key={entry.month}
                      fill={entry.monthIndex === focusMonth ? primaryColor : mutedBarColor}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Daily Trend Area Chart for Selected Month */}
        <section className="xl:col-span-5 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
                {MONTH_NAMES_FULL[focusMonth]} daily trend
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                Day-by-day completion rate
              </p>
            </div>
            <select
              aria-label="Choose month"
              value={focusMonth}
              onChange={(e) => setFocusMonth(Number(e.target.value))}
              className="min-h-[36px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              {MONTH_NAMES_SHORT.map((m, idx) => (
                <option key={m} value={idx}>
                  {MONTH_NAMES_FULL[idx]}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full h-[270px] sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dailyTrendData}
                margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="anchorAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryColor} stopOpacity={isDark ? 0.35 : 0.25} />
                    <stop offset="95%" stopColor={primaryColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridColor}
                />
                <XAxis
                  dataKey="day"
                  interval={4}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    fontSize: 13,
                    color: tooltipText,
                  }}
                  labelFormatter={(label) => `${MONTH_NAMES_SHORT[focusMonth]} ${String(label)}`}
                  formatter={(value: unknown, _name: unknown, props: { payload?: { done?: number; total?: number } }) => [
                    `${String(value)}% (${props?.payload?.done ?? 0}/${props?.payload?.total ?? 0})`,
                    'Completed',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="pct"
                  stroke={primaryColor}
                  strokeWidth={2}
                  fill="url(#anchorAreaFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Per-Habit Performance Comparison */}
      {habitStats.length > 0 && (
        <section className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
              Habit consistency &amp; streaks
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Measured against each habit&apos;s weekly target in {year}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 h-[220px] sm:h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={habitStats}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke={gridColor}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={120}
                    tick={{ fill: tooltipText, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      fontSize: 13,
                      color: tooltipText,
                    }}
                    formatter={(value: unknown) => [`${String(value)}%`, 'Target pace']}
                  />
                  <Bar dataKey="pct" fill={primaryColor} radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[440px]">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-left text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="py-2 pr-3">Habit</th>
                    <th className="py-2 px-3 text-right">Done</th>
                    <th className="py-2 px-3 text-right">Target pace</th>
                    <th className="py-2 px-3 text-right">Streak</th>
                    <th className="py-2 pl-3 text-right">Best</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
                  {habitStats.map((row) => (
                    <tr key={row.habit.id}>
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => onOpenEditHabit(row.habit)}
                          className="text-left font-medium text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer"
                        >
                          {row.name}
                        </button>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {row.categoryLabel} · {row.habit.targetPerWeek}d/wk
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {row.total}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                        {row.pct}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {row.currentStreak}d
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {row.bestStreak}d
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
