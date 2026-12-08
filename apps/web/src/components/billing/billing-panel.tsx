'use client';

import type { BillingCycleId, PaidPlan } from '@resolvida/shared';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  CreditCard,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import type { BillingState } from './types';

const statusLabel: Record<BillingState['status'], string> = {
  free: 'Free',
  active: 'Ativo',
  trialing: 'Em teste',
  canceling: 'Cancelando',
};

const paidPlans: PaidPlan[] = ['PRO', 'ELITE'];

export function BillingPanel({ initial }: { initial: BillingState }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [cycle, setCycle] = useState<BillingCycleId>(
    initial.cycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY',
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const fail = (cause: unknown) => {
    setError(
      cause instanceof ApiError
        ? cause.message
        : 'Não foi possível concluir a operação agora. Tente novamente.',
    );
  };

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(null);
    }
  };

  const checkout = (plan: PaidPlan) =>
    run(`checkout-${plan}`, async () => {
      const result = await api.post<{ url: string; mode: 'stripe' | 'mock' }>(
        '/billing/checkout',
        { plan, cycle },
      );
      if (result.url.startsWith('http')) {
        window.location.href = result.url;
        return;
      }
      router.push(result.url);
      router.refresh();
    });

  const startTrial = () =>
    run('trial', async () => {
      const next = await api.post<BillingState>('/billing/trial', {});
      setState(next);
      setNotice(
        next.trialEndsAt
          ? `Teste Pro ativo até ${formatDate(next.trialEndsAt, {
              day: '2-digit',
              month: 'long',
            })}. Cancele quando quiser, sem cobrança.`
          : 'Teste Pro iniciado.',
      );
      router.refresh();
    });

  const cancel = () =>
    run('cancel', async () => {
      const next = await api.post<BillingState>('/billing/cancel', {});
      setState(next);
      setConfirmCancel(false);
      setNotice(
        next.plan === 'FREE'
          ? 'Assinatura encerrada. Sua conta voltou para o plano Free e seus dados continuam intactos.'
          : next.renewsAt
            ? `Cancelamento agendado. Você mantém o acesso até ${formatDate(next.renewsAt, {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}.`
            : 'Cancelamento agendado para o fim do período.',
      );
      router.refresh();
    });

  const resume = () =>
    run('resume', async () => {
      const next = await api.post<BillingState>('/billing/resume', {});
      setState(next);
      setNotice('Cancelamento revertido. Sua assinatura continua ativa.');
      router.refresh();
    });

  const openPortal = () =>
    run('portal', async () => {
      const result = await api.post<{ url: string; mode: 'stripe' | 'mock' }>(
        '/billing/portal',
        {},
      );
      if (result.url.startsWith('http')) {
        window.location.href = result.url;
        return;
      }
      router.push('/perfil');
    });

  const isFree = state.plan === 'FREE';
  const isElite = state.plan === 'ELITE';
  const canManage = state.canManage;

  return (
    <section className="surface-card relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-gold/[0.09] blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
              Assinatura
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <p className="font-display text-2xl leading-none tracking-[-0.02em]">
                {state.planName}
              </p>
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em]',
                  state.status === 'active' || state.status === 'trialing'
                    ? 'border-sage/30 bg-sage/10 text-sage'
                    : state.status === 'canceling'
                      ? 'border-gold/30 bg-gold/10 text-gold'
                      : 'border-line/[0.12] bg-elevated text-faint',
                )}
              >
                {statusLabel[state.status]}
              </span>
            </div>
          </div>
          <CreditCard className="h-5 w-5 text-gold" />
        </div>

        <div className="mt-4 space-y-2 border-t border-line/[0.06] pt-3.5 text-[11px]">
          {state.renewsAt && (
            <div className="flex items-center gap-2 text-muted">
              <CalendarClock className="h-3.5 w-3.5 text-faint" />
              <span>
                {state.cancelAtPeriodEnd ? (isFree ? 'Acesso até' : 'Acesso até') : 'Próxima renovação'}
              </span>
              <span className="ml-auto font-semibold text-ink">
                {formatDate(state.renewsAt, { day: '2-digit', month: 'long', year: 'numeric' })}
              </span>
            </div>
          )}
          {!state.renewsAt && isFree && (
            <p className="text-[11px] leading-relaxed text-muted">
              1 meta ativa, 10 tarefas, 5 hábitos e o briefing diário essencial. Sem cartão de crédito.
            </p>
          )}
        </div>

        {state.mode === 'mock' && (
          <div className="mt-4 rounded-xl border border-gold/20 bg-gold/[0.06] px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-gold">
              Ambiente de demonstração
            </p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
              Upgrades são aplicados na hora, sem cobrança. Configure STRIPE_SECRET_KEY e os preços
              para ativar o checkout real.
            </p>
          </div>
        )}

        {notice && (
          <div className="mt-3 rounded-xl border border-sage/25 bg-sage/[0.07] px-3 py-2.5 text-[10.5px] leading-relaxed text-sage">
            {notice}
          </div>
        )}
        {state.mode === 'unavailable' && <p className="mt-4 text-sm text-muted">Novas assinaturas estão temporariamente indisponíveis.</p>}
        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose/25 bg-rose/[0.07] px-3 py-2.5 text-[10.5px] leading-relaxed text-rose"
          >
            {error}
          </div>
        )}

        {!canManage && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-line/[0.07] bg-elevated/40 px-3 py-2.5 text-[10.5px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
            Apenas o proprietário ou administradores do workspace podem alterar o plano.
          </div>
        )}

        {!isElite && canManage && (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                {isFree ? 'Escolha sua profundidade' : 'Subir para Elite'}
              </p>
              <div className="inline-flex rounded-full border border-line/[0.1] bg-elevated/50 p-0.5">
                {(['MONTHLY', 'YEARLY'] as BillingCycleId[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCycle(option)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[9.5px] font-semibold transition-all',
                      cycle === option ? 'bg-ink text-bg' : 'text-muted hover:text-ink',
                    )}
                  >
                    {option === 'MONTHLY' ? 'Mensal' : 'Anual −20%'}
                  </button>
                ))}
              </div>
            </div>

            <div className={cn('mt-2.5 grid gap-2', isFree ? 'sm:grid-cols-2' : '')}>
              {paidPlans
                .filter((plan) => (isFree ? true : plan === 'ELITE'))
                .map((plan) => {
                  const price = state.pricing[plan];
                  const current = state.plan === plan;
                  return (
                    <div
                      key={plan}
                      className={cn(
                        'rounded-2xl border p-3.5',
                        plan === 'ELITE'
                          ? 'border-gold/30 bg-gold/[0.05]'
                          : 'border-line/[0.09] bg-elevated/40',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-[12px] font-semibold">{price.name}</p>
                        {plan === 'ELITE' && <Sparkles className="h-3.5 w-3.5 text-gold" />}
                      </div>
                      <div className="mt-1.5 flex items-end gap-1">
                        <span className="font-display text-[26px] leading-none">
                          R$ {cycle === 'YEARLY' ? price.yearlyMonthly : price.monthly}
                        </span>
                        <span className="pb-0.5 text-[9.5px] text-faint">/mês</span>
                      </div>
                      <p className="mt-1 text-[9.5px] leading-relaxed text-faint">
                        {cycle === 'YEARLY'
                          ? `R$ ${price.yearlyTotal} cobrados uma vez por ano`
                          : 'Cancele quando quiser, sem fidelidade'}
                      </p>
                      <button
                        type="button"
                        disabled={Boolean(busy) || current || state.mode === 'unavailable'}
                        onClick={() => checkout(plan)}
                        className={cn(
                          'mt-3 h-9 w-full text-[11px]',
                          plan === 'ELITE' ? 'btn-primary' : 'btn-secondary',
                        )}
                      >
                        {busy === `checkout-${plan}` ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Abrindo
                          </>
                        ) : current ? (
                          'Plano atual'
                        ) : (
                          <>
                            {plan === 'ELITE' ? 'Entrar no Elite' : 'Assinar Pro'}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>

            {isFree && !state.trialUsed && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={startTrial}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line/[0.1] bg-transparent px-3 py-2 text-[10.5px] font-semibold text-muted transition-colors hover:border-line/20 hover:text-ink disabled:opacity-50"
              >
                {busy === 'trial' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BadgeCheck className="h-3.5 w-3.5 text-sage" />
                )}
                Testar o Pro por {state.trialDays} dias, sem cartão
              </button>
            )}
          </div>
        )}

        {!isFree && canManage && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line/[0.06] pt-3.5">
            {state.cancelAtPeriodEnd ? (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={resume}
                className="inline-flex items-center gap-1.5 rounded-full border border-sage/25 bg-sage/[0.07] px-3 py-1.5 text-[10px] font-semibold text-sage disabled:opacity-50"
              >
                {busy === 'resume' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3" />
                )}
                Reativar assinatura
              </button>
            ) : confirmCancel ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] text-muted">Confirmar cancelamento?</span>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={cancel}
                  className="inline-flex items-center gap-1 rounded-full border border-rose/30 bg-rose/10 px-3 py-1.5 text-[10px] font-semibold text-rose disabled:opacity-50"
                >
                  {busy === 'cancel' ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                  Sim, cancelar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="rounded-full px-2 py-1.5 text-[10px] text-muted hover:text-ink"
                >
                  Manter plano
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line/[0.1] px-3 py-1.5 text-[10px] font-semibold text-muted transition-colors hover:border-rose/30 hover:text-rose"
              >
                <XCircle className="h-3 w-3" /> Cancelar assinatura
              </button>
            )}

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={openPortal}
              className="inline-flex items-center gap-1.5 rounded-full border border-line/[0.1] px-3 py-1.5 text-[10px] font-semibold text-muted transition-colors hover:border-line/20 hover:text-ink disabled:opacity-50"
            >
              {busy === 'portal' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <CreditCard className="h-3 w-3" />
              )}
              Gerenciar pagamento
            </button>
          </div>
        )}

        <p className="mt-3 text-[9.5px] leading-relaxed text-faint">
          {state.cancelAtPeriodEnd
            ? 'O cancelamento não apaga seus dados. Você volta ao Free no fim do período.'
            : 'Pagamento seguro. Seus dados continuam seus — exporte ou exclua quando quiser.'}
        </p>
      </div>
    </section>
  );
}
