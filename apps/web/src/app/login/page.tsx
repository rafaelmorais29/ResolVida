import { ArrowUpRight, Crosshair, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/auth/login-form';
import { Logo } from '@/components/brand/logo';
import { ThemeToggle } from '@/components/theme-toggle';

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Entre no ResolVida e veja as três coisas mais importantes da sua vida hoje.',
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
    demo?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-gold/[0.07] blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-slate/[0.05] blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(255,255,255,0.03),transparent_55%)]" />
      </div>

      <div className="relative flex min-h-screen flex-col">
        <header className="container-page flex h-[76px] items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <Link href="/planos" className="btn-ghost hidden sm:inline-flex">
              Planos
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="container-page flex flex-1 items-center justify-center py-10 sm:py-14">
          <div className="grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div className="hidden lg:block">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/[0.07] px-3 py-1.5 text-[10px] font-semibold text-gold">
                <Sparkles className="h-3 w-3" /> O Sistema Operacional da Vida Pessoal
              </div>
              <h2 className="mt-6 max-w-md text-balance font-display text-[52px] leading-[0.98] tracking-[-0.035em]">
                A clareza que você
                <br />
                procura não está
                <br />
                <span className="italic text-gold">em outro app.</span>
              </h2>
              <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-muted">
                Está em conectar o que você já sabe sobre a sua vida. O ResolVida faz essa conexão e
                devolve uma resposta por dia.
              </p>

              <div className="mt-10 max-w-md rounded-3xl border border-line/[0.09] bg-surface/60 p-5 backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <Crosshair className="h-4 w-4 text-gold" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                    A pergunta diária
                  </p>
                </div>
                <p className="mt-3 font-display text-[24px] leading-[1.15] tracking-[-0.015em]">
                  “Quais são as três coisas mais importantes da minha vida hoje?”
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line/[0.07] pt-4">
                  {[
                    { value: '3', label: 'prioridades' },
                    { value: '5', label: 'agentes' },
                    { value: '1', label: 'direção' },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="font-display text-2xl leading-none">{stat.value}</p>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-faint">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-[10px] text-faint">
                <span className="h-1 w-1 rounded-full bg-sage" />
                Life Graph conectado · dados de demonstração prontos
              </div>
            </div>

            <div className="mx-auto flex w-full max-w-[420px] justify-center lg:mx-0">
              <LoginForm
                nextPath={params.next}
                initialError={params.error}
                autoDemo={params.demo === '1'}
              />
            </div>
          </div>
        </main>

        <footer className="container-page flex flex-wrap items-center gap-2 pb-7 text-[10px] text-faint">
          <span>ResolVida © {new Date().getFullYear()}</span>
          <span className="text-line/20">·</span>
          <Link href="/termos" className="transition-colors hover:text-ink">
            Termos
          </Link>
          <Link href="/privacidade" className="transition-colors hover:text-ink">
            Privacidade
          </Link>
          <a
            href="mailto:hello@resolvida.app"
            className="ml-auto inline-flex items-center gap-1 transition-colors hover:text-ink"
          >
            Precisa de ajuda? <ArrowUpRight className="h-3 w-3" />
          </a>
        </footer>
      </div>
    </div>
  );
}
