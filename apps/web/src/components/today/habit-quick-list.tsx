'use client';

import { Check, Flame } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

interface Habit {
  id: string;
  title: string;
  color: string;
  targetPerWeek: number;
  checkedToday: boolean;
  streak: number;
}

export function HabitQuickList({ habits }: { habits: Habit[] }) {
  const router = useRouter();
  const [items, setItems] = useState(habits);
  const [pending, setPending] = useState<string | null>(null);

  const toggle = async (habit: Habit) => {
    const next = !habit.checkedToday;
    setPending(habit.id);
    setItems((current) =>
      current.map((item) => (item.id === habit.id ? { ...item, checkedToday: next } : item)),
    );
    try {
      if (next) await api.post(`/habits/${habit.id}/check`);
      else await api.delete(`/habits/${habit.id}/check`);
      router.refresh();
    } catch {
      setItems((current) =>
        current.map((item) =>
          item.id === habit.id ? { ...item, checkedToday: habit.checkedToday } : item,
        ),
      );
    } finally {
      setPending(null);
    }
  };

  if (items.length === 0) {
    return (
      <p className="px-1 py-6 text-center text-xs text-faint">
        Nenhum hábito ativo. Crie sua rotina mínima em Rotina.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {items.slice(0, 5).map((habit) => (
        <button
          key={habit.id}
          type="button"
          onClick={() => toggle(habit)}
          disabled={pending === habit.id}
          className="group flex w-full items-center gap-3 rounded-xl px-1.5 py-2 text-left transition-colors hover:bg-elevated/60 disabled:opacity-70"
        >
          <span
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all',
              habit.checkedToday
                ? 'border-transparent text-bg'
                : 'border-line/20 text-transparent group-hover:border-line/40',
            )}
            style={habit.checkedToday ? { backgroundColor: habit.color } : undefined}
          >
            <Check className="h-3.5 w-3.5" />
          </span>
          <span
            className={cn(
              'flex-1 truncate text-xs',
              habit.checkedToday ? 'text-muted line-through' : 'text-ink',
            )}
          >
            {habit.title}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-faint">
            <Flame className="h-3 w-3" style={{ color: habit.streak > 0 ? habit.color : undefined }} />
            {habit.streak}d
          </span>
        </button>
      ))}
    </div>
  );
}
