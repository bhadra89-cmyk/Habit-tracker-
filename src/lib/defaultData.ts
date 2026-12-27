import { Habit, HabitDraft, LocalStoreState, UserProfile } from '../types/habit';

export const DEFAULT_IDENTITY =
  'chooses progress over perfection, even on low-energy days.';

export const DEFAULT_HARD_DAY_REMINDER =
  'On drained or overwhelming days, do the 10-minute version: 10 min focus + early sleep. Protecting the rhythm matters more than a perfect score.';

export const STARTER_HABIT_DRAFTS: HabitDraft[] = [
  {
    name: '90 min focus block',
    hardDayVersion: '10 min focus sprint',
    cue: 'Coffee poured',
    category: 'focus',
    targetPerWeek: 6,
  },
  {
    name: 'Cook one whole meal',
    hardDayVersion: 'Simple warm meal or fruit',
    cue: 'Kettle boils at 6 PM',
    category: 'health',
    targetPerWeek: 6,
  },
  {
    name: '10k steps walk',
    hardDayVersion: '5 min outdoor fresh air',
    cue: 'Lunch finished',
    category: 'health',
    targetPerWeek: 5,
  },
  {
    name: 'Lights out by 10:30',
    hardDayVersion: 'Screens off by 11:00',
    cue: '10 PM alarm',
    category: 'rest',
    targetPerWeek: 6,
  },
];

export function createDefaultProfile(ownerId: string, year: number): UserProfile {
  return {
    ownerId,
    identityStatement: DEFAULT_IDENTITY,
    hardDayReminder: DEFAULT_HARD_DAY_REMINDER,
    theme: 'light',
    selectedYear: year,
    seededDemo: true,
  };
}

export function createLocalInitialState(year: number): LocalStoreState {
  const habits: Habit[] = STARTER_HABIT_DRAFTS.map((draft, index) => ({
    id: `local_${index + 1}`,
    ownerId: 'local',
    name: draft.name,
    hardDayVersion: draft.hardDayVersion,
    cue: draft.cue,
    category: draft.category,
    targetPerWeek: draft.targetPerWeek,
    sortOrder: index,
    archived: false,
  }));

  return {
    profile: createDefaultProfile('local', year),
    habits,
    monthLogs: {},
  };
}
