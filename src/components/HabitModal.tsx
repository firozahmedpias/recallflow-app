import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Habit, HabitIconId, SUBJECT_COLORS } from '../types/study';
import { ALL_DAYS_OF_WEEK, MONDAY_FIRST_DAYS, WEEKDAY_SHORT_LABELS } from '../utils/habits';
import { HABIT_ICON_OPTIONS, HabitIcon } from './HabitIcon';

interface HabitModalProps {
  isOpen: boolean;
  habit: Habit | null; // null = creating a new habit
  onClose: () => void;
  onSave: (input: {
    name: string;
    icon: HabitIconId;
    color: string;
    repeatDays: number[];
  }) => void;
  onDelete?: (habitId: string) => void;
}

const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  habit,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SUBJECT_COLORS[0]);
  const [icon, setIcon] = useState<HabitIconId>('check');
  const [repeatDays, setRepeatDays] = useState<number[]>([...ALL_DAYS_OF_WEEK]);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (habit) {
      setName(habit.name);
      setColor(habit.color || SUBJECT_COLORS[0]);
      setIcon(habit.icon || 'check');
      setRepeatDays(habit.repeatDays.length > 0 ? [...habit.repeatDays] : [...ALL_DAYS_OF_WEEK]);
    } else {
      setName('');
      setColor(SUBJECT_COLORS[0]);
      setIcon('check');
      setRepeatDays([...ALL_DAYS_OF_WEEK]);
    }
    setError('');
    setConfirmingDelete(false);
  }, [isOpen, habit]);

  if (!isOpen) return null;

  const isEveryDay = repeatDays.length === 7;
  const isWeekdays =
    repeatDays.length === 5 && WEEKDAYS.every((d) => repeatDays.includes(d));
  const isWeekends =
    repeatDays.length === 2 && WEEKENDS.every((d) => repeatDays.includes(d));

  const toggleDay = (day: number) => {
    setError('');
    setRepeatDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev; // keep at least 1 scheduled day
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a habit name.');
      return;
    }
    if (repeatDays.length === 0) {
      setError('Select at least one day to repeat.');
      return;
    }
    onSave({
      name: trimmed,
      icon,
      color,
      repeatDays,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={habit ? 'Edit habit' : 'Add habit'}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3 sm:hidden" />

        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: color }}
            >
              <HabitIcon name={icon} className="w-4 h-4" />
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {habit ? 'Edit habit' : 'Add habit'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Name */}
          <div>
            <label
              htmlFor="habit-name-input"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Habit name
            </label>
            <input
              id="habit-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Read 20 pages, Drink water"
              maxLength={60}
              autoFocus
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          {/* Color */}
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Color
            </p>
            <div className="flex flex-wrap gap-2.5">
              {SUBJECT_COLORS.map((swatch) => {
                const selected = color === swatch;
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    className={`w-9 h-9 rounded-xl transition-transform cursor-pointer ${
                      selected
                        ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#111827]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Select color ${swatch}`}
                    aria-pressed={selected}
                  />
                );
              })}
            </div>
          </div>

          {/* Icon */}
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Icon
            </p>
            <div className="grid grid-cols-8 gap-1.5">
              {HABIT_ICON_OPTIONS.map((opt) => {
                const selected = icon === opt.id;
                const IconComp = opt.Icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIcon(opt.id)}
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={selected}
                    className={`min-h-[40px] rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                      selected
                        ? 'text-white border-transparent'
                        : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                    style={selected ? { backgroundColor: color } : undefined}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Repeat days */}
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Repeat days
            </p>
            <div className="flex flex-wrap gap-2 mb-2.5">
              <button
                type="button"
                onClick={() => setRepeatDays([...ALL_DAYS_OF_WEEK])}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isEveryDay
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Every day
              </button>
              <button
                type="button"
                onClick={() => setRepeatDays([...WEEKDAYS])}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isWeekdays
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Weekdays
              </button>
              <button
                type="button"
                onClick={() => setRepeatDays([...WEEKENDS])}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isWeekends
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Weekends
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {MONDAY_FIRST_DAYS.map((day) => {
                const active = repeatDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={active}
                    className={`min-h-[42px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'text-white border-transparent'
                        : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                    style={active ? { backgroundColor: color } : undefined}
                  >
                    {WEEKDAY_SHORT_LABELS[day]}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Unscheduled days never break your streak.
            </p>
          </div>

          {/* Delete with inline confirmation when editing */}
          {habit && onDelete && (
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
              {confirmingDelete ? (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 space-y-2.5">
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    Delete &ldquo;{habit.name}&rdquo; and its check-in history? This cannot be undone.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(habit.id);
                        onClose();
                      }}
                      className="min-h-[40px] flex-1 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="min-h-[40px] px-4 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full min-h-[42px] rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete habit
                </button>
              )}
            </div>
          )}

          {/* Save / Cancel */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[46px] flex-[1.4] rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              {habit ? 'Save changes' : 'Add habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
