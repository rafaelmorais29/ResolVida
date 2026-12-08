'use client';

import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CreditCard,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  Sparkles,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { api, ApiError } from '@/lib/api';
import { categoryLabel, cn, formatCurrency, formatDate, plural } from '@/lib/utils';
import type { RecommendationItem } from '@resolvida/shared';

export interface FinanceSummary {
  currency: string;
  monthlyIncome: number;
  monthlyBurn: number;
  monthlySavings: number;
  savingsRate: number;
  emergencyMonths: number;
  emergencyFund: number;
  debtAmount: number;
  unusedSubscriptionAnnual: number;
  subscriptionsMonthly: number;
  expensesByCategory: Array<{ category: string; label: string; amount: number; percentage: number }>;
  recentExpenses: Array<{
    id: string;
    description: string;
    amount: number;
    category: string;
    label: string;
    essential: boolean;
    occurredAt: string;
  }>;
  incomes: Array<{
    id: string;
    description: string;
    amount: number;
    source: string;
    recurring: boolean;
    receivedAt: string;
  }>;
  subscriptions: Array<{
    id: string;
    name: string;
    amount: number;
    billingCycle: string;
    monthlyEquivalent: number;
    nextChargeAt?: string | null;
    lastUsedAt?: string | null;
    essential: boolean;
    status: string;
    unused: boolean;
  }>;
  upcomingCharges: Array<{ id: string; name: string; amount: number; nextChargeAt: string }>;
  score: number;
  recommendations: RecommendationItem[];
}

const palette = ['#C6A87C', '#7FB69B', '#8BA4C7', '#C98F86', '#B9A2D0', '#A4A19A', '#8F7D5F'];

const cycleLabel: Record<string, string> = {
  MONTHLY: '/mês',
  YEARLY: '/ano',
  WEEKLY: '/sem',
};

const expenseCategories = [
  'HOUSING',
  'FOOD',
  'TRANSPORT',
  'HEALTH',
  'EDUCATION',
  'LEISURE',
  'SUBSCRIPTIONS',
  'DEBT',
  'OTHER',
];

export function FinanceView({ initial }: { initial: FinanceSummary }) {
  const router = useRouter();
  const [expenses, setExpenses] = useState(initial.recentExpenses);
  const [subscriptions, setSubscriptions] = useState(initial.subscriptions);
  const [incomes, setIncomes] = useState(initial.incomes);
  const [tab, setTab] = useState<'expenses' | 'incomes'>('expenses');
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [subscriptionOpen, setSubscriptionOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: '',
    category: 'FOOD',
    essential: false,
    occurredAt: new Date().toISOString().slice(0, 10),
  });
  const [subForm, setSubForm] = useState({
    name: '',
    amount: '',
    billingCycle: 'MONTHLY',
    nextChargeAt: '',
    essential: false,
    category: 'SUBSCRIPTIONS',
  });

  useEffect(() => {
    setExpenses(initial.recentExpenses);
    setSubscriptions(initial.subscriptions);
    setIncomes(initial.incomes);
  }, [initial]);

  const donut = useMemo(() => {
    let cursor = 0;
    const stops = initial.expensesByCategory.slice(0, 6).map((category, index) => {
      const start = cursor;
      cursor += category.percentage;
      return `${palette[index % palette.length]} ${start}% ${Math.min(100, cursor)}%`;
    });
    if (cursor < 100) stops.push(`rgb(var(--line) / 0.08) ${cursor}% 100%`);
    return `conic-gradient(${stops.join(', ')})`;
  }, [initial.expensesByCategory]);

  const activeSubscriptions = subscriptions.filter((subscription) => subscription.status === 'ACTIVE');
  const unusedAnnual =
    initial.unusedSubscriptionAnnual ||
    activeSubscriptions
      .filter((subscription) => subscription.unused)
      .reduce((sum, subscription) => sum + subscription.monthlyEquivalent * 12, 0);

  const createExpense = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await api.post<FinanceSummary['recentExpenses'][number]>('/finance/expenses', {
        description: expenseForm.description,
        amount: Number(expenseForm.amount),
        category: expenseForm.category,
        essential: expenseForm.essential,
        occurredAt: new Date(`${expenseForm.occurredAt}T12:00:00`).toISOString(),
      });
      setExpenses((current) => [{ ...created, label: categoryLabel(created.category) }, ...current]);
      setExpenseOpen(false);
      setExpenseForm({
        description: '',
        amount: '',
        category: 'FOOD',
        essential: false,
        occurredAt: new Date().toISOString().slice(0, 10),
      });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível registrar o gasto.');
    } finally {
      setSaving(false);
    }
  };

  const createSubscription = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await api.post<FinanceSummary['subscriptions'][number]>(
        '/finance/subscriptions',
        {
          name: subForm.name,
          amount: Number(subForm.amount),
          billingCycle: subForm.billingCycle,
          essential: subForm.essential,
          category: subForm.category,
          ...(subForm.nextChargeAt
            ? { nextChargeAt: new Date(`${subForm.nextChargeAt}T12:00:00`).toISOString() }
            : {}),
        },
      );
      setSubscriptions((current) => [
        {
          ...created,
          monthlyEquivalent:
            created.billingCycle === 'YEARLY'
              ? Number(created.amount) / 12
              : created.billingCycle === 'WEEKLY'
                ? (Number(created.amount) * 52) / 12
                : Number(created.amount),
          unused: false,
        },
        ...current,
      ]);
      setSubscriptionOpen(false);
      setSubForm({
        name: '',
        amount: '',
        billingCycle: 'MONTHLY',
        nextChargeAt: '',
        essential: false,
        category: 'SUBSCRIPTIONS',
      });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível cadastrar a assinatura.');
    } finally {
      setSaving(false);
    }
  };

  const removeExpense = async (id: string) => {
    setPendingId(id);
    try {
      await api.delete(`/finance/expenses/${id}`);
      setExpenses((current) => current.filter((item) => item.id !== id));
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const markUsed = async (id: string) => {
    setPendingId(id);
    try {
      await api.post(`/finance/subscriptions/${id}/used`);
      setSubscriptions((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, lastUsedAt: new Date().toISOString(), unused: false }
            : item,
        ),
      );
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const cancelSubscription = async (id: string) => {
    setPendingId(id);
    try {
      await api.delete(`/finance/subscriptions/${id}`);
      setSubscriptions((current) => current.filter((item) => item.id !== id));
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        {[
          { label: 'Entradas / mês', value: formatCurrency(initial.monthlyIncome), tone: 'text-sage' },
          { label: 'Custo de vida', value: formatCurrency(initial.monthlyBurn), tone: 'text-ink' },
          { label: 'Margem', value: formatCurrency(initial.monthlySavings), tone: initial.monthlySavings >= 0 ? 'text-sage' : 'text-rose' },
          { label: 'Taxa de poupança', value: `${Math.round(initial.savingsRate * 100)}%`, tone: initial.savingsRate >= 0.2 ? 'text-sage' : 'text-gold' },
          { label: 'Reserva', value: `${initial.emergencyMonths.toFixed(1)}m`, tone: initial.emergencyMonths >= 6 ? 'text-sage' : 'text-gold' },
        ].map((stat) => (
          <div key={stat.label} className="surface-subtle px-4 py-3.5">
            <p className="text-[10px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
            <p className={cn('mt-1.5 font-display text-xl leading-none tracking-[-0.01em]', stat.tone)}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Para onde o dinheiro foi</h2>
              <p className="mt-0.5 text-[11px] text-faint">Últimos 30 dias · categorias essenciais primeiro</p>
            </div>
            <Receipt className="h-4 w-4 text-faint" />
          </div>
          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-36 w-36 shrink-0 rounded-full" style={{ background: donut }}>
              <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-surface">
                <span className="text-[9px] uppercase tracking-[0.14em] text-faint">total</span>
                <span className="font-display text-lg leading-tight">
                  {formatCurrency(initial.monthlyBurn, { compact: true })}
                </span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              {initial.expensesByCategory.slice(0, 6).map((category, index) => (
                <div key={category.category} className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: palette[index % palette.length] }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-muted">
                    {category.label ?? categoryLabel(category.category)}
                  </span>
                  <span className="text-[10px] text-faint">{category.percentage}%</span>
                  <span className="w-16 text-right text-[10px] font-semibold text-ink">
                    {formatCurrency(category.amount, { compact: true })}
                  </span>
                </div>
              ))}
              {initial.expensesByCategory.length === 0 && (
                <p className="text-[11px] text-faint">Nenhum gasto registrado nos últimos 30 dias.</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setExpenseOpen(true);
            }}
            className="btn-secondary mt-5 h-9 w-full text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Registrar gasto
          </button>
        </section>

        <section className="surface-card p-5 lg:col-span-4">
          <h2 className="text-sm font-semibold">Fluxo e liberdade</h2>
          <p className="mt-0.5 text-[11px] text-faint">O que sobra, o que falta e o que pode ser redirecionado.</p>
          <div className="mt-4 space-y-3">
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-muted">
                  <ArrowDownLeft className="h-3 w-3 text-sage" /> Entradas
                </span>
                <span className="font-semibold text-sage">{formatCurrency(initial.monthlyIncome)}</span>
              </div>
              <ProgressBar
                value={initial.monthlyBurn > 0 ? (initial.monthlyIncome / Math.max(initial.monthlyBurn, initial.monthlyIncome)) * 100 : 100}
                color="#7FB69B"
                className="mt-1.5"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-muted">
                  <ArrowUpRight className="h-3 w-3 text-rose" /> Custo de vida
                </span>
                <span className="font-semibold text-ink">{formatCurrency(initial.monthlyBurn)}</span>
              </div>
              <ProgressBar
                value={initial.monthlyIncome > 0 ? (initial.monthlyBurn / initial.monthlyIncome) * 100 : 0}
                color="#C98F86"
                className="mt-1.5"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-muted">
                  <Wallet className="h-3 w-3 text-gold" /> Margem
                </span>
                <span className="font-semibold text-gold">{formatCurrency(initial.monthlySavings)}</span>
              </div>
              <ProgressBar
                value={Math.max(0, initial.savingsRate * 100)}
                color="#C6A87C"
                className="mt-1.5"
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line/[0.06] pt-4">
            <div className="rounded-xl bg-elevated/50 p-3">
              <p className="text-[9px] uppercase tracking-wide text-faint">Reserva</p>
              <p className="mt-1 text-sm font-semibold">{formatCurrency(initial.emergencyFund)}</p>
              <p className="text-[9px] text-faint">{initial.emergencyMonths.toFixed(1)} meses cobertos</p>
            </div>
            <div className="rounded-xl bg-elevated/50 p-3">
              <p className="text-[9px] uppercase tracking-wide text-faint">Dívidas</p>
              <p className="mt-1 text-sm font-semibold">{formatCurrency(initial.debtAmount)}</p>
              <p className="text-[9px] text-faint">custo mensal evitável</p>
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-gold/20 bg-gold/[0.06] p-3">
            <div className="flex items-center gap-1.5">
              <TrendingDown className="h-3 w-3 text-gold" />
              <p className="text-[10px] font-semibold text-ink">Vazamento identificado</p>
            </div>
            <p className="mt-1 text-lg font-display leading-none text-gold">
              {formatCurrency(unusedAnnual)}
              <span className="text-[10px] font-sans text-faint"> /ano</span>
            </p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-muted">
              Em assinaturas sem uso relevante. Redirecionar isso muda o prazo de uma meta.
            </p>
          </div>
        </section>

        <section className="surface-card p-5 lg:col-span-3">
          <h2 className="text-sm font-semibold">Próximas cobranças</h2>
          <p className="mt-0.5 text-[11px] text-faint">O que já está comprometido.</p>
          <div className="mt-4 space-y-2.5">
            {initial.upcomingCharges.map((charge) => (
              <div key={charge.id} className="flex items-center gap-2">
                <CreditCard className="h-3.5 w-3.5 text-faint" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">{charge.name}</p>
                  <p className="text-[9.5px] text-faint">
                    {formatDate(charge.nextChargeAt, { day: '2-digit', month: 'short' })}
                  </p>
                </div>
                <span className="text-[11px] font-semibold">{formatCurrency(charge.amount, { compact: true })}</span>
              </div>
            ))}
            {initial.upcomingCharges.length === 0 && (
              <p className="py-4 text-center text-[11px] text-faint">Nada agendado. Bom sinal.</p>
            )}
          </div>
          <div className="mt-4 border-t border-line/[0.06] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-faint">Total mensal em assinaturas</span>
              <span className="text-[11px] font-semibold">{formatCurrency(initial.subscriptionsMonthly)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[10px] text-faint">Financial Health Score</span>
              <span className="text-[11px] font-semibold text-gold">{Math.round(initial.score)}</span>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Movimentações</h2>
              <p className="mt-0.5 text-[11px] text-faint">Tudo que entrou e saiu, sem planilha.</p>
            </div>
            <div className="flex items-center gap-1 rounded-full border border-line/[0.08] bg-elevated/40 p-1">
              {(['expenses', 'incomes'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[10px] font-medium transition-all',
                    tab === key ? 'bg-surface text-ink shadow-sm' : 'text-muted',
                  )}
                >
                  {key === 'expenses' ? 'Gastos' : 'Receitas'}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 max-h-[360px] space-y-0.5 overflow-y-auto pr-1">
            {tab === 'expenses' &&
              expenses.map((expense) => (
                <div key={expense.id} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-elevated/40">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose/[0.08]">
                    <ArrowUpRight className="h-3 w-3 text-rose" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-ink">{expense.description}</p>
                    <p className="text-[9.5px] text-faint">
                      {expense.label ?? categoryLabel(expense.category)} ·{' '}
                      {formatDate(expense.occurredAt)}
                      {expense.essential ? ' · essencial' : ''}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-ink">-{formatCurrency(expense.amount)}</span>
                  <button
                    type="button"
                    onClick={() => removeExpense(expense.id)}
                    disabled={pendingId === expense.id}
                    className="text-faint opacity-0 transition-opacity hover:text-rose group-hover:opacity-100"
                    aria-label="Remover gasto"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            {tab === 'incomes' &&
              incomes.map((income) => (
                <div key={income.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-elevated/40">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sage/[0.08]">
                    <ArrowDownLeft className="h-3 w-3 text-sage" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-ink">{income.description}</p>
                    <p className="text-[9.5px] text-faint">
                      {income.source} · {formatDate(income.receivedAt)}
                      {income.recurring ? ' · recorrente' : ''}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-sage">+{formatCurrency(income.amount)}</span>
                </div>
              ))}
            {(tab === 'expenses' ? expenses.length : incomes.length) === 0 && (
              <EmptyState
                icon={<Receipt className="h-4 w-4" />}
                title={tab === 'expenses' ? 'Nenhum gasto registrado' : 'Nenhuma receita registrada'}
                description="Registre manualmente agora; conexões bancárias automáticas entram na próxima fase."
              />
            )}
          </div>
        </section>

        <section className="surface-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Assinaturas</h2>
              <p className="mt-0.5 text-[11px] text-faint">
                {activeSubscriptions.length} ativas · {formatCurrency(initial.subscriptionsMonthly)}/mês
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setSubscriptionOpen(true);
              }}
              className="icon-button h-8 w-8"
              aria-label="Nova assinatura"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
            {activeSubscriptions.map((subscription) => (
              <div
                key={subscription.id}
                className={cn(
                  'rounded-xl border p-3',
                  subscription.unused
                    ? 'border-gold/20 bg-gold/[0.04]'
                    : 'border-line/[0.06] bg-elevated/30',
                )}
              >
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-semibold text-ink">{subscription.name}</p>
                    <p className="text-[9.5px] text-faint">
                      {formatCurrency(subscription.amount)}
                      {cycleLabel[subscription.billingCycle] ?? ''} ·{' '}
                      {subscription.lastUsedAt
                        ? `usado ${formatDate(subscription.lastUsedAt, { day: '2-digit', month: 'short' })}`
                        : 'nunca usado'}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold">
                    {formatCurrency(subscription.monthlyEquivalent, { compact: true })}
                    <span className="text-[9px] text-faint">/mês</span>
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {subscription.unused && (
                    <span className="rounded-full bg-gold/12 px-1.5 py-0.5 text-[8.5px] font-semibold text-gold">
                      sem uso
                    </span>
                  )}
                  {subscription.essential && (
                    <span className="rounded-full bg-sage/10 px-1.5 py-0.5 text-[8.5px] text-sage">
                      essencial
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => markUsed(subscription.id)}
                    disabled={pendingId === subscription.id}
                    className="btn-ghost ml-auto h-6 px-2 text-[9.5px]"
                  >
                    <Check className="h-2.5 w-2.5" /> Usei hoje
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelSubscription(subscription.id)}
                    disabled={pendingId === subscription.id}
                    className="btn-ghost h-6 px-2 text-[9.5px] hover:text-rose"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ))}
            {activeSubscriptions.length === 0 && (
              <p className="py-6 text-center text-[11px] text-faint">Nenhuma assinatura ativa.</p>
            )}
          </div>
        </section>
      </div>

      {initial.recommendations.length > 0 && (
        <section className="surface-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Plano financeiro do conselho</h2>
              <p className="mt-0.5 text-[11px] text-faint">
                Recomendações ordenadas por impacto — não por culpa.
              </p>
            </div>
            <Link href="/insights" className="btn-ghost h-8 text-[11px]">
              Ver conselho <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {initial.recommendations.slice(0, 3).map((recommendation) => (
              <div key={recommendation.id} className="rounded-2xl border border-line/[0.07] bg-elevated/30 p-4">
                <div className="flex items-center gap-2">
                  <span className="h-1 w-5 rounded-full bg-sage" />
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-faint">
                    {recommendation.agent.replaceAll('_', ' ')}
                  </span>
                  <span className="ml-auto text-[9px] text-faint">
                    {Math.round(recommendation.confidence * 100)}% confiança
                  </span>
                </div>
                <p className="mt-2 text-[11.5px] font-semibold text-ink">{recommendation.title}</p>
                <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-muted">
                  {recommendation.body}
                </p>
                <p className="mt-2 text-[9.5px] font-semibold text-sage">{recommendation.expectedImpact}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <Dialog
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        title="Registrar gasto"
        description="Visibilidade é o primeiro passo. Sem julgamento, com contexto."
      >
        <form onSubmit={createExpense} className="space-y-4">
          <div>
            <label className="label-base">Descrição</label>
            <input
              required
              autoFocus
              maxLength={180}
              value={expenseForm.description}
              onChange={(event) =>
                setExpenseForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Ex.: Mercado da semana"
              className="input-base"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base">Valor (R$)</label>
              <input
                required
                type="number"
                min={0.01}
                step="0.01"
                value={expenseForm.amount}
                onChange={(event) =>
                  setExpenseForm((current) => ({ ...current, amount: event.target.value }))
                }
                placeholder="120,00"
                className="input-base"
              />
            </div>
            <div>
              <label className="label-base">Data</label>
              <input
                type="date"
                value={expenseForm.occurredAt}
                onChange={(event) =>
                  setExpenseForm((current) => ({ ...current, occurredAt: event.target.value }))
                }
                className="input-base"
              />
            </div>
          </div>
          <div>
            <label className="label-base">Categoria</label>
            <select
              value={expenseForm.category}
              onChange={(event) =>
                setExpenseForm((current) => ({ ...current, category: event.target.value }))
              }
              className="input-base"
            >
              {expenseCategories.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line/[0.08] px-3 py-2.5">
            <input
              type="checkbox"
              checked={expenseForm.essential}
              onChange={(event) =>
                setExpenseForm((current) => ({ ...current, essential: event.target.checked }))
              }
              className="h-3.5 w-3.5 accent-gold"
            />
            <span className="text-xs text-muted">É um gasto essencial</span>
          </label>
          {error && <p className="text-xs text-rose">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpenseOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary h-9 px-4 text-xs">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Registrar
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={subscriptionOpen}
        onClose={() => setSubscriptionOpen(false)}
        title="Nova assinatura"
        description="A engine monitora uso e avisa quando o custo deixa de fazer sentido."
      >
        <form onSubmit={createSubscription} className="space-y-4">
          <div>
            <label className="label-base">Nome</label>
            <input
              required
              autoFocus
              maxLength={120}
              value={subForm.name}
              onChange={(event) => setSubForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Ex.: Streaming"
              className="input-base"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base">Valor (R$)</label>
              <input
                required
                type="number"
                min={0.01}
                step="0.01"
                value={subForm.amount}
                onChange={(event) =>
                  setSubForm((current) => ({ ...current, amount: event.target.value }))
                }
                className="input-base"
              />
            </div>
            <div>
              <label className="label-base">Ciclo</label>
              <select
                value={subForm.billingCycle}
                onChange={(event) =>
                  setSubForm((current) => ({ ...current, billingCycle: event.target.value }))
                }
                className="input-base"
              >
                <option value="MONTHLY">Mensal</option>
                <option value="YEARLY">Anual</option>
                <option value="WEEKLY">Semanal</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-base">Próxima cobrança</label>
            <input
              type="date"
              value={subForm.nextChargeAt}
              onChange={(event) =>
                setSubForm((current) => ({ ...current, nextChargeAt: event.target.value }))
              }
              className="input-base"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line/[0.08] px-3 py-2.5">
            <input
              type="checkbox"
              checked={subForm.essential}
              onChange={(event) =>
                setSubForm((current) => ({ ...current, essential: event.target.checked }))
              }
              className="h-3.5 w-3.5 accent-gold"
            />
            <span className="text-xs text-muted">Essencial para sua vida ou trabalho</span>
          </label>
          {error && <p className="text-xs text-rose">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubscriptionOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary h-9 px-4 text-xs">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Cadastrar
            </button>
          </div>
        </form>
      </Dialog>

      <p className="flex items-center justify-center gap-2 text-[10px] text-faint">
        <Sparkles className="h-3 w-3 text-gold" />
        {activeSubscriptions.filter((subscription) => subscription.unused).length}{' '}
        {plural(activeSubscriptions.filter((subscription) => subscription.unused).length, 'assinatura', 'assinaturas')}{' '}
        sem uso relevante nos últimos 45 dias.
      </p>
    </div>
  );
}
