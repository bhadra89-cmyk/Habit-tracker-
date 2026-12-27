export const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const MONTH_NAMES_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export const WEEKDAY_LETTERS_MON = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
export const WEEKDAY_SHORT_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function getMonthKeyFromDate(date: Date): string {
  return getMonthKey(date.getFullYear(), date.getMonth());
}

export function getDayStrFromDate(date: Date): string {
  return pad2(date.getDate());
}

export function getDateKey(date: Date): string {
  return `${getMonthKeyFromDate(date)}-${getDayStrFromDate(date)}`;
}

export function getCompletionFieldKey(habitId: string, dayStr: string): string {
  return `${habitId}__${dayStr}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getFirstWeekdayMondayIndex(year: number, monthIndex: number): number {
  const jsDay = new Date(year, monthIndex, 1).getDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7; // 0=Mon..6=Sun
}

export function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jsDay = copy.getDay();
  const diff = (jsDay + 6) % 7;
  copy.setDate(copy.getDate() - diff);
  return copy;
}

export function getWeekDates(anchorDate: Date): Date[] {
  const monday = getMondayOfWeek(anchorDate);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return d;
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatShortDateHeader(date: Date): string {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${weekdays[date.getDay()]} · ${MONTH_NAMES_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatWeekRange(weekDates: Date[]): string {
  const first = weekDates[0];
  const last = weekDates[6];
  if (first.getMonth() === last.getMonth()) {
    return `${MONTH_NAMES_SHORT[first.getMonth()]} ${first.getDate()}–${last.getDate()}, ${first.getFullYear()}`;
  }
  if (first.getFullYear() === last.getFullYear()) {
    return `${MONTH_NAMES_SHORT[first.getMonth()]} ${first.getDate()} – ${MONTH_NAMES_SHORT[last.getMonth()]} ${last.getDate()}, ${first.getFullYear()}`;
  }
  return `${MONTH_NAMES_SHORT[first.getMonth()]} ${first.getDate()}, ${first.getFullYear()} – ${MONTH_NAMES_SHORT[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
}

export function getYearMonths(year: number): Array<{ year: number; monthIndex: number; monthKey: string; days: number }> {
  return Array.from({ length: 12 }, (_, monthIndex) => ({
    year,
    monthIndex,
    monthKey: getMonthKey(year, monthIndex),
    days: getDaysInMonth(year, monthIndex),
  }));
}

export function getDaysInYear(year: number): number {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
}

export function getElapsedDaysInMonth(year: number, monthIndex: number, today: Date): number {
  const total = getDaysInMonth(year, monthIndex);
  if (year < today.getFullYear()) return total;
  if (year > today.getFullYear()) return 0;
  if (monthIndex < today.getMonth()) return total;
  if (monthIndex > today.getMonth()) return 0;
  return Math.min(today.getDate(), total);
}

export function isFutureDate(year: number, monthIndex: number, day: number, today: Date): boolean {
  const candidate = new Date(year, monthIndex, day);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return candidate.getTime() > todayStart.getTime();
}

export function isDateCompleted(
  monthLogs: Record<string, { completions?: Record<string, boolean> }>,
  habitId: string,
  date: Date
): boolean {
  const mKey = getMonthKeyFromDate(date);
  const dStr = getDayStrFromDate(date);
  const fKey = getCompletionFieldKey(habitId, dStr);
  return Boolean(monthLogs[mKey]?.completions?.[fKey]);
}

export function isHardDayActive(
  monthLogs: Record<string, { hardDays?: Record<string, boolean> }>,
  date: Date
): boolean {
  const mKey = getMonthKeyFromDate(date);
  const dStr = getDayStrFromDate(date);
  return Boolean(monthLogs[mKey]?.hardDays?.[dStr]);
}

export function computeHabitStreaks(
  monthLogs: Record<string, { completions?: Record<string, boolean> }>,
  habitId: string,
  year: number,
  today: Date
): { currentStreak: number; bestStreak: number; totalCompletions: number } {
  let totalCompletions = 0;
  let bestStreak = 0;
  let running = 0;

  for (let m = 0; m < 12; m++) {
    const days = getDaysInMonth(year, m);
    const mKey = getMonthKey(year, m);
    const completions = monthLogs[mKey]?.completions ?? {};
    for (let d = 1; d <= days; d++) {
      const fKey = getCompletionFieldKey(habitId, pad2(d));
      const done = Boolean(completions[fKey]);
      if (done) {
        totalCompletions += 1;
        running += 1;
        if (running > bestStreak) bestStreak = running;
      } else {
        running = 0;
      }
    }
  }

  // Current streak counting backwards from today (if today isn't checked yet, allow yesterday to preserve streak)
  let currentStreak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!isDateCompleted(monthLogs, habitId, cursor)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 400; i++) {
    if (isDateCompleted(monthLogs, habitId, cursor)) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { currentStreak, bestStreak, totalCompletions };
}

export function computeOverallActiveStreak(
  monthLogs: Record<string, { completions?: Record<string, boolean> }>,
  habitIds: string[],
  today: Date
): number {
  if (habitIds.length === 0) return 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const anyDone = (date: Date) => habitIds.some((id) => isDateCompleted(monthLogs, id, date));
  if (!anyDone(cursor)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    if (anyDone(cursor)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
