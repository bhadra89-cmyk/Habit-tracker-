import { FormEvent, useEffect, useState } from 'react';
import { Archive, ArchiveRestore, Trash2, X, Zap } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  HABIT_CONSTRAINTS,
  Habit,
  HabitCategory,
  HabitDraft,
} from '../types/habit';

interface HabitModalProps {
  open: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (draft: HabitDraft, habitId?: string) => Promise<void> | void;
  onToggleArchive?: (habit: Habit) => Promise<void> | void;
  onDelete?: (habit: Habit) => Promise<void> | void;
}

export function HabitModal({
  open,
  editingHabit,
  onClose,
  onSave,
  onToggleArchive,
  onDelete,
}: HabitModalProps) {
  const [name, setName] = useState('');
  const [hardDayVersion, setHardDayVersion] = useState('');
  const [cue, setCue] = useState('');
  const [category, setCategory] = useState<HabitCategory>('focus');
  const [targetPerWeek, setTargetPerWeek] = useState(7);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(editingHabit?.name ?? '');
      setHardDayVersion(editingHabit?.hardDayVersion ?? '');
      setCue(editingHabit?.cue ?? '');
      setCategory(editingHabit?.category ?? 'focus');
      setTargetPerWeek(editingHabit?.targetPerWeek ?? 7);
      setConfirmDelete(false);
      setError('');
      setSaving(false);
    }
  }, [open, editingHabit]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a habit name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          name: trimmed,
          hardDayVersion: hardDayVersion.trim(),
          cue: cue.trim(),
          category,
          targetPerWeek,
        },
        editingHabit?.id
      );
      onClose();
    } catch {
      setError('Could not save habit. Please try again.');
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t sm:border border-light-outline-variant dark:border-dark-outline-variant rounded-t-3xl sm:rounded-2xl shadow-xl">
        {/* Mobile drag handle indicator */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto mt-3" />

        <div className="p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="habit-modal-title"
              className="font-headline text-xl sm:text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              {editingHabit ? 'Edit habit' : 'Add new habit'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                Habit name
              </span>
              <input
                type="text"
                required
                autoFocus
                maxLength={HABIT_CONSTRAINTS.nameMaxLength}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Read 15 pages before sleep"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[15px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/25 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                Hard day version
              </span>
              <input
                type="text"
                maxLength={HABIT_CONSTRAINTS.hardDayMaxLength}
                value={hardDayVersion}
                onChange={(e) => setHardDayVersion(e.target.value)}
                placeholder="e.g. Read 1 page (optional)"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[15px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/25 focus:outline-none"
              />
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Shown when you switch a day to minimum-viable floor mode.
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                Habit cue
              </span>
              <div className="relative flex items-center">
                <Zap
                  className="w-4 h-4 text-light-secondary dark:text-dark-secondary absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  maxLength={HABIT_CONSTRAINTS.cueMaxLength}
                  value={cue}
                  onChange={(e) => setCue(e.target.value)}
                  placeholder="e.g. After brushing teeth (optional)"
                  className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[15px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/25 focus:outline-none"
                />
              </div>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                Category
              </span>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategory(opt.value)}
                      className={`min-h-[42px] px-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-surface-variant dark:bg-dark-surface-variant border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                          : 'bg-light-surface dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/50 dark:hover:border-dark-primary/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                  Weekly target
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                  {targetPerWeek} {targetPerWeek === 1 ? 'day' : 'days'} / week
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((dayCount) => {
                  const active = targetPerWeek === dayCount;
                  return (
                    <button
                      key={dayCount}
                      type="button"
                      onClick={() => setTargetPerWeek(dayCount)}
                      className={`min-h-[42px] rounded-lg font-mono text-sm font-semibold tabular-nums border transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      {dayCount}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p className="text-sm text-light-error dark:text-red-300" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              {editingHabit ? (
                <div className="flex items-center gap-2">
                  {onToggleArchive && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onToggleArchive(editingHabit);
                        onClose();
                      }}
                      className="min-h-[42px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {editingHabit.archived ? (
                        <>
                          <ArchiveRestore className="w-4 h-4" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <Archive className="w-4 h-4" />
                          <span>Archive</span>
                        </>
                      )}
                    </button>
                  )}
                  {onDelete && (
                    confirmDelete ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(editingHabit);
                          onClose();
                        }}
                        className="min-h-[42px] px-3 rounded-lg bg-light-error text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
                      >
                        Confirm delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label="Delete habit"
                        className="min-h-[42px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 text-sm font-medium cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete</span>
                      </button>
                    )
                  )}
                </div>
              ) : (
                <div />
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                >
                  {saving ? 'Saving...' : editingHabit ? 'Save changes' : 'Add habit'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
