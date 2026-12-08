import { ArrowRight, Check, Minus, ShieldCheck, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { comparison } from '@/components/marketing/plans';
import { PricingPlans } from '@/components/marketing/pricing-plans';

export const metadata: Metadata = {
  title: 'Planos e preços',
  description:
    'Comece grátis no ResolVida. Compare os planos Free, Pro e Elite e escolha a profundidade certa para a sua vida.',
};

const faqs = [
  {
    question: 'O ResolVida substitui um terapeuta, coach ou consultor financeiro?',
    answer:
      'Não. O ResolVida é um sistema de clareza e execução. Ele organiza contexto, detecta padrões e recomenda ações, mas não substitui aconselhamento médico, psicológico, jurídico ou financeiro profissional. Quando o tema exige um especialista, o sistema diz isso com clareza.',
  },
  {
    question: 'Preciso conectar minha conta bancária?',
    answer:
      'Não é obrigatório. Você pode registrar receitas, despesas e assinaturas manualmente. Integrações financeiras via Open Finance entram como opção, sempre com consentimento explícito e escopo mínimo.',
  },
  {
    question: 'Como funcionam os 14 dias de teste do Pro?',
    answer:
      'Você começa no Free. Ao ativar o teste, recebe acesso completo ao Pro por 14 dias, sem cobrança. Antes do fim, avisamos com antecedência. Se não quiser continuar, é só voltar ao Free — seus dados permanecem.',
  },
  {
    question: 'O que acontece se eu cancelar?',
    answer:
      'Você mantém acesso até o fim do período pago e depois volta ao Free. Nada é apagado automaticamente. Você pode exportar todo o seu Life Graph em formato aberto a qualquer momento.',
  },
  {
    question: 'Vocês usam meus dados para treinar IA?',
    answer:
      'Não usamos dados de clientes para treinar modelos públicos. O contexto que a IA recebe é o mínimo necessário para gerar o briefing. Você pode desativar o enriquecimento por IA e continuar usando o motor determinístico completo.',
  },
  {
    question: 'Existe plano para famílias ou equipes?',
    answer:
      'Sim. O Elite inclui múltiplos workspaces e o roadmap prevê o plano Família e o ResolVida Teams. Fale com a gente para desenhar um piloto corporativo.',
  },
];

const guarantees = [
  { title: 'Privacidade por padrão', body: 'Seus dados nunca são vendidos. Exportação e exclusão reais.' },
  { title: 'Sem dark patterns', body: 'Cancelamento simples, lembretes honestos, nenhuma culpa fabricada.' },
  { title: 'Preço em BRL', body: 'Sem surpresa cambial. Impostos incluídos no valor exibido.' },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-bg">
      <MarketingHeader />

      <main>
        <section className="relative overflow-hidden pt-[132px] sm:pt-[152px]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-[-160px] h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-gold/[0.08] blur-[140px]" />
          </div>
          <div className="container-page relative text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/[0.07] px-3.5 py-1.5 text-[10.5px] font-semibold text-gold">
              <Sparkles className="h-3 w-3" /> Preços simples, sem letras miúdas
            </div>
            <h1 className="mx-auto mt-6 max-w-3xl text-balance font-display text-[46px] leading-[1] tracking-[-0.035em] sm:text-[68px]">
              Um plano para cada
              <br />
              nível de <span className="italic text-gold">ambição</span>.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted">
              O Free entrega clareza essencial. O Pro adiciona profundidade e inteligência contínua.
              O Elite é para quem quer tratar a própria vida como o ativo mais importante do
              portfólio.
            </p>
          </div>
        </section>

        <section className="container-page py-14 sm:py-16">
          <PricingPlans />
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {guarantees.map((item) => (
              <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-line/[0.06] bg-elevated/25 p-4">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
                <div>
                  <p className="text-[11.5px] font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="comparacao" className="scroll-mt-24 border-y border-line/[0.06] bg-surface/25 py-20">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="eyebrow">Comparação</p>
              <h2 className="mt-3 font-display text-[34px] leading-[1.05] tracking-[-0.025em] sm:text-[44px]">
                O que muda em cada plano.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Sem funcionalidades escondidas atrás de asteriscos. Tudo o que existe está listado
                abaixo.
              </p>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-line/[0.08] bg-surface/50">
              <div className="hidden grid-cols-[1.6fr_repeat(3,1fr)] border-b border-line/[0.07] bg-elevated/30 px-6 py-4 sm:grid">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                  Recurso
                </p>
                {['Free', 'Pro', 'Elite'].map((plan) => (
                  <p
                    key={plan}
                    className={`text-center text-[11px] font-semibold ${
                      plan === 'Pro' ? 'text-gold' : 'text-ink'
                    }`}
                  >
                    {plan}
                  </p>
                ))}
              </div>

              {comparison.map((group) => (
                <div key={group.group}>
                  <div className="border-y border-line/[0.05] bg-elevated/20 px-6 py-2.5">
                    <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-faint">
                      {group.group}
                    </p>
                  </div>
                  {group.rows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-2 gap-2 border-b border-line/[0.05] px-6 py-3.5 last:border-0 sm:grid-cols-[1.6fr_repeat(3,1fr)] sm:items-center sm:gap-0"
                    >
                      <p className="text-[12px] text-muted">{row.label}</p>
                      <div className="flex items-center justify-end gap-4 sm:justify-center sm:gap-0">
                        <span className="text-[10px] text-faint sm:hidden">Free</span>
                        <Cell value={row.free} />
                      </div>
                      <div className="flex items-center justify-end gap-4 sm:justify-center sm:gap-0">
                        <span className="text-[10px] text-faint sm:hidden">Pro</span>
                        <Cell value={row.pro} highlight />
                      </div>
                      <div className="flex items-center justify-end gap-4 sm:justify-center sm:gap-0">
                        <span className="text-[10px] text-faint sm:hidden">Elite</span>
                        <Cell value={row.elite} />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <p className="mt-4 text-[10px] text-faint">
              Limites podem ser ajustados durante o MVP. Preços em reais, com impostos incluídos.
            </p>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow">Perguntas frequentes</p>
              <h2 className="mt-3 font-display text-[34px] leading-[1.05] tracking-[-0.025em] sm:text-[44px]">
                Antes de decidir,
                <br />
                <span className="italic text-muted">o que você precisa saber.</span>
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                Se a sua dúvida não estiver aqui, escreva para{' '}
                <a href="mailto:hello@resolvida.app" className="text-gold underline-offset-4 hover:underline">
                  hello@resolvida.app
                </a>
                . Respondemos em até um dia útil.
              </p>
            </div>

            <div className="space-y-2.5">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-line/[0.07] bg-surface/50 px-5 py-4 transition-colors open:border-line/[0.14] open:bg-surface/80"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[12.5px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line/10 text-muted transition-transform duration-200 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-xl text-[11.5px] leading-relaxed text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-line/[0.06] py-20 sm:py-24">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.08] blur-[120px]" />
          <div className="container-page relative text-center">
            <h2 className="mx-auto max-w-2xl text-balance font-display text-[38px] leading-[1.03] tracking-[-0.03em] sm:text-[54px]">
              A decisão mais barata do dia:
              <br />
              <span className="italic text-gold">começar pelo essencial.</span>
            </h2>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/cadastro" className="btn-primary h-12 px-7 text-[14px]">
                Criar conta grátis <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login?demo=1" className="btn-secondary h-12 px-7 text-[14px]">
                Ver demonstração
              </Link>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}

function Cell({ value, highlight = false }: { value: string | boolean; highlight?: boolean }) {
  if (value === true) {
    return <Check className={`h-4 w-4 ${highlight ? 'text-gold' : 'text-sage'}`} />;
  }
  if (value === false) {
    return <Minus className="h-3.5 w-3.5 text-faint/50" />;
  }
  return (
    <span className={`text-[11px] ${highlight ? 'font-semibold text-gold' : 'text-muted'}`}>
      {value}
    </span>
  );
}
