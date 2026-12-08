'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Mantém o detalhe técnico no console sem expor nada sensível na interface.
    console.error('[ResolVida] erro inesperado:', error);
  }, [error]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-rose/[0.06] blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-slate/[0.05] blur-[130px]" />
      </div>

      <main className="container-page relative flex flex-1 items-center justify-center py-12">
        <div className="surface-card w-full max-w-lg p-7 text-center sm:p-9">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose/25 bg-rose/[0.07]">
            <AlertTriangle className="h-7 w-7 text-rose" />
          </div>
          <p className="eyebrow mt-5">Algo saiu do trilho</p>
          <h1 className="mt-2 font-display text-[36px] leading-[1.05] tracking-[-0.03em]">
            Não foi possível carregar esta tela.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-[12.5px] leading-relaxed text-muted">
            Tivemos uma falha inesperada do nosso lado. Seus dados continuam intactos. Tente
            novamente — se persistir, fale com a gente.
          </p>
          {error.digest && (
            <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-faint">
              Referência: {error.digest}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={reset} className="btn-primary h-11 px-5 text-[12.5px]">
              <RotateCcw className="h-4 w-4" /> Tentar novamente
            </button>
            <Link href="/hoje" className="btn-secondary h-11 px-5 text-[12.5px]">
              Voltar ao meu dia
            </Link>
          </div>
          <p className="mt-5 text-[10px] text-faint">
            Suporte:{' '}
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
  );
}
