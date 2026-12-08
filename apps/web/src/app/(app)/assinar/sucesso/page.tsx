import { ArrowRight, CheckCircle2, Clock3 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { BillingState } from '@/components/billing/types';
import { serverApi } from '@/lib/server-api';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Assinatura confirmada',
};

export default async function AssinaturaSucessoPage() {
  const billing = await serverApi.get<BillingState>('/billing');
  const isMock = billing.provider === 'mock';
  const active = billing.plan !== 'FREE' && (isMock || billing.provider === 'stripe');

  return (
    <div className="flex min-h-[60vh] items-center justify-center animate-fade-up">
      <div className="surface-card w-full max-w-lg p-7 text-center sm:p-9">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sage/25 bg-sage/[0.08]">
          {active ? (
            <CheckCircle2 className="h-7 w-7 text-sage" />
          ) : (
            <Clock3 className="h-7 w-7 text-gold" />
          )}
        </div>
        <p className="eyebrow mt-5">{active ? 'Plano ativo' : 'Processando pagamento'}</p>
        <h1 className="mt-2 font-display text-[34px] leading-[1.05] tracking-[-0.03em]">
          {active ? `Bem-vindo ao ${billing.planName}.` : 'Quase lá.'}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[12.5px] leading-relaxed text-muted">
          {active
            ? 'O novo plano já vale para todo o seu workspace. O briefing de amanhã e os agentes passam a usar a profundidade completa.'
            : 'Estamos aguardando a confirmação do provedor de pagamento. Isso costuma levar poucos segundos. Atualize esta página em instantes.'}
        </p>

        {active && billing.renewsAt && (
          <div className="mt-5 rounded-2xl border border-line/[0.08] bg-elevated/40 px-4 py-3 text-[11px] text-muted">
            {billing.cancelAtPeriodEnd ? 'Acesso garantido até' : 'Próxima renovação em'}{' '}
            <span className="font-semibold text-ink">
              {formatDate(billing.renewsAt, { day: '2-digit', month: 'long', year: 'numeric' })}
            </span>
          </div>
        )}

        {isMock && (
          <p className="mt-4 text-[10px] leading-relaxed text-faint">
            Demonstração local: nenhuma cobrança foi realizada. Você pode cancelar em Perfil →
            Assinatura.
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/hoje" className="btn-primary h-11 px-5 text-[12.5px]">
            Voltar ao seu dia <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/perfil" className="btn-secondary h-11 px-5 text-[12.5px]">
            Gerenciar assinatura
          </Link>
        </div>
      </div>
    </div>
  );
}
