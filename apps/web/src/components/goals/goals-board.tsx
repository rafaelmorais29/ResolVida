'use client';

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Goal,
  Loader2,
  Lock,
  Pause,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { api, ApiError } from '@/lib/api';
import {
  categoryLabel,
  cn,
  formatCurrency,
  formatDate,
  goalPercent,
  plural,
  priorityTone,
} from '@/lib/utils';

export interface GoalRecord {
  id: string;
  title: string;
  description?: string | null;
  why?: string | null;
  status: string;
  priority: string;
  targetAmount?: number | null;
  currentAmount: number;
  targetDate?: string | null;
  category?: string | null;
  createdAt: string;
  actionPlans: Array<{ id: string; title: string; status: string }>;
}

interface Simulation {
  goal: { id: string; title: string; targetAmount: number };
  remaining: number;
  monthlyContribution: number;
  acceleratedContribution: number;
  annualRate: number;
  baseMonths: number | null;
  acceleratedMonths: number | null;
  monthsSaved: number;
  baseDate: string | null;
  acceleratedDate: string | null;
  series: Array<{ month: number; base: number; accelerated: number; target: number }>;
  insight: string;
}

const statusLabel: Record<string, string> = {
  ACTIVE: 'Ativa',
  ACHIEVED: 'Concluída',
  PAUSED: 'Pausada',
  ARCHIVED: 'Arquivada',
};

const priorityLabel: Record<string, string> = {
  URGENT: 'Urgente',
  HIGH: 'Alta',
  MEDIUM: 'Média',
  LOW: 'Baixa',
};

const goalCategories = [
  { value: 'PERSONAL', label: 'Pessoal' },
  { value: 'FINANCE', label: 'Financeiro' },
  { value: 'HEALTH', label: 'Saúde' },
  { value: 'CAREER', label: 'Carreira' },
  { value: 'RELATIONSHIP', label: 'Relações' },
  { value: 'GROWTH', label: 'Crescimento' },
];

export function GoalsBoard({
  initialGoals,
  plan,
}: {
  initialGoals: GoalRecord[];
  plan: string;
}) {
  const router = useRouter();
  const [goals, setGoals] = useState(initialGoals);
  const [tab, setTab] = useState<'ACTIVE' | 'ACHIEVED' | 'ALL'>('ACTIVE');
  const [createOpen, setCreateOpen] = useState(false);
  const [contributeGoal, setContributeGoal] = useState<GoalRecord | null>(null);
  const [simulateGoal, setSimulateGoal] = useState<GoalRecord | null>(null);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    why: '',
    targetAmount: '',
    currentAmount: '',
    targetDate: '',
    category: 'PERSONAL',
    priority: 'HIGH',
  });
  const [amount, setAmount] = useState('');

  const visible = useMemo(() => {
    if (tab === 'ALL') return goals;
    return goals.filter((goal) => goal.status === tab);
  }, [goals, tab]);

  const active = goals.filter((goal) => goal.status === 'ACTIVE');
  const achieved = goals.filter((goal) => goal.status === 'ACHIEVED');
  const totalTarget = active.reduce((sum, goal) => sum + (goal.targetAmount ?? 0), 0);
  const totalCurrent = active.reduce((sum, goal) => sum + goal.currentAmount, 0);
  const avgProgress = totalTarget > 0 ? Math.round((totalCurrent / totalTarget) * 100) : 0;

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await api.post<GoalRecord>('/goals', {
        title: form.title,
        ...(form.why ? { why: form.why } : {}),
        ...(form.targetAmount ? { targetAmount: Number(form.targetAmount) } : {}),
        ...(form.currentAmount ? { currentAmount: Number(form.currentAmount) } : {}),
        ...(form.targetDate ? { targetDate: new Date(form.targetDate).toISOString() } : {}),
        category: form.category,
        priority: form.priority,
      });
      setGoals((current) => [
        {
          ...created,
          targetAmount: created.targetAmount === null ? null : Number(created.targetAmount),
          currentAmount: Number(created.currentAmount),
          actionPlans: [],
        },
        ...current,
      ]);
      setForm({
        title: '',
        why: '',
        targetAmount: '',
        currentAmount: '',
        targetDate: '',
        category: 'PERSONAL',
        priority: 'HIGH',
      });
      setCreateOpen(false);
      setTab('ACTIVE');
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === 'PLAN_LIMIT') {
        setError(caught.message);
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Não foi possível criar a meta.');
      }
    } finally {
      setSaving(false);
    }
  };

  const contribute = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!contributeGoal) return;
    setError(null);
    setSaving(true);
    try {
      const updated = await api.post<GoalRecord>(`/goals/${contributeGoal.id}/contribute`, {
        amount: Number(amount),
      });
      setGoals((current) =>
        current.map((goal) =>
          goal.id === contributeGoal.id
            ? {
                ...goal,
                currentAmount: Number(updated.currentAmount),
                status: updated.status,
              }
            : goal,
        ),
      );
      setContributeGoal(null);
      setAmount('');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível registrar o aporte.');
    } finally {
      setSaving(false);
    }
  };

  const simulate = async (goal: GoalRecord) => {
    if (plan !== 'ELITE') {
      setUpgradeOpen(true);
      return;
    }
    setSimulateGoal(goal);
    setSimulation(null);
    setPendingId(goal.id);
    try {
      const result = await api.post<Simulation>(`/goals/${goal.id}/simulate`, {});
      setSimulation(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível simular agora.');
    } finally {
      setPendingId(null);
    }
  };

  const complete = async (goal: GoalRecord) => {
    setPendingId(goal.id);
    try {
      await api.patch(`/goals/${goal.id}`, { status: 'ACHIEVED' });
      setGoals((current) =>
        current.map((item) => (item.id === goal.id ? { ...item, status: 'ACHIEVED' } : item)),
      );
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const archive = async (goal: GoalRecord) => {
    setPendingId(goal.id);
    try {
      await api.delete(`/goals/${goal.id}`);
      setGoals((current) => current.filter((item) => item.id !== goal.id));
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Metas ativas', value: active.length, hint: plan === 'FREE' ? 'limite do plano Free' : 'em execução' },
          { label: 'Progresso médio', value: `${avgProgress}%`, hint: 'das metas financeiras' },
          { label: 'Concluídas', value: achieved.length, hint: 'histórico de vitórias' },
          { label: 'Capital mapeado', value: formatCurrency(totalTarget, { compact: true }), hint: 'soma dos objetivos' },
        ].map((stat) => (
          <div key={stat.label} className="surface-subtle px-4 py-3.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-faint">{stat.label}</p>
            <p className="mt-1 font-display text-2xl leading-none">{stat.value}</p>
            <p className="mt-1 text-[10px] text-muted">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-full border border-line/[0.08] bg-elevated/40 p-1">
          {(['ACTIVE', 'ACHIEVED', 'ALL'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'rounded-full px-3 py-1.5 text-[11px] font-medium transition-all',
                tab === key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
              )}
            >
              {key === 'ACTIVE' ? 'Ativas' : key === 'ACHIEVED' ? 'Concluídas' : 'Todas'}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary h-9 px-4 text-xs">
          <Plus className="h-3.5 w-3.5" /> Nova meta
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.length === 0 && (
          <div className="surface-card md:col-span-2 xl:col-span-3">
            <EmptyState
              icon={<Goal className="h-4 w-4" />}
              title={tab === 'ACHIEVED' ? 'Nenhuma meta concluída ainda' : 'Sua próxima meta começa aqui'}
              description="Uma meta forte responde: por que isso importa, qual o número e até quando. A engine transforma isso em plano de ação."
              action={
                <button type="button" onClick={() => setCreateOpen(true)} className="btn-secondary h-9 px-4 text-xs">
                  <Plus className="h-3.5 w-3.5" /> Criar meta
                </button>
              }
            />
          </div>
        )}
        {visible.map((goal) => {
          const percent = goalPercent(goal.currentAmount, goal.targetAmount);
          const daysLeft = goal.targetDate
            ? Math.ceil((new Date(goal.targetDate).getTime() - Date.now()) / 86_400_000)
            : null;
          return (
            <article key={goal.id} className="surface-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide',
                    goal.status === 'ACHIEVED'
                      ? 'border-sage/30 bg-sage/10 text-sage'
                      : goal.status === 'PAUSED'
                        ? 'border-slate/25 bg-slate/10 text-slate'
                        : priorityTone(goal.priority),
                  )}
                >
                  {statusLabel[goal.status] ?? goal.status}
                </span>
                <span className="text-[9.5px] text-faint">{categoryLabel(goal.category)}</span>
              </div>

              <h3 className="mt-3 text-pretty font-display text-2xl leading-tight tracking-[-0.01em]">
                {goal.title}
              </h3>
              {goal.why && <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted">{goal.why}</p>}

              <div className="mt-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-[10px] text-faint">acumulado</p>
                    <p className="font-display text-xl leading-none">
                      {formatCurrency(goal.currentAmount)}
                      {goal.targetAmount ? (
                        <span className="text-xs text-faint"> / {formatCurrency(goal.targetAmount)}</span>
                      ) : null}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-gold">{percent}%</span>
                </div>
                <ProgressBar value={percent} className="mt-2.5" />
              </div>

              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] text-faint">
                {goal.targetDate && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-2.5 w-2.5" />
                    {formatDate(goal.targetDate, { day: '2-digit', month: 'short', year: 'numeric' })}
                    {daysLeft !== null && (
                      <span className={cn('ml-0.5', daysLeft < 30 && goal.status === 'ACTIVE' && 'text-gold')}>
                        · {daysLeft > 0 ? `${daysLeft}d` : 'vencida'}
                      </span>
                    )}
                  </span>
                )}
                {goal.actionPlans.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Target className="h-2.5 w-2.5" /> {goal.actionPlans.length}{' '}
                    {plural(goal.actionPlans.length, 'plano', 'planos')}
                  </span>
                )}
              </div>

              {goal.status === 'ACTIVE' && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line/[0.06] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setContributeGoal(goal);
                      setAmount('');
                      setError(null);
                    }}
                    className="btn-secondary h-8 flex-1 px-3 text-[10.5px]"
                  >
                    <Wallet className="h-3 w-3" /> Aportar
                  </button>
                  <button
                    type="button"
                    onClick={() => simulate(goal)}
                    disabled={pendingId === goal.id}
                    className="btn-secondary h-8 flex-1 px-3 text-[10.5px]"
                  >
                    {pendingId === goal.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : plan === 'ELITE' ? (
                      <Sparkles className="h-3 w-3 text-gold" />
                    ) : (
                      <Lock className="h-3 w-3" />
                    )}
                    Simular
                  </button>
                </div>
              )}

              <div className="mt-2 flex items-center gap-2">
                {goal.status === 'ACTIVE' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => complete(goal)}
                      disabled={pendingId === goal.id}
                      className="btn-ghost h-7 flex-1 text-[10px]"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Concluir
                    </button>
                    <button
                      type="button"
                      onClick={() => archive(goal)}
                      disabled={pendingId === goal.id}
                      className="btn-ghost h-7 flex-1 text-[10px]"
                    >
                      <Pause className="h-3 w-3" /> Arquivar
                    </button>
                  </>
                ) : (
                  <span className="text-[10px] text-faint">
                    {goal.status === 'ACHIEVED'
                      ? 'Meta conquistada. O Life Graph registra esta vitória.'
                      : 'Meta arquivada. Você pode criar uma nova versão.'}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-gold/15 bg-gold/[0.05] p-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-3.5 w-3.5 text-gold" />
            <p className="text-[11px] font-semibold text-ink">Simulação de futuro</p>
            <span className="ml-auto rounded-full border border-gold/20 bg-gold/10 px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-gold">
              Elite
            </span>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
            Veja quanto tempo você economiza ao redirecionar o desperdício identificado para uma meta. Não é
            projeção de mercado — é decisão de fluxo de caixa.
          </p>
        </div>
        <div className="rounded-2xl border border-line/[0.08] bg-elevated/40 p-4">
          <p className="text-[11px] font-semibold text-ink">Plano atual: {plan}</p>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
            Free permite 1 meta ativa. Pro libera 50 e o conselho completo. Elite adiciona simulações
            ilimitadas e revisão semanal.
          </p>
          <Link href="/perfil#plano" className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-gold">
            Ver planos <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nova meta"
        description="Metas boas têm um porquê, um número e uma data. O resto é desejo."
        wide
      >
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="label-base">Qual é a meta?</label>
            <input
              required
              autoFocus
              maxLength={180}
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Ex.: Entrada do apartamento"
              className="input-base"
            />
          </div>
          <div>
            <label className="label-base">Por que isso importa?</label>
            <textarea
              rows={3}
              maxLength={600}
              value={form.why}
              onChange={(event) => setForm((current) => ({ ...current, why: event.target.value }))}
              placeholder="A razão que sustenta a meta nas semanas difíceis."
              className="textarea-base"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-base">Valor alvo (R$)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.targetAmount}
                onChange={(event) =>
                  setForm((current) => ({ ...current, targetAmount: event.target.value }))
                }
                placeholder="120000"
                className="input-base"
              />
            </div>
            <div>
              <label className="label-base">Já acumulado (R$)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.currentAmount}
                onChange={(event) =>
                  setForm((current) => ({ ...current, currentAmount: event.target.value }))
                }
                placeholder="18000"
                className="input-base"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label-base">Data alvo</label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(event) => setForm((current) => ({ ...current, targetDate: event.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label className="label-base">Categoria</label>
              <select
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                className="input-base"
              >
                {goalCategories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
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
          </div>
          {error && (
            <div className="rounded-xl bg-rose/10 px-3 py-2.5">
              <p className="text-xs text-rose">{error}</p>
              {error.includes('plano') && (
                <Link href="/perfil#plano" className="mt-1 inline-block text-[10.5px] font-semibold text-gold">
                  Evoluir plano →
                </Link>
              )}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary h-9 px-4 text-xs">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Goal className="h-3.5 w-3.5" />}
              Criar meta
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(contributeGoal)}
        onClose={() => {
          setContributeGoal(null);
          setError(null);
        }}
        title={`Aportar em ${contributeGoal?.title ?? ''}`}
        description="O aporte atualiza o progresso e alimenta o Life Graph imediatamente."
      >
        <form onSubmit={contribute} className="space-y-4">
          <div>
            <label className="label-base">Valor do aporte (R$)</label>
            <input
              required
              autoFocus
              type="number"
              min={0.01}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="500"
              className="input-base"
            />
          </div>
          {contributeGoal && (
            <div className="rounded-xl border border-line/[0.08] bg-elevated/50 p-3 text-[11px] text-muted">
              Progresso atual: {formatCurrency(contributeGoal.currentAmount)}
              {contributeGoal.targetAmount ? ` de ${formatCurrency(contributeGoal.targetAmount)}` : ''}
              {' · '}
              faltam{' '}
              {formatCurrency(Math.max(0, (contributeGoal.targetAmount ?? 0) - contributeGoal.currentAmount))}
            </div>
          )}
          {error && <p className="text-xs text-rose">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setContributeGoal(null)}
              className="btn-secondary h-9 px-4 text-xs"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving || !amount} className="btn-primary h-9 px-4 text-xs">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />}
              Registrar aporte
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(simulateGoal)}
        onClose={() => {
          setSimulateGoal(null);
          setSimulation(null);
          setError(null);
        }}
        title={`Simular: ${simulateGoal?.title ?? ''}`}
        description="Cenário determinístico com base no seu fluxo de caixa e no desperdício detectado."
        wide
      >
        {pendingId && !simulation ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-gold" />
            <p className="text-xs text-muted">Projetando cenários sobre o seu Life Graph...</p>
          </div>
        ) : simulation ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-line/[0.08] bg-elevated/50 p-3.5">
                <p className="text-[10px] text-faint">Cenário atual</p>
                <p className="mt-1 font-display text-xl leading-none">
                  {simulation.baseMonths ?? '∞'} {simulation.baseMonths === 1 ? 'mês' : 'meses'}
                </p>
                <p className="mt-1 text-[10px] text-muted">
                  {formatCurrency(simulation.monthlyContribution)}/mês
                </p>
              </div>
              <div className="rounded-xl border border-sage/20 bg-sage/[0.06] p-3.5">
                <p className="text-[10px] text-sage">Com o desperdício redirecionado</p>
                <p className="mt-1 font-display text-xl leading-none text-sage">
                  {simulation.acceleratedMonths ?? '∞'}{' '}
                  {simulation.acceleratedMonths === 1 ? 'mês' : 'meses'}
                </p>
                <p className="mt-1 text-[10px] text-muted">
                  {formatCurrency(simulation.acceleratedContribution)}/mês
                </p>
              </div>
            </div>

            {simulation.series.length > 1 && (
              <SimulationChart series={simulation.series} />
            )}

            <div className="flex items-start gap-2.5 rounded-xl border border-gold/20 bg-gold/[0.06] p-3.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div>
                <p className="text-[11px] font-semibold text-ink">
                  {simulation.monthsSaved > 0
                    ? `Você antecipa esta meta em ${simulation.monthsSaved} ${plural(simulation.monthsSaved, 'mês', 'meses')}.`
                    : 'O aporte atual já está alinhado.'}
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{simulation.insight}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-faint">
              <span>Taxa anual considerada: {simulation.annualRate}%</span>
              <span>Restante: {formatCurrency(simulation.remaining)}</span>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSimulateGoal(null);
                  setSimulation(null);
                }}
                className="btn-primary h-9 px-4 text-xs"
              >
                Entendi <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted">{error ?? 'Não foi possível simular esta meta.'}</p>
            <button
              type="button"
              onClick={() => simulateGoal && simulate(simulateGoal)}
              className="btn-secondary h-9 px-4 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Tentar novamente
            </button>
          </div>
        )}
      </Dialog>

      <Dialog
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Simulações de futuro são Elite"
        description="O Elite cruza seu fluxo de caixa, assinaturas sem uso e metas para mostrar onde o tempo está sendo perdido."
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-gold/20 bg-gold/[0.06] p-4">
            <p className="text-[11px] font-semibold text-ink">O que você desbloqueia</p>
            <ul className="mt-2 space-y-1.5 text-[11px] text-muted">
              <li>· Simulações ilimitadas de metas e cenários</li>
              <li>· Revisão semanal com o Life Coach</li>
              <li>· Conselho completo de 5 agentes, sem limites</li>
              <li>· Life Graph histórico e detecção de padrões</li>
            </ul>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUpgradeOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Agora não
            </button>
            <Link href="/perfil#plano" className="btn-primary h-9 px-4 text-xs">
              Ver o Elite <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function SimulationChart({ series }: { series: Simulation['series'] }) {
  const width = 560;
  const height = 150;
  const padding = 10;
  const maxMonth = Math.max(...series.map((point) => point.month), 1);
  const maxValue = Math.max(...series.map((point) => point.target), 1);
  const x = (month: number) => padding + (month / maxMonth) * (width - padding * 2);
  const y = (value: number) => height - padding - (value / maxValue) * (height - padding * 2);
  const line = (key: 'base' | 'accelerated') =>
    series.map((point) => `${x(point.month)},${y(point[key])}`).join(' ');

  return (
    <div className="rounded-xl border border-line/[0.08] bg-elevated/30 p-3">
      <div className="mb-2 flex items-center gap-4 text-[9px]">
        <span className="flex items-center gap-1.5 text-muted">
          <span className="h-1.5 w-4 rounded-full bg-slate" /> ritmo atual
        </span>
        <span className="flex items-center gap-1.5 text-muted">
          <span className="h-1.5 w-4 rounded-full bg-sage" /> com ajuste
        </span>
        <span className="ml-auto text-faint">meta: {formatCurrency(maxValue, { compact: true })}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Projeção da meta">
        <line x1={padding} y1={y(maxValue)} x2={width - padding} y2={y(maxValue)} stroke="rgb(var(--line) / 0.12)" strokeDasharray="4 4" />
        <polyline points={line('base')} fill="none" stroke="rgb(var(--slate))" strokeWidth="2" strokeLinejoin="round" />
        <polyline points={line('accelerated')} fill="none" stroke="rgb(var(--sage))" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between text-[9px] text-faint">
        <span>hoje</span>
        <span>{maxMonth} meses</span>
      </div>
    </div>
  );
}
