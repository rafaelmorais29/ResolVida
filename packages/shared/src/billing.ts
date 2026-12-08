import type { Plan } from './constants';

/**
 * Catálogo comercial do ResolVida.
 *
 * A fonte de verdade dos preços fica no shared para que web, API e e-mails de
 * cobrança falem exatamente o mesmo idioma. Os IDs de preço do Stripe são
 * configurados por ambiente (STRIPE_PRICE_*), nunca hardcoded.
 */
export const BILLING_CYCLES = ['MONTHLY', 'YEARLY'] as const;
export type BillingCycleId = (typeof BILLING_CYCLES)[number];

export interface PlanPricing {
  id: Plan;
  name: string;
  currency: 'BRL';
  /** Preço cheio por mês, em reais. */
  monthly: number;
  /** Equivalente mensal quando o plano anual é dividido em 12x. */
  yearlyMonthly: number;
  /** Total cobrado uma vez por ano. */
  yearlyTotal: number;
  /** Dias de teste gratuito oferecidos ao iniciar o plano. */
  trialDays: number;
  highlight?: boolean;
}

export const PLAN_PRICING: Record<Plan, PlanPricing> = {
  FREE: {
    id: 'FREE',
    name: 'Free',
    currency: 'BRL',
    monthly: 0,
    yearlyMonthly: 0,
    yearlyTotal: 0,
    trialDays: 0,
  },
  PRO: {
    id: 'PRO',
    name: 'Pro',
    currency: 'BRL',
    monthly: 39,
    yearlyMonthly: 31,
    yearlyTotal: 372,
    trialDays: 14,
    highlight: true,
  },
  ELITE: {
    id: 'ELITE',
    name: 'Elite',
    currency: 'BRL',
    monthly: 99,
    yearlyMonthly: 79,
    yearlyTotal: 948,
    trialDays: 0,
  },
};

export const PAID_PLANS = ['PRO', 'ELITE'] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export const PLAN_ORDER: Plan[] = ['FREE', 'PRO', 'ELITE'];

export function isPaidPlan(plan: Plan | string): plan is PaidPlan {
  return plan === 'PRO' || plan === 'ELITE';
}

export function planRank(plan: Plan | string): number {
  return PLAN_ORDER.indexOf(plan as Plan);
}

export function isPlanAtLeast(plan: Plan | string, minimum: Plan): boolean {
  return planRank(plan) >= planRank(minimum);
}

export function normalizePlan(value: string | null | undefined): Plan {
  const normalized = String(value ?? '').trim().toUpperCase();
  return (PLAN_ORDER as string[]).includes(normalized) ? (normalized as Plan) : 'FREE';
}

export function priceFor(plan: Plan, cycle: BillingCycleId): number {
  if (cycle === 'YEARLY') return PLAN_PRICING[plan].yearlyTotal;
  return PLAN_PRICING[plan].monthly;
}

export function monthlyEquivalent(plan: Plan, cycle: BillingCycleId): number {
  return cycle === 'YEARLY' ? PLAN_PRICING[plan].yearlyMonthly : PLAN_PRICING[plan].monthly;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function addMonths(from: Date, months: number): Date {
  const next = new Date(from.getTime());
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return next;
}

export function addDays(from: Date, days: number): Date {
  const next = new Date(from.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function resolveRenewal(from: Date, cycle: BillingCycleId): Date {
  return cycle === 'YEARLY' ? addMonths(from, 12) : addMonths(from, 1);
}
