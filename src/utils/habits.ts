import { Habit, HabitLogMap } from '../types/study';
import { addDaysISO, formatLocalDateISO, getTodayISO, parseLocalDateISO } from './dates';

export const ALL_DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6] as const;
export const WEEKDAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_MIN_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
// Monday-first order for UI selectors and weekly grids
export const MONDAY_FIRST_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function sortHabits(habits: Habit[]): Habit[] {
  return [...habits].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
}

export function formatRepeatDays(repeatDays: number[]): string {
  const unique = Array.from(new Set(repeatDays)).sort((a, b) => a - b);
  if (unique.length === 7 || unique.length === 0) return 'Every day';
  if (unique.length === 5 && [1, 2, 3, 4, 5].every((d) => unique.includes(d))) return 'Weekdays';
  if (unique.length === 2 && unique.includes(0) && unique.includes(6)) return 'Weekends';
  const ordered = MONDAY_FIRST_DAYS.filter((d) => unique.includes(d));
  return ordered.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', ');
}

export function habitExistedOnDate(habit: Habit, dateISO: string): boolean {
  return dateISO >= habit.startDate;
}

export function isHabitScheduledOnDayOfWeek(habit: Habit, dateISO: string): boolean {
  const dayOfWeek = parseLocalDateISO(dateISO).getDay();
  return habit.repeatDays.includes(dayOfWeek);
}

/**
 * True only when the habit existed on dateISO AND is scheduled on that weekday.
 */
export function isHabitScheduledOnDate(habit: Habit, dateISO: string): boolean {
  return habitExistedOnDate(habit, dateISO) && isHabitScheduledOnDayOfWeek(habit, dateISO);
}

export function isHabitCompletedOnDate(
  habitId: string,
  dateISO: string,
  habitLogs: HabitLogMap
): boolean {
  const list = habitLogs[dateISO];
  return Array.isArray(list) && list.includes(habitId);
}

export interface HabitStreaks {
  currentStreak: number;
  bestStreak: number;
}

/**
 * Computes current and best streaks for a single habit.
 * Unscheduled days do NOT break streaks and do NOT increment them.
 * If today is scheduled and not yet ticked, the active streak from the
 * previous scheduled day is preserved until the day ends.
 */
export function calculateHabitStreaks(
  habit: Habit,
  habitLogs: HabitLogMap,
  todayISO = getTodayISO()
): HabitStreaks {
  if (!habit.repeatDays.length || habit.startDate > todayISO) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Current streak (walk backward from today to startDate)
  let currentStreak = 0;
  let cursor = todayISO;
  let skippedUncheckedToday = false;

  while (cursor >= habit.startDate) {
    if (isHabitScheduledOnDayOfWeek(habit, cursor)) {
      const done = isHabitCompletedOnDate(habit.id, cursor, habitLogs);
      if (done) {
        currentStreak += 1;
      } else if (cursor === todayISO && !skippedUncheckedToday) {
        skippedUncheckedToday = true;
      } else {
        break;
      }
    }
    cursor = addDaysISO(cursor, -1);
  }

  // Best streak (walk forward from startDate to today)
  let bestStreak = 0;
  let run = 0;
  let fwd = habit.startDate;

  while (fwd <= todayISO) {
    if (isHabitScheduledOnDayOfWeek(habit, fwd)) {
      const done = isHabitCompletedOnDate(habit.id, fwd, habitLogs);
      if (done) {
        run += 1;
        if (run > bestStreak) bestStreak = run;
      } else if (fwd < todayISO) {
        run = 0;
      }
    }
    fwd = addDaysISO(fwd, 1);
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
  };
}

export interface DailyHabitReport {
  dateISO: string;
  isFuture: boolean;
  scheduled: Habit[];
  completed: Habit[];
  missed: Habit[];
  upcoming: Habit[];
  percent: number | null;
}

export function getDailyHabitReport(
  habits: Habit[],
  habitLogs: HabitLogMap,
  dateISO: string,
  todayISO = getTodayISO()
): DailyHabitReport {
  const isFuture = dateISO > todayISO;
  const scheduled = sortHabits(habits).filter((h) => isHabitScheduledOnDate(h, dateISO));

  const completed: Habit[] = [];
  const missed: Habit[] = [];
  const upcoming: Habit[] = [];

  for (const habit of scheduled) {
    if (isFuture) {
      upcoming.push(habit);
    } else if (isHabitCompletedOnDate(habit.id, dateISO, habitLogs)) {
      completed.push(habit);
    } else {
      missed.push(habit);
    }
  }

  const percent =
    !isFuture && scheduled.length > 0
      ? Math.round((completed.length / scheduled.length) * 100)
      : null;

  return {
    dateISO,
    isFuture,
    scheduled,
    completed,
    missed,
    upcoming,
    percent,
  };
}

export type WeeklyCellStatus = 'done' | 'missed' | 'upcoming' | 'unscheduled' | 'not_created';

export interface WeeklyHabitRow {
  habit: Habit;
  cells: Array<{ dateISO: string; status: WeeklyCellStatus }>;
  doneCount: number;
  scheduledCount: number;
  percent: number | null;
}

export interface WeeklyHabitReport {
  weekStartISO: string;
  weekEndISO: string;
  days: string[];
  rows: WeeklyHabitRow[];
  totalDone: number;
  totalScheduled: number;
  overallPercent: number | null;
}

export function getWeeklyHabitReport(
  habits: Habit[],
  habitLogs: HabitLogMap,
  weekStartISO: string,
  todayISO = getTodayISO()
): WeeklyHabitReport {
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDaysISO(weekStartISO, i));
  }
  const weekEndISO = days[6];

  let totalDone = 0;
  let totalScheduled = 0;

  const rows: WeeklyHabitRow[] = sortHabits(habits).map((habit) => {
    let doneCount = 0;
    let scheduledCount = 0;

    const cells = days.map((dateISO) => {
      if (!habitExistedOnDate(habit, dateISO)) {
        return { dateISO, status: 'not_created' as const };
      }
      if (!isHabitScheduledOnDayOfWeek(habit, dateISO)) {
        return { dateISO, status: 'unscheduled' as const };
      }
      if (dateISO > todayISO) {
        return { dateISO, status: 'upcoming' as const };
      }

      scheduledCount += 1;
      const done = isHabitCompletedOnDate(habit.id, dateISO, habitLogs);
      if (done) {
        doneCount += 1;
        return { dateISO, status: 'done' as const };
      }
      return { dateISO, status: 'missed' as const };
    });

    totalDone += doneCount;
    totalScheduled += scheduledCount;

    return {
      habit,
      cells,
      doneCount,
      scheduledCount,
      percent: scheduledCount > 0 ? Math.round((doneCount / scheduledCount) * 100) : null,
    };
  });

  return {
    weekStartISO,
    weekEndISO,
    days,
    rows,
    totalDone,
    totalScheduled,
    overallPercent: totalScheduled > 0 ? Math.round((totalDone / totalScheduled) * 100) : null,
  };
}

export interface MonthlyDaySummary {
  dateISO: string;
  day: number;
  doneCount: number;
  scheduledCount: number;
  ratio: number | null; // 0..1
  isFuture: boolean;
  isToday: boolean;
}

export interface MonthlyHabitStat {
  habit: Habit;
  doneCount: number;
  scheduledCount: number;
  percent: number | null;
}

export interface MonthlyHabitReport {
  year: number;
  monthIndex: number; // 0..11
  label: string;
  leadingEmptyCells: number; // Monday-first offset (0 = Mon, 6 = Sun)
  days: MonthlyDaySummary[];
  habitStats: MonthlyHabitStat[];
  totalDone: number;
  totalScheduled: number;
  overallPercent: number | null;
  bestHabit: MonthlyHabitStat | null;
  weakestHabit: MonthlyHabitStat | null;
}

export function getMonthlyHabitReport(
  habits: Habit[],
  habitLogs: HabitLogMap,
  year: number,
  monthIndex: number,
  todayISO = getTodayISO()
): MonthlyHabitReport {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const label = firstDay.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const leadingEmptyCells = (firstDay.getDay() + 6) % 7;

  const sortedHabits = sortHabits(habits);
  const perHabitTotals = new Map<string, { done: number; scheduled: number }>();
  for (const h of sortedHabits) {
    perHabitTotals.set(h.id, { done: 0, scheduled: 0 });
  }

  let totalDone = 0;
  let totalScheduled = 0;

  const days: MonthlyDaySummary[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dateISO = formatLocalDateISO(new Date(year, monthIndex, day));
    const isFuture = dateISO > todayISO;
    const isToday = dateISO === todayISO;

    let doneCount = 0;
    let scheduledCount = 0;

    if (!isFuture) {
      for (const h of sortedHabits) {
        if (isHabitScheduledOnDate(h, dateISO)) {
          scheduledCount += 1;
          const bucket = perHabitTotals.get(h.id)!;
          bucket.scheduled += 1;
          if (isHabitCompletedOnDate(h.id, dateISO, habitLogs)) {
            doneCount += 1;
            bucket.done += 1;
          }
        }
      }
      totalDone += doneCount;
      totalScheduled += scheduledCount;
    }

    days.push({
      dateISO,
      day,
      doneCount,
      scheduledCount,
      ratio: !isFuture && scheduledCount > 0 ? doneCount / scheduledCount : null,
      isFuture,
      isToday,
    });
  }

  const habitStats: MonthlyHabitStat[] = sortedHabits.map((habit) => {
    const bucket = perHabitTotals.get(habit.id) || { done: 0, scheduled: 0 };
    return {
      habit,
      doneCount: bucket.done,
      scheduledCount: bucket.scheduled,
      percent: bucket.scheduled > 0 ? Math.round((bucket.done / bucket.scheduled) * 100) : null,
    };
  });

  const eligible = habitStats.filter((s) => s.scheduledCount > 0 && s.percent !== null);
  let bestHabit: MonthlyHabitStat | null = null;
  let weakestHabit: MonthlyHabitStat | null = null;

  if (eligible.length > 0) {
    const sortedBest = [...eligible].sort(
      (a, b) => (b.percent ?? 0) - (a.percent ?? 0) || b.doneCount - a.doneCount
    );
    bestHabit = sortedBest[0];

    if (eligible.length > 1) {
      const sortedWeak = [...eligible].sort(
        (a, b) => (a.percent ?? 0) - (b.percent ?? 0) || a.doneCount - b.doneCount
      );
      weakestHabit = sortedWeak[0];
    }
  }

  return {
    year,
    monthIndex,
    label,
    leadingEmptyCells,
    days,
    habitStats,
    totalDone,
    totalScheduled,
    overallPercent: totalScheduled > 0 ? Math.round((totalDone / totalScheduled) * 100) : null,
    bestHabit,
    weakestHabit,
  };
}

export function formatWeekRange(weekStartISO: string): string {
  const start = parseLocalDateISO(weekStartISO);
  const end = parseLocalDateISO(addDaysISO(weekStartISO, 6));
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  if (sameMonth) {
    const month = start.toLocaleDateString(undefined, { month: 'short' });
    return `${month} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
  }
  const sStr = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const eStr = end.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${sStr} – ${eStr}`;
}
