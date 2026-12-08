import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Flame,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { MiniScore, ScoreRing } from '@/components/ui/score-ring';
import { cn } from '@/lib/utils';

const priorities = [
  {
    icon: Target,
    kind: 'Meta',
    title: 'Fechar a proposta do novo contrato',
    reason: 'Maior impacto no seu objetivo de renda dos próximos 90 dias.',
    impact: '+R$ 18.000 potenciais',
    color: '#C6A87C',
  },
  {
    icon: Wallet,
    kind: 'Finanças',
    title: 'Cancelar 3 assinaturas sem uso',
    reason: 'Libera margem sem reduzir qualidade de vida.',
    impact: 'R$ 214/mês',
    color: '#7FB69B',
  },
  {
    icon: CalendarDays,
    kind: 'Preparação',
    title: 'Preparar a reunião de quinta',
    reason: 'Você tem 48h. Depois disso, o custo de preparar dobra.',
    impact: '45 min',
    color: '#8BA4C7',
  },
];

const navItems = ['Seu Dia', 'Prioridades', 'Metas', 'Finanças', 'Calendário', 'Rotina', 'Insights'];

export function ProductPreview({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[22px] border border-line/[0.12] bg-surface/95 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-xl',
        className,
      )}
    >
      <div className="flex h-9 items-center gap-2 border-b border-line/[0.07] bg-elevated/60 px-4">
        <span className="h-2 w-2 rounded-full bg-rose/70" />
        <span className="h-2 w-2 rounded-full bg-gold/70" />
        <span className="h-2 w-2 rounded-full bg-sage/70" />
        <div className="mx-auto flex items-center gap-1.5 rounded-md bg-surface/70 px-3 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-sage" />
          <span className="text-[8px] tracking-wide text-faint">app.resolvida.app/hoje</span>
        </div>
      </div>

      <div className="flex">
        <aside className="hidden w-[128px] shrink-0 flex-col border-r border-line/[0.06] bg-surface/60 p-3 sm:flex">
          <div className="mb-5 flex items-center gap-1.5 px-1">
            <span className="flex h-5 w-5 items-center justify-center rounded-[6px] border border-gold/30 bg-gold/10 text-[9px] font-bold text-gold">
              R
            </span>
            <span className="text-[10px] font-semibold tracking-tight">ResolVida</span>
          </div>
          <div className="space-y-0.5">
            {navItems.map((item, index) => (
              <div
                key={item}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2 py-[5px] text-[8px]',
                  index === 0 ? 'bg-elevated text-ink' : 'text-faint',
                )}
              >
                <span
                  className={cn(
                    'h-1 w-1 rounded-full',
                    index === 0 ? 'bg-gold' : 'bg-line/20',
                  )}
                />
                {item}
              </div>
            ))}
          </div>
          <div className="mt-auto rounded-lg border border-line/[0.07] bg-elevated/40 p-2">
            <div className="flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5 text-gold" />
              <span className="text-[7px] font-semibold">5 agentes ativos</span>
            </div>
            <p className="mt-1 text-[6.5px] leading-relaxed text-faint">
              Analisando seu Life Graph continuamente.
            </p>
          </div>
        </aside>

        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[7.5px] font-semibold uppercase tracking-[0.16em] text-faint">
                Terça, 12 de novembro
              </p>
              <p className="mt-1 font-display text-[20px] leading-none tracking-[-0.02em] sm:text-[25px]">
                Bom dia, João.
              </p>
              <p className="mt-1.5 max-w-[330px] text-[8.5px] leading-relaxed text-muted">
                Hoje, proteger a manhã para a proposta vale mais do que responder tudo.
                Três decisões mudam a sua semana.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-line/[0.08] bg-elevated/50 px-2 py-1.5">
              <span className="h-1 w-1 animate-pulse-soft rounded-full bg-sage" />
              <span className="text-[7px] font-semibold text-sage">Life Graph conectado</span>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 lg:grid-cols-[1.65fr_1fr]">
            <div className="rounded-xl border border-line/[0.07] bg-elevated/25 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[8.5px] font-semibold">As três coisas que importam hoje</p>
                <span className="text-[7px] text-faint">ver todas</span>
              </div>
              <div className="mt-2.5 space-y-1.5">
                {priorities.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-2 rounded-lg border border-line/[0.05] bg-surface/50 p-2"
                    >
                      <span className="font-display text-[13px] leading-none text-faint/50">
                        0{index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <Icon className="h-2 w-2" style={{ color: item.color }} />
                          <span className="text-[6px] font-semibold uppercase tracking-[0.1em] text-faint">
                            {item.kind}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[8.5px] font-semibold">{item.title}</p>
                        <p className="truncate text-[7px] text-muted">{item.reason}</p>
                      </div>
                      <span className="shrink-0 text-[6.5px] font-semibold" style={{ color: item.color }}>
                        {item.impact}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center gap-1.5 rounded-md border border-gold/15 bg-gold/[0.05] px-2 py-1.5">
                <Sparkles className="h-2 w-2 shrink-0 text-gold" />
                <p className="text-[6.5px] text-muted">
                  <span className="font-semibold text-ink">Alavancagem:</span> uma conversa hoje
                  substitui duas semanas de prospecção.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl border border-line/[0.07] bg-elevated/25 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[8px] font-semibold">Life Score</p>
                  <span className="flex items-center gap-0.5 text-[6.5px] font-semibold text-sage">
                    <TrendingUp className="h-2 w-2" /> +4
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2.5">
                  <ScoreRing score={78} size={62} stroke={5} showLabel={false} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <MiniScore value={82} label="Financeiro" />
                    <MiniScore value={74} label="Foco" />
                    <MiniScore value={69} label="Metas" />
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-line/[0.07] bg-elevated/25 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[8px] font-semibold">Saúde financeira</p>
                  <CircleDollarSign className="h-2.5 w-2.5 text-sage" />
                </div>
                <p className="mt-1 font-display text-[17px] leading-none">R$ 3.480</p>
                <p className="text-[6.5px] text-faint">de margem este mês</p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line/10">
                  <div className="h-full w-[68%] rounded-full bg-sage" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-line/[0.07] bg-elevated/25 p-2.5">
              <div className="flex items-center gap-1">
                <ShieldAlert className="h-2.5 w-2.5 text-rose" />
                <p className="text-[7.5px] font-semibold">Riscos no radar</p>
              </div>
              <p className="mt-1 text-[6.5px] leading-relaxed text-muted">
                Duas assinaturas vencem esta semana. Sem revisão, custo anual sobe 18%.
              </p>
            </div>
            <div className="rounded-xl border border-line/[0.07] bg-elevated/25 p-2.5">
              <div className="flex items-center gap-1">
                <Flame className="h-2.5 w-2.5 text-rose" />
                <p className="text-[7.5px] font-semibold">Rotina mínima</p>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="h-2.5 w-2.5 text-sage" />
                <span className="text-[6.5px] text-muted">3 de 4 hábitos concluídos</span>
                <span className="ml-auto text-[6.5px] font-semibold text-sage">75%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-surface to-transparent" />
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-gold/20 bg-gold/10 px-2.5 py-1">
        <ArrowUpRight className="h-2.5 w-2.5 text-gold" />
        <span className="text-[7px] font-semibold text-gold">Demo ao vivo disponível</span>
      </div>
    </div>
  );
}
