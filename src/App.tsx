import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  AppView,
  Habit,
  HabitDraft,
  MonthLog,
  ThemeMode,
  UserProfile,
} from './types/habit';
import {
  getCompletionFieldKey,
  getDayStrFromDate,
  getMonthKeyFromDate,
} from './lib/dateUtils';
import {
  createLocalInitialState,
  STARTER_HABIT_DRAFTS,
} from './lib/defaultData';
import {
  clearLocalState,
  createHabitRemote,
  deleteHabitRemote,
  generateSafeId,
  loadLocalState,
  loadUserWorkspace,
  reorderHabitsRemote,
  sanitizeHabitDraft,
  saveLocalState,
  seedStarterHabitsRemote,
  toggleCompletionRemote,
  toggleHardDayRemote,
  updateHabitRemote,
  updateUserProfileRemote,
} from './lib/habitService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { MobileNav } from './components/MobileNav';
import { HabitModal } from './components/HabitModal';
import { TodayView } from './components/TodayView';
import { Tracker12MonthView } from './components/Tracker12MonthView';
import { ChartsView } from './components/ChartsView';
import { HabitsManagerView } from './components/HabitsManagerView';

function AnchorApp() {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const defaultYear = today.getFullYear();

  const initialLocal = useMemo(() => {
    return loadLocalState(defaultYear) ?? createLocalInitialState(defaultYear);
  }, [defaultYear]);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('today');
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [selectedYear, setSelectedYear] = useState<number>(
    initialLocal.profile.selectedYear || defaultYear
  );
  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [habits, setHabits] = useState<Habit[]>(initialLocal.habits);
  const [monthLogs, setMonthLogs] = useState<Record<string, MonthLog>>(
    initialLocal.monthLogs
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const theme: ThemeMode = profile.theme === 'dark' ? 'dark' : 'light';

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Run connectivity check once on boot
  useEffect(() => {
    testConnection();
  }, []);

  // Persist local guest mode state whenever signed out
  useEffect(() => {
    if (authLoading || user) return;
    saveLocalState({ profile: { ...profile, selectedYear }, habits, monthLogs });
  }, [authLoading, user, profile, selectedYear, habits, monthLogs]);

  // Subscribe to Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        setDataLoading(true);
        try {
          const pendingLocal = loadLocalState(defaultYear);
          const loaded = await loadUserWorkspace(
            nextUser.uid,
            defaultYear,
            pendingLocal
          );
          setProfile(loaded.profile);
          setHabits(loaded.habits);
          setMonthLogs(loaded.monthLogs);
          setSelectedYear(loaded.profile.selectedYear || defaultYear);
          if (pendingLocal) {
            clearLocalState();
          }
        } catch (error) {
          console.error(error);
          setNotice(
            error instanceof Error && error.message.includes('Quota exceeded')
              ? 'Database quota reached for today. Quota resets at midnight Pacific.'
              : 'Could not load cloud data. Please try signing in again.'
          );
        } finally {
          setDataLoading(false);
        }
      }
    });
    return unsub;
  }, [defaultYear]);

  // Clear transient notices after 4.5s
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setNotice('Sign-in did not complete. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    const freshLocal = createLocalInitialState(defaultYear);
    setProfile(freshLocal.profile);
    setHabits(freshLocal.habits);
    setMonthLogs(freshLocal.monthLogs);
    setSelectedYear(defaultYear);
    setActiveView('today');
  }, [defaultYear]);

  const handleToggleTheme = useCallback(async () => {
    const nextTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setProfile((prev) => ({ ...prev, theme: nextTheme }));
    if (user) {
      try {
        await updateUserProfileRemote(user.uid, { theme: nextTheme });
      } catch {
        setNotice('Could not save theme preference.');
      }
    }
  }, [theme, user]);

  const handleChangeYear = useCallback(
    async (nextYear: number) => {
      setSelectedYear(nextYear);
      setProfile((prev) => ({ ...prev, selectedYear: nextYear }));
      if (user) {
        try {
          await updateUserProfileRemote(user.uid, { selectedYear: nextYear });
        } catch {
          setNotice('Could not save selected year.');
        }
      }
    },
    [user]
  );

  const handleSaveSettings = useCallback(
    async (patch: { identityStatement?: string; hardDayReminder?: string }) => {
      setProfile((prev) => ({
        ...prev,
        ...(patch.identityStatement !== undefined
          ? { identityStatement: patch.identityStatement }
          : {}),
        ...(patch.hardDayReminder !== undefined
          ? { hardDayReminder: patch.hardDayReminder }
          : {}),
      }));
      if (user) {
        try {
          await updateUserProfileRemote(user.uid, patch);
        } catch {
          setNotice('Could not save your anchor changes.');
        }
      }
    },
    [user]
  );

  const handleSaveHabit = useCallback(
    async (draft: HabitDraft, habitId?: string) => {
      const clean = sanitizeHabitDraft(draft);
      if (habitId) {
        setHabits((prev) =>
          prev.map((h) => (h.id === habitId ? { ...h, ...clean } : h))
        );
        if (user) {
          await updateHabitRemote(user.uid, habitId, clean);
        }
      } else {
        if (user) {
          const created = await createHabitRemote(user.uid, clean, habits.length);
          setHabits((prev) => [...prev, created]);
        } else {
          const localHabit: Habit = {
            id: generateSafeId('local'),
            ownerId: 'local',
            ...clean,
            sortOrder: habits.length,
            archived: false,
          };
          setHabits((prev) => [...prev, localHabit]);
        }
      }
    },
    [user, habits.length]
  );

  const handleToggleArchive = useCallback(
    async (habit: Habit) => {
      const nextArchived = !habit.archived;
      setHabits((prev) =>
        prev.map((h) => (h.id === habit.id ? { ...h, archived: nextArchived } : h))
      );
      if (user) {
        try {
          await updateHabitRemote(user.uid, habit.id, { archived: nextArchived });
        } catch {
          setNotice('Could not update habit status.');
        }
      }
    },
    [user]
  );

  const handleDeleteHabit = useCallback(
    async (habit: Habit) => {
      setHabits((prev) => prev.filter((h) => h.id !== habit.id));
      if (user) {
        try {
          await deleteHabitRemote(user.uid, habit.id);
        } catch {
          setNotice('Could not delete habit.');
        }
      }
    },
    [user]
  );

  const handleReorderHabit = useCallback(
    async (habitId: string, direction: 'up' | 'down') => {
      const active = habits.filter((h) => !h.archived);
      const archived = habits.filter((h) => h.archived);
      const idx = active.findIndex((h) => h.id === habitId);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= active.length) return;

      const swapped = [...active];
      const [moved] = swapped.splice(idx, 1);
      swapped.splice(targetIdx, 0, moved);

      const reindexed = swapped.map((h, i) => ({ ...h, sortOrder: i }));
      setHabits([...reindexed, ...archived]);

      if (user) {
        try {
          await reorderHabitsRemote(user.uid, reindexed);
        } catch {
          setNotice('Could not save habit order.');
        }
      }
    },
    [habits, user]
  );

  const handleToggleCompletion = useCallback(
    async (habitId: string, date: Date) => {
      const mKey = getMonthKeyFromDate(date);
      const dStr = getDayStrFromDate(date);
      const fKey = getCompletionFieldKey(habitId, dStr);
      const existingLog = monthLogs[mKey];
      const currentlyDone = Boolean(existingLog?.completions?.[fKey]);
      const nextValue = !currentlyDone;
      const hadDoc = Boolean(existingLog);

      setMonthLogs((prev) => {
        const curr = prev[mKey] ?? {
          ownerId: user?.uid ?? 'local',
          monthKey: mKey,
          completions: {},
          hardDays: {},
        };
        const nextCompletions = { ...curr.completions };
        if (nextValue) {
          nextCompletions[fKey] = true;
        } else {
          delete nextCompletions[fKey];
        }
        return {
          ...prev,
          [mKey]: { ...curr, completions: nextCompletions },
        };
      });

      if (user) {
        try {
          await toggleCompletionRemote(
            user.uid,
            mKey,
            dStr,
            habitId,
            nextValue,
            hadDoc
          );
        } catch {
          setNotice('Could not save check-off. Please try again.');
        }
      }
    },
    [monthLogs, user]
  );

  const handleToggleHardDay = useCallback(
    async (date: Date) => {
      const mKey = getMonthKeyFromDate(date);
      const dStr = getDayStrFromDate(date);
      const existingLog = monthLogs[mKey];
      const currentlyHard = Boolean(existingLog?.hardDays?.[dStr]);
      const nextValue = !currentlyHard;
      const hadDoc = Boolean(existingLog);

      setMonthLogs((prev) => {
        const curr = prev[mKey] ?? {
          ownerId: user?.uid ?? 'local',
          monthKey: mKey,
          completions: {},
          hardDays: {},
        };
        const nextHardDays = { ...curr.hardDays };
        if (nextValue) {
          nextHardDays[dStr] = true;
        } else {
          delete nextHardDays[dStr];
        }
        return {
          ...prev,
          [mKey]: { ...curr, hardDays: nextHardDays },
        };
      });

      if (user) {
        try {
          await toggleHardDayRemote(user.uid, mKey, dStr, nextValue, hadDoc);
        } catch {
          setNotice('Could not save hard day mode.');
        }
      }
    },
    [monthLogs, user]
  );

  const handleLoadStarterHabits = useCallback(async () => {
    if (user) {
      try {
        const created = await seedStarterHabitsRemote(user.uid);
        setHabits((prev) => [...prev, ...created]);
      } catch {
        setNotice('Could not load starter habits.');
      }
    } else {
      const created: Habit[] = STARTER_HABIT_DRAFTS.map((draft, i) => ({
        id: generateSafeId('local'),
        ownerId: 'local',
        ...draft,
        sortOrder: i,
        archived: false,
      }));
      setHabits(created);
    }
  }, [user]);

  const openAddModal = useCallback(() => {
    setEditingHabit(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  }, []);

  return (
    <div className="min-h-[100dvh] bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        user={user}
        authLoading={authLoading}
        signingIn={signingIn}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 md:pb-12">
        {notice && (
          <div
            role="status"
            className="mb-5 px-4 py-3 rounded-xl border border-light-secondary/40 dark:border-dark-secondary/40 bg-light-secondary-container/25 dark:bg-dark-secondary-container/30 text-sm text-light-on-surface dark:text-dark-on-surface"
          >
            {notice}
          </div>
        )}

        {dataLoading ? (
          <div className="flex flex-col gap-5 animate-pulse">
            <div className="h-32 rounded-2xl bg-light-surface-container dark:bg-dark-surface-container" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-80 rounded-2xl bg-light-surface-container dark:bg-dark-surface-container" />
              <div className="lg:col-span-5 h-80 rounded-2xl bg-light-surface-container dark:bg-dark-surface-container" />
            </div>
          </div>
        ) : (
          <>
            {activeView === 'today' && (
              <TodayView
                profile={profile}
                habits={habits}
                monthLogs={monthLogs}
                today={today}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onToggleCompletion={handleToggleCompletion}
                onToggleHardDay={handleToggleHardDay}
                onSaveIdentity={(statement) =>
                  handleSaveSettings({ identityStatement: statement })
                }
                onOpenAddHabit={openAddModal}
                onOpenEditHabit={openEditModal}
                onNavigateView={setActiveView}
                isSignedIn={Boolean(user)}
                onSignIn={handleSignIn}
              />
            )}

            {activeView === 'tracker' && (
              <Tracker12MonthView
                habits={habits}
                monthLogs={monthLogs}
                year={selectedYear}
                today={today}
                onChangeYear={handleChangeYear}
                onToggleCompletion={handleToggleCompletion}
                onToggleHardDay={handleToggleHardDay}
                onOpenAddHabit={openAddModal}
                onOpenEditHabit={openEditModal}
              />
            )}

            {activeView === 'charts' && (
              <ChartsView
                habits={habits}
                monthLogs={monthLogs}
                year={selectedYear}
                today={today}
                theme={theme}
                onChangeYear={handleChangeYear}
                onNavigateView={setActiveView}
                onOpenEditHabit={openEditModal}
              />
            )}

            {activeView === 'habits' && (
              <HabitsManagerView
                profile={profile}
                habits={habits}
                monthLogs={monthLogs}
                year={selectedYear}
                theme={theme}
                onToggleTheme={handleToggleTheme}
                onOpenAddHabit={openAddModal}
                onOpenEditHabit={openEditModal}
                onReorderHabit={handleReorderHabit}
                onToggleArchive={handleToggleArchive}
                onDeleteHabit={handleDeleteHabit}
                onSaveSettings={handleSaveSettings}
                onLoadStarterHabits={handleLoadStarterHabits}
              />
            )}
          </>
        )}
      </main>

      <MobileNav activeView={activeView} onSelectView={setActiveView} />

      <HabitModal
        open={modalOpen}
        editingHabit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveHabit}
        onToggleArchive={handleToggleArchive}
        onDelete={handleDeleteHabit}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AnchorApp />
    </ErrorBoundary>
  );
}
