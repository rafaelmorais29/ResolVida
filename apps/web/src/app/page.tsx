import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  CalendarDays,
  Check,
  CircleDollarSign,
  Compass,
  Crosshair,
  Flame,
  Goal,
  Layers,
  LockKeyhole,
  Network,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Waypoints,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { PricingPlans } from '@/components/marketing/pricing-plans';
import { ProductPreview } from '@/components/marketing/product-preview';

const modules = [
  {
    icon: Crosshair,
    name: 'Seu Dia',
    description: 'Um briefing que começa pelas três decisões que mudam o seu futuro — não pela caixa de entrada.',
  },
  {
    icon: Target,
    name: 'Prioridades',
    description: 'Tarefas reorganizadas por impacto real, não por prazo que grita mais alto.',
  },
  {
    icon: Goal,
    name: 'Metas',
    description: 'Objetivos vivos, com plano de ação, aportes e sinais de desvio antes de virarem arrependimento.',
  },
  {
    icon: CircleDollarSign,
    name: 'Finanças',
    description: 'Saúde financeira integrada à vida: margem, assinaturas, dívidas e o custo dos seus hábitos.',
  },
  {
    icon: CalendarDays,
    name: 'Calendário',
    description: 'Tempo tratado como ativo escasso. A IA protege janelas de foco e antecipa preparação.',
  },
  {
    icon: Flame,
    name: 'Rotina',
    description: 'Hábitos mínimos que sustentam o resto. Consistência medida, não romantizada.',
  },
  {
    icon: Sparkles,
    name: 'Insights',
    description: 'Oportunidades, riscos e padrões que você não veria sozinho — com evidência e contexto.',
  },
  {
    icon: Waypoints,
    name: 'Life Graph',
    description: 'A memória conectada da sua vida. Contexto que faz a inteligência ficar mais precisa com o tempo.',
  },
];

const agents = [
  {
    name: 'Life Coach',
    role: 'Direção de vida',
    description: 'Conecta decisões diárias aos objetivos de longo prazo. Pergunta o que outros sistemas não perguntam.',
    accent: '#C6A87C',
  },
  {
    name: 'Financial Advisor',
    role: 'Saúde financeira',
    description: 'Traduz escolhas em margem, patrimônio e liberdade. Detecta vazamentos antes do extrato doer.',
    accent: '#7FB69B',
  },
  {
    name: 'Focus Manager',
    role: 'Atenção',
    description: 'Protege seu tempo profundo. Sabe quando dizer não é a decisão de maior retorno.',
    accent: '#8BA4C7',
  },
  {
    name: 'Habit Mentor',
    role: 'Consistência',
    description: 'Desenha rotinas mínimas e ajusta o sistema quando a vida muda — sem culpa, com método.',
    accent: '#C98F86',
  },
  {
    name: 'Opportunity Detector',
    role: 'Alavancagem',
    description: 'Encontra a ação de maior ROI entre tudo o que você já sabe, mas ainda não conectou.',
    accent: '#B9A2D0',
  },
];

const scores = [
  { name: 'Life Score', hint: 'A saúde integrada da sua vida.', accent: '#C6A87C' },
  { name: 'Financial Health', hint: 'Margem, dívida e resiliência.', accent: '#7FB69B' },
  { name: 'Productivity', hint: 'Execução com direção.', accent: '#8BA4C7' },
  { name: 'Focus', hint: 'Qualidade da sua atenção.', accent: '#B9A2D0' },
  { name: 'Goal Progress', hint: 'Velocidade real rumo ao que importa.', accent: '#C98F86' },
  { name: 'Consistency', hint: 'A repetição que constrói confiança.', accent: '#A6B48A' },
];

const graphNodes = [
  { x: 24, y: 34, r: 5, label: 'Metas', color: '#C6A87C' },
  { x: 47, y: 18, r: 4, label: 'Finanças', color: '#7FB69B' },
  { x: 72, y: 31, r: 4.5, label: 'Carreira', color: '#8BA4C7' },
  { x: 82, y: 61, r: 3.5, label: 'Rotina', color: '#C98F86' },
  { x: 58, y: 76, r: 5, label: 'Relações', color: '#B9A2D0' },
  { x: 31, y: 68, r: 4, label: 'Saúde', color: '#A6B48A' },
  { x: 50, y: 47, r: 7, label: 'Você', color: '#F4F1EA' },
];

const graphEdges: Array<[number, number]> = [
  [0, 6],
  [1, 6],
  [2, 6],
  [3, 6],
  [4, 6],
  [5, 6],
  [0, 1],
  [0, 5],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [1, 6],
  [4, 6],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-bg">
      <MarketingHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden pt-[132px] sm:pt-[152px]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-[-180px] h-[560px] w-[920px] -translate-x-1/2 rounded-full bg-gold/[0.08] blur-[150px]" />
            <div className="absolute right-[-100px] top-[260px] h-[420px] w-[420px] rounded-full bg-slate/[0.05] blur-[130px]" />
            <div className="absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.035),transparent_62%)]" />
          </div>

          <div className="container-page relative">
            <div className="mx-auto max-w-4xl text-center">
              <h1 className="mt-6 text-balance font-display text-[44px] leading-[0.98] tracking-[-0.035em] sm:text-[68px] lg:text-[82px] animate-fade-up">
                Do problema ao <span className="italic text-gold">próximo passo</span>.
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-pretty text-[15px] leading-relaxed text-muted sm:text-base animate-fade-up">
                Conte o que precisa resolver, monte um plano de ação e acompanhe seu progresso.
                O ResolVida reúne orientação por IA, tarefas, metas, finanças e agenda.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row animate-fade-up">
                <Link href="/cadastro" className="btn-primary h-12 w-full px-6 text-[14px] sm:w-auto">
                  Começar gratuitamente
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/login" className="btn-secondary h-12 w-full px-6 text-[14px] sm:w-auto">
                  Entrar na minha conta
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10.5px] text-faint">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-sage" /> Sem cartão de crédito
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-sage" /> Privado por padrão
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-sage" /> Pronto em 3 minutos
                </span>
              </div>
            </div>

            <div className="relative mx-auto mt-14 max-w-5xl pb-16 sm:mt-16">
              <div className="pointer-events-none absolute -inset-x-10 top-10 h-[70%] rounded-[40px] bg-gold/[0.04] blur-3xl" />
              <ProductPreview className="relative animate-fade-up" />

              <div className="pointer-events-none absolute -left-6 top-1/4 hidden w-[150px] rounded-2xl border border-line/[0.1] bg-surface/90 p-3 shadow-soft backdrop-blur-xl xl:block">
                <div className="flex items-center gap-1.5">
                  <Radar className="h-3 w-3 text-sage" />
                  <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-faint">
                    Oportunidade
                  </span>
                </div>
                <p className="mt-1.5 text-[9px] font-semibold leading-snug">
                  Renegociar seu maior contrato pode valer +12% de renda.
                </p>
                <p className="mt-1 text-[7.5px] text-sage">detectado no Life Graph</p>
              </div>

              <div className="pointer-events-none absolute -right-4 bottom-24 hidden w-[160px] rounded-2xl border border-line/[0.1] bg-surface/90 p-3 shadow-soft backdrop-blur-xl xl:block">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 text-gold" />
                  <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-faint">
                    Riscos
                  </span>
                </div>
                <p className="mt-1.5 text-[9px] font-semibold leading-snug">
                  Duas assinaturas sem uso. R$ 214/mês recuperáveis.
                </p>
                <p className="mt-1 text-[7.5px] text-gold">ação de 4 minutos</p>
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="relative border-y border-line/[0.06] bg-surface/30 py-20 sm:py-24">
          <div className="container-page">
            <div className="mx-auto max-w-3xl text-center">
              <p className="eyebrow">O diagnóstico</p>
              <h2 className="mt-3 text-balance font-display text-[36px] leading-[1.05] tracking-[-0.025em] sm:text-5xl">
                Você não tem falta de informação.
                <br />
                Tem falta de <span className="italic text-gold">convergência</span>.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted">
                Calendário em um lugar. Finanças em outro. Metas na cabeça. Hábitos numa lista que
                você abandonou em janeiro. O problema nunca foi ferramenta. Foi a ausência de um
                centro.
              </p>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: Layers,
                  title: 'Fragmentação',
                  body: 'Sete apps, nenhuma resposta. Cada um otimiza uma parte da vida e ignora o todo.',
                },
                {
                  icon: TrendingUp,
                  title: 'Urgência sem importância',
                  body: 'Você termina o dia exausto e ainda sente que não avançou no que realmente importa.',
                },
                {
                  icon: Brain,
                  title: 'Decisão terceirizada',
                  body: 'Notificações decidem por você. A IA que prometia clareza virou mais uma fonte de ruído.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="surface-card p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-rose/20 bg-rose/[0.07]">
                      <Icon className="h-4 w-4 text-rose" />
                    </div>
                    <p className="mt-4 text-sm font-semibold">{item.title}</p>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Product / three things */}
        <section id="produto" className="relative scroll-mt-24 py-20 sm:py-28">
          <div className="container-page">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="eyebrow">Uma resposta. Não cem notificações.</p>
                <h2 className="mt-3 text-balance font-display text-[38px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
                  Toda manhã, três decisões.
                  <br />
                  <span className="italic text-muted">Nada mais.</span>
                </h2>
                <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted">
                  O ResolVida não é um chatbot. Não espera você perguntar. Ele lê o seu Life Graph,
                  cruza metas, dinheiro, agenda e rotina — e entrega um briefing com o que merece a
                  sua atenção hoje.
                </p>

                <div className="mt-7 space-y-2.5">
                  {[
                    {
                      label: 'Atenção',
                      body: 'O que muda o seu futuro se você fizer hoje.',
                      color: '#C6A87C',
                    },
                    {
                      label: 'Esperando',
                      body: 'O que está travado por você ou por terceiros.',
                      color: '#8BA4C7',
                    },
                    {
                      label: 'Oportunidade',
                      body: 'Onde o retorno é maior do que o esforço.',
                      color: '#7FB69B',
                    },
                    {
                      label: 'Risco',
                      body: 'O que custa caro enquanto continua invisível.',
                      color: '#C98F86',
                    },
                  ].map((item, index) => (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 rounded-2xl border border-line/[0.06] bg-elevated/30 p-3.5"
                    >
                      <span
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold"
                        style={{ backgroundColor: `${item.color}18`, color: item.color }}
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-[12px] font-semibold">{item.label}</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Link href="/cadastro" className="btn-secondary mt-7">
                  Experimentar o briefing <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="relative">
                <div className="pointer-events-none absolute -inset-8 rounded-[40px] bg-gold/[0.04] blur-3xl" />
                <div className="relative overflow-hidden rounded-3xl border border-line/[0.1] bg-surface/80 p-5 shadow-soft sm:p-6">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                      Briefing · 07:42
                    </p>
                    <span className="chip py-1 text-[9px]">
                      <Sparkles className="h-2.5 w-2.5 text-gold" /> gerado pela IA
                    </span>
                  </div>
                  <p className="mt-4 font-display text-2xl leading-tight tracking-[-0.01em]">
                    Bom dia, João.
                    <br />
                    Hoje vale mais proteger a manhã do que responder tudo.
                  </p>
                  <div className="mt-5 space-y-2">
                    {[
                      'Finalizar a proposta antes das 11h — ela desbloqueia o trimestre.',
                      'Responder ao advogado: o prazo vence hoje e ninguém vai te lembrar.',
                      'Cancelar as 3 assinaturas sem uso: R$ 214/mês de margem silenciosa.',
                    ].map((item, index) => (
                      <div
                        key={item}
                        className="flex gap-3 rounded-xl border border-line/[0.06] bg-elevated/35 p-3"
                      >
                        <span className="font-display text-lg leading-none text-gold/60">
                          0{index + 1}
                        </span>
                        <p className="text-[11.5px] leading-relaxed text-muted">{item}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-gold/20 bg-gold/[0.06] p-3">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-gold">
                        Alavancagem do dia
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-ink">
                        Uma conversa hoje substitui duas semanas de prospecção.
                      </p>
                    </div>
                    <Zap className="h-4 w-4 shrink-0 text-gold" />
                  </div>
                  <p className="mt-3 text-center text-[9px] text-faint">
                    O resto foi deliberadamente escondido.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modules */}
        <section className="border-y border-line/[0.06] bg-surface/25 py-20 sm:py-24">
          <div className="container-page">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Um sistema, não uma colagem</p>
                <h2 className="mt-3 max-w-xl font-display text-[36px] leading-[1.04] tracking-[-0.025em] sm:text-5xl">
                  Tudo o que sustenta uma vida boa, no mesmo lugar.
                </h2>
              </div>
              <p className="max-w-xs text-[12.5px] leading-relaxed text-muted">
                Oito módulos que compartilham o mesmo contexto. O que você faz em finanças muda a
                leitura de metas. O que acontece na agenda muda a prioridade do dia.
              </p>
            </div>

            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {modules.map((module, index) => {
                const Icon = module.icon;
                return (
                  <div
                    key={module.name}
                    className="group relative overflow-hidden rounded-2xl border border-line/[0.07] bg-surface/50 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-line/[0.16] hover:bg-surface"
                  >
                    <span className="absolute right-4 top-4 font-display text-2xl text-line/[0.06]">
                      0{index + 1}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
                      <Icon className="h-4 w-4 text-gold" />
                    </div>
                    <p className="mt-3.5 text-[13px] font-semibold">{module.name}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{module.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Intelligence */}
        <section id="inteligencia" className="relative scroll-mt-24 overflow-hidden py-20 sm:py-28">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.05] blur-[140px]" />
          <div className="container-page relative">
            <div className="mx-auto max-w-3xl text-center">
              <p className="eyebrow">Life Intelligence Engine</p>
              <h2 className="mt-3 text-balance font-display text-[38px] leading-[1.03] tracking-[-0.03em] sm:text-[56px]">
                Cinco conselheiros.
                <br />
                Uma visão integrada de você.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted">
                Não é uma persona de chatbot. É um conselho interno que analisa os mesmos fatos por
                perspectivas diferentes — e discorda quando precisa. Você decide. Sempre.
              </p>
            </div>

            <div className="mt-12 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              {agents.map((agent) => (
                <div
                  key={agent.name}
                  className="group rounded-2xl border border-line/[0.07] bg-surface/55 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-line/[0.16]"
                >
                  <span
                    className="block h-1 w-8 rounded-full transition-all duration-300 group-hover:w-12"
                    style={{ backgroundColor: agent.accent }}
                  />
                  <p className="mt-4 text-[12.5px] font-semibold">{agent.name}</p>
                  <p className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-faint">
                    {agent.role}
                  </p>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-muted">{agent.description}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[10px] text-faint">
              <span className="inline-flex items-center gap-1.5">
                <Network className="h-3 w-3 text-gold" /> contexto compartilhado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole className="h-3 w-3 text-sage" /> dados isolados por workspace
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3 text-slate" /> fallback determinístico sem IA
              </span>
            </div>
          </div>
        </section>

        {/* Life Graph */}
        <section id="life-graph" className="scroll-mt-24 border-y border-line/[0.06] bg-surface/25 py-20 sm:py-24">
          <div className="container-page grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="order-2 lg:order-1">
              <div className="relative overflow-hidden rounded-3xl border border-line/[0.09] bg-surface/70 p-4 shadow-card">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(198,168,124,0.07),transparent_65%)]" />
                <svg viewBox="0 0 100 100" className="relative w-full" role="img" aria-label="Life Graph conectando áreas da vida">
                  {graphEdges.map(([from, to], index) => {
                    const a = graphNodes[from];
                    const b = graphNodes[to];
                    if (!a || !b) return null;
                    return (
                      <line
                        key={index}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#C6A87C"
                        strokeOpacity={index < 7 ? 0.28 : 0.12}
                        strokeWidth={index < 7 ? 0.5 : 0.3}
                      />
                    );
                  })}
                  {graphNodes.map((node, index) => (
                    <g key={node.label}>
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.r + 3}
                        fill={node.color}
                        opacity={0.07}
                      />
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.r}
                        fill={node.color}
                        opacity={index === 6 ? 1 : 0.85}
                      />
                      {index === 6 && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.r + 5}
                          fill="none"
                          stroke={node.color}
                          strokeOpacity={0.25}
                          strokeWidth={0.4}
                        />
                      )}
                      <text
                        x={node.x}
                        y={node.y + node.r + 4.5}
                        textAnchor="middle"
                        fill="rgb(var(--muted))"
                        fontSize="2.6"
                      >
                        {node.label}
                      </text>
                    </g>
                  ))}
                </svg>
                <div className="relative mt-2 flex flex-wrap justify-center gap-2 text-[9px] text-faint">
                  {['Metas', 'Finanças', 'Carreira', 'Rotina', 'Relações', 'Saúde'].map((area) => (
                    <span key={area} className="chip px-2 py-0.5 text-[8.5px]">
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <p className="eyebrow">Memória conectada</p>
              <h2 className="mt-3 text-balance font-display text-[38px] leading-[1.03] tracking-[-0.03em] sm:text-[52px]">
                A inteligência fica mais precisa
                <span className="italic text-gold"> porque lembra</span>.
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted">
                O Life Graph é a representação viva das áreas da sua vida e das conexões entre elas.
                Não é um histórico de conversas. É contexto estruturado: metas, decisões, padrões,
                vínculos e consequências.
              </p>

              <div className="mt-7 space-y-3">
                {[
                  {
                    icon: Waypoints,
                    title: 'Contexto que não se perde',
                    body: 'Cada decisão atualiza o grafo. A próxima recomendação já nasce mais informada.',
                  },
                  {
                    icon: Radar,
                    title: 'Padrões entre áreas',
                    body: 'Sono ruim derruba foco. Foco ruim atrasa metas. Metas atrasadas aumentam ansiedade financeira.',
                  },
                  {
                    icon: Compass,
                    title: 'Você no centro',
                    body: 'Nenhuma área é otimizada isoladamente. O sistema busca coerência, não produtividade performática.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
                        <Icon className="h-3.5 w-3.5 text-gold" />
                      </div>
                      <div>
                        <p className="text-[12px] font-semibold">{item.title}</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Scores */}
        <section className="py-20 sm:py-24">
          <div className="container-page">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <p className="eyebrow">Seis sinais vitais</p>
                <h2 className="mt-3 font-display text-[36px] leading-[1.04] tracking-[-0.025em] sm:text-5xl">
                  Como está a sua vida,
                  <br />
                  <span className="italic text-muted">não só a sua agenda.</span>
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
                  Scores que evoluem com dados reais — não com check-ins motivacionais. O Life Score
                  resume a coerência entre o que você diz querer e o que está construindo.
                </p>
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-sage/20 bg-sage/[0.06] p-4">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-sage" />
                  <p className="text-[11.5px] leading-relaxed text-muted">
                    <span className="font-semibold text-ink">Transparência radical:</span> cada score
                    mostra os fatores que o compõem. Nada de número mágico.
                  </p>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {scores.map((score, index) => (
                  <div
                    key={score.name}
                    className="flex items-center gap-3 rounded-2xl border border-line/[0.07] bg-surface/50 p-4"
                  >
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
                        <circle cx="22" cy="22" r="18" fill="none" stroke="rgb(var(--line) / 0.08)" strokeWidth="3" />
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="none"
                          stroke={score.accent}
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeDasharray={113}
                          strokeDashoffset={113 - (113 * (64 + index * 4)) / 100}
                        />
                      </svg>
                      <span className="text-[10px] font-semibold">{64 + index * 4}</span>
                    </div>
                    <div>
                      <p className="text-[12px] font-semibold">{score.name}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted">{score.hint}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Manifesto */}
        <section id="manifesto" className="scroll-mt-24 border-y border-line/[0.06] bg-surface/25 py-20 sm:py-24">
          <div className="container-page">
            <div className="mx-auto max-w-4xl text-center">
              <p className="eyebrow">Manifesto</p>
              <blockquote className="mt-5 text-balance font-display text-[34px] leading-[1.12] tracking-[-0.025em] sm:text-[50px]">
                “Você não precisa de mais força de vontade.
                Precisa de um sistema que não te traia
                <span className="italic text-gold"> quando a vida fica difícil</span>.”
              </blockquote>
              <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-muted">
                Acreditamos que clareza é um direito, não um privilégio. Que tecnologia deve devolver
                tempo, não capturá-lo. E que uma vida boa não é a mais produtiva — é a mais coerente.
              </p>
            </div>

            <div className="mt-12 grid gap-3 sm:grid-cols-3">
              {[
                {
                  title: 'Direção antes de velocidade',
                  body: 'Não ajudamos você a fazer mais. Ajudamos a escolher o que merece ser feito.',
                },
                {
                  title: 'Ética antes de retenção',
                  body: 'Sem medo fabricado, sem culpa, sem notificações que exploram sua ansiedade.',
                },
                {
                  title: 'Você antes do algoritmo',
                  body: 'A IA recomenda. Você decide. O sistema aprende com a sua escolha, nunca a substitui.',
                },
              ].map((principle) => (
                <div key={principle.title} className="surface-card p-5">
                  <Check className="h-4 w-4 text-gold" />
                  <p className="mt-3 text-[12.5px] font-semibold">{principle.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{principle.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing teaser */}
        <section className="py-20 sm:py-24">
          <div className="container-page">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Planos</p>
                <h2 className="mt-3 font-display text-[36px] leading-[1.04] tracking-[-0.025em] sm:text-5xl">
                  Comece grátis.
                  <br />
                  <span className="italic text-muted">Aprofunde quando fizer sentido.</span>
                </h2>
              </div>
              <Link href="/planos" className="btn-secondary">
                Comparar planos <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-10">
              <PricingPlans compact />
            </div>
            <p className="mt-5 text-center text-[10.5px] text-faint">
              Cancele quando quiser. Seus dados permanecem exportáveis em qualquer plano.
            </p>
          </div>
        </section>

        {/* Security */}
        <section id="seguranca" className="scroll-mt-24 border-t border-line/[0.06] bg-surface/30 py-20 sm:py-24">
          <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <p className="eyebrow">Confiança</p>
              <h2 className="mt-3 font-display text-[36px] leading-[1.04] tracking-[-0.025em] sm:text-[48px]">
                A sua vida é íntima.
                <br />
                <span className="italic text-gold">O tratamento deve ser à altura.</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
                Não vendemos dados. Não treinamos modelos públicos com a sua vida. Você pode
                exportar, corrigir ou apagar tudo a qualquer momento.
              </p>
              <Link href="/planos#comparacao" className="btn-secondary mt-6">
                Ver compromissos <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                {
                  icon: LockKeyhole,
                  title: 'Criptografia em repouso',
                  body: 'Dados sensíveis protegidos no banco. Sessões HttpOnly, SameSite e expiração curta.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Isolamento por workspace',
                  body: 'Cada conta vive em um workspace próprio. Nenhum dado cruza fronteiras sem permissão.',
                },
                {
                  icon: Network,
                  title: 'LGPD desde o design',
                  body: 'Minimização, finalidade declarada, direito ao esquecimento e portabilidade reais.',
                },
                {
                  icon: Brain,
                  title: 'IA com limite claro',
                  body: 'O motor determinístico funciona sem IA. Quando a IA falha, a clareza não desaparece.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-2xl border border-line/[0.07] bg-surface/60 p-5">
                    <Icon className="h-4 w-4 text-gold" />
                    <p className="mt-3 text-[12.5px] font-semibold">{item.title}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden py-24 sm:py-32">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-1/2 h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.09] blur-[130px]" />
          </div>
          <div className="container-page relative text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/25 bg-gold/10">
              <Crosshair className="h-5 w-5 text-gold" />
            </span>
            <h2 className="mx-auto mt-6 max-w-3xl text-balance font-display text-[42px] leading-[1.02] tracking-[-0.03em] sm:text-[64px]">
              Amanhã de manhã, você pode acordar sabendo exatamente o que importa.
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-muted">
              Três minutos para configurar. Uma pergunta respondida todos os dias. O começo de uma
              vida com direção.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/cadastro" className="btn-primary h-12 px-7 text-[14px]">
                Criar minha conta <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="btn-secondary h-12 px-7 text-[14px]">
                Acessar minha conta
              </Link>
            </div>
            <p className="mt-4 text-[10px] text-faint">
              Grátis para começar · Sem cartão · Cancele quando quiser
            </p>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
