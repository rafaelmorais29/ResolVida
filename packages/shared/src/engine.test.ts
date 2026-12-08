import { describe, expect, it } from 'vitest';
import { LifeIntelligenceEngine } from './engine';
import type { EngineInput } from './types';

const now = new Date('2026-11-09T09:00:00-03:00');

const makeInput = (overrides: Partial<EngineInput> = {}): EngineInput => ({
  now,
  profile: {
    name: 'João Silva',
    currency: 'BRL',
    locale: 'pt-BR',
    monthlyIncome: 12000,
    debtAmount: 18000,
    emergencyFund: 12000,
    hasDebt: true,
    savingsGoal: 30000,
    sleepTarget: '23:00',
    workStart: '09:00',
    workEnd: '18:00',
    biggestConcern: 'Falta de tempo',
    primaryGoal: 'Comprar um apartamento',
    riskTolerance: 'MODERATE',
  },
  tasks: [
    {
      id: 'task-1',
      title: 'Pagar a parcela do carro',
      status: 'TODO',
      priority: 'URGENT',
      impact: 5,
      dueAt: '2026-11-09T18:00:00-03:00',
      category: 'FINANCE',
      createdAt: '2026-11-01T10:00:00-03:00',
    },
    {
      id: 'task-2',
      title: 'Revisar proposta do cliente',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      impact: 4,
      dueAt: '2026-11-10T12:00:00-03:00',
      category: 'WORK',
      createdAt: '2026-11-02T10:00:00-03:00',
    },
    {
      id: 'task-3',
      title: 'Organizar gaveta',
      status: 'TODO',
      priority: 'LOW',
      impact: 1,
      dueAt: '2026-11-20T12:00:00-03:00',
      createdAt: '2026-11-02T10:00:00-03:00',
    },
    {
      id: 'task-4',
      title: 'Enviar relatório',
      status: 'TODO',
      priority: 'HIGH',
      impact: 4,
      dueAt: '2026-11-05T12:00:00-03:00',
      createdAt: '2026-10-28T10:00:00-03:00',
    },
  ],
  goals: [
    {
      id: 'goal-1',
      title: 'Entrada do apartamento',
      status: 'ACTIVE',
      targetAmount: 100000,
      currentAmount: 25000,
      targetDate: '2027-11-09T00:00:00-03:00',
      createdAt: '2026-11-09T00:00:00-03:00',
      category: 'HOUSING',
    },
  ],
  events: [
    {
      id: 'event-1',
      title: 'Reunião de planejamento',
      startsAt: '2026-11-10T10:00:00-03:00',
      endsAt: '2026-11-10T11:30:00-03:00',
      kind: 'MEETING',
      prepNeeded: true,
    },
  ],
  habits: [
    {
      id: 'habit-1',
      title: 'Dormir antes das 23h',
      frequency: 'DAILY',
      targetPerWeek: 7,
      active: true,
      logs: [{ date: '2026-11-08T00:00:00-03:00', completed: false }],
    },
    {
      id: 'habit-2',
      title: 'Treinar',
      frequency: 'WEEKLY',
      targetPerWeek: 3,
      active: true,
      logs: [
        { date: '2026-11-07T00:00:00-03:00', completed: true },
        { date: '2026-11-06T00:00:00-03:00', completed: true },
      ],
    },
  ],
  expenses: [
    {
      id: 'expense-1',
      description: 'Mercado',
      amount: 2200,
      category: 'FOOD',
      essential: true,
      occurredAt: '2026-11-03T00:00:00-03:00',
    },
    {
      id: 'expense-2',
      description: 'Restaurantes',
      amount: 1400,
      category: 'LEISURE',
      essential: false,
      occurredAt: '2026-11-04T00:00:00-03:00',
    },
    {
      id: 'expense-3',
      description: 'Aluguel',
      amount: 3200,
      category: 'HOUSING',
      essential: true,
      occurredAt: '2026-11-01T00:00:00-03:00',
    },
  ],
  incomes: [
    {
      id: 'income-1',
      description: 'Salário',
      amount: 12000,
      recurring: true,
      receivedAt: '2026-11-05T00:00:00-03:00',
    },
  ],
  subscriptions: [
    {
      id: 'sub-1',
      name: 'Streaming que não uso',
      amount: 60,
      billingCycle: 'MONTHLY',
      essential: false,
      lastUsedAt: '2026-08-01T00:00:00-03:00',
      status: 'ACTIVE',
    },
    {
      id: 'sub-2',
      name: 'Armazenamento',
      amount: 20,
      billingCycle: 'MONTHLY',
      essential: true,
      lastUsedAt: '2026-11-08T00:00:00-03:00',
      status: 'ACTIVE',
    },
  ],
  ...overrides,
});

describe('LifeIntelligenceEngine', () => {
  const engine = new LifeIntelligenceEngine();

  it('produces bounded scores and a coherent life score', () => {
    const result = engine.analyze(makeInput());
    for (const value of Object.values(result.scores)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
    expect(result.scores.life).toBeGreaterThan(0);
    expect(result.scores.financial).toBeLessThan(100);
  });

  it('prioritizes the urgent financial commitment first', () => {
    const result = engine.analyze(makeInput());
    expect(result.priorities[0]?.title).toBe('Pagar a parcela do carro');
    expect(result.briefing.attention).toHaveLength(3);
    expect(result.briefing.highestRoiAction.title).toBe('Pagar a parcela do carro');
  });

  it('detects unused subscription and quantifies annual savings', () => {
    const result = engine.analyze(makeInput());
    expect(result.metrics.unusedSubscriptionAnnual).toBe(720);
    expect(result.briefing.opportunities.some((item) => item.id === 'opp:subscriptions')).toBe(true);
    expect(
      result.recommendations.some((item) => item.id === 'rec:subscriptions'),
    ).toBe(true);
  });

  it('calculates monthly savings and emergency coverage', () => {
    const result = engine.analyze(makeInput());
    expect(result.metrics.monthlyBurn).toBe(6880);
    expect(result.metrics.monthlySavings).toBe(5120);
    expect(result.metrics.emergencyMonths).toBeCloseTo(1.74, 1);
  });

  it('flags overdue work and low reserve as risks', () => {
    const result = engine.analyze(makeInput());
    expect(result.metrics.overdueTasks).toBe(1);
    expect(result.briefing.risks.some((risk) => risk.id === 'risk:overdue')).toBe(true);
    expect(result.briefing.risks.some((risk) => risk.id === 'risk:reserve')).toBe(true);
  });

  it('builds a connected life graph from personal entities', () => {
    const result = engine.analyze(makeInput());
    expect(result.lifeGraph.nodes.length).toBeGreaterThan(5);
    expect(result.lifeGraph.edges.length).toBeGreaterThan(5);
    expect(result.lifeGraph.nodes.find((node) => node.id === 'self')?.label).toBe('João');
  });

  it('stays calm and useful when there is little data', () => {
    const result = engine.analyze(
      makeInput({
        tasks: [],
        goals: [],
        events: [],
        habits: [],
        expenses: [],
        incomes: [],
        subscriptions: [],
        profile: {
          ...makeInput().profile,
          monthlyIncome: 0,
          debtAmount: 0,
          hasDebt: false,
          emergencyFund: 0,
        },
      }),
    );
    expect(result.briefing.attention).toHaveLength(0);
    expect(result.briefing.highestRoiAction.title).toContain('bloco de foco');
    expect(result.scores.life).toBeGreaterThanOrEqual(0);
  });

  it('is deterministic for the same input', () => {
    const a = engine.analyze(makeInput());
    const b = engine.analyze(makeInput());
    expect(a.scores).toEqual(b.scores);
    expect(a.briefing.attention.map((item) => item.id)).toEqual(
      b.briefing.attention.map((item) => item.id),
    );
  });
});
