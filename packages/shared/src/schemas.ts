import { z } from 'zod';

export const onboardingSchema = z.object({
  name: z.string().min(2, 'Conte seu nome').max(80),
  biggestConcern: z.string().min(2).max(500),
  primaryGoal: z.string().min(2).max(500),
  goalHorizon: z.enum(['6m', '1y', '3y', '5y', '10y']).default('1y'),
  monthlyIncome: z.coerce.number().min(0).max(100_000_000),
  hasDebt: z.boolean(),
  debtAmount: z.coerce.number().min(0).max(100_000_000).default(0),
  savingsGoal: z.coerce.number().min(0).max(100_000_000).default(0),
  dreams: z.array(z.string().max(160)).max(8).default([]),
  sleepTarget: z.string().regex(/^\d{2}:\d{2}$/).default('23:00'),
  workStart: z.string().regex(/^\d{2}:\d{2}$/).default('09:00'),
  workEnd: z.string().regex(/^\d{2}:\d{2}$/).default('18:00'),
  riskTolerance: z.enum(['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE']).default('MODERATE'),
  currency: z.enum(['BRL', 'USD', 'EUR']).default('BRL'),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const taskSchema = z.object({
  title: z.string().min(2).max(180),
  description: z.string().max(2000).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  impact: z.coerce.number().int().min(1).max(5).default(3),
  estimatedMinutes: z.coerce.number().int().min(5).max(1440).optional(),
  dueAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional().nullable(),
  category: z.string().max(40).optional(),
});
export type TaskInput = z.infer<typeof taskSchema>;

export const goalSchema = z.object({
  title: z.string().min(2).max(180),
  description: z.string().max(2000).optional(),
  targetAmount: z.coerce.number().min(0).optional().nullable(),
  currentAmount: z.coerce.number().min(0).default(0),
  targetDate: z.string().datetime({ offset: true }).or(z.string().datetime()).optional().nullable(),
  category: z.string().max(40).optional(),
});
export type GoalInput = z.infer<typeof goalSchema>;

export const habitSchema = z.object({
  title: z.string().min(2).max(120),
  frequency: z.enum(['DAILY', 'WEEKLY', 'CUSTOM']).default('DAILY'),
  targetPerWeek: z.coerce.number().int().min(1).max(7).default(7),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#C6A87C'),
  icon: z.string().max(40).optional(),
});
export type HabitInput = z.infer<typeof habitSchema>;

export const expenseSchema = z.object({
  description: z.string().min(2).max(180),
  amount: z.coerce.number().positive().max(100_000_000),
  category: z.string().min(2).max(40),
  occurredAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  essential: z.boolean().default(false),
  subscriptionId: z.string().uuid().optional().nullable(),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;

export const incomeSchema = z.object({
  description: z.string().min(2).max(180),
  amount: z.coerce.number().positive().max(100_000_000),
  source: z.string().min(2).max(60),
  recurring: z.boolean().default(false),
  receivedAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
});
export type IncomeInput = z.infer<typeof incomeSchema>;

export const subscriptionSchema = z.object({
  name: z.string().min(2).max(120),
  amount: z.coerce.number().positive().max(1_000_000),
  billingCycle: z.enum(['MONTHLY', 'YEARLY', 'WEEKLY']).default('MONTHLY'),
  nextChargeAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional().nullable(),
  essential: z.boolean().default(false),
  lastUsedAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional().nullable(),
  category: z.string().max(40).optional(),
});
export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

export const eventSchema = z.object({
  title: z.string().min(2).max(180),
  description: z.string().max(2000).optional(),
  startsAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
  endsAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
  location: z.string().max(200).optional(),
  kind: z.enum(['MEETING', 'PERSONAL', 'FOCUS', 'TRAVEL', 'HEALTH', 'OTHER']).default('MEETING'),
  prepNeeded: z.boolean().default(false),
});
export type EventInput = z.infer<typeof eventSchema>;

export const loginSchema = z.object({
  email: z.string().email().optional(),
});
