'use client';

import {
  AlertCircle,
  Archive,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  Filter,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { api, ApiError } from '@/lib/api';
import {
  cn,
  formatDate,
  plural,
  priorityKindLabel,
  priorityTone,
  relativeDue,
} from '@/lib/utils';
import type { PriorityItem } from '@resolvida/shared';

export interface TaskRecord {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  impact: number;
  estimatedMinutes: number;
  dueAt?: string | null;
  category?: string | null;
  createdAt: string;
}

const priorityLabel: Record<string, string> = {
  URGENT: 'Urgente',
  HIGH: 'Alta',
  MEDIUM: 'Média',
  LOW: 'Baixa',
};

type FilterKey = 'open' | 'today' | 'overdue' | 'done' | 'all';

const filters: Array<{ key: FilterKey; label: string }> = [
  { key: 'open', label: 'Abertas' },
  { key: 'today', label: 'Hoje' },
  { key: 'overdue', label: 'Atrasadas' },
  { key: 'done', label: 'Concluídas' },
  { key: 'all', label: 'Todas' },
];

export function PrioritiesBoard({
  initialTasks,
  attention,
  waiting,
}: {
  initialTasks: TaskRecord[];
  attention: PriorityItem[];
  waiting: PriorityItem[];
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState<FilterKey>('open');
  const [open, setOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [showWaiting, setShowWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    priority: 'HIGH',
    impact: 4,
    dueAt: '',
    category: 'WORK',
    estimatedMinutes: 30,
  });

  const todayKey = new Date().toDateString();
  const counts = useMemo(
    () => ({
      open: tasks.filter((task) => task.status !== 'DONE').length,
      today: tasks.filter(
        (task) => task.dueAt && new Date(task.dueAt).toDateString() === todayKey && task.status !== 'DONE',
      ).length,
      overdue: tasks.filter(
        (task) => task.dueAt && new Date(task.dueAt).getTime() < Date.now() && task.status !== 'DONE',
      ).length,
      done: tasks.filter((task) => task.status === 'DONE').length,
      all: tasks.length,
    }),
    [tasks, todayKey],
  );

  const visible = useMemo(() => {
    const list = tasks.filter((task) => {
      if (filter === 'all') return true;
      if (filter === 'done') return task.status === 'DONE';
      if (task.status === 'DONE') return false;
      if (filter === 'today')
        return Boolean(task.dueAt) && new Date(task.dueAt!).toDateString() === todayKey;
      if (filter === 'overdue')
        return Boolean(task.dueAt) && new Date(task.dueAt!).getTime() < Date.now();
      return true;
    });
    return list.sort((a, b) => {
      if (a.status === 'DONE' && b.status !== 'DONE') return 1;
      if (b.status === 'DONE' && a.status !== 'DONE') return -1;
      const dueA = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      const dueB = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      if (dueA !== dueB) return dueA - dueB;
      return b.impact - a.impact;
    });
  }, [tasks, filter, todayKey]);

  const toggle = async (task: TaskRecord) => {
    setPendingId(task.id);
    const nextStatus = task.status === 'DONE' ? 'TODO' : 'DONE';
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id
          ? { ...item, status: nextStatus, completedAt: nextStatus === 'DONE' ? new Date().toISOString() : null }
          : item,
      ),
    );
    try {
      await api.post(`/tasks/${task.id}/toggle`);
      router.refresh();
    } catch {
      setTasks((current) => current.map((item) => (item.id === task.id ? task : item)));
    } finally {
      setPendingId(null);
    }
  };

  const remove = async (task: TaskRecord) => {
    setPendingId(task.id);
    try {
      await api.delete(`/tasks/${task.id}`);
      setTasks((current) => current.filter((item) => item.id !== task.id));
      router.refresh();
    } catch {
      setPendingId(null);
    }
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await api.post<TaskRecord>('/tasks', {
        title: form.title,
        priority: form.priority,
        impact: form.impact,
        estimatedMinutes: form.estimatedMinutes,
        category: form.category,
        ...(form.dueAt ? { dueAt: new Date(form.dueAt).toISOString() } : {}),
      });
      setTasks((current) => [created, ...current]);
      setForm({
        title: '',
        priority: 'HIGH',
        impact: 4,
        dueAt: '',
        category: 'WORK',
        estimatedMinutes: 30,
      });
      setOpen(false);
      setFilter('open');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível criar a tarefa.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-line/[0.08] bg-elevated/40 p-1">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all',
                filter === item.key
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink',
              )}
            >
              {item.label}
              <span className="text-[9px] text-faint">{counts[item.key]}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setOpen(true)} className="btn-primary h-9 px-4 text-xs">
          <Plus className="h-3.5 w-3.5" /> Nova tarefa
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Fila de execução</h2>
              <p className="mt-0.5 text-[11px] text-faint">
                {visible.length} {plural(visible.length, 'item visível', 'itens visíveis')} · ordenados por
                prazo e impacto
              </p>
            </div>
            <Filter className="h-3.5 w-3.5 text-faint" />
          </div>

          <div className="mt-4 space-y-1.5">
            {visible.length === 0 && (
              <EmptyState
                icon={<CheckCircle2 className="h-4 w-4" />}
                title="Nada nesta visão"
                description="Sua fila está limpa. Se quiser avançar, crie uma tarefa ligada a uma meta ativa."
                action={
                  <button type="button" onClick={() => setOpen(true)} className="btn-secondary h-9 px-4 text-xs">
                    <Plus className="h-3.5 w-3.5" /> Criar tarefa
                  </button>
                }
              />
            )}
            {visible.map((task) => {
              const done = task.status === 'DONE';
              const overdue = Boolean(task.dueAt) && new Date(task.dueAt!).getTime() < Date.now() && !done;
              return (
                <div
                  key={task.id}
                  className={cn(
                    'group flex items-start gap-3 rounded-xl border border-transparent p-3 transition-colors hover:border-line/[0.08] hover:bg-elevated/40',
                    done && 'opacity-55',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggle(task)}
                    disabled={pendingId === task.id}
                    className="mt-0.5 shrink-0"
                    aria-label={done ? 'Reabrir tarefa' : 'Concluir tarefa'}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full border transition-all',
                        done
                          ? 'border-sage bg-sage/90 text-bg'
                          : 'border-line/20 text-transparent hover:border-gold/60',
                      )}
                    >
                      {pendingId === task.id ? (
                        <Loader2 className="h-2.5 w-2.5 animate-spin text-muted" />
                      ) : (
                        <Check className="h-3 w-3" />
                      )}
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          'text-[13px] font-medium leading-snug text-ink',
                          done && 'line-through',
                        )}
                      >
                        {task.title}
                      </p>
                      <span
                        className={cn(
                          'rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide',
                          priorityTone(task.priority),
                        )}
                      >
                        {priorityLabel[task.priority] ?? task.priority}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-faint">
                      {task.dueAt && (
                        <span className={cn('inline-flex items-center gap-1', overdue && 'text-rose')}>
                          {overdue ? <AlertCircle className="h-2.5 w-2.5" /> : <Clock3 className="h-2.5 w-2.5" />}
                          {relativeDue(task.dueAt)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-2.5 w-2.5" />
                        {task.estimatedMinutes}min
                      </span>
                      {task.category && <span>{task.category}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="mr-1 hidden text-[9px] text-faint sm:block">impacto</span>
                    <span className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <span
                          key={index}
                          className={cn(
                            'h-3 w-1 rounded-full',
                            index < task.impact ? 'bg-gold/70' : 'bg-line/10',
                          )}
                        />
                      ))}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(task)}
                      disabled={pendingId === task.id}
                      className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-faint opacity-0 transition-all hover:bg-rose/10 hover:text-rose group-hover:opacity-100"
                      aria-label="Arquivar tarefa"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-4 lg:col-span-4">
          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold">As três decisões de hoje</h2>
            <p className="mt-0.5 text-[11px] text-faint">O que a engine colocaria antes de tudo.</p>
            <div className="mt-4 space-y-2.5">
              {attention.slice(0, 3).map((item, index) => (
                <div key={item.id} className="flex gap-3">
                  <span className="font-display text-xl leading-none text-faint/50">
                    0{index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{item.reason}</p>
                    <p className="mt-1 text-[9.5px] font-medium" style={{ color: item.accent }}>
                      {priorityKindLabel(item.kind)} · {item.impact}
                    </p>
                  </div>
                </div>
              ))}
              {attention.length === 0 && (
                <p className="py-4 text-center text-[11px] text-faint">Nenhuma urgência legítima hoje.</p>
              )}
            </div>
          </section>

          <section className="surface-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowWaiting((current) => !current)}
              className="flex w-full items-center gap-3 p-5 text-left"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate/10">
                <Circle className="h-3.5 w-3.5 text-slate" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-ink">Pode esperar</p>
                <p className="text-[10px] text-faint">
                  {waiting.length} {plural(waiting.length, 'item', 'itens')} sem custo real de adiar
                </p>
              </div>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-faint transition-transform',
                  showWaiting && 'rotate-180',
                )}
              />
            </button>
            {showWaiting && (
              <div className="space-y-2 border-t border-line/[0.06] px-5 py-4">
                {waiting.slice(0, 6).map((item) => (
                  <div key={item.id}>
                    <p className="text-[11px] font-medium text-ink">{item.title}</p>
                    <p className="text-[10px] text-faint">{item.reason}</p>
                  </div>
                ))}
                {waiting.length === 0 && (
                  <p className="text-[11px] text-faint">Nada foi classificado como espera.</p>
                )}
              </div>
            )}
          </section>

          <div className="rounded-2xl border border-gold/15 bg-gold/[0.05] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gold">
              Regra da engine
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Uma tarefa sem prazo e sem ligação com meta não entra nas três decisões. Impacto vem antes
              de movimento.
            </p>
          </div>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Nova tarefa"
        description="Descreva o resultado, não a atividade. A engine usa impacto e prazo para priorizar."
      >
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="label-base">O que precisa acontecer?</label>
            <input
              required
              autoFocus
              maxLength={180}
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Ex.: Enviar proposta revisada para a Marina"
              className="input-base"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base">Prioridade</label>
              <select
                value={form.priority}
                onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
                className="input-base"
              >
                <option value="URGENT">Urgente</option>
                <option value="HIGH">Alta</option>
                <option value="MEDIUM">Média</option>
                <option value="LOW">Baixa</option>
              </select>
            </div>
            <div>
              <label className="label-base">Impacto (1-5)</label>
              <select
                value={form.impact}
                onChange={(event) =>
                  setForm((current) => ({ ...current, impact: Number(event.target.value) }))
                }
                className="input-base"
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value} — {value >= 4 ? 'alto' : value === 3 ? 'médio' : 'baixo'}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base">Prazo</label>
              <input
                type="datetime-local"
                value={form.dueAt}
                onChange={(event) => setForm((current) => ({ ...current, dueAt: event.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label className="label-base">Duração (min)</label>
              <input
                type="number"
                min={5}
                max={1440}
                step={5}
                value={form.estimatedMinutes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, estimatedMinutes: Number(event.target.value) }))
                }
                className="input-base"
              />
            </div>
          </div>
          <div>
            <label className="label-base">Categoria</label>
            <select
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              className="input-base"
            >
              <option value="WORK">Trabalho</option>
              <option value="PERSONAL">Pessoal</option>
              <option value="GOAL">Meta</option>
              <option value="FINANCE">Finanças</option>
              <option value="HEALTH">Saúde</option>
              <option value="GROWTH">Crescimento</option>
            </select>
          </div>
          {error && <p className="rounded-xl bg-rose/10 px-3 py-2 text-xs text-rose">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || form.title.trim().length < 2}
              className="btn-primary h-9 px-4 text-xs"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Criar tarefa
            </button>
          </div>
        </form>
      </Dialog>

      {tasks.length > 0 && (
        <p className="text-center text-[10px] text-faint">
          Última atualização {formatDate(new Date(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
          {' · '}Arquivar remove da fila sem apagar seu histórico.
        </p>
      )}
    </div>
  );
}
