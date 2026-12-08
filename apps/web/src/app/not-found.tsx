import { ArrowLeft, Compass } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-gold/[0.07] blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-slate/[0.05] blur-[130px]" />
      </div>

      <div className="relative flex min-h-screen flex-col">
        <header className="container-page flex h-[76px] items-center justify-between">
          <Logo />
          <Link href="/login" className="btn-ghost hidden sm:inline-flex">
            Entrar
          </Link>
        </header>

        <main className="container-page flex flex-1 items-center justify-center py-12">
          <div className="surface-card w-full max-w-lg p-7 text-center sm:p-9">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/25 bg-gold/[0.07]">
              <Compass className="h-7 w-7 text-gold" />
            </div>
            <p className="eyebrow mt-5">Página não encontrada</p>
            <h1 className="mt-2 font-display text-[36px] leading-[1.05] tracking-[-0.03em]">
              Esta rota não existe.
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[12.5px] leading-relaxed text-muted">
              O endereço que você abriu não faz parte do ResolVida. Talvez o link tenha mudado ou
              sido digitado com um detalhe diferente. O importante continua no mesmo lugar.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link href="/" className="btn-primary h-11 px-5 text-[12.5px]">
                Ir para o início
              </Link>
              <Link href="/hoje" className="btn-secondary h-11 px-5 text-[12.5px]">
                <ArrowLeft className="h-4 w-4" /> Voltar ao meu dia
              </Link>
            </div>
            <p className="mt-5 text-[10px] text-faint">
              Precisa de ajuda?{' '}
              <a
                href="mailto:hello@resolvida.app"
                className="font-semibold text-gold underline-offset-4 hover:underline"
              >
                hello@resolvida.app
              </a>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
