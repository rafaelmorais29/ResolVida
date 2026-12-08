import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingHeader } from '@/components/marketing/marketing-header';

export function LegalPage({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-bg">
      <MarketingHeader />
      <main className="container-page max-w-3xl pb-20 pt-[112px]">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-muted">{description}</p>
        <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-faint">
          Última atualização: 12 de novembro de 2026
        </p>

        <div className="mt-10 space-y-8">{children}</div>

        <div className="mt-12 rounded-2xl border border-line/[0.08] bg-surface/50 p-5 text-[11.5px] leading-relaxed text-muted">
          Dúvidas sobre este documento? Fale com a gente em{' '}
          <a
            href="mailto:privacidade@resolvida.app"
            className="font-semibold text-gold underline-offset-4 hover:underline"
          >
            privacidade@resolvida.app
          </a>
          . Respondemos em até 15 dias, conforme a LGPD.
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="font-display text-[22px] leading-tight tracking-[-0.01em]">{title}</h2>
      <div className="mt-3 space-y-3 text-[12.5px] leading-relaxed text-muted [&_a]:text-gold [&_a]:underline-offset-4 [&_a:hover]:underline [&_li]:ml-4 [&_li]:list-disc [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}
