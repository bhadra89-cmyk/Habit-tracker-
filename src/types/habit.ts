export type HabitCategory = 'focus' | 'health' | 'rest' | 'growth' | 'mind' | 'other';
export type ThemeMode = 'light' | 'dark';

export const HABIT_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  monthKeyPattern: /^\d{4}-(0[1-9]|1[0-2])$/,
  nameMinLength: 1,
  nameMaxLength: 80,
  hardDayMaxLength: 100,
  cueMaxLength: 100,
  identityMaxLength: 240,
  reminderMaxLength: 400,
  minYear: 2020,
  maxYear: 2100,
  minTargetPerWeek: 1,
  maxTargetPerWeek: 7,
  maxSortOrder: 999,
  maxCompletionsPerMonth: 1200,
  maxHardDaysPerMonth: 31,
} as const;

export const CATEGORY_OPTIONS: Array<{
  value: HabitCategory;
  label: string;
  color: string;
  darkColor: string;
}> = [
  { value: 'focus', label: 'Focus', color: '#14422D', darkColor: '#A1D1B4' },
  { value: 'health', label: 'Health', color: '#2D5A43', darkColor: '#7DC299' },
  { value: 'rest', label: 'Rest', color: '#5B2D2F', darkColor: '#E8A7AA' },
  { value: 'growth', label: 'Growth', color: '#8E4D2A', darkColor: '#FFB691' },
  { value: 'mind', label: 'Mind', color: '#4B5E54', darkColor: '#98B4A4' },
  { value: 'other', label: 'Other', color: '#717973', darkColor: '#B5BDB6' },
];

export interface Habit {
  id: string;
  ownerId: string;
  name: string;
  hardDayVersion: string;
  cue: string;
  category: HabitCategory;
  targetPerWeek: number;
  sortOrder: number;
  archived: boolean;
}

export interface UserProfile {
  ownerId: string;
  identityStatement: string;
  hardDayReminder: string;
  theme: ThemeMode;
  selectedYear: number;
  seededDemo: boolean;
}

export interface MonthLog {
  ownerId: string;
  monthKey: string;
  /** Keys are `${habitId}__${DD}` where DD is zero-padded 01..31 */
  completions: Record<string, boolean>;
  /** Keys are zero-padded DD (01..31) */
  hardDays: Record<string, boolean>;
}

export interface HabitDraft {
  name: string;
  hardDayVersion: string;
  cue: string;
  category: HabitCategory;
  targetPerWeek: number;
}

export type AppView = 'today' | 'tracker' | 'charts' | 'habits';

export interface LocalStoreState {
  profile: UserProfile;
  habits: Habit[];
  monthLogs: Record<string, MonthLog>;
}
