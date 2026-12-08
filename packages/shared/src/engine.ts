import {
  type AgentId,
  type InsightType,
  type Priority,
  clamp,
  formatCurrency,
  greetingForHour,
  startOfDay,
} from './constants';
import type {
  BriefingOutput,
  BriefingSignal,
  EngineGoal,
  EngineHabit,
  EngineInput,
  EngineResult,
  LifeGraph,
  LifeGraphEdge,
  LifeGraphNode,
  PriorityItem,
  RecommendationItem,
  ScoreKey,
  ScoreMap,
} from './types';

const DAY = 86_400_000;
const emptyScores = (): ScoreMap => ({
  life: 0,
  financial: 0,
  productivity: 0,
  focus: 0,
  goalProgress: 0,
  consistency: 0,
});

const priorityBase: Record<Priority, number> = {
  URGENT: 44,
  HIGH: 36,
  MEDIUM: 24,
  LOW: 10,
};

const asDate = (value: string | Date): Date => (value instanceof Date ? value : new Date(value));

const toNumber = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};

const daysUntil = (date: Date, now: Date) =>
  Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / DAY);

const withinDays = (date: Date, now: Date, days: number) => {
  const diff = date.getTime() - now.getTime();
  return diff >= 0 && diff <= days * DAY;
};

const timeLabel = (date: Date) =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date);

const dueReason = (date: Date, now: Date): string => {
  const diff = daysUntil(date, now);
  if (diff < 0) return `Atrasado há ${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'dia' : 'dias'}`;
  if (diff === 0) {
    return date.getTime() > now.getTime() ? `Vence hoje às ${timeLabel(date)}` : 'Vence hoje';
  }
  if (diff === 1) return `Vence amanhã às ${timeLabel(date)}`;
  if (diff <= 7) return `Vence em ${diff} dias`;
  return `Prazo em ${diff} dias`;
};

const impactForTask = (title: string, category?: string | null): string => {
  const text = `${title} ${category ?? ''}`.toLowerCase();
  if (/parcela|boleto|conta|fatura|multa|pagamento|dívida|divida/.test(text))
    return 'Protege seu caixa e evita custos desnecessários.';
  if (/reuni[aã]o|apresenta|cliente|proposta|entrega/.test(text))
    return 'Preserva sua reputação e reduz ansiedade de última hora.';
  if (/exame|m[eé]dic|sa[uú]de|treino|dormir/.test(text))
    return 'Melhora energia, presença e decisões nos próximos dias.';
  if (/estud|curso|ler|aprender/.test(text))
    return 'Aumenta sua capacidade de gerar valor no futuro.';
  return 'Remove uma pendência da sua mente e libera atenção.';
};

const accentForKind: Record<PriorityItem['kind'], string> = {
  TASK: '#C6A87C',
  EVENT_PREP: '#8BA4C7',
  GOAL: '#7FB69B',
  SUBSCRIPTION: '#C98F86',
  HABIT: '#B9A2D0',
  FINANCE: '#D4B17A',
};

const habitStreak = (habit: EngineHabit, now: Date): number => {
  const completed = new Set(
    habit.logs
      .filter((log) => log.completed)
      .map((log) => startOfDay(log.date).getTime()),
  );
  let streak = 0;
  const cursor = startOfDay(now);
  if (!completed.has(cursor.getTime())) cursor.setTime(cursor.getTime() - DAY);
  while (completed.has(cursor.getTime())) {
    streak += 1;
    cursor.setTime(cursor.getTime() - DAY);
  }
  return streak;
};

const monthlyEquivalent = (amount: number, cycle: string): number => {
  if (cycle === 'YEARLY') return amount / 12;
  if (cycle === 'WEEKLY') return (amount * 52) / 12;
  return amount;
};

export class LifeIntelligenceEngine {
  analyze(input: EngineInput): EngineResult {
    const now = asDate(input.now);
    const currency = input.profile.currency || 'BRL';
    const locale = input.profile.locale || 'pt-BR';
    const money = (value: number) => formatCurrency(value, currency, locale);

    const activeGoals = input.goals.filter((goal) => goal.status === 'ACTIVE');
    const activeHabits = input.habits.filter((habit) => habit.active);
    const openTasks = input.tasks.filter(
      (task) => task.status !== 'DONE' && task.status !== 'ARCHIVED',
    );

    const recurringIncome = input.incomes
      .filter((income) => income.recurring)
      .reduce((sum, income) => sum + toNumber(income.amount), 0);
    const monthlyIncome = Math.max(toNumber(input.profile.monthlyIncome), recurringIncome);

    const monthWindowStart = now.getTime() - 30 * DAY;
    const recentExpenses = input.expenses.filter(
      (expense) => asDate(expense.occurredAt).getTime() >= monthWindowStart,
    );
    const expenseTotal = recentExpenses.reduce((sum, expense) => sum + toNumber(expense.amount), 0);
    const activeSubscriptions = input.subscriptions.filter((sub) => sub.status === 'ACTIVE');
    const subscriptionMonthly = activeSubscriptions.reduce(
      (sum, sub) => sum + monthlyEquivalent(toNumber(sub.amount), sub.billingCycle),
      0,
    );
    const monthlyBurn = expenseTotal + subscriptionMonthly;
    const monthlySavings = monthlyIncome - monthlyBurn;
    const savingsRate = monthlyIncome > 0 ? monthlySavings / monthlyIncome : 0;
    const emergencyMonths = monthlyBurn > 0 ? toNumber(input.profile.emergencyFund) / monthlyBurn : 0;

    const unusedSubscriptions = activeSubscriptions.filter((sub) => {
      if (sub.essential) return false;
      if (!sub.lastUsedAt) return true;
      return now.getTime() - asDate(sub.lastUsedAt).getTime() > 45 * DAY;
    });
    const unusedSubscriptionAnnual = unusedSubscriptions.reduce(
      (sum, sub) => sum + monthlyEquivalent(toNumber(sub.amount), sub.billingCycle) * 12,
      0,
    );

    const completedTasks = input.tasks.filter((task) => task.status === 'DONE');
    const relevantTasks = input.tasks.filter((task) => task.status !== 'ARCHIVED');
    const completionRate =
      relevantTasks.length > 0 ? completedTasks.length / relevantTasks.length : 0.5;
    const overdueTasks = openTasks.filter(
      (task) => task.dueAt && asDate(task.dueAt).getTime() < now.getTime(),
    ).length;

    const next7Days = input.events.filter((event) => withinDays(asDate(event.startsAt), now, 7));
    const meetingHoursNext7Days =
      next7Days
        .filter((event) => event.kind === 'MEETING')
        .reduce(
          (sum, event) =>
            sum + Math.max(0, asDate(event.endsAt).getTime() - asDate(event.startsAt).getTime()),
          0,
        ) / 3_600_000;

    let habitExpected = 0;
    let habitCompleted = 0;
    let trackedHabitDays = 0;
    for (const habit of activeHabits) {
      const expected = habit.frequency === 'DAILY' ? 28 : Math.min(28, habit.targetPerWeek * 4);
      habitExpected += expected;
      habitCompleted += habit.logs.filter(
        (log) =>
          log.completed && now.getTime() - asDate(log.date).getTime() <= 28 * DAY,
      ).length;
      trackedHabitDays += 1;
    }
    const habitCompletionRate = habitExpected > 0 ? clamp((habitCompleted / habitExpected) * 100) : 50;

    let paceGapAccumulator = 0;
    let paceGoals = 0;
    const goalProjection = activeGoals.map((goal) => {
      const target = Math.max(0, toNumber(goal.targetAmount));
      const current = Math.max(0, toNumber(goal.currentAmount));
      const actualProgress = target > 0 ? clamp((current / target) * 100) : 0;
      let expectedProgress = 50;
      if (target > 0 && goal.targetDate) {
        const start = asDate(goal.createdAt).getTime();
        const end = asDate(goal.targetDate).getTime();
        const elapsed = now.getTime() - start;
        expectedProgress = end > start ? clamp((elapsed / (end - start)) * 100) : 100;
      }
      const gap = actualProgress - expectedProgress;
      paceGapAccumulator += gap;
      paceGoals += 1;
      return { goal, actualProgress, expectedProgress, gap };
    });
    const goalPaceGap = paceGoals > 0 ? paceGapAccumulator / paceGoals : 0;

    const subscriptionWasteRatio =
      monthlyBurn > 0 ? (unusedSubscriptionAnnual / 12 / monthlyBurn) * 100 : 0;
    const debtRatio =
      monthlyIncome > 0 ? toNumber(input.profile.debtAmount) / monthlyIncome : 0;

    const financial = clamp(
      42 +
        savingsRate * 130 +
        Math.min(18, emergencyMonths * 5) -
        Math.min(28, debtRatio * 4) -
        Math.min(15, subscriptionWasteRatio * 1.7) -
        (monthlyIncome === 0 ? 22 : 0),
    );
    const productivity = clamp(
      completionRate * 62 + Math.max(0, 28 - overdueTasks * 8) + (openTasks.length === 0 ? 8 : 0),
    );
    const focus = clamp(
      78 - overdueTasks * 7 - Math.max(0, meetingHoursNext7Days - 12) * 1.5 + (openTasks.length <= 5 ? 8 : 0),
    );
    const goalProgress = activeGoals.length > 0 ? clamp(64 + goalPaceGap * 1.15) : 48;
    const consistency = clamp(habitCompletionRate * 0.86 + Math.min(14, trackedHabitDays * 2));
    const scores: ScoreMap = {
      financial,
      productivity,
      focus,
      goalProgress,
      consistency,
      life: 0,
    };
    scores.life = clamp(
      financial * 0.22 +
        productivity * 0.2 +
        focus * 0.18 +
        goalProgress * 0.22 +
        consistency * 0.18,
    );

    const priorities: PriorityItem[] = [];

    for (const task of openTasks) {
      let score = priorityBase[task.priority] + clamp(task.impact, 1, 5) * 4;
      if (task.dueAt) {
        const due = asDate(task.dueAt);
        const diff = daysUntil(due, now);
        if (diff < 0) score += 30;
        else if (diff === 0) score += 26;
        else if (diff === 1) score += 18;
        else if (diff <= 3) score += 11;
        else if (diff <= 7) score += 5;
      }
      priorities.push({
        id: `task:${task.id}`,
        sourceId: task.id,
        kind: 'TASK',
        title: task.title,
        reason: task.dueAt ? dueReason(asDate(task.dueAt), now) : 'Sem prazo definido',
        impact: impactForTask(task.title, task.category),
        score: clamp(score, 1, 99),
        deadline: task.dueAt ? asDate(task.dueAt).toISOString() : undefined,
        href: '/prioridades',
        accent: accentForKind.TASK,
      });
    }

    for (const event of input.events) {
      if (!event.prepNeeded) continue;
      const startsAt = asDate(event.startsAt);
      if (!withinDays(startsAt, now, 3)) continue;
      const diff = daysUntil(startsAt, now);
      priorities.push({
        id: `event:${event.id}`,
        sourceId: event.id,
        kind: 'EVENT_PREP',
        title: `Preparar: ${event.title}`,
        reason: diff <= 0 ? 'Começa hoje' : `Começa em ${diff} ${diff === 1 ? 'dia' : 'dias'}`,
        impact: 'Chegar preparado muda a qualidade da conversa e do resultado.',
        score: clamp(66 + (2 - diff) * 8, 1, 99),
        deadline: startsAt.toISOString(),
        href: '/calendario',
        accent: accentForKind.EVENT_PREP,
      });
    }

    for (const item of goalProjection) {
      if (item.gap < -4) {
        const deadline = item.goal.targetDate ? asDate(item.goal.targetDate) : null;
        priorities.push({
          id: `goal:${item.goal.id}`,
          sourceId: item.goal.id,
          kind: 'GOAL',
          title: `Retomar o ritmo de ${item.goal.title}`,
          reason: `${Math.round(Math.abs(item.gap))} pontos atrás do plano`,
          impact: 'Um pequeno ajuste agora evita uma mudança drástica depois.',
          score: clamp(44 + Math.abs(item.gap) * 0.7 + (deadline && daysUntil(deadline, now) < 45 ? 8 : 0), 1, 99),
          deadline: deadline?.toISOString(),
          href: '/metas',
          accent: accentForKind.GOAL,
        });
      }
    }

    for (const sub of unusedSubscriptions) {
      const annual = monthlyEquivalent(toNumber(sub.amount), sub.billingCycle) * 12;
      priorities.push({
        id: `subscription:${sub.id}`,
        sourceId: sub.id,
        kind: 'SUBSCRIPTION',
        title: `Revisar assinatura ${sub.name}`,
        reason: sub.lastUsedAt
          ? `Sem uso há ${Math.round((now.getTime() - asDate(sub.lastUsedAt).getTime()) / DAY)} dias`
          : 'Nenhum uso registrado',
        impact: `Pode liberar ${money(annual)} por ano para o que importa.`,
        score: clamp(38 + annual / 80, 1, 82),
        href: '/financas',
        accent: accentForKind.SUBSCRIPTION,
      });
    }

    for (const habit of activeHabits) {
      const streak = habitStreak(habit, now);
      const isSleep = /dormir|sono|sleep/i.test(habit.title);
      const isBody = /exerc|treino|corrida|academia|caminh/i.test(habit.title);
      const missedYesterday = !habit.logs.some(
        (log) =>
          log.completed &&
          startOfDay(log.date).getTime() === startOfDay(now).getTime() - DAY,
      );
      if (isSleep && missedYesterday) {
        priorities.push({
          id: `habit:${habit.id}`,
          sourceId: habit.id,
          kind: 'HABIT',
          title: 'Proteger seu sono esta noite',
          reason: `Meta: dormir antes das ${input.profile.sleepTarget}`,
          impact: 'Sono é a infraestrutura silenciosa de todas as outras decisões.',
          score: 58,
          href: '/rotina',
          accent: accentForKind.HABIT,
        });
      } else if (isBody && streak === 0) {
        priorities.push({
          id: `habit:${habit.id}`,
          sourceId: habit.id,
          kind: 'HABIT',
          title: `Reativar: ${habit.title}`,
          reason: 'Sua sequência foi interrompida',
          impact: 'Retomar hoje custa menos do que retomar amanhã.',
          score: 42,
          href: '/rotina',
          accent: accentForKind.HABIT,
        });
      }
    }

    if (input.profile.hasDebt && toNumber(input.profile.debtAmount) > 0) {
      priorities.push({
        id: 'finance:debt',
        sourceId: 'debt',
        kind: 'FINANCE',
        title: 'Colocar a dívida em um plano',
        reason: `${money(toNumber(input.profile.debtAmount))} em aberto`,
        impact: 'Clareza sobre juros e prazos reduz o custo total da dívida.',
        score: clamp(48 + debtRatio * 2, 1, 88),
        href: '/financas',
        accent: accentForKind.FINANCE,
      });
    }

    priorities.sort((a, b) => b.score - a.score);
    const dedupedPriorities = priorities.filter(
      (item, index, all) => all.findIndex((candidate) => candidate.title === item.title) === index,
    );

    const attention = dedupedPriorities.slice(0, 3);
    const waiting = dedupedPriorities
      .filter((item) => !attention.some((attentionItem) => attentionItem.id === item.id))
      .slice(0, 3);

    const risks: BriefingSignal[] = [];
    const opportunities: BriefingSignal[] = [];

    if (overdueTasks > 0) {
      risks.push({
        id: 'risk:overdue',
        type: 'PRODUCTIVITY',
        title: `${overdueTasks} ${overdueTasks === 1 ? 'compromisso atrasado' : 'compromissos atrasados'}`,
        body: 'O atraso tem custo mental maior que o tempo de execução. Renegocie ou conclua ainda hoje.',
        severity: overdueTasks >= 3 ? 'CRITICAL' : 'ATTENTION',
        href: '/prioridades',
        metric: String(overdueTasks),
      });
    }

    if (emergencyMonths < 3 && monthlyBurn > 0) {
      risks.push({
        id: 'risk:reserve',
        type: 'FINANCIAL',
        title: `Reserva cobre ${emergencyMonths.toFixed(1)} ${emergencyMonths === 1 ? 'mês' : 'meses'}`,
        body: `O ideal é 3 a 6 meses de despesas (${money(monthlyBurn * 3)} a ${money(monthlyBurn * 6)}).`,
        severity: emergencyMonths < 1 ? 'CRITICAL' : 'ATTENTION',
        href: '/financas',
      });
    }

    if (unusedSubscriptions.length > 0) {
      opportunities.push({
        id: 'opp:subscriptions',
        type: 'FINANCIAL',
        title: `${money(unusedSubscriptionAnnual)}/ano em assinaturas silenciosas`,
        body: `${unusedSubscriptions.length} ${unusedSubscriptions.length === 1 ? 'serviço está' : 'serviços estão'} sem uso relevante. Cancelar financia parte de uma meta.`,
        severity: 'POSITIVE',
        href: '/financas',
        metric: money(unusedSubscriptionAnnual),
      });
    }

    const biggestGoal = [...goalProjection].sort((a, b) => b.gap - a.gap)[0];
    if (monthlySavings > 0 && biggestGoal) {
      const target = Math.max(1, toNumber(biggestGoal.goal.targetAmount));
      const remaining = Math.max(0, target - toNumber(biggestGoal.goal.currentAmount));
      const monthsWithCurrent = remaining / monthlySavings;
      const acceleratedSavings = monthlySavings + unusedSubscriptionAnnual / 12;
      const monthsAccelerated = remaining / Math.max(1, acceleratedSavings);
      const monthsSaved = Math.max(0, Math.round(monthsWithCurrent - monthsAccelerated));
      opportunities.push({
        id: 'opp:goal-acceleration',
        type: 'GOAL',
        title:
          monthsSaved > 0
            ? `Sua meta pode chegar ${monthsSaved} ${monthsSaved === 1 ? 'mês' : 'meses'} antes`
            : `Aporte de ${money(monthlySavings)} acelera ${biggestGoal.goal.title}`,
        body:
          monthsSaved > 0
            ? `Cortando o desperdício e mantendo o aporte, ${biggestGoal.goal.title} se aproxima sem sacrificar seu padrão de vida.`
            : `Transformar o superávit em aporte automático é a decisão de maior alavancagem deste mês.`,
        severity: 'POSITIVE',
        href: '/metas',
      });
    }

    if (habitCompletionRate < 55 && activeHabits.length > 0) {
      risks.push({
        id: 'risk:consistency',
        type: 'CONSISTENCY',
        title: 'Sua rotina está perdendo tração',
        body: `A consistência está em ${Math.round(habitCompletionRate)}%. Reduza o hábito à menor versão possível esta semana.`,
        severity: 'ATTENTION',
        href: '/rotina',
      });
    }

    if (savingsRate > 0.2) {
      opportunities.push({
        id: 'opp:savings',
        type: 'FINANCIAL',
        title: `Você está poupando ${Math.round(savingsRate * 100)}% da renda`,
        body: 'Acima da média. O próximo passo é automatizar o aporte no dia do recebimento.',
        severity: 'POSITIVE',
        href: '/financas',
      });
    }

    if (attention.length === 0) {
      opportunities.push({
        id: 'opp:clear-day',
        type: 'OPPORTUNITY',
        title: 'Seu dia está limpo',
        body: 'Use a folga para avançar uma meta de longo prazo, não para preencher a agenda.',
        severity: 'POSITIVE',
        href: '/metas',
      });
    }

    if (next7Days.some((event) => event.prepNeeded)) {
      risks.push({
        id: 'risk:prep',
        type: 'PRODUCTIVITY',
        title: 'Um compromisso importante se aproxima',
        body: 'Há pelo menos um evento que exige preparação nos próximos dias. Reserve um bloco de foco.',
        severity: 'ATTENTION',
        href: '/calendario',
      });
    }

    if (goalPaceGap < -10) {
      risks.push({
        id: 'risk:goal-pace',
        type: 'GOAL',
        title: 'Seu plano e sua realidade divergiram',
        body: `As metas estão ${Math.round(Math.abs(goalPaceGap))} pontos atrás do ritmo ideal. Melhor ajustar o plano agora do que abandoná-lo depois.`,
        severity: 'ATTENTION',
        href: '/metas',
      });
    }

    const insights = [...risks, ...opportunities].slice(0, 8);
    const recommendations = this.buildRecommendations({
      input,
      now,
      attention,
      unusedSubscriptions: unusedSubscriptions.map((sub) => ({
        id: sub.id,
        name: sub.name,
        annual: monthlyEquivalent(toNumber(sub.amount), sub.billingCycle) * 12,
      })),
      unusedSubscriptionAnnual,
      monthlySavings,
      savingsRate,
      emergencyMonths,
      biggestGoal,
      goalPaceGap,
      habitCompletionRate,
      overdueTasks,
      money,
    });

    const highestRoiAction = attention[0]
      ? {
          title: attention[0].title,
          body: `${attention[0].reason}. ${attention[0].impact}`,
          expectedValue: this.expectedValue(attention[0].kind, money, unusedSubscriptionAnnual),
          href: attention[0].href,
        }
      : {
          title: 'Blindar um bloco de foco para sua meta principal',
          body: 'Sem urgências, sua maior alavancagem é criar espaço para o que constrói o futuro.',
          expectedValue: '1 a 2 horas de trabalho profundo',
          href: '/metas',
        };

    const summaryParts = [
      `${attention.length} ${attention.length === 1 ? 'prioridade' : 'prioridades'}`,
      `${risks.length} ${risks.length === 1 ? 'risco' : 'riscos'}`,
      `${opportunities.length} ${opportunities.length === 1 ? 'oportunidade' : 'oportunidades'}`,
    ];

    const briefing: BriefingOutput = {
      generatedAt: now.toISOString(),
      greeting: greetingForHour(now.getHours()),
      headline:
        attention.length > 0
          ? attention[0]!.reason.toLowerCase().includes('atras')
            ? 'Recupere o controle do dia antes que ele defina o seu ritmo.'
            : 'Sua atenção hoje tem alavancas claras.'
          : 'O dia está sob controle. Proteja esse espaço.',
      summary: `Encontrei ${summaryParts.join(', ')} no seu Life Graph. O foco foi reduzido ao que muda seu dia — e seu futuro.`,
      attention,
      waiting,
      opportunities,
      risks,
      highestRoiAction,
      scores,
      scoreDelta: emptyScores(),
      insights,
      recommendations,
    };

    const lifeGraph = this.buildLifeGraph({
      profileName: input.profile.name,
      goals: activeGoals,
      tasks: openTasks,
      habits: activeHabits,
      monthlySavings,
      unusedSubscriptionAnnual,
    });

    return {
      scores,
      scoreDelta: emptyScores(),
      priorities: dedupedPriorities,
      briefing,
      recommendations,
      insights,
      lifeGraph,
      metrics: {
        monthlyIncome,
        monthlyBurn,
        monthlySavings,
        savingsRate,
        emergencyMonths,
        overdueTasks,
        completionRate,
        meetingHoursNext7Days,
        unusedSubscriptionAnnual,
        habitCompletionRate,
        goalPaceGap,
      },
    };
  }

  private expectedValue(kind: PriorityItem['kind'], money: (v: number) => string, annualSavings: number) {
    if (kind === 'FINANCE') return 'Redução de juros e previsibilidade';
    if (kind === 'SUBSCRIPTION') return annualSavings > 0 ? `${money(annualSavings)}/ano` : 'Caixa livre';
    if (kind === 'GOAL') return 'Redução do esforço futuro';
    if (kind === 'HABIT') return 'Energia e consistência';
    if (kind === 'EVENT_PREP') return 'Melhor resultado na conversa';
    return 'Menos ruído mental e mais controle';
  }

  private buildRecommendations(args: {
    input: EngineInput;
    now: Date;
    attention: PriorityItem[];
    unusedSubscriptions: Array<{ id: string; name: string; annual: number }>;
    unusedSubscriptionAnnual: number;
    monthlySavings: number;
    savingsRate: number;
    emergencyMonths: number;
    biggestGoal?: { goal: EngineGoal; actualProgress: number; expectedProgress: number; gap: number };
    goalPaceGap: number;
    habitCompletionRate: number;
    overdueTasks: number;
    money: (value: number) => string;
  }): RecommendationItem[] {
    const recommendations: RecommendationItem[] = [];
    const {
      attention,
      unusedSubscriptions,
      unusedSubscriptionAnnual,
      monthlySavings,
      savingsRate,
      emergencyMonths,
      biggestGoal,
      goalPaceGap,
      habitCompletionRate,
      overdueTasks,
      money,
    } = args;

    if (unusedSubscriptions.length > 0) {
      recommendations.push({
        id: 'rec:subscriptions',
        agent: 'FINANCIAL_ADVISOR',
        title: `Cancele ${unusedSubscriptions.length} ${unusedSubscriptions.length === 1 ? 'assinatura' : 'assinaturas'} sem uso`,
        body: `${unusedSubscriptions.map((sub) => sub.name).join(', ')}. O valor anual equivale a ${money(unusedSubscriptionAnnual)}.`,
        rationale: 'Custo recorrente sem uso é o vazamento mais fácil de fechar.',
        expectedImpact: `${money(unusedSubscriptionAnnual)}/ano para suas metas`,
        effort: 'LOW',
        confidence: 0.92,
        score: 94,
        category: 'FINANCIAL',
        href: '/financas',
        actionLabel: 'Revisar assinaturas',
      });
    }

    if (biggestGoal) {
      const target = Math.max(1, toNumber(biggestGoal.goal.targetAmount));
      const remaining = Math.max(0, target - toNumber(biggestGoal.goal.currentAmount));
      const monthlyNeeded =
        biggestGoal.goal.targetDate && remaining > 0
          ? remaining /
            Math.max(
              1,
              (asDate(biggestGoal.goal.targetDate).getTime() - args.now.getTime()) / (30 * DAY),
            )
          : remaining / 12;
      recommendations.push({
        id: 'rec:goal-plan',
        agent: 'LIFE_COACH',
        title: `Transforme "${biggestGoal.goal.title}" em um plano semanal`,
        body:
          monthlyNeeded > 0
            ? `O plano pede ${money(monthlyNeeded)}/mês. Divida em uma ação semanal e revise a cada domingo.`
            : 'A meta já está próxima. Defina os últimos marcos e uma data de conclusão.',
        rationale: 'Metas vagas geram culpa. Metas com próximo passo geram movimento.',
        expectedImpact: 'Maior previsibilidade de conclusão',
        effort: 'MEDIUM',
        confidence: 0.84,
        score: 88,
        category: 'GOAL',
        href: '/metas',
        actionLabel: 'Abrir plano',
      });
    }

    if (emergencyMonths < 3) {
      recommendations.push({
        id: 'rec:reserve',
        agent: 'FINANCIAL_ADVISOR',
        title: 'Construa sua reserva antes de acelerar investimentos',
        body: `Sua reserva cobre ${emergencyMonths.toFixed(1)} meses. Priorize chegar a 3 meses antes de assumir mais risco.`,
        rationale: 'Liquidez transforma imprevisto em inconveniência, não em crise.',
        expectedImpact: 'Menos decisões financeiras sob estresse',
        effort: 'MEDIUM',
        confidence: 0.9,
        score: 86,
        category: 'FINANCIAL',
        href: '/financas',
        actionLabel: 'Planejar reserva',
      });
    }

    if (habitCompletionRate < 65) {
      recommendations.push({
        id: 'rec:habits',
        agent: 'HABIT_MENTOR',
        title: 'Reduza a régua dos seus hábitos pela metade',
        body: 'A versão mínima precisa caber em um dia ruim. Consistência imperfeita vence intensidade intermitente.',
        rationale: `Sua consistência está em ${Math.round(habitCompletionRate)}%.`,
        expectedImpact: 'Retomada de tração em 7 dias',
        effort: 'LOW',
        confidence: 0.81,
        score: 79,
        category: 'CONSISTENCY',
        href: '/rotina',
        actionLabel: 'Ajustar rotina',
      });
    }

    if (overdueTasks > 0) {
      recommendations.push({
        id: 'rec:overdue',
        agent: 'FOCUS_MANAGER',
        title: 'Faça uma revisão de compromissos em 12 minutos',
        body: 'Conclua, reagende ou elimine. Nada deve permanecer em aberto sem uma decisão explícita.',
        rationale: `${overdueTasks} ${overdueTasks === 1 ? 'item está' : 'itens estão'} atrasados.`,
        expectedImpact: 'Redução imediata de carga mental',
        effort: 'LOW',
        confidence: 0.89,
        score: 83,
        category: 'PRODUCTIVITY',
        href: '/prioridades',
        actionLabel: 'Revisar agora',
      });
    }

    if (savingsRate > 0.15 && monthlySavings > 0 && emergencyMonths >= 3) {
      recommendations.push({
        id: 'rec:automate',
        agent: 'OPPORTUNITY_DETECTOR',
        title: 'Automatize o aporte no dia em que o dinheiro entra',
        body: `Você tem ${money(monthlySavings)} de superávit. Aporte automático remove a decisão e o autoengano.`,
        rationale: 'O melhor sistema financeiro é o que não depende de disciplina diária.',
        expectedImpact: 'Consistência de investimento',
        effort: 'LOW',
        confidence: 0.87,
        score: 82,
        category: 'OPPORTUNITY',
        href: '/financas',
        actionLabel: 'Criar automação',
      });
    }

    if (attention.length > 0) {
      recommendations.push({
        id: 'rec:focus',
        agent: 'FOCUS_MANAGER',
        title: 'Proteja 90 minutos para a prioridade número 1',
        body: `"${attention[0]!.title}" pede atenção antes de qualquer outra coisa. Silencie notificações e defina um resultado visível.`,
        rationale: 'Trabalho profundo no item certo vale mais que um dia inteiro no item errado.',
        expectedImpact: 'Conclusão da alavanca principal do dia',
        effort: 'MEDIUM',
        confidence: 0.85,
        score: 81,
        category: 'PRODUCTIVITY',
        href: '/hoje',
        actionLabel: 'Iniciar bloco',
      });
    }

    return recommendations.sort((a, b) => b.score - a.score).slice(0, 4);
  }

  private buildLifeGraph(args: {
    profileName: string;
    goals: EngineGoal[];
    tasks: EngineInput['tasks'];
    habits: EngineHabit[];
    monthlySavings: number;
    unusedSubscriptionAnnual: number;
  }): LifeGraph {
    const nodes: LifeGraphNode[] = [
      {
        id: 'self',
        label: args.profileName.split(' ')[0] || 'Você',
        kind: 'SELF',
        weight: 1,
        color: '#C6A87C',
      },
    ];
    const edges: LifeGraphEdge[] = [];

    args.goals.slice(0, 4).forEach((goal) => {
      const target = Math.max(1, toNumber(goal.targetAmount));
      nodes.push({
        id: `goal:${goal.id}`,
        label: goal.title,
        kind: 'GOAL',
        weight: clamp(toNumber(goal.currentAmount) / target, 0.2, 1),
        color: '#7FB69B',
      });
      edges.push({
        id: `edge:self:goal:${goal.id}`,
        source: 'self',
        target: `goal:${goal.id}`,
        label: 'persegue',
        strength: 0.9,
      });
    });

    args.tasks.slice(0, 6).forEach((task) => {
      nodes.push({
        id: `task:${task.id}`,
        label: task.title,
        kind: 'TASK',
        weight: clamp((task.impact ?? 3) / 5, 0.2, 1),
        color: '#C6A87C',
      });
      edges.push({
        id: `edge:self:task:${task.id}`,
        source: 'self',
        target: `task:${task.id}`,
        label: 'executa',
        strength: 0.55,
      });
      const matchingGoal = args.goals.find((goal) =>
        `${task.title} ${task.category ?? ''}`
          .toLowerCase()
          .includes(goal.title.toLowerCase().split(' ')[0] ?? ''),
      );
      const goalTarget = matchingGoal ?? args.goals[0];
      if (goalTarget) {
        edges.push({
          id: `edge:task:${task.id}:goal:${goalTarget.id}`,
          source: `task:${task.id}`,
          target: `goal:${goalTarget.id}`,
          label: 'aproxima',
          strength: 0.35,
        });
      }
    });

    args.habits.slice(0, 4).forEach((habit) => {
      nodes.push({
        id: `habit:${habit.id}`,
        label: habit.title,
        kind: 'HABIT',
        weight: 0.6,
        color: habit.color ?? '#B9A2D0',
      });
      edges.push({
        id: `edge:self:habit:${habit.id}`,
        source: 'self',
        target: `habit:${habit.id}`,
        label: 'sustenta',
        strength: 0.5,
      });
      if (args.goals[0]) {
        edges.push({
          id: `edge:habit:${habit.id}:goal:${args.goals[0].id}`,
          source: `habit:${habit.id}`,
          target: `goal:${args.goals[0].id}`,
          label: 'sustenta',
          strength: 0.3,
        });
      }
    });

    nodes.push({
      id: 'finance',
      label: 'Liberdade financeira',
      kind: 'FINANCE',
      weight: clamp(Math.max(0.2, args.monthlySavings / 1000), 0.2, 1),
      color: '#8BA4C7',
    });
    edges.push({
      id: 'edge:self:finance',
      source: 'self',
      target: 'finance',
      label: 'constrói',
      strength: 0.8,
    });
    if (args.goals[0]) {
      edges.push({
        id: `edge:finance:goal:${args.goals[0].id}`,
        source: 'finance',
        target: `goal:${args.goals[0].id}`,
        label: 'financia',
        strength: 0.65,
      });
    }

    return {
      nodes,
      edges,
      stats: {
        nodes: nodes.length,
        edges: edges.length,
        connectionsPerNode: nodes.length > 0 ? Number((edges.length / nodes.length).toFixed(1)) : 0,
        density:
          nodes.length > 1
            ? Number(
                (edges.length / (nodes.length * (nodes.length - 1))).toFixed(3),
              )
            : 0,
        activeGoals: args.goals.length,
        trackedHabits: args.habits.length,
      },
    };
  }
}

export const lifeIntelligenceEngine = new LifeIntelligenceEngine();

export const insightsForAgent = (agent: AgentId, insights: BriefingSignal[]): BriefingSignal[] => {
  const map: Record<AgentId, InsightType[]> = {
    LIFE_COACH: ['GOAL', 'OPPORTUNITY', 'RELATIONSHIP'],
    FINANCIAL_ADVISOR: ['FINANCIAL'],
    FOCUS_MANAGER: ['PRODUCTIVITY'],
    HABIT_MENTOR: ['HEALTH', 'CONSISTENCY'],
    OPPORTUNITY_DETECTOR: ['OPPORTUNITY', 'GOAL'],
  };
  return insights.filter((insight) => map[agent].includes(insight.type));
};

export const scoreLabel = (key: ScoreKey): string =>
  ({
    life: 'Life Score',
    financial: 'Saúde financeira',
    productivity: 'Produtividade',
    focus: 'Foco',
    goalProgress: 'Progresso de metas',
    consistency: 'Consistência',
  })[key];
