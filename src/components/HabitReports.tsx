import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  TrendingDown,
  Trophy,
} from 'lucide-react';
import { Habit, HabitLogMap } from '../types/study';
import { addDaysISO, formatDisplayDate, getWeekStartISO, parseLocalDateISO } from '../utils/dates';
import {
  formatWeekRange,
  getDailyHabitReport,
  getMonthlyHabitReport,
  getWeeklyHabitReport,
  MONDAY_FIRST_DAYS,
  WEEKDAY_MIN_LABELS,
  WEEKDAY_SHORT_LABELS,
} from '../utils/habits';
import { HabitIcon } from './HabitIcon';

type ReportPeriod = 'daily' | 'weekly' | 'monthly';

interface HabitReportsProps {
  habits: Habit[];
  habitLogs: HabitLogMap;
  todayISO: string;
  onToggleCompletion: (habitId: string, dateISO: string) => void;
}

function getHeatmapClass(ratio: number | null, isFuture: boolean): string {
  if (isFuture || ratio === null) {
    return 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600';
  }
  if (ratio === 0) {
    return 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
  }
  if (ratio < 0.4) {
    return 'bg-emerald-200/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300';
  }
  if (ratio < 0.75) {
    return 'bg-emerald-400/80 dark:bg-emerald-800/80 text-emerald-950 dark:text-emerald-100';
  }
  if (ratio < 1) {
    return 'bg-emerald-500 text-white';
  }
  return 'bg-emerald-600 text-white font-bold';
}

export const HabitReports: React.FC<HabitReportsProps> = ({
  habits,
  habitLogs,
  todayISO,
  onToggleCompletion,
}) => {
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [selectedDateISO, setSelectedDateISO] = useState(todayISO);
  const [weekStartISO, setWeekStartISO] = useState(() => getWeekStartISO(todayISO));
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = parseLocalDateISO(todayISO);
    return { year: d.getFullYear(), monthIndex: d.getMonth() };
  });

  const currentWeekStart = useMemo(() => getWeekStartISO(todayISO), [todayISO]);
  const currentMonth = useMemo(() => {
    const d = parseLocalDateISO(todayISO);
    return { year: d.getFullYear(), monthIndex: d.getMonth() };
  }, [todayISO]);

  const dailyReport = useMemo(
    () => getDailyHabitReport(habits, habitLogs, selectedDateISO, todayISO),
    [habits, habitLogs, selectedDateISO, todayISO]
  );

  const weeklyReport = useMemo(
    () => getWeeklyHabitReport(habits, habitLogs, weekStartISO, todayISO),
    [habits, habitLogs, weekStartISO, todayISO]
  );

  const monthlyReport = useMemo(
    () =>
      getMonthlyHabitReport(
        habits,
        habitLogs,
        monthCursor.year,
        monthCursor.monthIndex,
        todayISO
      ),
    [habits, habitLogs, monthCursor, todayISO]
  );

  const shiftMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const nextDate = new Date(prev.year, prev.monthIndex + delta, 1);
      return { year: nextDate.getFullYear(), monthIndex: nextDate.getMonth() };
    });
  };

  const openDayFromCalendar = (dateISO: string) => {
    setSelectedDateISO(dateISO);
    setPeriod('daily');
  };

  if (habits.length === 0) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          No habits to report yet
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Add your first habit to unlock daily, weekly, and monthly progress reports.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sub-tab switcher: Daily / Weekly / Monthly */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800">
        {(['daily', 'weekly', 'monthly'] as ReportPeriod[]).map((p) => {
          const active = period === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`min-h-[40px] rounded-xl text-sm font-semibold capitalize transition-colors cursor-pointer ${
                active
                  ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>

      {/* DAILY REPORT */}
      {period === 'daily' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedDateISO((d) => addDaysISO(d, -1))}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatDisplayDate(selectedDateISO)}
                </p>
                <input
                  type="date"
                  value={selectedDateISO}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDateISO(e.target.value);
                  }}
                  aria-label="Pick report date"
                  className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 bg-transparent text-center cursor-pointer focus:outline-none"
                />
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

            {selectedDateISO !== todayISO && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setSelectedDateISO(todayISO)}
                  className="min-h-[32px] px-3 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
                >
                  Jump to Today
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {dailyReport.isFuture ? 'Scheduled habits' : 'Daily completion'}
                </p>
                <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {dailyReport.isFuture
                    ? `${dailyReport.upcoming.length} upcoming`
                    : `${dailyReport.completed.length} of ${dailyReport.scheduled.length} done`}
                </p>
              </div>
              {dailyReport.percent !== null && (
                <span className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {dailyReport.percent}%
                </span>
              )}
            </div>
            {dailyReport.percent !== null && (
              <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${dailyReport.percent}%` }}
                />
              </div>
            )}
          </div>

          {dailyReport.scheduled.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No habits were scheduled on this date.
              </p>
            </div>
          ) : dailyReport.isFuture ? (
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                Upcoming ({dailyReport.upcoming.length})
              </div>
              <div className="space-y-2">
                {dailyReport.upcoming.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/70 dark:border-slate-800/80"
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: h.color }}
                    >
                      <HabitIcon name={h.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {h.name}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Completed */}
              <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Check className="w-3.5 h-3.5" />
                  Completed ({dailyReport.completed.length})
                </div>
                {dailyReport.completed.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    None completed on this date.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {dailyReport.completed.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onToggleCompletion(h.id, selectedDateISO)}
                        className="w-full min-h-[48px] flex items-center justify-between gap-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-left hover:bg-emerald-500/15 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: h.color }}
                          >
                            <HabitIcon name={h.icon} className="w-4 h-4" />
                          </span>
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {h.name}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                          Undo
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Missed */}
              <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Missed ({dailyReport.missed.length})
                </div>
                {dailyReport.missed.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    Nothing missed on this date. Great work!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {dailyReport.missed.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onToggleCompletion(h.id, selectedDateISO)}
                        className="w-full min-h-[48px] flex items-center justify-between gap-3 p-2.5 rounded-xl bg-rose-500/5 border border-rose-500/20 text-left hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 opacity-85"
                            style={{ backgroundColor: h.color }}
                          >
                            <HabitIcon name={h.icon} className="w-4 h-4" />
                          </span>
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {h.name}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                          Mark done
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* WEEKLY REPORT */}
      {period === 'weekly' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setWeekStartISO((w) => addDaysISO(w, -7))}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Previous week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatWeekRange(weekStartISO)}
                </p>
                {weekStartISO !== currentWeekStart && (
                  <button
                    type="button"
                    onClick={() => setWeekStartISO(currentWeekStart)}
                    className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                  >
                    This week
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setWeekStartISO((w) => addDaysISO(w, 7))}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Next week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Weekly completion</p>
                <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {weeklyReport.totalScheduled > 0
                    ? `${weeklyReport.totalDone} of ${weeklyReport.totalScheduled} done`
                    : 'No scheduled days yet'}
                </p>
              </div>
              <span className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {weeklyReport.overallPercent !== null ? `${weeklyReport.overallPercent}%` : '—'}
              </span>
            </div>
            {weeklyReport.overallPercent !== null && (
              <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${weeklyReport.overallPercent}%` }}
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pl-4 pr-2 text-xs font-semibold text-slate-500 dark:text-slate-400 sticky left-0 bg-white dark:bg-[#111827] z-10">
                      Habit
                    </th>
                    {weeklyReport.days.map((dateISO, idx) => {
                      const d = parseLocalDateISO(dateISO);
                      const isToday = dateISO === todayISO;
                      return (
                        <th key={dateISO} className="py-2.5 px-1 text-center">
                          <div className="flex flex-col items-center">
                            <span
                              className={`text-[10px] font-semibold uppercase ${
                                isToday
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {WEEKDAY_SHORT_LABELS[MONDAY_FIRST_DAYS[idx]].slice(0, 2)}
                            </span>
                            <span
                              className={`mt-0.5 text-xs tabular-nums font-bold ${
                                isToday
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {d.getDate()}
                            </span>
                          </div>
                        </th>
                      );
                    })}
                    <th className="py-3 pl-2 pr-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {weeklyReport.rows.map((row) => (
                    <tr key={row.habit.id}>
                      <td className="py-2.5 pl-4 pr-2 sticky left-0 bg-white dark:bg-[#111827] z-10 max-w-[145px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: row.habit.color }}
                          >
                            <HabitIcon name={row.habit.icon} className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {row.habit.name}
                          </span>
                        </div>
                      </td>
                      {row.cells.map((cell) => {
                        const interactive =
                          cell.status === 'done' || cell.status === 'missed';
                        return (
                          <td key={cell.dateISO} className="py-2 px-1 text-center">
                            {cell.status === 'done' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleCompletion(row.habit.id, cell.dateISO)
                                }
                                aria-label={`Mark ${row.habit.name} incomplete on ${cell.dateISO}`}
                                className="w-8 h-8 mx-auto rounded-lg flex items-center justify-center text-white transition-transform active:scale-95 cursor-pointer"
                                style={{ backgroundColor: row.habit.color }}
                              >
                                <Check className="w-4 h-4 stroke-[2.75]" />
                              </button>
                            )}
                            {cell.status === 'missed' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleCompletion(row.habit.id, cell.dateISO)
                                }
                                aria-label={`Mark ${row.habit.name} complete on ${cell.dateISO}`}
                                className="w-8 h-8 mx-auto rounded-lg border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] hover:border-indigo-400 transition-colors cursor-pointer"
                              />
                            )}
                            {!interactive && (
                              <div
                                className={`w-8 h-8 mx-auto rounded-lg flex items-center justify-center ${
                                  cell.status === 'upcoming'
                                    ? 'border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-600'
                                    : 'text-slate-300 dark:text-slate-700'
                                }`}
                                title={
                                  cell.status === 'upcoming'
                                    ? 'Upcoming'
                                    : cell.status === 'unscheduled'
                                      ? 'Not scheduled'
                                      : 'Before habit was added'
                                }
                              >
                                <Minus className="w-3 h-3" />
                              </div>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2.5 pl-2 pr-4 text-right tabular-nums text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {row.percent !== null ? `${row.percent}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Tap a day cell to toggle completion for today or past days.</span>
            </div>
          </div>
        </div>
      )}

      {/* MONTHLY REPORT */}
      {period === 'monthly' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {monthlyReport.label}
                </p>
                {(monthCursor.year !== currentMonth.year ||
                  monthCursor.monthIndex !== currentMonth.monthIndex) && (
                  <button
                    type="button"
                    onClick={() => setMonthCursor(currentMonth)}
                    className="mt-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                  >
                    This month
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Calendar Header */}
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {MONDAY_FIRST_DAYS.map((dayIdx) => (
                <div
                  key={dayIdx}
                  className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 pb-1"
                >
                  {WEEKDAY_MIN_LABELS[dayIdx]}
                </div>
              ))}

              {Array.from({ length: monthlyReport.leadingEmptyCells }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}

              {monthlyReport.days.map((day) => (
                <button
                  key={day.dateISO}
                  type="button"
                  onClick={() => openDayFromCalendar(day.dateISO)}
                  title={
                    day.isFuture
                      ? `${day.dateISO} (future)`
                      : day.scheduledCount > 0
                        ? `${day.dateISO}: ${day.doneCount}/${day.scheduledCount} done`
                        : `${day.dateISO}: no habits scheduled`
                  }
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs tabular-nums transition-transform active:scale-95 cursor-pointer ${getHeatmapClass(
                    day.ratio,
                    day.isFuture
                  )} ${
                    day.isToday
                      ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-[#111827]'
                      : ''
                  }`}
                >
                  <span>{day.day}</span>
                </button>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Tap a day for details
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-400 mr-1">Less</span>
                <span className="w-3 h-3 rounded bg-slate-200/80 dark:bg-slate-800" />
                <span className="w-3 h-3 rounded bg-emerald-200/90 dark:bg-emerald-950" />
                <span className="w-3 h-3 rounded bg-emerald-400/80 dark:bg-emerald-800/80" />
                <span className="w-3 h-3 rounded bg-emerald-500" />
                <span className="w-3 h-3 rounded bg-emerald-600" />
                <span className="text-[10px] text-slate-400 ml-1">More</span>
              </div>
            </div>
          </div>

          {/* Best & Weakest Habit */}
          {(monthlyReport.bestHabit || monthlyReport.weakestHabit) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {monthlyReport.bestHabit && (
                <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Best habit
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {monthlyReport.bestHabit.habit.name}
                    </p>
                    <p className="text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {monthlyReport.bestHabit.percent}% ({monthlyReport.bestHabit.doneCount}/
                      {monthlyReport.bestHabit.scheduledCount})
                    </p>
                  </div>
                </div>
              )}

              {monthlyReport.weakestHabit && (
                <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <TrendingDown className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Needs focus
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {monthlyReport.weakestHabit.habit.name}
                    </p>
                    <p className="text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                      {monthlyReport.weakestHabit.percent}% (
                      {monthlyReport.weakestHabit.doneCount}/
                      {monthlyReport.weakestHabit.scheduledCount})
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Per-habit monthly breakdown */}
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                By habit
              </h3>
              {monthlyReport.overallPercent !== null && (
                <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                  Overall: {monthlyReport.overallPercent}%
                </span>
              )}
            </div>

            <div className="space-y-3">
              {monthlyReport.habitStats.map((stat) => (
                <div key={stat.habit.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: stat.habit.color }}
                      >
                        <HabitIcon name={stat.habit.icon} className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {stat.habit.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {stat.percent !== null
                        ? `${stat.percent}% (${stat.doneCount}/${stat.scheduledCount})`
                        : 'No scheduled days'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${stat.percent ?? 0}%`,
                        backgroundColor: stat.habit.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
