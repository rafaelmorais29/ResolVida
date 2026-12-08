'use client';

import {
  Archive,
  Check,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { RadialProgress } from '@/components/ui/progress';
import { api, ApiError } from '@/lib/api';
import { cn, plural } from '@/lib/utils';

export interface HabitRecord {
  id: string;
  title: string;
  color: string;
  icon?: string | null;
  frequency: string;
  targetPerWeek: number;
  active: boolean;
  checkedToday: boolean;
  streak: number;
  last30Days: Array<{ date: string; completed: boolean }>;
}

const frequencyLabel: Record<string, string> = {
  DAILY: 'Diário',
  WEEKLY: 'Semanal',
  CUSTOM: 'Personalizado',
};

const colors = ['#C6A87C', '#7FB69B', '#8BA4C7', '#C98F86', '#B9A2D0', '#A4A19A'];

export function HabitsView({ initialHabits }: { initialHabits: HabitRecord[] }) {
  const router = useRouter();
  const [habits, setHabits] = useState(initialHabits);
  const [open, setOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    frequency: 'DAILY',
    targetPerWeek: 7,
    color: '#C6A87C',
  });

  const activeHabits = habits.filter((habit) => habit.active);
  const doneToday = activeHabits.filter((habit) => habit.checkedToday).length;
  const avgStreak = activeHabits.length
    ? Math.round(activeHabits.reduce((sum, habit) => sum + habit.streak, 0) / activeHabits.length)
    : 0;
  const bestStreak = activeHabits.reduce((max, habit) => Math.max(max, habit.streak), 0);
  const completionRate = useMemo(() => {
    const total = activeHabits.reduce((sum, habit) => sum + habit.last30Days.length, 0);
    const done = activeHabits.reduce(
      (sum, habit) => sum + habit.last30Days.filter((day) => day.completed).length,
      0,
    );
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [activeHabits]);

  const toggle = async (habit: HabitRecord) => {
    setPendingId(habit.id);
    const next = !habit.checkedToday;
    setHabits((current) =>
      current.map((item) =>
        item.id === habit.id
          ? {
              ...item,
              checkedToday: next,
              streak: next ? item.streak + 1 : Math.max(0, item.streak - 1),
              last30Days: item.last30Days.map((day, index) =>
                index === item.last30Days.length - 1 ? { ...day, completed: next } : day,
              ),
            }
          : item,
      ),
    );
    try {
      if (next) await api.post(`/habits/${habit.id}/check`);
      else await api.delete(`/habits/${habit.id}/check`);
      router.refresh();
    } catch {
      setHabits((current) => current.map((item) => (item.id === habit.id ? habit : item)));
    } finally {
      setPendingId(null);
    }
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await api.post<HabitRecord>('/habits', {
        title: form.title,
        frequency: form.frequency,
        targetPerWeek: form.targetPerWeek,
        color: form.color,
      });
      setHabits((current) => [...current, created]);
      setForm({ title: '', frequency: 'DAILY', targetPerWeek: 7, color: '#C6A87C' });
      setOpen(false);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível criar o hábito.');
    } finally {
      setSaving(false);
    }
  };

  const archive = async (habit: HabitRecord) => {
    setPendingId(habit.id);
    try {
      await api.delete(`/habits/${habit.id}`);
      setHabits((current) =>
        current.map((item) => (item.id === habit.id ? { ...item, active: false } : item)),
      );
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Hoje', value: `${doneToday}/${activeHabits.length}`, hint: 'hábitos concluídos' },
          { label: 'Consistência 30d', value: `${completionRate}%`, hint: 'taxa real, sem maquiar' },
          { label: 'Sequência média', value: `${avgStreak}d`, hint: 'dias consecutivos' },
          { label: 'Melhor sequência', value: `${bestStreak}d`, hint: 'seu recorde atual' },
        ].map((stat) => (
          <div key={stat.label} className="surface-subtle px-4 py-3.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-faint">{stat.label}</p>
            <p className="mt-1 font-display text-2xl leading-none">{stat.value}</p>
            <p className="mt-1 text-[10px] text-muted">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Sua rotina mínima</h2>
              <p className="mt-0.5 text-[11px] text-faint">
                A menor versão que sobrevive a um dia ruim é a versão que funciona.
              </p>
            </div>
            <button type="button" onClick={() => setOpen(true)} className="btn-primary h-9 px-4 text-xs">
              <Plus className="h-3.5 w-3.5" /> Novo hábito
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {activeHabits.map((habit) => {
              const done = habit.last30Days.filter((day) => day.completed).length;
              const rate = Math.round((done / Math.max(1, habit.last30Days.length)) * 100);
              return (
                <div
                  key={habit.id}
                  className="group rounded-2xl border border-line/[0.06] bg-elevated/30 p-4 transition-colors hover:border-line/[0.12]"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggle(habit)}
                      disabled={pendingId === habit.id}
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all',
                        habit.checkedToday
                          ? 'border-transparent text-bg'
                          : 'border-line/20 text-transparent hover:border-line/40',
                      )}
                      style={habit.checkedToday ? { backgroundColor: habit.color } : undefined}
                      aria-label={habit.checkedToday ? 'Desmarcar hoje' : 'Marcar hoje'}
                    >
                      {pendingId === habit.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={cn(
                            'text-[13px] font-semibold',
                            habit.checkedToday ? 'text-muted line-through' : 'text-ink',
                          )}
                        >
                          {habit.title}
                        </p>
                        <span className="rounded-full border border-line/10 bg-surface/50 px-1.5 py-0.5 text-[8.5px] text-faint">
                          {frequencyLabel[habit.frequency] ?? habit.frequency}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[10px] text-faint">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3 w-3" style={{ color: habit.streak > 0 ? habit.color : undefined }} />
                          {habit.streak} {plural(habit.streak, 'dia', 'dias')} de sequência
                        </span>
                        <span>{rate}% nos últimos 30 dias</span>
                        <span>
                          meta {habit.targetPerWeek}x/semana
                        </span>
                      </div>

                      <div className="mt-3 flex items-end gap-[3px]">
                        {habit.last30Days.map((day) => (
                          <span
                            key={day.date}
                            title={`${day.date}${day.completed ? ' · feito' : ''}`}
                            className={cn(
                              'h-5 min-w-0 flex-1 rounded-[3px] transition-colors',
                              day.completed ? 'opacity-90' : 'bg-line/[0.07]',
                            )}
                            style={day.completed ? { backgroundColor: habit.color } : undefined}
                          />
                        ))}
                      </div>
                      <div className="mt-1 flex justify-between text-[8px] text-faint">
                        <span>30 dias atrás</span>
                        <span>hoje</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => archive(habit)}
                      disabled={pendingId === habit.id}
                      className="text-faint opacity-0 transition-opacity hover:text-rose group-hover:opacity-100"
                      aria-label="Arquivar hábito"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {activeHabits.length === 0 && (
              <div className="rounded-2xl border border-dashed border-line/10 px-5 py-12 text-center">
                <Flame className="mx-auto h-6 w-6 text-faint" />
                <p className="mt-2 text-sm font-semibold">Nenhum hábito ativo</p>
                <p className="mt-1 text-xs text-muted">
                  Comece com um só. Um hábito que você repete por 30 dias vale mais que dez intenções.
                </p>
                <button type="button" onClick={() => setOpen(true)} className="btn-secondary mt-3 h-9 px-4 text-xs">
                  <Plus className="h-3.5 w-3.5" /> Criar primeiro hábito
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="space-y-4 lg:col-span-4">
          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold">Consistência de hoje</h2>
            <p className="mt-0.5 text-[11px] text-faint">Pequeno, repetido, protegido.</p>
            <div className="mt-5 flex items-center justify-center">
              <RadialProgress
                value={activeHabits.length ? (doneToday / activeHabits.length) * 100 : 0}
                size={132}
                stroke={9}
                color="rgb(var(--sage))"
              />
            </div>
            <div className="mt-4 space-y-2">
              {activeHabits.map((habit) => (
                <div key={habit.id} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: habit.color }} />
                  <span className="min-w-0 flex-1 truncate text-[10.5px] text-muted">{habit.title}</span>
                  <span className={cn('text-[10px] font-semibold', habit.checkedToday ? 'text-sage' : 'text-faint')}>
                    {habit.checkedToday ? 'feito' : 'pendente'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="rounded-2xl border border-sage/15 bg-sage/[0.05] p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-3.5 w-3.5 text-sage" />
              <p className="text-[11px] font-semibold text-ink">Leitura do Habit Mentor</p>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
              {completionRate >= 70
                ? 'Sua consistência está sustentando o resto. Não adicione novos hábitos ainda — proteja esta base por mais duas semanas.'
                : 'Não falta força; falta uma versão mínima. Reduza qualquer hábito a uma ação de 2 minutos e recupere a sequência antes de aumentar a régua.'}
            </p>
          </div>

          <div className="rounded-2xl border border-line/[0.08] bg-elevated/40 p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <p className="text-[11px] font-semibold text-ink">Como o hábito entra no Life Graph</p>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
              Cada check altera os scores de Consistência e Foco. A engine usa isso para decidir se sua
              agenda de amanhã deve ser mais leve.
            </p>
          </div>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Novo hábito"
        description="Escolha algo que caiba no seu pior dia. A consistência cresce a partir daí."
      >
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="label-base">Hábito</label>
            <input
              required
              autoFocus
              maxLength={120}
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Ex.: Caminhar 10 minutos após o almoço"
              className="input-base"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base">Frequência</label>
              <select
                value={form.frequency}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    frequency: event.target.value,
                    targetPerWeek: event.target.value === 'DAILY' ? 7 : 3,
                  }))
                }
                className="input-base"
              >
                <option value="DAILY">Diário</option>
                <option value="WEEKLY">Semanal</option>
                <option value="CUSTOM">Personalizado</option>
              </select>
            </div>
            <div>
              <label className="label-base">Vezes por semana</label>
              <input
                type="number"
                min={1}
                max={7}
                value={form.targetPerWeek}
                onChange={(event) =>
                  setForm((current) => ({ ...current, targetPerWeek: Number(event.target.value) }))
                }
                className="input-base"
              />
            </div>
          </div>
          <div>
            <label className="label-base">Cor</label>
            <div className="flex gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, color }))}
                  className={cn(
                    'h-8 w-8 rounded-full border-2 transition-transform',
                    form.color === color ? 'scale-110 border-ink' : 'border-transparent',
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`Cor ${color}`}
                />
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-rose">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary h-9 px-4 text-xs">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Criar hábito
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
