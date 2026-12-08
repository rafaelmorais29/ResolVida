import type { BillingCycleId, PaidPlan } from '@resolvida/shared';

export interface PriceEntry {
  plan: PaidPlan;
  cycle: BillingCycleId;
}

export const STRIPE_PRICE_ENV: Record<string, PriceEntry> = {
  STRIPE_PRICE_PRO_MONTHLY: { plan: 'PRO', cycle: 'MONTHLY' },
  STRIPE_PRICE_PRO_YEARLY: { plan: 'PRO', cycle: 'YEARLY' },
  STRIPE_PRICE_ELITE_MONTHLY: { plan: 'ELITE', cycle: 'MONTHLY' },
  STRIPE_PRICE_ELITE_YEARLY: { plan: 'ELITE', cycle: 'YEARLY' },
};

export type EnvReader = (key: string) => string | undefined;

/** Monta o mapa price_id -> plano/ciclo a partir das variáveis de ambiente. */
export function buildPriceCatalog(read: EnvReader): Record<string, PriceEntry> {
  const catalog: Record<string, PriceEntry> = {};
  for (const [envKey, entry] of Object.entries(STRIPE_PRICE_ENV)) {
    const priceId = read(envKey)?.trim();
    if (priceId) catalog[priceId] = entry;
  }
  return catalog;
}

export function lookupPrice(
  catalog: Record<string, PriceEntry>,
  priceId: string | null | undefined,
): PriceEntry | undefined {
  if (!priceId) return undefined;
  return catalog[priceId];
}

/** O Stripe só está pronto quando há chave secreta e ao menos um preço. */
export function isStripeReady(secretKey: string | undefined, catalog: Record<string, PriceEntry>): boolean {
  return Boolean(secretKey?.trim()) && Object.keys(catalog).length > 0;
}
