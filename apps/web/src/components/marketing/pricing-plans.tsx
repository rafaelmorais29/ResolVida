import { ArrowRight, Check, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { plans } from '@/components/marketing/plans';
import { cn } from '@/lib/utils';

export function PricingPlans({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn('grid gap-4', compact ? 'lg:grid-cols-3' : 'lg:grid-cols-3 lg:gap-5')}>
      {plans.map((plan) => (
        <div
          key={plan.id}
          className={cn(
            'relative flex flex-col overflow-hidden rounded-3xl border p-6 transition-all duration-300',
            plan.highlight
              ? 'border-gold/35 bg-gradient-to-b from-gold/[0.13] via-gold/[0.04] to-transparent shadow-glow'
              : 'border-line/[0.09] bg-surface/60 hover:border-line/[0.16]',
          )}
        >
          {plan.highlight && (
            <div className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-gold">
              <Sparkles className="h-2.5 w-2.5" /> Mais escolhido
            </div>
          )}
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
            {plan.name}
          </p>
          <p className="mt-2 max-w-[220px] text-[13px] leading-relaxed text-muted">{plan.tagline}</p>
          <div className="mt-5 flex items-end gap-1.5">
            <span className="font-display text-[42px] leading-none tracking-[-0.03em]">
              {plan.monthly === 0 ? 'R$ 0' : `R$ ${plan.monthly}`}
            </span>
            <span className="pb-1 text-[11px] text-faint">
              {plan.monthly === 0 ? 'para sempre' : '/mês'}
            </span>
          </div>
          <p className="mt-1 text-[10px] text-faint">
            {plan.monthly === 0
              ? 'Sem cartão de crédito.'
              : `ou R$ ${plan.annual}/mês no plano anual`}
          </p>

          <Link
            href={
              plan.id === 'free'
                ? '/cadastro'
                : plan.id === 'pro'
                  ? '/assinar/pro'
                  : '/assinar/elite'
            }
            className={cn(
              'mt-5 w-full',
              plan.highlight ? 'btn-primary' : 'btn-secondary',
            )}
          >
            {plan.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <div className="mt-5 border-t border-line/[0.07] pt-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
              {plan.limits}
            </p>
            <ul className="mt-3 space-y-2">
              {plan.features.slice(0, compact ? 5 : plan.features.length).map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                  <Check
                    className={cn(
                      'mt-0.5 h-3.5 w-3.5 shrink-0',
                      plan.highlight ? 'text-gold' : 'text-sage',
                    )}
                  />
                  {feature}
                </li>
              ))}
            </ul>
            {compact && plan.features.length > 5 && (
              <Link href="/planos" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-gold">
                Ver tudo no {plan.name} <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
