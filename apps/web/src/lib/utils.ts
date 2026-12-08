import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatCurrency = (
  value: number,
  options: { compact?: boolean; currency?: string; sign?: boolean } = {},
) => {
  const { compact = false, currency = 'BRL', sign = false } = options;
  const formatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
    maximumFractionDigits: compact ? 0 : 0,
    notation: compact ? 'compact' : 'standard',
    signDisplay: sign ? 'always' : 'auto',
  });
  return formatter.format(Number.isFinite(value) ? value : 0);
};

export const formatDate = (
  date: string | Date,
  options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' },
) =>
  new Intl.DateTimeFormat('pt-BR', options).format(
    typeof date === 'string' ? new Date(date) : date,
  );

export const formatLongDate = (date: Date = new Date()) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(date);

export const formatTime = (date: string | Date) =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(
    typeof date === 'string' ? new Date(date) : date,
  );

export const relativeDue = (date?: string | null) => {
  if (!date) return null;
  const target = new Date(date);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diff = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / 86_400_000);
  const time = formatTime(target);
  if (diff < 0) return `Atrasado há ${Math.abs(diff)}d`;
  if (diff === 0) return `Hoje, ${time}`;
  if (diff === 1) return `Amanhã, ${time}`;
  if (diff <= 7) return `${diff} dias · ${time}`;
  return formatDate(target, { day: '2-digit', month: 'short' });
};

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const scoreTone = (score: number) => {
  if (score >= 80) return { label: 'Excelente', color: 'text-sage', stroke: '#7FB69B' };
  if (score >= 65) return { label: 'Saudável', color: 'text-sage', stroke: '#7FB69B' };
  if (score >= 50) return { label: 'Atenção', color: 'text-gold', stroke: '#C6A87C' };
  return { label: 'Frágil', color: 'text-rose', stroke: '#C98F86' };
};

export const priorityTone = (priority: string) => {
  switch (priority) {
    case 'URGENT':
      return 'border-rose/30 bg-rose/10 text-rose';
    case 'HIGH':
      return 'border-gold/30 bg-gold/10 text-gold';
    case 'MEDIUM':
      return 'border-slate/30 bg-slate/10 text-slate';
    default:
      return 'border-line/15 bg-elevated text-muted';
  }
};

export const goalPercent = (current: number, target?: number | null) => {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / target) * 100)));
};

export const categoryLabel = (category?: string | null) => {
  const labels: Record<string, string> = {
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
    PERSONAL: 'Pessoal',
    WORK: 'Trabalho',
    GOAL: 'Meta',
    GROWTH: 'Crescimento',
  };
  return category ? labels[category] ?? category : 'Geral';
};

export const plural = (value: number, singular: string, pluralForm: string) =>
  value === 1 ? singular : pluralForm;

export const insightLabel = (type?: string | null) => {
  const labels: Record<string, string> = {
    FINANCIAL: 'Financeiro',
    PRODUCTIVITY: 'Produtividade',
    HEALTH: 'Saúde',
    RELATIONSHIP: 'Relações',
    OPPORTUNITY: 'Oportunidade',
    RISK: 'Risco',
    GOAL: 'Meta',
    CONSISTENCY: 'Consistência',
  };
  return type ? labels[type] ?? type : 'Sinal';
};

export const severityTone = (severity?: string | null) => {
  switch (severity) {
    case 'CRITICAL':
      return 'border-rose/30 bg-rose/10 text-rose';
    case 'ATTENTION':
      return 'border-gold/30 bg-gold/10 text-gold';
    case 'POSITIVE':
      return 'border-sage/30 bg-sage/10 text-sage';
    default:
      return 'border-slate/25 bg-slate/10 text-slate';
  }
};

export const priorityKindLabel = (kind?: string | null) => {
  const labels: Record<string, string> = {
    TASK: 'Tarefa',
    EVENT_PREP: 'Preparação',
    GOAL: 'Meta',
    SUBSCRIPTION: 'Assinatura',
    HABIT: 'Hábito',
    FINANCE: 'Finança',
  };
  return kind ? labels[kind] ?? kind : 'Prioridade';
};

export const eventKindLabel = (kind?: string | null) => {
  const labels: Record<string, string> = {
    WORK: 'Trabalho',
    PERSONAL: 'Pessoal',
    HEALTH: 'Saúde',
    FAMILY: 'Família',
    LEARNING: 'Aprendizado',
    SOCIAL: 'Social',
    FINANCE: 'Finanças',
    TRAVEL: 'Viagem',
    FOCUS: 'Foco',
  };
  return kind ? labels[kind] ?? kind : 'Compromisso';
};

export const agentLabel = (agent?: string | null) => {
  const labels: Record<string, string> = {
    LIFE_COACH: 'Life Coach',
    FINANCIAL_ADVISOR: 'Financial Advisor',
    FOCUS_MANAGER: 'Focus Manager',
    HABIT_MENTOR: 'Habit Mentor',
    OPPORTUNITY_DETECTOR: 'Opportunity Detector',
  };
  return agent ? labels[agent] ?? agent : 'Conselheiro';
};

export const agentAccent = (agent?: string | null) => {
  const accents: Record<string, string> = {
    LIFE_COACH: '#C6A87C',
    FINANCIAL_ADVISOR: '#7FB69B',
    FOCUS_MANAGER: '#8BA4C7',
    HABIT_MENTOR: '#C98F86',
    OPPORTUNITY_DETECTOR: '#B9A2D0',
  };
  return agent ? accents[agent] ?? '#C6A87C' : '#C6A87C';
};
