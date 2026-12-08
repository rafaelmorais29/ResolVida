export type PlanId = 'free' | 'pro' | 'elite';

export interface MarketingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: number;
  annual: number;
  highlight?: boolean;
  cta: string;
  features: string[];
  limits: string;
}

export const plans: MarketingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Para começar a enxergar a própria vida.',
    monthly: 0,
    annual: 0,
    cta: 'Começar gratuitamente',
    limits: '1 workspace · 1 meta ativa · 10 tarefas ativas',
    features: [
      'Briefing diário com as três prioridades',
      'Life Score e scores essenciais',
      '1 meta ativa e até 5 hábitos',
      'Calendário e finanças básicas',
      'Life Graph em modo essencial',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Para quem quer direção, não só organização.',
    monthly: 39,
    annual: 31,
    highlight: true,
    cta: 'Testar o Pro por 14 dias',
    limits: 'Tudo do Free, sem os limites de execução',
    features: [
      'Briefing ilimitado com IA contextual',
      'Metas, hábitos e finanças ilimitados',
      'Os 5 agentes do Life Intelligence Engine',
      'Detecção de oportunidades e riscos',
      'Life Graph completo e snapshots',
      'Integrações Google, Apple e Microsoft',
      'Planejamento semanal e revisão mensal',
    ],
  },
  {
    id: 'elite',
    name: 'Elite',
    tagline: 'Para quem trata a própria vida como um ativo.',
    monthly: 99,
    annual: 79,
    cta: 'Entrar no Elite',
    limits: 'Tudo do Pro, com profundidade executiva',
    features: [
      'Tudo do plano Pro',
      'Simulações financeiras e cenários de vida',
      'Diagnóstico trimestral aprofundado',
      'Priorização multi-workspace',
      'Agentes com memória de longo prazo',
      'Exportação completa do Life Graph',
      'Suporte prioritário e onboarding guiado',
    ],
  },
];

export const comparison = [
  {
    group: 'Inteligência',
    rows: [
      { label: 'Briefing diário', free: 'Essencial', pro: 'Completo', elite: 'Completo + IA' },
      { label: 'Agentes de inteligência', free: '1', pro: '5', elite: '5 + memória longa' },
      { label: 'Oportunidades e riscos', free: 'Semanal', pro: 'Diário', elite: 'Contínuo' },
      { label: 'Simulações de cenário', free: false, pro: false, elite: 'Avançado' },
    ],
  },
  {
    group: 'Execução',
    rows: [
      { label: 'Metas ativas', free: '1', pro: 'Ilimitadas', elite: 'Ilimitadas' },
      { label: 'Hábitos', free: '5', pro: 'Ilimitados', elite: 'Ilimitados' },
      { label: 'Tarefas', free: '10 ativas', pro: 'Ilimitadas', elite: 'Ilimitadas' },
      { label: 'Workspaces', free: '1', pro: '2', elite: 'Ilimitados' },
    ],
  },
  {
    group: 'Dados e confiança',
    rows: [
      { label: 'Life Graph completo', free: 'Essencial', pro: true, elite: true },
      { label: 'Exportação de dados', free: true, pro: true, elite: true },
      { label: 'Criptografia em repouso', free: true, pro: true, elite: true },
      { label: 'Suporte', free: 'Comunidade', pro: 'E-mail', elite: 'Prioritário' },
    ],
  },
];
