import type { Metadata } from 'next';
import { CircleDollarSign, Sparkles } from 'lucide-react';
import { FinanceView, type FinanceSummary } from '@/components/finance/finance-view';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Finanças',
};

export default async function FinancasPage() {
  const summary = await serverApi.get<FinanceSummary>('/finance/summary');

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Liberdade financeira"
        title="Finanças"
        description="Dinheiro não é planilha. É tempo, escolha e tranquilidade. Aqui, o fluxo de caixa vira decisão — e o desperdício vira alavanca."
        actions={
          <span className="chip hidden border-sage/20 bg-sage/[0.06] text-sage sm:flex">
            <CircleDollarSign className="h-3 w-3" /> Score {Math.round(summary.score)}
          </span>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-line/[0.07] bg-elevated/30 px-4 py-3">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
        <p className="text-[11px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">A pergunta certa:</span> se sua renda sumisse amanhã,
          quantos meses de vida você teria? Hoje: {summary.emergencyMonths.toFixed(1)} meses. A meta
          saudável é 6.
        </p>
      </div>

      <FinanceView initial={summary} />

      <p className="text-center text-[10px] text-faint">
        Valores em BRL · últimos 30 dias · dados do seu workspace, isolados por tenant.
      </p>
    </div>
  );
}
