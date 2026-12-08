'use client';

import {
  ArrowRight,
  CircleDot,
  Compass,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
  Waypoints,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { MiniScore } from '@/components/ui/score-ring';
import { RefreshButton } from '@/components/ui/refresh-button';
import { cn, formatDate } from '@/lib/utils';
import type {
  LifeGraph,
  LifeGraphNode,
  PriorityItem,
  ScoreMap,
} from '@resolvida/shared';

interface TimelineEntry {
  date: string;
  stats: { nodes?: number; edges?: number } | null;
  version: string;
}

export interface LifeGraphPayload extends LifeGraph {
  scores: ScoreMap;
  metrics: {
    savingsRate: number;
    emergencyMonths: number;
    completionRate: number;
    meetingHoursNext7Days: number;
    unusedSubscriptionAnnual: number;
    habitCompletionRate: number;
    goalPaceGap: number;
    overdueTasks: number;
  };
  priorities: PriorityItem[];
}

const kindMeta: Record<
  string,
  { label: string; color: string; radius: number }
> = {
  SELF: { label: 'Você', color: '#C6A87C', radius: 0 },
  GOAL: { label: 'Metas', color: '#C6A87C', radius: 132 },
  FINANCE: { label: 'Finanças', color: '#7FB69B', radius: 186 },
  HABIT: { label: 'Hábitos', color: '#C98F86', radius: 232 },
  EVENT: { label: 'Eventos', color: '#8BA4C7', radius: 278 },
  RELATIONSHIP: { label: 'Relações', color: '#B9A2D0', radius: 312 },
  TASK: { label: 'Tarefas', color: '#8B9AA8', radius: 340 },
};

const kindOrder = ['GOAL', 'FINANCE', 'HABIT', 'EVENT', 'RELATIONSHIP', 'TASK'];

const kindIcon: Record<string, typeof CircleDot> = {
  SELF: Compass,
  GOAL: Sparkles,
  FINANCE: CircleDot,
  HABIT: CircleDot,
  EVENT: CircleDot,
  RELATIONSHIP: CircleDot,
  TASK: CircleDot,
};

const nodeLabel = (kind: string) => kindMeta[kind]?.label ?? kind;

export function LifeGraphView({
  graph,
  timeline,
}: {
  graph: LifeGraphPayload;
  timeline: TimelineEntry[];
}) {
  const [selectedId, setSelectedId] = useState<string>('self');
  const [hiddenKinds, setHiddenKinds] = useState<string[]>([]);

  const displayedNodes = useMemo(() => {
    const byKind = new Map<string, LifeGraphNode[]>();
    for (const node of graph.nodes) {
      if (node.kind === 'SELF' || hiddenKinds.includes(node.kind)) continue;
      const list = byKind.get(node.kind) ?? [];
      if (list.length < 7) list.push(node);
      byKind.set(node.kind, list);
    }
    const self = graph.nodes.find((node) => node.kind === 'SELF');
    const positioned: Array<LifeGraphNode & { x: number; y: number }> = [];
    if (self) positioned.push({ ...self, x: 400, y: 300 });
    for (const kind of kindOrder) {
      const nodes = byKind.get(kind) ?? [];
      if (nodes.length === 0) continue;
      const radius = kindMeta[kind]?.radius ?? 300;
      nodes.forEach((node, index) => {
        const angle = (index / nodes.length) * Math.PI * 2 - Math.PI / 2 + kindOrder.indexOf(kind) * 0.35;
        positioned.push({
          ...node,
          x: 400 + Math.cos(angle) * radius,
          y: 300 + Math.sin(angle) * radius * 0.72,
        });
      });
    }
    return positioned;
  }, [graph.nodes, hiddenKinds]);

  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const node of displayedNodes) map.set(node.id, { x: node.x, y: node.y });
    return map;
  }, [displayedNodes]);

  const displayedEdges = graph.edges.filter(
    (edge) => positions.has(edge.source) && positions.has(edge.target),
  );

  const selected =
    displayedNodes.find((node) => node.id === selectedId) ?? displayedNodes[0] ?? null;
  const connections = selected
    ? displayedEdges
        .filter((edge) => edge.source === selected.id || edge.target === selected.id)
        .map((edge) => {
          const otherId = edge.source === selected.id ? edge.target : edge.source;
          const other = displayedNodes.find((node) => node.id === otherId);
          return { edge, other };
        })
        .filter((connection) => connection.other)
        .sort((a, b) => b.edge.strength - a.edge.strength)
    : [];

  const topNodes = [...graph.nodes]
    .filter((node) => node.kind !== 'SELF')
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  const toggleKind = (kind: string) => {
    setHiddenKinds((current) =>
      current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind],
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Nós', value: graph.stats.nodes, hint: 'elementos vivos' },
          { label: 'Conexões', value: graph.stats.edges, hint: 'relações mapeadas' },
          { label: 'Densidade', value: graph.stats.density.toFixed(2), hint: 'integração da vida' },
          { label: 'Metas ativas', value: graph.stats.activeGoals, hint: 'em movimento' },
          { label: 'Hábitos', value: graph.stats.trackedHabits, hint: 'em acompanhamento' },
          { label: 'Conexões/nó', value: graph.stats.connectionsPerNode.toFixed(1), hint: 'centralidade média' },
        ].map((stat) => (
          <div key={stat.label} className="surface-subtle px-4 py-3.5">
            <p className="text-[9.5px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
            <p className="mt-1 font-display text-2xl leading-none">{stat.value}</p>
            <p className="mt-1 text-[9.5px] text-muted">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card relative overflow-hidden p-4 sm:p-5 lg:col-span-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(198,168,124,0.06),transparent_55%)]" />
          <div className="relative flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Mapa da sua vida</h2>
              <p className="mt-0.5 text-[10.5px] text-faint">
                Cada nó é algo que você escolheu carregar. Cada linha, uma dependência real.
              </p>
            </div>
            <RefreshButton path="/life-graph/refresh" label="Novo snapshot" busyLabel="Salvando..." />
          </div>

          <div className="relative mt-2 overflow-hidden rounded-2xl border border-line/[0.06] bg-bg/40">
            <svg viewBox="0 0 800 600" className="h-auto w-full" role="img" aria-label="Life Graph">
              <defs>
                <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {[132, 186, 232, 278, 312].map((radius) => (
                <ellipse
                  key={radius}
                  cx="400"
                  cy="300"
                  rx={radius}
                  ry={radius * 0.72}
                  fill="none"
                  stroke="rgb(var(--line) / 0.045)"
                  strokeDasharray="2 6"
                />
              ))}

              {displayedEdges.map((edge) => {
                const source = positions.get(edge.source);
                const target = positions.get(edge.target);
                if (!source || !target) return null;
                const active =
                  selected && (edge.source === selected.id || edge.target === selected.id);
                return (
                  <line
                    key={edge.id}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={active ? '#C6A87C' : 'rgb(var(--line) / 0.12)'}
                    strokeOpacity={active ? 0.55 : 0.25 + edge.strength * 0.3}
                    strokeWidth={active ? 1.4 : 0.8}
                  />
                );
              })}

              {displayedNodes.map((node) => {
                const meta = kindMeta[node.kind] ?? { label: node.kind, color: '#A4A19A', radius: 200 };
                const isSelf = node.kind === 'SELF';
                const isSelected = selected?.id === node.id;
                const radius = isSelf ? 24 : Math.max(5, Math.min(13, 5 + node.weight / 26));
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(node.id)}
                  >
                    <circle
                      r={radius + (isSelected ? 5 : 2)}
                      fill={meta.color}
                      opacity={isSelected ? 0.18 : 0.07}
                    />
                    <circle
                      r={radius}
                      fill={meta.color}
                      opacity={isSelf ? 0.95 : 0.75}
                      filter={isSelected || isSelf ? 'url(#nodeGlow)' : undefined}
                    />
                    {(isSelf || isSelected || radius > 9) && (
                      <text
                        y={radius + 14}
                        textAnchor="middle"
                        fill="rgb(var(--ink))"
                        fontSize={isSelf ? 12 : 9.5}
                        fontWeight={isSelf || isSelected ? 600 : 400}
                        opacity={isSelf ? 1 : 0.82}
                      >
                        {node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {kindOrder.map((kind) => {
              const meta = kindMeta[kind]!;
              const hidden = hiddenKinds.includes(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => toggleKind(kind)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9.5px] transition-all',
                    hidden
                      ? 'border-line/[0.06] text-faint opacity-45'
                      : 'border-line/[0.1] bg-elevated/60 text-muted',
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {meta.label}
                </button>
              );
            })}
            <span className="ml-auto flex items-center gap-1 text-[9px] text-faint">
              <Info className="h-2.5 w-2.5" /> clique em um nó
            </span>
          </div>
        </section>

        <div className="space-y-4 lg:col-span-4">
          <section className="surface-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Foco do grafo</h2>
              {selected && (
                <span
                  className="rounded-full px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-bg"
                  style={{ backgroundColor: kindMeta[selected.kind]?.color ?? '#C6A87C' }}
                >
                  {nodeLabel(selected.kind)}
                </span>
              )}
            </div>
            {selected ? (
              <>
                <p className="mt-2 font-display text-2xl leading-tight tracking-[-0.01em]">
                  {selected.label}
                </p>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[10px] text-faint">
                    <span>peso no Life Graph</span>
                    <span className="font-semibold text-ink">{Math.round(selected.weight)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, selected.weight)}%`,
                        backgroundColor: kindMeta[selected.kind]?.color ?? '#C6A87C',
                      }}
                    />
                  </div>
                </div>
                <div className="mt-4 border-t border-line/[0.06] pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
                    Conexões ({connections.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {connections.slice(0, 6).map(({ edge, other }) =>
                      other ? (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedId(other.id)}
                          className="flex w-full items-center gap-2 text-left"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: kindMeta[other.kind]?.color ?? '#C6A87C' }}
                          />
                          <span className="min-w-0 flex-1 truncate text-[10.5px] text-muted">{other.label}</span>
                          <span className="text-[9px] text-faint">{edge.label}</span>
                          <span className="h-1 w-6 overflow-hidden rounded-full bg-line/10">
                            <span
                              className="block h-full rounded-full bg-gold/60"
                              style={{ width: `${Math.min(100, edge.strength * 100)}%` }}
                            />
                          </span>
                        </button>
                      ) : null,
                    )}
                    {connections.length === 0 && (
                      <p className="text-[10px] text-faint">
                        Este nó ainda não tem conexões fortes. A engine vai sugerir uma ligação na próxima análise.
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-3 text-[11px] text-faint">Selecione um nó para explorar.</p>
            )}
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold">Dimensões</h2>
            <div className="mt-3 space-y-2.5">
              <MiniScore value={graph.scores.financial} label="Financeiro" />
              <MiniScore value={graph.scores.productivity} label="Produtividade" />
              <MiniScore value={graph.scores.focus} label="Foco" />
              <MiniScore value={graph.scores.goalProgress} label="Metas" />
              <MiniScore value={graph.scores.consistency} label="Consistência" />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line/[0.06] pt-3">
              <span className="text-[10px] text-faint">Life Score</span>
              <span className="font-display text-2xl leading-none">{Math.round(graph.scores.life)}</span>
            </div>
          </section>

          <div className="rounded-2xl border border-gold/15 bg-gold/[0.05] p-4">
            <div className="flex items-center gap-2">
              <Waypoints className="h-3.5 w-3.5 text-gold" />
              <p className="text-[11px] font-semibold text-ink">Leitura do grafo</p>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
              {graph.stats.density < 0.15
                ? 'Seu grafo tem poucas conexões. Metas isoladas raramente sobrevivem — conecte cada uma a um hábito e a uma decisão financeira.'
                : 'Seu grafo está bem conectado. As decisões de uma área estão sustentando as outras — proteja esta coerência.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold">Nós mais influentes</h2>
          <p className="mt-0.5 text-[11px] text-faint">O que mais puxa o resto da sua vida agora.</p>
          <div className="mt-4 space-y-3">
            {topNodes.map((node, index) => (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                className="flex w-full items-center gap-3 text-left"
              >
                <span className="w-4 font-display text-lg leading-none text-faint/50">{index + 1}</span>
                <span
                  className="h-6 w-1 rounded-full"
                  style={{ backgroundColor: kindMeta[node.kind]?.color ?? '#C6A87C' }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">{node.label}</p>
                  <p className="text-[9.5px] text-faint">{nodeLabel(node.kind)}</p>
                </div>
                <span className="text-[10px] font-semibold text-muted">{Math.round(node.weight)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="surface-card p-5 lg:col-span-4">
          <h2 className="text-sm font-semibold">Prioridades conectadas</h2>
          <p className="mt-0.5 text-[11px] text-faint">O grafo já decidiu o que vem primeiro.</p>
          <div className="mt-4 space-y-2.5">
            {graph.priorities.map((priority, index) => (
              <Link
                key={priority.id}
                href={priority.href}
                className="flex items-start gap-2.5 rounded-xl p-2 transition-colors hover:bg-elevated/50"
              >
                <span className="font-display text-lg leading-none text-faint/50">0{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">{priority.title}</p>
                  <p className="text-[9.5px] text-faint">{priority.impact}</p>
                </div>
                <ArrowRight className="h-3 w-3 shrink-0 text-faint" />
              </Link>
            ))}
            {graph.priorities.length === 0 && (
              <p className="text-[11px] text-faint">Nenhuma prioridade crítica agora.</p>
            )}
          </div>
        </section>

        <section className="surface-card p-5 lg:col-span-3">
          <h2 className="text-sm font-semibold">Snapshots</h2>
          <p className="mt-0.5 text-[11px] text-faint">A memória do seu grafo.</p>
          <div className="mt-4 space-y-2">
            {timeline.slice(-6).reverse().map((entry) => (
              <div key={`${entry.date}-${entry.version}`} className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-muted">
                  {formatDate(entry.date, { day: '2-digit', month: 'short' })}
                </span>
                <span className="text-[9.5px] text-faint">
                  {entry.stats?.nodes ?? 0} nós · {entry.stats?.edges ?? 0} conexões
                </span>
              </div>
            ))}
            {timeline.length === 0 && (
              <p className="text-[10px] text-faint">
                Nenhum snapshot salvo. Toque em “Novo snapshot” para começar o histórico.
              </p>
            )}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-line/[0.06] bg-elevated/30 p-2.5">
            <Loader2 className="h-3 w-3 text-faint" />
            <p className="text-[9px] leading-relaxed text-faint">
              Snapshot automático às 5h, antes do briefing diário.
            </p>
          </div>
        </section>
      </div>

      <p className="flex items-center justify-center gap-2 text-[10px] text-faint">
        <RefreshCw className="h-3 w-3" /> O Life Graph é recalculado a partir de tarefas, metas, hábitos,
        finanças, calendário e perfil.
      </p>
    </div>
  );
}
