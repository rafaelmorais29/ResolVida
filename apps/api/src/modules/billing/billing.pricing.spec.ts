import { buildPriceCatalog, isStripeReady, lookupPrice, STRIPE_PRICE_ENV } from './billing.pricing';

const env = (values: Record<string, string>) => (key: string) => values[key];

describe('billing pricing catalog', () => {
  it('mapeia todos os price IDs configurados para plano e ciclo', () => {
    const catalog = buildPriceCatalog(
      env({
        STRIPE_PRICE_PRO_MONTHLY: 'price_pro_month',
        STRIPE_PRICE_PRO_YEARLY: 'price_pro_year',
        STRIPE_PRICE_ELITE_MONTHLY: 'price_elite_month',
        STRIPE_PRICE_ELITE_YEARLY: 'price_elite_year',
      }),
    );

    expect(catalog).toEqual({
      price_pro_month: { plan: 'PRO', cycle: 'MONTHLY' },
      price_pro_year: { plan: 'PRO', cycle: 'YEARLY' },
      price_elite_month: { plan: 'ELITE', cycle: 'MONTHLY' },
      price_elite_year: { plan: 'ELITE', cycle: 'YEARLY' },
    });
  });

  it('ignora valores vazios e espaços em branco', () => {
    const catalog = buildPriceCatalog(
      env({
        STRIPE_PRICE_PRO_MONTHLY: '   ',
        STRIPE_PRICE_PRO_YEARLY: '',
        STRIPE_PRICE_ELITE_MONTHLY: ' price_elite_month ',
      }),
    );

    expect(catalog).toEqual({
      price_elite_month: { plan: 'ELITE', cycle: 'MONTHLY' },
    });
  });

  it('resolve o preço pelo id e devolve undefined quando desconhecido', () => {
    const catalog = buildPriceCatalog(
      env({ STRIPE_PRICE_PRO_MONTHLY: 'price_pro_month' }),
    );

    expect(lookupPrice(catalog, 'price_pro_month')).toEqual({
      plan: 'PRO',
      cycle: 'MONTHLY',
    });
    expect(lookupPrice(catalog, 'price_desconhecido')).toBeUndefined();
    expect(lookupPrice(catalog, null)).toBeUndefined();
    expect(lookupPrice(catalog, undefined)).toBeUndefined();
  });

  it('só considera o Stripe pronto com chave secreta e ao menos um preço', () => {
    const catalog = buildPriceCatalog(
      env({ STRIPE_PRICE_PRO_MONTHLY: 'price_pro_month' }),
    );

    expect(isStripeReady('sk_test_123', catalog)).toBe(true);
    expect(isStripeReady('   ', catalog)).toBe(false);
    expect(isStripeReady(undefined, catalog)).toBe(false);
    expect(isStripeReady('sk_test_123', {})).toBe(false);
  });

  it('mantém a lista de variáveis suportadas estável', () => {
    expect(Object.keys(STRIPE_PRICE_ENV).sort()).toEqual([
      'STRIPE_PRICE_ELITE_MONTHLY',
      'STRIPE_PRICE_ELITE_YEARLY',
      'STRIPE_PRICE_PRO_MONTHLY',
      'STRIPE_PRICE_PRO_YEARLY',
    ]);
  });
});
