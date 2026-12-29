import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Trophy,
} from 'lucide-react';
import { Habit, HabitIconId } from '../types/study';
import { useStudy } from '../context/StudyContext';
import {
  addDaysISO,
  formatDisplayDate,
  getTodayISO,
  parseLocalDateISO,
} from '../utils/dates';
import {
  calculateHabitStreaks,
  formatRepeatDays,
  isHabitCompletedOnDate,
  isHabitScheduledOnDate,
  sortHabits,
  WEEKDAY_SHORT_LABELS,
} from '../utils/habits';
import { HabitIcon } from '../components/HabitIcon';
import { HabitModal } from '../components/HabitModal';
import { HabitReports } from '../components/HabitReports';

type HabitViewTab = 'track' | 'reports';

export const HabitsScreen: React.FC = () => {
  const {
    state,
    addHabit,
    updateHabit,
    deleteHabit,
    reorderHabit,
    toggleHabitCompletion,
  } = useStudy();

  // Keep local date fresh across midnight without requiring a reload
  const [todayISO, setTodayISO] = useState(() => getTodayISO());
  const [selectedDateISO, setSelectedDateISO] = useState(() => getTodayISO());
  const [activeTab, setActiveTab] = useState<HabitViewTab>('track');
  const [manageMode, setManageMode] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let timeoutId: number | undefined;

    const syncDate = () => {
      const fresh = getTodayISO();
      setTodayISO((prev) => {
        if (prev !== fresh) {
          setSelectedDateISO((sel) => (sel === prev ? fresh : sel));
          return fresh;
        }
        return prev;
      });
    };

    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1
      );
      const ms = Math.max(1000, nextMidnight.getTime() - now.getTime());
      timeoutId = window.setTimeout(() => {
        syncDate();
        scheduleMidnightRefresh();
      }, ms);
    };

    scheduleMidnightRefresh();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncDate();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const habits = useMemo(() => sortHabits(state.habits || []), [state.habits]);
  const habitLogs = state.habitLogs || {};
  const isFutureDate = selectedDateISO > todayISO;
  const isToday = selectedDateISO === todayISO;

  // 7-day strip centered around selected date (or ending near today)
  const dayStrip = useMemo(() => {
    const days: string[] = [];
    for (let offset = -5; offset <= 1; offset++) {
      days.push(addDaysISO(selectedDateISO, offset));
    }
    return days;
  }, [selectedDateISO]);

  // In Manage mode, show ALL habits so users can reorder/edit/delete any habit
  // In normal tracking mode, show habits scheduled on the selected date (plus existed check)
  const visibleHabits = useMemo(() => {
    if (manageMode) return habits;
    return habits.filter((h) => isHabitScheduledOnDate(h, selectedDateISO));
  }, [habits, manageMode, selectedDateISO]);

  const scheduledForDate = useMemo(
    () => habits.filter((h) => isHabitScheduledOnDate(h, selectedDateISO)),
    [habits, selectedDateISO]
  );

  const completedForDate = useMemo(() => {
    if (isFutureDate) return 0;
    return scheduledForDate.filter((h) =>
      isHabitCompletedOnDate(h.id, selectedDateISO, habitLogs)
    ).length;
  }, [isFutureDate, scheduledForDate, selectedDateISO, habitLogs]);

  const progressPercent =
    !isFutureDate && scheduledForDate.length > 0
      ? Math.round((completedForDate / scheduledForDate.length) * 100)
      : 0;

  const streaksById = useMemo(() => {
    const map = new Map<string, { currentStreak: number; bestStreak: number }>();
    for (const habit of habits) {
      map.set(habit.id, calculateHabitStreaks(habit, habitLogs, todayISO));
    }
    return map;
  }, [habits, habitLogs, todayISO]);

  const formattedSelectedDate = useMemo(() => {
    const d = parseLocalDateISO(selectedDateISO);
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, [selectedDateISO]);

  const openAddModal = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  };

  const handleSaveHabit = (input: {
    name: string;
    icon: HabitIconId;
    color: string;
    repeatDays: number[];
  }) => {
    if (editingHabit) {
      updateHabit(editingHabit.id, input);
    } else {
      addHabit(input);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Habits
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {formattedSelectedDate}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {habits.length > 0 && activeTab === 'track' && (
            <button
              type="button"
              onClick={() => {
                setManageMode((v) => !v);
                setConfirmDeleteId(null);
              }}
              className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                manageMode
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent'
                  : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {manageMode ? 'Done' : 'Manage'}
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-sm font-bold flex items-center gap-2 hover:bg-indigo-500 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add habit
          </button>
        </div>
      </div>

      {/* Track / Reports Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('track')}
          className={`min-h-[42px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'track'
              ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <ListChecks className="w-4 h-4" />
          Daily Check-in
        </button>
        <button
          type="button"
          onClick={() => {
            setManageMode(false);
            setConfirmDeleteId(null);
            setActiveTab('reports');
          }}
          className={`min-h-[42px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'reports'
              ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Reports
        </button>
      </div>

      {activeTab === 'reports' ? (
        <HabitReports
          habits={habits}
          habitLogs={habitLogs}
          todayISO={todayISO}
          onToggleCompletion={toggleHabitCompletion}
        />
      ) : (
        <div className="space-y-4">
          {/* Date Browser */}
          {!manageMode && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDateISO((d) => addDaysISO(d, -1))}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Previous day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {formatDisplayDate(selectedDateISO)}
                  </span>
                  <input
                    type="date"
                    value={selectedDateISO}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDateISO(e.target.value);
                    }}
                    aria-label="Select date"
                    className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 cursor-pointer"
                  />
                  {!isToday && (
                    <button
                      type="button"
                      onClick={() => setSelectedDateISO(todayISO)}
                      className="min-h-[30px] px-2.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Today
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDateISO((d) => addDaysISO(d, 1))}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Next day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* 7-day quick strip */}
              <div className="grid grid-cols-7 gap-1.5">
                {dayStrip.map((dateISO) => {
                  const d = parseLocalDateISO(dateISO);
                  const isSelected = dateISO === selectedDateISO;
                  const isDayToday = dateISO === todayISO;
                  const isDayFuture = dateISO > todayISO;
                  const daySched = habits.filter((h) => isHabitScheduledOnDate(h, dateISO));
                  const dayDone = isDayFuture
                    ? 0
                    : daySched.filter((h) =>
                        isHabitCompletedOnDate(h.id, dateISO, habitLogs)
                      ).length;
                  const allDone =
                    !isDayFuture && daySched.length > 0 && dayDone === daySched.length;

                  return (
                    <button
                      key={dateISO}
                      type="button"
                      onClick={() => setSelectedDateISO(dateISO)}
                      className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-0.5 border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : isDayToday
                            ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                            : isDayFuture
                              ? 'bg-slate-50/70 dark:bg-[#0B1120]/60 border-slate-200/70 dark:border-slate-800/60 text-slate-400 dark:text-slate-500'
                              : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-[10px] font-semibold uppercase">
                        {WEEKDAY_SHORT_LABELS[d.getDay()]}
                      </span>
                      <span className="text-sm font-bold tabular-nums leading-none">
                        {d.getDate()}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                          allDone
                            ? isSelected
                              ? 'bg-emerald-300'
                              : 'bg-emerald-500'
                            : dayDone > 0
                              ? isSelected
                                ? 'bg-amber-200'
                                : 'bg-amber-500'
                              : 'bg-transparent'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Future-date read-only notice */}
          {!manageMode && isFutureDate && (
            <div className="rounded-2xl bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Lock className="w-4 h-4 shrink-0 text-slate-400" />
              <span>Future days are view-only. Come back on {formatDisplayDate(selectedDateISO)} to check off your habits.</span>
            </div>
          )}

          {/* Daily Progress Card */}
          {!manageMode && habits.length > 0 && scheduledForDate.length > 0 && !isFutureDate && (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isToday ? "Today's progress" : `${formatDisplayDate(selectedDateISO)}'s progress`}
                  </p>
                  <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {completedForDate} of {scheduledForDate.length} done
                  </p>
                </div>
                <span
                  className={`text-xl font-bold tabular-nums ${
                    progressPercent === 100
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {progressPercent}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    progressPercent === 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Manage mode hint */}
          {manageMode && habits.length > 0 && (
            <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/20 px-4 py-3 text-xs font-medium text-indigo-800 dark:text-indigo-200">
              Reorder habits with the arrows, edit details, or delete habits below.
            </div>
          )}

          {/* Habit List / Empty States */}
          {habits.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <ListChecks className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Start building daily consistency
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Track small daily habits like reading, hydrating, reviewing notes, or exercising.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddModal}
                className="min-h-[44px] px-5 rounded-xl bg-indigo-600 text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-indigo-500 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add your first habit
              </button>
            </div>
          ) : visibleHabits.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-7 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No habits scheduled for {formatDisplayDate(selectedDateISO)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You have {habits.length} {habits.length === 1 ? 'habit' : 'habits'} on other repeat days or added after this date.
              </p>
              <button
                type="button"
                onClick={() => setManageMode(true)}
                className="mt-2 min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Manage all habits
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleHabits.map((habit, index) => {
                const isDone =
                  !isFutureDate &&
                  isHabitCompletedOnDate(habit.id, selectedDateISO, habitLogs);
                const streaks = streaksById.get(habit.id) || {
                  currentStreak: 0,
                  bestStreak: 0,
                };
                const isConfirmingDelete = confirmDeleteId === habit.id;

                return (
                  <div
                    key={habit.id}
                    className={`rounded-2xl border transition-colors p-3.5 ${
                      isDone && !manageMode
                        ? 'bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] border-emerald-500/30'
                        : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {!manageMode && (
                        <button
                          type="button"
                          disabled={isFutureDate}
                          onClick={() =>
                            toggleHabitCompletion(habit.id, selectedDateISO)
                          }
                          aria-label={
                            isFutureDate
                              ? `${habit.name} cannot be ticked on a future day`
                              : isDone
                                ? `Unmark ${habit.name}`
                                : `Mark ${habit.name} as done`
                          }
                          aria-pressed={isDone}
                          className={`min-h-[48px] min-w-[48px] rounded-2xl border-2 flex items-center justify-center shrink-0 transition-all ${
                            isFutureDate
                              ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-300 dark:text-slate-700 cursor-not-allowed'
                              : isDone
                                ? 'border-transparent text-white active:scale-95 cursor-pointer'
                                : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#0B1120] hover:border-indigo-500 active:scale-95 cursor-pointer'
                          }`}
                          style={isDone && !isFutureDate ? { backgroundColor: habit.color } : undefined}
                        >
                          {isDone ? (
                            <Check className="w-6 h-6 stroke-[3]" />
                          ) : isFutureDate ? (
                            <Lock className="w-4 h-4" />
                          ) : null}
                        </button>
                      )}

                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: habit.color }}
                      >
                        <HabitIcon name={habit.icon} className="w-5 h-5" />
                      </span>

                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-bold truncate ${
                            isDone && !manageMode
                              ? 'text-slate-500 dark:text-slate-400 line-through'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {habit.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{formatRepeatDays(habit.repeatDays)}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                            <Flame className="w-3 h-3" />
                            {streaks.currentStreak}d
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Trophy className="w-3 h-3" />
                            Best {streaks.bestStreak}d
                          </span>
                        </div>
                      </div>

                      {manageMode ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => reorderHabit(habit.id, 'up')}
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            aria-label={`Move ${habit.name} up`}
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={index === visibleHabits.length - 1}
                            onClick={() => reorderHabit(habit.id, 'down')}
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            aria-label={`Move ${habit.name} down`}
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(habit)}
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                            aria-label={`Edit ${habit.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId((cur) =>
                                cur === habit.id ? null : habit.id
                              )
                            }
                            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            aria-label={`Delete ${habit.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditModal(habit)}
                          className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                          aria-label={`Edit ${habit.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Inline Delete Confirmation in Manage Mode */}
                    {manageMode && isConfirmingDelete && (
                      <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          Delete &ldquo;{habit.name}&rdquo; and all check-in history?
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteHabit(habit.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <HabitModal
        isOpen={modalOpen}
        habit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveHabit}
        onDelete={deleteHabit}
      />
    </div>
  );
};
