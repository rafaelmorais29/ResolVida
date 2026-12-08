import {
  type AgentId,
  type GoalStatus,
  type HabitFrequency,
  type InsightType,
  type Plan,
  type Priority,
  type TaskStatus,
} from './constants';

export interface EngineProfile {
  name: string;
  currency: string;
  locale: string;
  monthlyIncome: number;
  debtAmount: number;
  emergencyFund: number;
  hasDebt: boolean;
  savingsGoal: number;
  sleepTarget: string;
  workStart: string;
  workEnd: string;
  biggestConcern: string;
  primaryGoal: string;
  riskTolerance: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
}

export interface EngineTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  impact: number;
  dueAt?: string | Date | null;
  completedAt?: string | Date | null;
  category?: string | null;
  createdAt?: string | Date;
}

export interface EngineGoal {
  id: string;
  title: string;
  status: GoalStatus;
  targetAmount?: number | null;
  currentAmount: number;
  targetDate?: string | Date | null;
  createdAt: string | Date;
  category?: string | null;
}

export interface EngineEvent {
  id: string;
  title: string;
  startsAt: string | Date;
  endsAt: string | Date;
  kind: string;
  prepNeeded: boolean;
}

export interface EngineHabit {
  id: string;
  title: string;
  frequency: HabitFrequency;
  targetPerWeek: number;
  active: boolean;
  color?: string;
  logs: Array<{ date: string | Date; completed: boolean }>;
}

export interface EngineExpense {
  id: string;
  description: string;
  amount: number;
  category: string;
  essential: boolean;
  occurredAt: string | Date;
}

export interface EngineIncome {
  id: string;
  description: string;
  amount: number;
  recurring: boolean;
  receivedAt: string | Date;
}

export interface EngineSubscription {
  id: string;
  name: string;
  amount: number;
  billingCycle: 'MONTHLY' | 'YEARLY' | 'WEEKLY';
  essential: boolean;
  lastUsedAt?: string | Date | null;
  nextChargeAt?: string | Date | null;
  status: string;
}

export interface EngineInput {
  now: string | Date;
  profile: EngineProfile;
  tasks: EngineTask[];
  goals: EngineGoal[];
  events: EngineEvent[];
  habits: EngineHabit[];
  expenses: EngineExpense[];
  incomes: EngineIncome[];
  subscriptions: EngineSubscription[];
}

export type ScoreKey =
  | 'life'
  | 'financial'
  | 'productivity'
  | 'focus'
  | 'goalProgress'
  | 'consistency';

export type ScoreMap = Record<ScoreKey, number>;

export interface PriorityItem {
  id: string;
  sourceId: string;
  kind: 'TASK' | 'EVENT_PREP' | 'GOAL' | 'SUBSCRIPTION' | 'HABIT' | 'FINANCE';
  title: string;
  reason: string;
  impact: string;
  score: number;
  deadline?: string;
  href: string;
  accent: string;
}

export interface BriefingSignal {
  id: string;
  type: InsightType;
  title: string;
  body: string;
  severity: 'INFO' | 'ATTENTION' | 'CRITICAL' | 'POSITIVE';
  href?: string;
  metric?: string;
}

export interface BriefingOutput {
  generatedAt: string;
  greeting: string;
  headline: string;
  summary: string;
  attention: PriorityItem[];
  waiting: PriorityItem[];
  opportunities: BriefingSignal[];
  risks: BriefingSignal[];
  highestRoiAction: {
    title: string;
    body: string;
    expectedValue: string;
    href: string;
  };
  scores: ScoreMap;
  scoreDelta: ScoreMap;
  insights: BriefingSignal[];
  recommendations: RecommendationItem[];
}

export interface RecommendationItem {
  id: string;
  agent: AgentId;
  title: string;
  body: string;
  rationale: string;
  expectedImpact: string;
  effort: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;
  score: number;
  category: InsightType;
  href: string;
  actionLabel: string;
}

export interface LifeGraphNode {
  id: string;
  label: string;
  kind: 'SELF' | 'GOAL' | 'TASK' | 'HABIT' | 'FINANCE' | 'RELATIONSHIP' | 'EVENT';
  weight: number;
  color: string;
}

export interface LifeGraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  strength: number;
}

export interface LifeGraph {
  nodes: LifeGraphNode[];
  edges: LifeGraphEdge[];
  stats: {
    nodes: number;
    edges: number;
    connectionsPerNode: number;
    density: number;
    activeGoals: number;
    trackedHabits: number;
  };
}

export interface EngineResult {
  scores: ScoreMap;
  scoreDelta: ScoreMap;
  priorities: PriorityItem[];
  briefing: BriefingOutput;
  recommendations: RecommendationItem[];
  insights: BriefingSignal[];
  lifeGraph: LifeGraph;
  metrics: {
    monthlyIncome: number;
    monthlyBurn: number;
    monthlySavings: number;
    savingsRate: number;
    emergencyMonths: number;
    overdueTasks: number;
    completionRate: number;
    meetingHoursNext7Days: number;
    unusedSubscriptionAnnual: number;
    habitCompletionRate: number;
    goalPaceGap: number;
  };
}

export interface LifeProfileView {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  headline: string;
  biggestConcern: string;
  primaryGoal: string;
  dreams: string[];
  monthlyIncome: number;
  hasDebt: boolean;
  debtAmount: number;
  savingsGoal: number;
  sleepTarget: string;
  workStart: string;
  workEnd: string;
  riskTolerance: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
  onboardingCompleted: boolean;
  plan: Plan;
  timezone: string;
  currency: string;
  locale: string;
}

export interface DashboardData {
  profile: LifeProfileView;
  briefing: BriefingOutput;
  tasks: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    priority: Priority;
    impact: number;
    dueAt?: string | null;
    category?: string | null;
  }>;
  goals: Array<{
    id: string;
    title: string;
    status: GoalStatus;
    targetAmount?: number | null;
    currentAmount: number;
    targetDate?: string | null;
  }>;
  habits: Array<{
    id: string;
    title: string;
    color: string;
    targetPerWeek: number;
    checkedToday: boolean;
    streak: number;
  }>;
  events: Array<{
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    kind: string;
    location?: string | null;
  }>;
  finances: {
    monthlyIncome: number;
    monthlyBurn: number;
    monthlySavings: number;
    savingsRate: number;
    expensesByCategory: Array<{ category: string; amount: number; percentage: number }>;
    subscriptions: Array<{
      id: string;
      name: string;
      amount: number;
      billingCycle: string;
      essential: boolean;
      lastUsedAt?: string | null;
    }>;
    upcomingCharges: Array<{ id: string; name: string; amount: number; nextChargeAt: string }>;
  };
  insights: BriefingSignal[];
  lifeGraph: LifeGraph;
}

export interface AgentAnswer {
  agent: AgentId;
  title: string;
  answer: string;
  bullets: string[];
  nextAction: { label: string; href: string };
  confidence: number;
  generatedBy: 'OPENAI' | 'DETERMINISTIC';
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  requestId?: string;
}
