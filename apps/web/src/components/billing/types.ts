import type { BillingCycleId, Plan } from '@resolvida/shared';

export interface BillingHistoryItem {
  id: string;
  type: string;
  provider: string;
  amount: number | null;
  currency: string;
  createdAt: string;
}

export interface BillingState {
  plan: Plan;
  planName: string;
  provider: string | null;
  cycle: BillingCycleId | 'WEEKLY' | null;
  status: 'free' | 'active' | 'trialing' | 'canceling';
  mode: 'stripe' | 'mock' | 'unavailable';
  canManage: boolean;
  renewsAt: string | null;
  trialEndsAt: string | null;
  trialUsed: boolean;
  trialDays: number;
  cancelAtPeriodEnd: boolean;
  limits: {
    activeGoals: number;
    activeTasks: number;
    activeHabits: number;
    briefings: string;
    advisors: string;
    simulations: number;
  };
  pricing: Record<Plan, { name: string; monthly: number; yearlyMonthly: number; yearlyTotal: number }>;
  history: BillingHistoryItem[];
}
