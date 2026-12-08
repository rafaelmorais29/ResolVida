export const PLANS = ['FREE', 'PRO', 'ELITE'] as const;
export type Plan = (typeof PLANS)[number];

export const PLAN_LIMITS: Record<
  Plan,
  {
    activeGoals: number;
    activeTasks: number;
    activeHabits: number;
    briefings: string;
    advisors: string;
    simulations: number;
  }
> = {
  FREE: {
    activeGoals: 1,
    activeTasks: 10,
    activeHabits: 5,
    briefings: 'Briefing diário essencial',
    advisors: '1 conselheiro',
    simulations: 0,
  },
  PRO: {
    activeGoals: 50,
    activeTasks: 9999,
    activeHabits: 9999,
    briefings: 'Briefing completo + plano de ação',
    advisors: '5 conselheiros',
    simulations: 0,
  },
  ELITE: {
    activeGoals: 999,
    activeTasks: 9999,
    activeHabits: 9999,
    briefings: 'Mentoria diária + revisão semanal',
    advisors: 'Conselho completo ilimitado',
    simulations: 999,
  },
};

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE', 'ARCHIVED'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const GOAL_STATUSES = ['ACTIVE', 'ACHIEVED', 'PAUSED', 'ARCHIVED'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const HABIT_FREQUENCIES = ['DAILY', 'WEEKLY', 'CUSTOM'] as const;
export type HabitFrequency = (typeof HABIT_FREQUENCIES)[number];

export const INSIGHT_TYPES = [
  'FINANCIAL',
  'PRODUCTIVITY',
  'HEALTH',
  'RELATIONSHIP',
  'OPPORTUNITY',
  'RISK',
  'GOAL',
  'CONSISTENCY',
] as const;
export type InsightType = (typeof INSIGHT_TYPES)[number];

export const AGENTS = [
  'LIFE_COACH',
  'FINANCIAL_ADVISOR',
  'FOCUS_MANAGER',
  'HABIT_MENTOR',
  'OPPORTUNITY_DETECTOR',
] as const;
export type AgentId = (typeof AGENTS)[number];

export const AGENT_META: Record<
  AgentId,
  { name: string; role: string; accent: string; description: string }
> = {
  LIFE_COACH: {
    name: 'Life Coach',
    role: 'Direção de vida',
    accent: '#C6A87C',
    description: 'Conecta decisões pequenas aos objetivos que definem sua próxima década.',
  },
  FINANCIAL_ADVISOR: {
    name: 'Financial Advisor',
    role: 'Saúde financeira',
    accent: '#7FB69B',
    description: 'Transforma fluxo de caixa em liberdade, não em culpa.',
  },
  FOCUS_MANAGER: {
    name: 'Focus Manager',
    role: 'Atenção',
    accent: '#8BA4C7',
    description: 'Protege sua atenção do urgente que não é importante.',
  },
  HABIT_MENTOR: {
    name: 'Habit Mentor',
    role: 'Consistência',
    accent: '#C98F86',
    description: 'Desenha rotinas que sobrevivem a semanas difíceis.',
  },
  OPPORTUNITY_DETECTOR: {
    name: 'Opportunity Detector',
    role: 'Alavancagem',
    accent: '#B9A2D0',
    description: 'Encontra o caminho mais curto entre onde você está e onde quer chegar.',
  },
};

export const CURRENCIES = ['BRL', 'USD', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CATEGORY_LABELS: Record<string, string> = {
  HOUSING: 'Moradia',
  FOOD: 'Alimentação',
  TRANSPORT: 'Transporte',
  HEALTH: 'Saúde',
  EDUCATION: 'Educação',
  LEISURE: 'Lazer',
  SUBSCRIPTIONS: 'Assinaturas',
  DEBT: 'Dívidas',
  INVESTMENT: 'Investimentos',
  OTHER: 'Outros',
  SALARY: 'Salário',
  FREELANCE: 'Freelance',
  BUSINESS: 'Negócio',
  RENT: 'Aluguel',
  DIVIDENDS: 'Dividendos',
};

export const greetingForHour = (hour: number): string => {
  if (hour < 5) return 'Boa madrugada';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
};

export const formatCurrency = (value: number, currency = 'BRL', locale = 'pt-BR') =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

export const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));

export const daysBetween = (a: Date | string, b: Date | string) => {
  const start = new Date(a).getTime();
  const end = new Date(b).getTime();
  return Math.round((start - end) / 86_400_000);
};

export const startOfDay = (date: Date | string) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

export const toDateKey = (date: Date | string) => {
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
