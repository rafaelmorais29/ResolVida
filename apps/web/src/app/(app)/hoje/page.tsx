import type { Metadata } from 'next';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Compass,
  Flame,
  Goal,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { HabitQuickList } from '@/components/today/habit-quick-list';
import { MiniScore, ScoreRing } from '@/components/ui/score-ring';
import { RefreshButton } from '@/components/ui/refresh-button';
import { SectionHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';
import {
  categoryLabel,
  cn,
  eventKindLabel,
  formatCurrency,
  formatLongDate,
  formatTime,
  insightLabel,
  priorityKindLabel,
  relativeDue,
  severityTone,
} from '@/lib/utils';
import type { DashboardData, PriorityItem } from '@resolvida/shared';

export const dynamic = 'force-dynamic';

const kindIcon: Record<string, typeof Target> = {
  TASK: Target,
  EVENT_PREP: CalendarClock,
  GOAL: Goal,
  SUBSCRIPTION: CircleDollarSign,
  HABIT: Flame,
  FINANCE: Wallet,
};

function PriorityRow({ item, index }: { item: PriorityItem; index: number }) {
  const Icon = kindIcon[item.kind] ?? Target;
  return (
    <Link
      href={item.href}
      className="group relative flex gap-4 rounded-2xl border border-line/[0.06] bg-elevated/35 p-4 transition-all hover:border-line/[0.14] hover:bg-elevated/70"
    >
      <div className="flex flex-col items-center">
        <span className="font-display text-2xl leading-none text-faint/60">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="mt-2 h-full w-px bg-line/[0.08]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line/10 bg-surface/70 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">
            <Icon className="h-2.5 w-2.5" /> {priorityKindLabel(item.kind)}
          </span>
          {item.deadline && (
            <span className="inline-flex items-center gap-1 text-[10px] text-gold">
              <Clock3 className="h-2.5 w-2.5" /> {relativeDue(item.deadline)}
            </span>
          )}
        </div>
        <p className="mt-2 text-[15px] font-semibold leading-snug text-ink">{item.title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{item.reason}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          <span className="text-[10.5px] font-medium text-faint">{item.impact}</span>
          <span
            className="ml-auto flex h-1.5 w-16 overflow-hidden rounded-full bg-line/10"
            title={`Score de prioridade ${Math.round(item.score)}`}
          >
            <span
              className="h-full rounded-full"
              style={{ width: `${Math.min(100, item.score)}%`, backgroundColor: item.accent }}
            />
          </span>
        </div>
      </div>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
    </Link>
  );
}

export const metadata: Metadata = {
  title: 'Hoje',
};

export default async function HojePage() {
  const data = await serverApi.get<DashboardData>('/dashboard');
  const { briefing, profile } = data;
  const firstName = profile.name.split(' ')[0] ?? profile.name;
  const todayKey = new Date().toDateString();
  const todaysEvents = data.events
    .filter((event) => new Date(event.startsAt).toDateString() === todayKey)
    .slice(0, 5);
  const upcomingEvents = data.events
    .filter((event) => new Date(event.startsAt).toDateString() !== todayKey)
    .slice(0, 4);
  const attention = briefing.attention.slice(0, 3);
  const activeGoals = data.goals.filter((goal) => goal.status === 'ACTIVE').length;
  const openTasks = data.tasks.filter((task) => task.status !== 'DONE').length;
  const delta = briefing.scoreDelta?.life ?? 0;
  const habitDone = data.habits.filter((habit) => habit.checkedToday).length;

  return (
    <div className="space-y-7 animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2 capitalize">{formatLongDate(new Date())}</p>
          <h1 className="font-display text-4xl leading-[1.02] tracking-[-0.025em] sm:text-[46px]">
            {briefing.greeting}, {firstName}.
          </h1>
          <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted">
            {briefing.headline}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-[10px] text-faint md:block">
            Atualizado {formatTime(briefing.generatedAt)}
          </span>
          <RefreshButton />
          <Link href="/resolver" className="btn-secondary">
            Resolver um problema <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 sm:p-6 lg:col-span-8">
          <SectionHeader
            title="As três coisas que realmente importam hoje"
            hint="Priorizadas pelo impacto no seu Life Graph — não pela urgência de quem grita mais alto."
            action={
              <Link href="/prioridades" className="btn-ghost h-8 text-[11px]">
                Ver todas <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="mt-4 space-y-2.5">
            {attention.length === 0 ? (
              <div className="rounded-2xl border border-sage/20 bg-sage/[0.06] p-6 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 text-sm font-semibold text-ink">Nada exige você agora.</p>
                <p className="mt-1 text-xs text-muted">
                  Proteja o espaço. Trabalho profundo é a prioridade quando não há incêndio.
                </p>
              </div>
            ) : (
              attention.map((item, index) => (
                <PriorityRow key={item.id} item={item} index={index} />
              ))
            )}
          </div>
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line/[0.06] bg-surface/40 p-3">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
            <p className="text-[11px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">Como ler isto:</span> cada item responde “o que
              muda meu futuro se eu fizer isso hoje?”. O resto foi deliberadamente escondido.
            </p>
          </div>
        </section>

        <section className="surface-card relative overflow-hidden p-5 sm:p-6 lg:col-span-4">
          <div className="absolute -right-14 -top-14 h-40 w-40 rounded-full bg-gold/[0.08] blur-3xl" />
          <SectionHeader title="Life Score" hint="A saúde integrada da sua vida hoje." />
          <div className="mt-5 flex items-center gap-5">
            <ScoreRing score={briefing.scores.life} size={126} stroke={9} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {delta >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5 text-sage" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-rose" />
                )}
                <span className={cn('text-xs font-semibold', delta >= 0 ? 'text-sage' : 'text-rose')}>
                  {delta > 0 ? '+' : ''}
                  {delta} pts
                </span>
                <span className="text-[10px] text-faint">vs. ontem</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {briefing.scores.life >= 75
                  ? 'Sua vida está coerente com o que você diz querer. Proteja o que funciona.'
                  : briefing.scores.life >= 55
                    ? 'Há direção, mas também vazamentos. Um ajuste pequeno muda o trimestre.'
                    : 'A base está frágil. Menos iniciativas, mais repetição do essencial.'}
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-2.5 border-t border-line/[0.06] pt-4">
            <MiniScore value={briefing.scores.financial} label="Financeiro" />
            <MiniScore value={briefing.scores.productivity} label="Produtividade" />
            <MiniScore value={briefing.scores.focus} label="Foco" />
            <MiniScore value={briefing.scores.goalProgress} label="Metas" />
            <MiniScore value={briefing.scores.consistency} label="Consistência" />
          </div>
        </section>
      </div>

      <section className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-br from-gold/[0.13] via-gold/[0.05] to-transparent p-5 sm:p-6">
        <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-gold/[0.1] blur-[70px]" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10">
            <Zap className="h-5 w-5 text-gold" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              A alavancagem de hoje
            </p>
            <p className="mt-1.5 font-display text-2xl leading-tight tracking-[-0.01em]">
              {briefing.highestRoiAction.title}
            </p>
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-muted">
              {briefing.highestRoiAction.body}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <span className="chip border-gold/25 bg-gold/10 text-gold">
              {briefing.highestRoiAction.expectedValue}
            </span>
            <Link
              href={briefing.highestRoiAction.href}
              className="btn-primary h-9 px-4 text-xs"
            >
              Agir agora <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-5 lg:col-span-5">
          <SectionHeader
            title="Sua agenda de hoje"
            hint={`${todaysEvents.length} ${todaysEvents.length === 1 ? 'compromisso' : 'compromissos'} · próxima janela de foco protegida`}
            action={
              <Link href="/calendario" className="btn-ghost h-8 text-[11px]">
                Calendário <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="mt-4 space-y-1">
            {todaysEvents.length === 0 && (
              <div className="rounded-xl border border-dashed border-line/10 px-4 py-7 text-center">
                <p className="text-xs font-medium text-ink">Nenhum compromisso hoje.</p>
                <p className="mt-1 text-[11px] text-muted">
                  Um dia livre é um ativo. Escolha onde investir a atenção.
                </p>
              </div>
            )}
            {todaysEvents.map((event) => {
              const live =
                new Date(event.startsAt).getTime() <= Date.now() &&
                new Date(event.endsAt).getTime() >= Date.now();
              return (
                <div key={event.id} className="flex gap-3 rounded-xl px-1.5 py-2.5">
                  <div className="w-11 shrink-0 pt-0.5 text-right">
                    <p className="text-[11px] font-semibold text-ink">{formatTime(event.startsAt)}</p>
                    <p className="text-[9px] text-faint">{formatTime(event.endsAt)}</p>
                  </div>
                  <span
                    className={cn(
                      'mt-1 w-[3px] shrink-0 rounded-full',
                      live ? 'bg-gold' : 'bg-line/15',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">{event.title}</p>
                    <p className="mt-0.5 truncate text-[10px] text-faint">
                      {eventKindLabel(event.kind)}
                      {event.location ? ` · ${event.location}` : ''}
                    </p>
                  </div>
                  {live && (
                    <span className="self-center rounded-full bg-gold/15 px-2 py-0.5 text-[9px] font-semibold text-gold">
                      agora
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {upcomingEvents.length > 0 && (
            <div className="mt-3 border-t border-line/[0.06] pt-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                Depois
              </p>
              {upcomingEvents.slice(0, 2).map((event) => (
                <div key={event.id} className="flex items-center gap-2 py-1.5">
                  <span className="text-[10px] tabular-nums text-faint">
                    {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(
                      new Date(event.startsAt),
                    )}
                  </span>
                  <span className="flex-1 truncate text-[11px] text-muted">{event.title}</span>
                  <span className="text-[10px] text-faint">{formatTime(event.startsAt)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card p-5 lg:col-span-4">
          <SectionHeader
            title="Sua rotina mínima"
            hint={`${habitDone} de ${data.habits.length} concluídos hoje`}
            action={
              <Link href="/rotina" className="btn-ghost h-8 text-[11px]">
                Rotina <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="mt-4">
            <HabitQuickList habits={data.habits} />
          </div>
          <div className="mt-4 rounded-xl border border-line/[0.06] bg-surface/40 p-3">
            <div className="flex items-center justify-between text-[10px] text-faint">
              <span>Consistência hoje</span>
              <span className="font-semibold text-ink">
                {data.habits.length ? Math.round((habitDone / data.habits.length) * 100) : 0}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/10">
              <div
                className="h-full rounded-full bg-sage transition-[width] duration-700"
                style={{
                  width: `${data.habits.length ? (habitDone / data.habits.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        </section>

        <section className="surface-card p-5 lg:col-span-3">
          <SectionHeader title="Saúde financeira" hint="Últimos 30 dias" />
          <div className="mt-4">
            <p className="font-display text-3xl leading-none tracking-[-0.02em]">
              {formatCurrency(data.finances.monthlySavings, { compact: true })}
            </p>
            <p className="mt-1 text-[10px] text-faint">de margem mensal</p>
            <div className="mt-3 flex items-center gap-1.5">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  data.finances.savingsRate >= 0.2
                    ? 'bg-sage/12 text-sage'
                    : 'bg-gold/12 text-gold',
                )}
              >
                {Math.round(data.finances.savingsRate * 100)}% de poupança
              </span>
            </div>
          </div>
          <div className="mt-4 space-y-2 border-t border-line/[0.06] pt-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-faint">Entradas</span>
              <span className="font-semibold text-sage">
                {formatCurrency(data.finances.monthlyIncome, { compact: true })}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-faint">Custo de vida</span>
              <span className="font-semibold text-ink">
                {formatCurrency(data.finances.monthlyBurn, { compact: true })}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-faint">Assinaturas</span>
              <span className="font-semibold text-ink">
                {data.finances.subscriptions.length} ativas
              </span>
            </div>
          </div>
          {data.finances.expensesByCategory.slice(0, 3).map((category) => (
            <div key={category.category} className="mt-2.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-muted">{categoryLabel(category.category)}</span>
                <span className="text-faint">{category.percentage}%</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-line/[0.07]">
                <div
                  className="h-full rounded-full bg-slate/70"
                  style={{ width: `${category.percentage}%` }}
                />
              </div>
            </div>
          ))}
          <Link href="/financas" className="btn-ghost mt-3 h-8 w-full text-[11px]">
            Abrir finanças <ArrowRight className="h-3 w-3" />
          </Link>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="surface-card p-5">
          <SectionHeader
            title="Oportunidades detectadas"
            hint="Onde o retorno é maior do que o esforço."
            action={
              <Link href="/insights" className="btn-ghost h-8 text-[11px]">
                Insights <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="mt-4 space-y-2">
            {briefing.opportunities.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                href={item.href ?? '/insights'}
                className="group flex items-start gap-3 rounded-xl border border-line/[0.05] p-3 transition-colors hover:border-sage/25 hover:bg-sage/[0.04]"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sage/10">
                  <Lightbulb className="h-3.5 w-3.5 text-sage" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">
                    {item.body}
                  </p>
                </div>
                {item.metric && (
                  <span className="shrink-0 text-[10px] font-semibold text-sage">{item.metric}</span>
                )}
              </Link>
            ))}
            {briefing.opportunities.length === 0 && (
              <p className="py-6 text-center text-xs text-faint">
                Nenhuma oportunidade material nova. Proteja o que já funciona.
              </p>
            )}
          </div>
        </section>

        <section className="surface-card p-5">
          <SectionHeader
            title="Riscos no radar"
            hint="O que pode custar caro se continuar invisível."
            action={
              <Link href="/insights" className="btn-ghost h-8 text-[11px]">
                Ver plano <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="mt-4 space-y-2">
            {briefing.risks.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-line/[0.05] p-3"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose/10">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-ink">{item.title}</p>
                    <span
                      className={cn(
                        'rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide',
                        severityTone(item.severity),
                      )}
                    >
                      {insightLabel(item.type)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
            {briefing.risks.length === 0 && (
              <p className="py-6 text-center text-xs text-faint">
                Nenhum risco material no radar. Mantenha o plano.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="surface-card p-5">
        <SectionHeader
          title="Seu conselho de inteligência"
          hint="Cinco perspectivas sobre os mesmos fatos. Nenhuma delas decide por você."
          action={
            <Link href="/insights" className="btn-secondary h-9 px-3.5 text-xs">
              <Compass className="h-3.5 w-3.5" /> Abrir conselho
            </Link>
          }
        />
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { name: 'Life Coach', role: 'Direção de vida', accent: '#C6A87C' },
            { name: 'Financial Advisor', role: 'Saúde financeira', accent: '#7FB69B' },
            { name: 'Focus Manager', role: 'Atenção', accent: '#8BA4C7' },
            { name: 'Habit Mentor', role: 'Consistência', accent: '#C98F86' },
            { name: 'Opportunity Detector', role: 'Alavancagem', accent: '#B9A2D0' },
          ].map((agent) => (
            <Link
              key={agent.name}
              href="/insights"
              className="group rounded-2xl border border-line/[0.06] bg-elevated/30 p-3.5 transition-all hover:-translate-y-0.5 hover:border-line/15"
            >
              <span
                className="mb-3 block h-1 w-6 rounded-full"
                style={{ backgroundColor: agent.accent }}
              />
              <p className="text-[11px] font-semibold text-ink">{agent.name}</p>
              <p className="mt-0.5 text-[10px] text-faint">{agent.role}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Tarefas abertas', value: openTasks, hint: 'organizadas por impacto', href: '/prioridades' },
          { label: 'Metas ativas', value: activeGoals, hint: 'com plano de ação vivo', href: '/metas' },
          { label: 'Insights hoje', value: briefing.insights.length, hint: 'sinais no seu Life Graph', href: '/insights' },
        ].map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="surface-subtle group flex items-center gap-4 p-4 transition-colors hover:bg-elevated"
          >
            <span className="font-display text-3xl leading-none text-ink">{stat.value}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-ink">{stat.label}</p>
              <p className="text-[10px] text-faint">{stat.hint}</p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>

      <p className="text-center text-[10px] text-faint">
        {briefing.summary}
      </p>
    </div>
  );
}
