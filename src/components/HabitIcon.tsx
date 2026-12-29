import React from 'react';
import {
  Brain,
  BookOpen,
  Check,
  Clock,
  Coffee,
  Droplet,
  Dumbbell,
  Flame,
  Heart,
  Leaf,
  Moon,
  Music,
  PenLine,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import { HabitIconId } from '../types/study';

export interface HabitIconOption {
  id: HabitIconId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export const HABIT_ICON_OPTIONS: HabitIconOption[] = [
  { id: 'check', label: 'Check', Icon: Check },
  { id: 'book', label: 'Reading', Icon: BookOpen },
  { id: 'brain', label: 'Focus', Icon: Brain },
  { id: 'pen', label: 'Writing', Icon: PenLine },
  { id: 'dumbbell', label: 'Exercise', Icon: Dumbbell },
  { id: 'droplet', label: 'Water', Icon: Droplet },
  { id: 'moon', label: 'Sleep', Icon: Moon },
  { id: 'sun', label: 'Morning', Icon: Sun },
  { id: 'heart', label: 'Health', Icon: Heart },
  { id: 'flame', label: 'Energy', Icon: Flame },
  { id: 'coffee', label: 'Routine', Icon: Coffee },
  { id: 'clock', label: 'Timing', Icon: Clock },
  { id: 'music', label: 'Practice', Icon: Music },
  { id: 'leaf', label: 'Calm', Icon: Leaf },
  { id: 'target', label: 'Goal', Icon: Target },
  { id: 'sparkles', label: 'Mindset', Icon: Sparkles },
];

const ICON_MAP: Record<HabitIconId, React.ComponentType<{ className?: string }>> =
  HABIT_ICON_OPTIONS.reduce(
    (acc, option) => {
      acc[option.id] = option.Icon;
      return acc;
    },
    {} as Record<HabitIconId, React.ComponentType<{ className?: string }>>
  );

export const HabitIcon: React.FC<{
  name?: HabitIconId;
  className?: string;
}> = ({ name = 'check', className = 'w-4 h-4' }) => {
  const Icon = ICON_MAP[name] || Check;
  return <Icon className={className} />;
};
