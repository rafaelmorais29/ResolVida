import { describe, expect, it } from 'vitest';
import {
  PLAN_PRICING,
  addDays,
  addMonths,
  isPaidPlan,
  isPlanAtLeast,
  monthlyEquivalent,
  normalizePlan,
  priceFor,
  resolveRenewal,
} from './billing';

describe('catálogo comercial', () => {
  it('mantém Free, Pro e Elite com preços coerentes', () => {
    expect(PLAN_PRICING.FREE.monthly).toBe(0);
    expect(PLAN_PRICING.PRO.monthly).toBeGreaterThan(PLAN_PRICING.FREE.monthly);
    expect(PLAN_PRICING.ELITE.monthly).toBeGreaterThan(PLAN_PRICING.PRO.monthly);
    expect(PLAN_PRICING.PRO.yearlyTotal).toBe(PLAN_PRICING.PRO.yearlyMonthly * 12);
    expect(PLAN_PRICING.ELITE.yearlyTotal).toBe(PLAN_PRICING.ELITE.yearlyMonthly * 12);
  });

  it('reconhece apenas Pro e Elite como planos pagos', () => {
    expect(isPaidPlan('PRO')).toBe(true);
    expect(isPaidPlan('ELITE')).toBe(true);
    expect(isPaidPlan('FREE')).toBe(false);
    expect(isPaidPlan('qualquer')).toBe(false);
  });

  it('compara planos pela hierarquia Free < Pro < Elite', () => {
    expect(isPlanAtLeast('ELITE', 'PRO')).toBe(true);
    expect(isPlanAtLeast('PRO', 'PRO')).toBe(true);
    expect(isPlanAtLeast('FREE', 'PRO')).toBe(false);
  });

  it('normaliza planos desconhecidos para Free', () => {
    expect(normalizePlan('pro')).toBe('PRO');
    expect(normalizePlan(' Elite ')).toBe('ELITE');
    expect(normalizePlan(null)).toBe('FREE');
    expect(normalizePlan('enterprise')).toBe('FREE');
  });

  it('escolhe o preço pelo ciclo', () => {
    expect(priceFor('PRO', 'MONTHLY')).toBe(PLAN_PRICING.PRO.monthly);
    expect(priceFor('PRO', 'YEARLY')).toBe(PLAN_PRICING.PRO.yearlyTotal);
    expect(monthlyEquivalent('PRO', 'YEARLY')).toBe(PLAN_PRICING.PRO.yearlyMonthly);
    expect(monthlyEquivalent('ELITE', 'MONTHLY')).toBe(PLAN_PRICING.ELITE.monthly);
  });
});

describe('datas de cobrança', () => {
  it('avança meses sem estourar o fim do mês', () => {
    expect(addMonths(new Date('2026-01-31T12:00:00Z'), 1).toISOString()).toBe(
      '2026-02-28T12:00:00.000Z',
    );
    expect(addMonths(new Date('2024-01-31T12:00:00Z'), 1).toISOString()).toBe(
      '2024-02-29T12:00:00.000Z',
    );
    expect(addMonths(new Date('2026-11-12T12:00:00Z'), 12).toISOString()).toBe(
      '2027-11-12T12:00:00.000Z',
    );
  });

  it('calcula a renovação conforme o ciclo', () => {
    const start = new Date('2026-11-12T12:00:00Z');
    expect(resolveRenewal(start, 'MONTHLY').toISOString()).toBe('2026-12-12T12:00:00.000Z');
    expect(resolveRenewal(start, 'YEARLY').toISOString()).toBe('2027-11-12T12:00:00.000Z');
  });

  it('soma dias preservando o horário', () => {
    expect(addDays(new Date('2026-11-12T12:00:00Z'), 14).toISOString()).toBe(
      '2026-11-26T12:00:00.000Z',
    );
  });
});
