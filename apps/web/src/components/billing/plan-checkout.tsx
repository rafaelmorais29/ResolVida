'use client';

import type { BillingCycleId, PaidPlan } from '@resolvida/shared';
import { ArrowRight, Check, Loader2, LockKeyhole, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { BillingState } from './types';

const copy: Record<PaidPlan, { tagline: string; benefits: string[] }> = {
  PRO: {
    tagline: 'Direção completa, sem os limites de execução do Free.',
    benefits: [
      'Briefing ilimitado com IA contextual',
      'Metas, hábitos e finanças sem limite',
      'Os 5 agentes do Life Intelligence Engine',
      'Detecção diária de oportunidades e riscos',
      'Life Graph completo e snapshots',
    ],
  },
  ELITE: {
    tagline: 'Profundidade executiva para tratar a própria vida como um ativo.',
    benefits: [
      'Tudo do Pro',
      'Simulações financeiras e cenários de vida',
      'Diagnóstico trimestral aprofundado',
      'Agentes com memória de longo prazo',
      'Suporte prioritário e onboarding guiado',
    ],
  },
};

export function PlanCheckout({ initial, plan }: { initial: BillingState; plan: PaidPlan }) {
  const router = useRouter();
  const [cycle, setCycle] = useState<BillingCycleId>('MONTHLY');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const price = initial.pricing[plan];
  const content = copy[plan];
  const isCurrent = initial.plan === plan && initial.status !== 'canceling';
  const isLower = initial.plan === 'ELITE' && plan === 'PRO';

  const checkout = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await api.post<{ url: string }>('/billing/checkout', { plan, cycle });
      if (result.url.startsWith('http')) {
        window.location.href = result.url;
        return;
      }
      router.push(result.url);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível abrir o checkout agora. Tente novamente.',
      );
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="surface-card p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{initial.mode === 'mock' ? 'Upgrade local' : 'Checkout seguro'}</p>
            <h1 className="mt-2 font-display text-[40px] leading-[1.02] tracking-[-0.03em]">
              ResolVida <span className="italic text-gold">{plan === 'PRO' ? 'Pro' : 'Elite'}</span>
            </h1>
            <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">{content.tagline}</p>
          </div>
          <Sparkles className="h-6 w-6 shrink-0 text-gold" />
        </div>

        {initial.mode === 'mock' && (
          <div className="mt-5 rounded-2xl border border-gold/25 bg-gold/[0.07] px-4 py-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-gold">
              Modo de demonstração
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Este ambiente não tem cobrança configurada. O upgrade é aplicado imediatamente e você
              pode cancelar depois em Perfil → Assinatura. Nenhum cartão é solicitado.
            </p>
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-line/[0.08] bg-elevated/40 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
            Ciclo de cobrança
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {(
              [
                { id: 'MONTHLY' as const, title: 'Mensal', note: 'Sem fidelidade' },
                { id: 'YEARLY' as const, title: 'Anual', note: 'Economize 20%' },
              ]
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setCycle(option.id)}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all',
                  cycle === option.id
                    ? 'border-gold/40 bg-gold/[0.08]'
                    : 'border-line/[0.09] hover:border-line/20',
                )}
              >
                <span>
                  <span className="block text-[12px] font-semibold">{option.title}</span>
                  <span className="block text-[9.5px] text-faint">{option.note}</span>
                </span>
                <span className="text-[13px] font-semibold">
                  R$ {option.id === 'YEARLY' ? price.yearlyMonthly : price.monthly}
                  <span className="text-[9px] font-normal text-faint">/mês</span>
                </span>
              </button>
            ))}
          </div>
          {cycle === 'YEARLY' && (
            <p className="mt-2 text-[10px] text-faint">
              Total de R$ {price.yearlyTotal} cobrado uma vez por ano. Equivale a R${' '}
              {price.yearlyMonthly}/mês.
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={busy || isCurrent || isLower || initial.mode === 'unavailable'}
          onClick={checkout}
          className="btn-primary mt-5 h-12 w-full text-[13px]"
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Abrindo checkout
            </>
          ) : isCurrent ? (
            'Este já é o seu plano'
          ) : isLower ? (
            'Incluído no seu Elite'
          ) : (
            <>
              {initial.mode === 'mock' ? 'Ativar' : 'Assinar'} {price.name} por R${' '}
              {cycle === 'YEARLY' ? price.yearlyTotal : price.monthly}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-faint">
          <LockKeyhole className="h-3 w-3" />
          {initial.mode === 'unavailable' ? 'Contratação temporariamente indisponível.'
            : initial.mode === 'mock' ? 'Ambiente local: sem cobrança real.'
            : 'Pagamento processado pelo Stripe. Cancele quando quiser.'}
        </p>
      </section>

      <aside className="space-y-4">
        <section className="surface-card p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
            O que entra no {price.name}
          </p>
          <ul className="mt-3 space-y-2.5">
            {content.benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                {benefit}
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-card p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
            Seu plano hoje
          </p>
          <p className="mt-2 font-display text-2xl leading-none">{initial.planName}</p>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
            {initial.limits.activeGoals >= 999
              ? 'Metas, tarefas e hábitos sem limite.'
              : `${initial.limits.activeGoals} meta ativa, ${initial.limits.activeTasks} tarefas, ${initial.limits.activeHabits} hábitos.`}
          </p>
          <div className="mt-3 border-t border-line/[0.06] pt-3 text-[10px] leading-relaxed text-faint">
            O upgrade vale na hora. O downgrade mantém seus dados e nunca apaga seu histórico.
          </div>
        </section>
      </aside>
    </div>
  );
}
