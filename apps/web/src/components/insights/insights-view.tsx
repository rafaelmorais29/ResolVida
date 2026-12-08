'use client';

import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { MiniScore } from '@/components/ui/score-ring';
import { RefreshButton } from '@/components/ui/refresh-button';
import { api, ApiError } from '@/lib/api';
import {
  agentAccent,
  agentLabel,
  cn,
  formatDate,
  insightLabel,
  plural,
  severityTone,
} from '@/lib/utils';
import type { AgentAnswer, AgentId, ScoreMap } from '@resolvida/shared';

interface Insight {
  id: string;
  type: string;
  severity: string;
  title: string;
  body: string;
  status: string;
  data?: { href?: string; metric?: string } | null;
  createdAt: string;
}

interface Recommendation {
  id: string;
  agent: string;
  title: string;
  body: string;
  rationale: string;
  expectedImpact: string;
  effort: string;
  confidence: number;
  score: number;
  status: string;
  metadata?: { href?: string; actionLabel?: string } | null;
  createdAt: string;
}

interface AgentSummary {
  id: AgentId;
  name: string;
  role: string;
  accent: string;
  description: string;
  headline: string;
  summary: string;
  confidence: number;
}

interface HistoryPoint {
  date: string;
  life: number;
  financial: number;
  productivity: number;
  focus: number;
  goalProgress: number;
  consistency: number;
}

export interface InsightsPayload {
  scores: ScoreMap;
  insights: Insight[];
  recommendations: Recommendation[];
  history: HistoryPoint[];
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

const effortLabel: Record<string, string> = {
  LOW: 'esforço baixo',
  MEDIUM: 'esforço médio',
  HIGH: 'esforço alto',
};

const scoreLabels: Array<{ key: keyof ScoreMap; label: string }> = [
  { key: 'financial', label: 'Financeiro' },
  { key: 'productivity', label: 'Produtividade' },
  { key: 'focus', label: 'Foco' },
  { key: 'goalProgress', label: 'Metas' },
  { key: 'consistency', label: 'Consistência' },
];

export function InsightsView({
  initial,
  agents,
}: {
  initial: InsightsPayload;
  agents: AgentSummary[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<'insights' | 'recommendations' | 'council' | 'evolution'>('insights');
  const [insights, setInsights] = useState(initial.insights);
  const [recommendations, setRecommendations] = useState(initial.recommendations);
  const [activeAgent, setActiveAgent] = useState<AgentSummary | null>(null);
  const [answer, setAnswer] = useState<AgentAnswer | null>(null);
  const [loadingAgent, setLoadingAgent] = useState(false);
  const [runningAi, setRunningAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const visibleInsights = insights.filter((insight) => insight.status !== 'DISMISSED');
  const visibleRecommendations = recommendations.filter((rec) => rec.status !== 'DISMISSED');
  const openCount = visibleInsights.filter((insight) => insight.status === 'NEW').length;

  const updateInsight = async (insight: Insight, status: 'SEEN' | 'ACTED' | 'DISMISSED') => {
    setPendingId(insight.id);
    try {
      await api.patch(`/insights/${insight.id}`, { status });
      setInsights((current) =>
        status === 'DISMISSED'
          ? current.filter((item) => item.id !== insight.id)
          : current.map((item) => (item.id === insight.id ? { ...item, status } : item)),
      );
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const updateRecommendation = async (
    recommendation: Recommendation,
    status: 'ACCEPTED' | 'DISMISSED' | 'DONE',
  ) => {
    setPendingId(recommendation.id);
    try {
      await api.patch(`/insights/recommendations/${recommendation.id}`, { status });
      setRecommendations((current) =>
        status === 'DISMISSED'
          ? current.filter((item) => item.id !== recommendation.id)
          : current.map((item) =>
              item.id === recommendation.id ? { ...item, status } : item,
            ),
      );
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const openAgent = async (agent: AgentSummary) => {
    setActiveAgent(agent);
    setAnswer(null);
    setError(null);
    setLoadingAgent(true);
    try {
      const result = await api.get<AgentAnswer>(`/ai/agents/${agent.id}`);
      setAnswer(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível carregar o conselheiro.');
    } finally {
      setLoadingAgent(false);
    }
  };

  const runAgent = async () => {
    if (!activeAgent) return;
    setRunningAi(true);
    setError(null);
    try {
      const result = await api.post<AgentAnswer>(`/ai/agents/${activeAgent.id}/run`);
      setAnswer(result);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'A IA não respondeu agora. A leitura determinística segue válida.');
    } finally {
      setRunningAi(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="surface-card flex flex-col justify-center p-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
              Life Score
            </span>
            <span className="ml-auto text-[10px] text-sage">
              <TrendingUp className="mr-1 inline h-3 w-3" />
              vivo
            </span>
          </div>
          <div className="mt-2 flex items-end gap-3">
            <span className="font-display text-5xl leading-none tracking-[-0.03em]">
              {Math.round(initial.scores.life)}
            </span>
            <span className="mb-1 text-[10px] leading-relaxed text-muted">
              saúde integrada
              <br />
              de vida
            </span>
          </div>
        </div>
        <div className="surface-card p-4 lg:col-span-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
            Dimensões
          </p>
          <div className="mt-2.5 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {scoreLabels.map((score) => (
              <MiniScore key={score.key} value={initial.scores[score.key]} label={score.label} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-line/[0.08] bg-elevated/40 p-1">
          {[
            { key: 'insights' as const, label: 'Sinais', count: visibleInsights.length },
            { key: 'recommendations' as const, label: 'Recomendações', count: visibleRecommendations.length },
            { key: 'council' as const, label: 'Conselho', count: agents.length },
            { key: 'evolution' as const, label: 'Evolução', count: initial.history.length },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all',
                tab === item.key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
              )}
            >
              {item.label} <span className="text-[9px] text-faint">{item.count}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {openCount > 0 && (
            <span className="chip border-gold/20 bg-gold/[0.06] text-gold">
              {openCount} {plural(openCount, 'sinal novo', 'sinais novos')}
            </span>
          )}
          <RefreshButton label="Recalcular sinais" />
        </div>
      </div>

      {tab === 'insights' && (
        <section className="grid gap-3 md:grid-cols-2">
          {visibleInsights.map((insight) => (
            <article key={insight.id} className="surface-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide',
                    severityTone(insight.severity),
                  )}
                >
                  {insightLabel(insight.type)}
                </span>
                <span className="text-[9px] text-faint">
                  {formatDate(insight.createdAt, { day: '2-digit', month: 'short' })}
                </span>
              </div>
              <h3 className="mt-3 text-pretty font-display text-xl leading-tight tracking-[-0.01em]">
                {insight.title}
              </h3>
              <p className="mt-1.5 flex-1 text-[11px] leading-relaxed text-muted">{insight.body}</p>
              {insight.data?.metric && (
                <p className="mt-2 text-[11px] font-semibold text-ink">{insight.data.metric}</p>
              )}
              <div className="mt-4 flex items-center gap-1.5 border-t border-line/[0.06] pt-3">
                {insight.data?.href && (
                  <Link href={insight.data.href} className="btn-secondary h-7 px-2.5 text-[10px]">
                    Investigar <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => updateInsight(insight, 'ACTED')}
                  disabled={pendingId === insight.id || insight.status === 'ACTED'}
                  className="btn-ghost h-7 px-2 text-[10px]"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {insight.status === 'ACTED' ? 'Resolvido' : 'Marquei como resolvido'}
                </button>
                <button
                  type="button"
                  onClick={() => updateInsight(insight, 'DISMISSED')}
                  disabled={pendingId === insight.id}
                  className="btn-ghost ml-auto h-7 px-2 text-[10px] hover:text-rose"
                  aria-label="Dispensar insight"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </article>
          ))}
          {visibleInsights.length === 0 && (
            <div className="surface-card md:col-span-2">
              <EmptyState
                icon={<Sparkles className="h-4 w-4" />}
                title="Nenhum sinal pendente"
                description="Seu Life Graph não encontrou desvios relevantes agora. Recalcule após registrar novas decisões."
                action={<RefreshButton label="Analisar de novo" />}
              />
            </div>
          )}
        </section>
      )}

      {tab === 'recommendations' && (
        <section className="space-y-3">
          {visibleRecommendations.map((recommendation) => {
            const accent = agentAccent(recommendation.agent);
            const done = recommendation.status === 'DONE';
            return (
              <article
                key={recommendation.id}
                className={cn('surface-card p-5 transition-opacity', done && 'opacity-60')}
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="flex items-start gap-3 sm:w-52 sm:shrink-0">
                    <span className="mt-1 h-8 w-1 rounded-full" style={{ backgroundColor: accent }} />
                    <div>
                      <p className="text-[11px] font-semibold text-ink">{agentLabel(recommendation.agent)}</p>
                      <p className="mt-0.5 text-[9.5px] capitalize text-faint">
                        {recommendation.effort ? effortLabel[recommendation.effort] ?? recommendation.effort : ''}
                      </p>
                      <p className="mt-2 text-[9.5px] text-faint">
                        {Math.round(recommendation.confidence * 100)}% de confiança
                      </p>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold leading-snug text-ink">{recommendation.title}</h3>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{recommendation.body}</p>
                    <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
                      <span className="font-medium text-muted">Por quê:</span> {recommendation.rationale}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="chip border-sage/20 bg-sage/[0.06] py-1 text-[9.5px] text-sage">
                        {recommendation.expectedImpact}
                      </span>
                      {recommendation.metadata?.href && (
                        <Link href={recommendation.metadata.href} className="btn-ghost h-7 text-[10px]">
                          {recommendation.metadata.actionLabel ?? 'Abrir'} <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateRecommendation(recommendation, 'ACCEPTED')}
                          disabled={pendingId === recommendation.id || recommendation.status === 'ACCEPTED'}
                          className="btn-secondary h-7 px-2.5 text-[10px]"
                        >
                          <ThumbsUp className="h-3 w-3" />
                          {recommendation.status === 'ACCEPTED' ? 'Aceita' : 'Aceitar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRecommendation(recommendation, 'DONE')}
                          disabled={pendingId === recommendation.id || done}
                          className="btn-secondary h-7 px-2.5 text-[10px]"
                        >
                          <Check className="h-3 w-3" /> Concluir
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRecommendation(recommendation, 'DISMISSED')}
                          disabled={pendingId === recommendation.id}
                          className="btn-ghost h-7 px-2 text-[10px] hover:text-rose"
                          aria-label="Dispensar recomendação"
                        >
                          <ThumbsDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
          {visibleRecommendations.length === 0 && (
            <div className="surface-card">
              <EmptyState
                icon={<CheckCircle2 className="h-4 w-4" />}
                title="Nenhuma recomendação em aberto"
                description="O conselho não recomenda por recomendar. Quando houver alavancagem real, ela aparece aqui."
                action={<RefreshButton label="Recalcular conselho" />}
              />
            </div>
          )}
        </section>
      )}

      {tab === 'council' && (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => openAgent(agent)}
              className="surface-card group flex flex-col p-5 text-left transition-all hover:-translate-y-0.5 hover:border-line/20"
            >
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-6 rounded-full" style={{ backgroundColor: agent.accent }} />
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
                  {agent.role}
                </span>
                <span className="ml-auto text-[9px] text-faint">
                  {Math.round(agent.confidence * 100)}%
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink">{agent.name}</h3>
              <p className="mt-2 flex-1 font-display text-lg leading-snug tracking-[-0.01em] text-ink">
                {agent.headline}
              </p>
              <p className="mt-2 line-clamp-3 text-[10.5px] leading-relaxed text-muted">{agent.summary}</p>
              <span className="mt-3 flex items-center gap-1 text-[10px] font-semibold text-gold">
                Ouvir conselheiro <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </section>
      )}

      {tab === 'evolution' && (
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="surface-card p-5 lg:col-span-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Evolução dos scores</h2>
                <p className="mt-0.5 text-[11px] text-faint">
                  {initial.history.length} {plural(initial.history.length, 'registro', 'registros')} · quanto mais
                  estável, melhor
                </p>
              </div>
              <div className="flex items-center gap-3 text-[9px]">
                <span className="flex items-center gap-1.5 text-muted">
                  <span className="h-1.5 w-4 rounded-full bg-gold" /> Life
                </span>
                <span className="flex items-center gap-1.5 text-muted">
                  <span className="h-1.5 w-4 rounded-full bg-sage" /> Financeiro
                </span>
                <span className="flex items-center gap-1.5 text-muted">
                  <span className="h-1.5 w-4 rounded-full bg-slate" /> Consistência
                </span>
              </div>
            </div>
            <div className="mt-4">
              <TrendChart history={initial.history} />
            </div>
          </div>

          <div className="surface-card p-5 lg:col-span-4">
            <h2 className="text-sm font-semibold">Métricas do Life Graph</h2>
            <p className="mt-0.5 text-[11px] text-faint">Fatias que compõem a leitura.</p>
            <div className="mt-4 space-y-2.5">
              {[
                { label: 'Taxa de conclusão de tarefas', value: `${Math.round(initial.metrics.completionRate * 100)}%` },
                { label: 'Consistência de hábitos', value: `${Math.round(initial.metrics.habitCompletionRate)}%` },
                { label: 'Reuniões nos próximos 7 dias', value: `${initial.metrics.meetingHoursNext7Days.toFixed(1)}h` },
                { label: 'Tarefas atrasadas', value: String(initial.metrics.overdueTasks) },
                { label: 'Gap de ritmo das metas', value: `${Math.round(initial.metrics.goalPaceGap)} pts` },
                { label: 'Assinaturas sem uso', value: `R$ ${Math.round(initial.metrics.unusedSubscriptionAnnual)}/ano` },
              ].map((metric) => (
                <div key={metric.label} className="flex items-center justify-between gap-3 border-b border-line/[0.05] pb-2 last:border-0">
                  <span className="text-[10.5px] text-muted">{metric.label}</span>
                  <span className="text-[11px] font-semibold text-ink">{metric.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Dialog
        open={Boolean(activeAgent)}
        onClose={() => {
          setActiveAgent(null);
          setAnswer(null);
          setError(null);
        }}
        title={activeAgent?.name ?? 'Conselheiro'}
        description={activeAgent?.description}
        wide
      >
        {loadingAgent ? (
          <div className="flex flex-col items-center gap-3 py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gold" />
            <p className="text-xs text-muted">Lendo seu Life Graph...</p>
          </div>
        ) : answer ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-line/[0.08] bg-elevated/40 p-4">
              <p className="font-display text-2xl leading-tight tracking-[-0.01em]">{answer.title}</p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{answer.answer}</p>
            </div>
            <div className="space-y-2">
              {answer.bullets.map((bullet, index) => (
                <div key={index} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gold/10 text-[8px] font-semibold text-gold">
                    {index + 1}
                  </span>
                  <p className="text-[11px] leading-relaxed text-muted">{bullet}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line/[0.06] pt-4">
              <div className="flex items-center gap-2 text-[9.5px] text-faint">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                {answer.generatedBy === 'OPENAI' ? 'Enriquecido por IA' : 'Leitura determinística'} ·{' '}
                {Math.round(answer.confidence * 100)}% confiança
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={runAgent}
                  disabled={runningAi}
                  className="btn-secondary h-8 px-3 text-[10.5px]"
                >
                  {runningAi ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3 text-gold" />
                  )}
                  Aprofundar com IA
                </button>
                <Link href={answer.nextAction.href} className="btn-primary h-8 px-3 text-[10.5px]">
                  {answer.nextAction.label} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
            {error && <p className="text-[10px] text-rose">{error}</p>}
          </div>
        ) : (
          <div className="space-y-3 py-4">
            <p className="text-xs text-muted">{error ?? 'Não foi possível carregar agora.'}</p>
            <button
              type="button"
              onClick={() => activeAgent && openAgent(activeAgent)}
              className="btn-secondary h-9 px-4 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Tentar novamente
            </button>
          </div>
        )}
      </Dialog>

      <p className="flex items-center justify-center gap-2 text-center text-[10px] text-faint">
        <Clock3 className="h-3 w-3" />
        A IA enriquece a leitura; a engine determinística continua sendo a fonte da verdade.
      </p>
    </div>
  );
}

function TrendChart({ history }: { history: HistoryPoint[] }) {
  const width = 640;
  const height = 220;
  const paddingX = 12;
  const paddingY = 16;
  const points = history.length > 0 ? history : [];
  const x = (index: number) =>
    paddingX + (points.length <= 1 ? 0 : (index / (points.length - 1)) * (width - paddingX * 2));
  const y = (value: number) => height - paddingY - (value / 100) * (height - paddingY * 2);
  const line = (key: keyof HistoryPoint) =>
    points
      .map((point, index) => `${x(index)},${y(Number(point[key]) || 0)}`)
      .join(' ');
  const area = `0,${height - paddingY} ${line('life')} ${width},${height - paddingY}`;

  if (points.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-line/10">
        <p className="text-[11px] text-faint">Ainda não há histórico suficiente. Recalcule por alguns dias.</p>
      </div>
    );
  }

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Evolução dos scores">
        {[25, 50, 75].map((grid) => (
          <line
            key={grid}
            x1={paddingX}
            y1={y(grid)}
            x2={width - paddingX}
            y2={y(grid)}
            stroke="rgb(var(--line) / 0.07)"
            strokeDasharray="3 4"
          />
        ))}
        <polygon points={area} fill="rgb(var(--gold) / 0.07)" />
        <polyline points={line('life')} fill="none" stroke="rgb(var(--gold))" strokeWidth="2.2" strokeLinejoin="round" />
        <polyline points={line('financial')} fill="none" stroke="rgb(var(--sage))" strokeWidth="1.6" strokeLinejoin="round" />
        <polyline points={line('consistency')} fill="none" stroke="rgb(var(--slate))" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <div className="mt-1 flex justify-between text-[9px] text-faint">
        <span>{formatDate(points[0]!.date, { day: '2-digit', month: 'short' })}</span>
        <span>hoje</span>
      </div>
    </div>
  );
}
