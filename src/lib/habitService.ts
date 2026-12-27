import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  HABIT_CONSTRAINTS,
  Habit,
  HabitCategory,
  HabitDraft,
  LocalStoreState,
  MonthLog,
  ThemeMode,
  UserProfile,
} from '../types/habit';
import { createDefaultProfile, STARTER_HABIT_DRAFTS } from './defaultData';
import { getCompletionFieldKey } from './dateUtils';

const LOCAL_STORAGE_KEY = 'anchor_habit_tracker_v1';

const VALID_CATEGORIES: HabitCategory[] = [
  'focus',
  'health',
  'rest',
  'growth',
  'mind',
  'other',
];

export function sanitizeHabitDraft(draft: HabitDraft): HabitDraft {
  const cleanName = draft.name.trim().slice(0, HABIT_CONSTRAINTS.nameMaxLength);
  const cleanHard = draft.hardDayVersion
    .trim()
    .slice(0, HABIT_CONSTRAINTS.hardDayMaxLength);
  const cleanCue = draft.cue.trim().slice(0, HABIT_CONSTRAINTS.cueMaxLength);
  const category = VALID_CATEGORIES.includes(draft.category)
    ? draft.category
    : 'other';
  const targetPerWeek = Math.max(
    HABIT_CONSTRAINTS.minTargetPerWeek,
    Math.min(HABIT_CONSTRAINTS.maxTargetPerWeek, Math.round(draft.targetPerWeek || 7))
  );
  return {
    name: cleanName,
    hardDayVersion: cleanHard || `2 min: ${cleanName}`.slice(0, HABIT_CONSTRAINTS.hardDayMaxLength),
    cue: cleanCue,
    category,
    targetPerWeek,
  };
}

export function generateSafeId(prefix = 'h'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function loadLocalState(fallbackYear: number): LocalStoreState | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalStoreState;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.habits)) return null;
    return {
      profile: {
        ...createDefaultProfile('local', fallbackYear),
        ...parsed.profile,
      },
      habits: parsed.habits,
      monthLogs: parsed.monthLogs ?? {},
    };
  } catch {
    return null;
  }
}

export function saveLocalState(state: LocalStoreState): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function clearLocalState(): void {
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export async function loadUserWorkspace(
  uid: string,
  defaultYear: number,
  seedFromLocal?: LocalStoreState | null
): Promise<{
  profile: UserProfile;
  habits: Habit[];
  monthLogs: Record<string, MonthLog>;
}> {
  const userDocRef = doc(db, 'users', uid);
  let profile: UserProfile;

  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      profile = {
        ownerId: uid,
        identityStatement: String(data.identityStatement || ''),
        hardDayReminder: String(data.hardDayReminder || ''),
        theme: data.theme === 'dark' ? 'dark' : 'light',
        selectedYear:
          typeof data.selectedYear === 'number' ? data.selectedYear : defaultYear,
        seededDemo: Boolean(data.seededDemo),
      };
    } else {
      const baseProfile = seedFromLocal?.profile
        ? {
            ownerId: uid,
            identityStatement: seedFromLocal.profile.identityStatement.slice(
              0,
              HABIT_CONSTRAINTS.identityMaxLength
            ),
            hardDayReminder: seedFromLocal.profile.hardDayReminder.slice(
              0,
              HABIT_CONSTRAINTS.reminderMaxLength
            ),
            theme: seedFromLocal.profile.theme === 'dark' ? ('dark' as ThemeMode) : ('light' as ThemeMode),
            selectedYear: seedFromLocal.profile.selectedYear || defaultYear,
            seededDemo: true,
          }
        : createDefaultProfile(uid, defaultYear);

      const batch = writeBatch(db);
      batch.set(userDocRef, {
        ...baseProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const starterDrafts =
        seedFromLocal && seedFromLocal.habits.length > 0
          ? seedFromLocal.habits.slice(0, 10)
          : STARTER_HABIT_DRAFTS.map((d, idx) => ({
              ...d,
              id: `h_${idx + 1}`,
              sortOrder: idx,
              archived: false,
            }));

      const idMap = new Map<string, string>();
      starterDrafts.forEach((h, idx) => {
        const newId =
          'id' in h && HABIT_CONSTRAINTS.idPattern.test(h.id) && !h.id.startsWith('local_')
            ? h.id
            : generateSafeId('h');
        if ('id' in h) idMap.set(h.id, newId);
        const clean = sanitizeHabitDraft({
          name: h.name,
          hardDayVersion: h.hardDayVersion,
          cue: h.cue,
          category: h.category,
          targetPerWeek: h.targetPerWeek,
        });
        batch.set(doc(db, 'users', uid, 'habits', newId), {
          ownerId: uid,
          name: clean.name,
          hardDayVersion: clean.hardDayVersion,
          cue: clean.cue,
          category: clean.category,
          targetPerWeek: clean.targetPerWeek,
          sortOrder: Math.min(idx, HABIT_CONSTRAINTS.maxSortOrder),
          archived: Boolean('archived' in h ? h.archived : false),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      if (seedFromLocal?.monthLogs) {
        const monthEntries = Object.entries(seedFromLocal.monthLogs).slice(0, 12);
        for (const [mKey, log] of monthEntries) {
          if (!HABIT_CONSTRAINTS.monthKeyPattern.test(mKey)) continue;
          const remappedCompletions: Record<string, boolean> = {};
          for (const [k, v] of Object.entries(log.completions ?? {})) {
            if (!v) continue;
            const [oldHabitId, dayPart] = k.split('__');
            const mappedId = idMap.get(oldHabitId);
            if (mappedId && dayPart) {
              remappedCompletions[getCompletionFieldKey(mappedId, dayPart)] = true;
            }
          }
          const cleanHardDays: Record<string, boolean> = {};
          for (const [d, v] of Object.entries(log.hardDays ?? {})) {
            if (v) cleanHardDays[d] = true;
          }
          if (
            Object.keys(remappedCompletions).length > 0 ||
            Object.keys(cleanHardDays).length > 0
          ) {
            batch.set(doc(db, 'users', uid, 'monthLogs', mKey), {
              ownerId: uid,
              monthKey: mKey,
              completions: remappedCompletions,
              hardDays: cleanHardDays,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      await batch.commit();
      profile = baseProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  let habits: Habit[] = [];
  try {
    const habitsQuery = query(
      collection(db, 'users', uid, 'habits'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(habitsQuery);
    habits = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          name: String(data.name || ''),
          hardDayVersion: String(data.hardDayVersion || ''),
          cue: String(data.cue || ''),
          category: VALID_CATEGORIES.includes(data.category)
            ? (data.category as HabitCategory)
            : 'other',
          targetPerWeek: Number(data.targetPerWeek || 7),
          sortOrder: Number(data.sortOrder ?? 0),
          archived: Boolean(data.archived),
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/habits`);
  }

  const monthLogs: Record<string, MonthLog> = {};
  try {
    const logsQuery = query(
      collection(db, 'users', uid, 'monthLogs'),
      where('ownerId', '==', uid),
      limit(48)
    );
    const snap = await getDocs(logsQuery);
    snap.docs.forEach((d) => {
      const data = d.data();
      monthLogs[d.id] = {
        ownerId: String(data.ownerId || uid),
        monthKey: String(data.monthKey || d.id),
        completions: (data.completions ?? {}) as Record<string, boolean>,
        hardDays: (data.hardDays ?? {}) as Record<string, boolean>,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/monthLogs`);
  }

  return { profile, habits, monthLogs };
}

export async function updateUserProfileRemote(
  uid: string,
  patch: Partial<Pick<UserProfile, 'identityStatement' | 'hardDayReminder' | 'theme' | 'selectedYear'>>
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.identityStatement !== undefined) {
    payload.identityStatement = patch.identityStatement
      .trim()
      .slice(0, HABIT_CONSTRAINTS.identityMaxLength);
  }
  if (patch.hardDayReminder !== undefined) {
    payload.hardDayReminder = patch.hardDayReminder
      .trim()
      .slice(0, HABIT_CONSTRAINTS.reminderMaxLength);
  }
  if (patch.theme !== undefined) {
    payload.theme = patch.theme === 'dark' ? 'dark' : 'light';
  }
  if (patch.selectedYear !== undefined) {
    payload.selectedYear = Math.max(
      HABIT_CONSTRAINTS.minYear,
      Math.min(HABIT_CONSTRAINTS.maxYear, Math.round(patch.selectedYear))
    );
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function createHabitRemote(
  uid: string,
  draft: HabitDraft,
  sortOrder: number
): Promise<Habit> {
  const id = generateSafeId('h');
  const clean = sanitizeHabitDraft(draft);
  const clampedSort = Math.max(0, Math.min(HABIT_CONSTRAINTS.maxSortOrder, Math.round(sortOrder)));

  try {
    await setDoc(doc(db, 'users', uid, 'habits', id), {
      ownerId: uid,
      name: clean.name,
      hardDayVersion: clean.hardDayVersion,
      cue: clean.cue,
      category: clean.category,
      targetPerWeek: clean.targetPerWeek,
      sortOrder: clampedSort,
      archived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/habits/${id}`);
  }

  return {
    id,
    ownerId: uid,
    ...clean,
    sortOrder: clampedSort,
    archived: false,
  };
}

export async function updateHabitRemote(
  uid: string,
  habitId: string,
  patch: Partial<HabitDraft & { sortOrder: number; archived: boolean }>
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.name !== undefined) {
    payload.name = patch.name.trim().slice(0, HABIT_CONSTRAINTS.nameMaxLength);
  }
  if (patch.hardDayVersion !== undefined) {
    payload.hardDayVersion = patch.hardDayVersion
      .trim()
      .slice(0, HABIT_CONSTRAINTS.hardDayMaxLength);
  }
  if (patch.cue !== undefined) {
    payload.cue = patch.cue.trim().slice(0, HABIT_CONSTRAINTS.cueMaxLength);
  }
  if (patch.category !== undefined && VALID_CATEGORIES.includes(patch.category)) {
    payload.category = patch.category;
  }
  if (patch.targetPerWeek !== undefined) {
    payload.targetPerWeek = Math.max(
      HABIT_CONSTRAINTS.minTargetPerWeek,
      Math.min(HABIT_CONSTRAINTS.maxTargetPerWeek, Math.round(patch.targetPerWeek))
    );
  }
  if (patch.sortOrder !== undefined) {
    payload.sortOrder = Math.max(
      0,
      Math.min(HABIT_CONSTRAINTS.maxSortOrder, Math.round(patch.sortOrder))
    );
  }
  if (patch.archived !== undefined) {
    payload.archived = Boolean(patch.archived);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'habits', habitId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/habits/${habitId}`);
  }
}

export async function deleteHabitRemote(uid: string, habitId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/habits/${habitId}`);
  }
}

export async function reorderHabitsRemote(
  uid: string,
  orderedHabits: Habit[]
): Promise<void> {
  const batch = writeBatch(db);
  orderedHabits.forEach((h, idx) => {
    batch.update(doc(db, 'users', uid, 'habits', h.id), {
      sortOrder: Math.min(idx, HABIT_CONSTRAINTS.maxSortOrder),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/habits`);
  }
}

export async function toggleCompletionRemote(
  uid: string,
  monthKey: string,
  dayStr: string,
  habitId: string,
  nextValue: boolean,
  hasExistingDoc: boolean
): Promise<void> {
  const ref = doc(db, 'users', uid, 'monthLogs', monthKey);
  const fKey = getCompletionFieldKey(habitId, dayStr);
  try {
    if (!hasExistingDoc) {
      await setDoc(ref, {
        ownerId: uid,
        monthKey,
        completions: nextValue ? { [fKey]: true } : {},
        hardDays: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        [`completions.${fKey}`]: nextValue ? true : deleteField(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/monthLogs/${monthKey}`);
  }
}

export async function toggleHardDayRemote(
  uid: string,
  monthKey: string,
  dayStr: string,
  nextValue: boolean,
  hasExistingDoc: boolean
): Promise<void> {
  const ref = doc(db, 'users', uid, 'monthLogs', monthKey);
  try {
    if (!hasExistingDoc) {
      await setDoc(ref, {
        ownerId: uid,
        monthKey,
        completions: {},
        hardDays: nextValue ? { [dayStr]: true } : {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        [`hardDays.${dayStr}`]: nextValue ? true : deleteField(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/monthLogs/${monthKey}`);
  }
}

export async function seedStarterHabitsRemote(uid: string): Promise<Habit[]> {
  const batch = writeBatch(db);
  const created: Habit[] = [];
  STARTER_HABIT_DRAFTS.forEach((draft, idx) => {
    const id = generateSafeId('h');
    const clean = sanitizeHabitDraft(draft);
    batch.set(doc(db, 'users', uid, 'habits', id), {
      ownerId: uid,
      name: clean.name,
      hardDayVersion: clean.hardDayVersion,
      cue: clean.cue,
      category: clean.category,
      targetPerWeek: clean.targetPerWeek,
      sortOrder: idx,
      archived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    created.push({
      id,
      ownerId: uid,
      ...clean,
      sortOrder: idx,
      archived: false,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/habits`);
  }
  return created;
}

export function exportYearToCsv(
  year: number,
  habits: Habit[],
  monthLogs: Record<string, MonthLog>
): string {
  const header = ['Date', 'Month', 'Hard Day Floor', ...habits.map((h) => `"${h.name.replace(/"/g, '""')}"`)];
  const rows: string[] = [header.join(',')];

  for (let m = 0; m < 12; m++) {
    const mKey = `${year}-${String(m + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const log = monthLogs[mKey];
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = String(d).padStart(2, '0');
      const dateStr = `${mKey}-${dStr}`;
      const isHard = log?.hardDays?.[dStr] ? 'Yes' : 'No';
      const checks = habits.map((h) =>
        log?.completions?.[getCompletionFieldKey(h.id, dStr)] ? '1' : '0'
      );
      rows.push([dateStr, mKey, isHard, ...checks].join(','));
    }
  }
  return rows.join('\n');
}
