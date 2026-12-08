import { BadRequestException, Injectable } from '@nestjs/common';
import {
  AGENTS,
  AGENT_META,
  type AgentAnswer,
  type AgentId,
  type EngineResult,
  type RecommendationItem,
} from '@resolvida/shared';
import { LifeDataService } from '../intelligence/life-data.service';
import { AiService } from './ai.service';

@Injectable()
export class AgentsService {
  constructor(
    private readonly lifeData: LifeDataService,
    private readonly ai: AiService,
  ) {}

  async run(workspaceId: string, agent: AgentId, useAi = false): Promise<AgentAnswer> {
    if (!AGENTS.includes(agent)) throw new BadRequestException('Conselheiro inválido.');
    const result = await this.lifeData.analyze(workspaceId);
    const base = this.deterministic(agent, result);
    if (!useAi || !this.ai.available) return base;
    const input = await this.lifeData.loadInput(workspaceId);
    return this.ai.improveAgentAnswer(workspaceId, agent, base, input, result);
  }

  async list(workspaceId: string) {
    const result = await this.lifeData.analyze(workspaceId);
    return AGENTS.map((agent) => {
      const answer = this.deterministic(agent, result);
      return {
        ...AGENT_META[agent],
        id: agent,
        headline: answer.title,
        summary: answer.answer,
        confidence: answer.confidence,
      };
    });
  }

  private deterministic(agent: AgentId, result: EngineResult): AgentAnswer {
    const currency = 'BRL';
    const money = (value: number) =>
      new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      }).format(Number.isFinite(value) ? value : 0);
    const ownRecommendations = result.recommendations.filter((item) => item.agent === agent);
    const firstAction = result.briefing.attention[0];
    const nextAction = {
      label: firstAction ? 'Ver prioridade de hoje' : 'Abrir metas',
      href: firstAction?.href ?? '/metas',
    };

    if (agent === 'FINANCIAL_ADVISOR') {
      const recs = ownRecommendations.length
        ? ownRecommendations
        : result.recommendations.filter((item) => item.category === 'FINANCIAL');
      return {
        agent,
        title:
          result.metrics.savingsRate > 0.2
            ? 'Você tem margem. O problema agora é alocação.'
            : 'Seu caixa pede uma decisão, não mais planilhas.',
        answer: `Sua renda mensal é ${money(result.metrics.monthlyIncome)} e seu custo de vida recorrente é ${money(result.metrics.monthlyBurn)}. Isso deixa ${money(Math.max(0, result.metrics.monthlySavings))} de margem. Há ${money(result.metrics.unusedSubscriptionAnnual)} por ano em assinaturas sem uso relevante.`,
        bullets: this.bullets(recs, [
          `Reserva atual cobre ${result.metrics.emergencyMonths.toFixed(1)} meses de despesas.`,
          `Taxa de poupança: ${Math.round(result.metrics.savingsRate * 100)}% da renda.`,
          `Oportunidade anual identificada: ${money(result.metrics.unusedSubscriptionAnnual)}.`,
        ]),
        nextAction: { label: 'Abrir finanças', href: '/financas' },
        confidence: 0.91,
        generatedBy: 'DETERMINISTIC',
      };
    }

    if (agent === 'FOCUS_MANAGER') {
      const top = result.briefing.attention
        .slice(0, 3)
        .map((item) => `${item.title} — ${item.reason}`)
        .join(' · ');
      return {
        agent,
        title: result.metrics.overdueTasks
          ? 'Menos itens abertos, mais resultado.'
          : 'Sua atenção está mais protegida do que parece.',
        answer: top
          ? `As três alavancas de hoje são: ${top}. O resto pode esperar sem custo real.`
          : 'Não há urgência legítima hoje. Use o espaço para trabalho profundo, não para preencher a agenda.',
        bullets: this.bullets(ownRecommendations, [
          `${result.briefing.waiting.length} itens foram classificados como "pode esperar".`,
          `${result.metrics.overdueTasks} compromissos estão atrasados.`,
          `${result.metrics.meetingHoursNext7Days.toFixed(1)}h de reuniões nos próximos 7 dias.`,
        ]),
        nextAction: { label: 'Organizar prioridades', href: '/prioridades' },
        confidence: 0.88,
        generatedBy: 'DETERMINISTIC',
      };
    }

    if (agent === 'HABIT_MENTOR') {
      return {
        agent,
        title:
          result.metrics.habitCompletionRate >= 70
            ? 'Sua consistência está sustentando o resto.'
            : 'Sua rotina precisa de uma versão mínima, não de mais força.',
        answer: `Sua consistência está em ${Math.round(result.metrics.habitCompletionRate)}%. Hábitos funcionam quando a menor versão possível cabe em um dia ruim. Ajuste a régua antes de perder a sequência.`,
        bullets: this.bullets(ownRecommendations, [
          `${result.metrics.habitCompletionRate.toFixed(0)}% de conclusão nos últimos 28 dias.`,
          result.briefing.risks.find((risk) => risk.type === 'CONSISTENCY')?.body ??
            'Nenhum colapso de rotina detectado.',
          'Reduza qualquer hábito a uma ação de 2 minutos nesta semana.',
        ]),
        nextAction: { label: 'Ajustar rotina', href: '/rotina' },
        confidence: 0.84,
        generatedBy: 'DETERMINISTIC',
      };
    }

    if (agent === 'OPPORTUNITY_DETECTOR') {
      const opportunity = result.briefing.opportunities[0];
      return {
        agent,
        title: opportunity?.title ?? 'A maior alavancagem está no que você já tem.',
        answer:
          opportunity?.body ??
          'Não encontrei uma oportunidade nova com impacto material. Proteja o que já funciona e revisite em alguns dias.',
        bullets: this.bullets(ownRecommendations, [
          result.briefing.opportunities[1]?.title ?? 'Automatize um aporte ou uma decisão recorrente.',
          result.briefing.highestRoiAction.body,
          'Oportunidades só contam quando viram uma ação nesta semana.',
        ]),
        nextAction: opportunity?.href
          ? { label: 'Explorar oportunidade', href: opportunity.href }
          : { label: 'Ver metas', href: '/metas' },
        confidence: 0.82,
        generatedBy: 'DETERMINISTIC',
      };
    }

    return {
      agent,
      title: 'Sua próxima década é decidida por poucas escolhas repetidas.',
      answer: `Seu Life Score está em ${Math.round(result.scores.life)}. O maior desvio entre o que você quer e o que faz hoje está na execução das metas: ${Math.round(result.metrics.goalPaceGap)} pontos de ritmo. A boa notícia é que o ajuste é pequeno e local.`,
      bullets: this.bullets(ownRecommendations, [
        result.briefing.highestRoiAction.body,
        result.briefing.opportunities[0]?.title ?? 'Mantenha o plano atual por mais uma semana.',
        result.briefing.risks[0]?.title ?? 'Nenhum risco material no radar.',
      ]),
      nextAction,
      confidence: 0.86,
      generatedBy: 'DETERMINISTIC',
    };
  }

  private bullets(recommendations: RecommendationItem[], fallback: string[]): string[] {
    const fromRecommendations = recommendations.slice(0, 2).map((item) => item.body);
    return [...fromRecommendations, ...fallback].slice(0, 3);
  }
}
