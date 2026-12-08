import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import { InsightsView, type InsightsPayload } from '@/components/insights/insights-view';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';
import type { AgentId } from '@resolvida/shared';

export const dynamic = 'force-dynamic';

interface AgentSummary {
  id: AgentId;
  name: string;
  role: string;
  accent: string;
  description: string;
  headline: string;
  summary: string;
  confidence: number;
}

export const metadata: Metadata = {
  title: 'Insights',
};

export default async function InsightsPage() {
  const [data, agents] = await Promise.all([
    serverApi.get<InsightsPayload>('/insights'),
    serverApi.get<AgentSummary[]>('/ai/agents'),
  ]);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Inteligência"
        title="Insights"
        description="Sinais, não ruído. O ResolVida observa o seu Life Graph, encontra desvios e transforma cada um em uma decisão possível — com o porquê e o impacto esperado."
        actions={
          <span className="chip hidden border-gold/20 bg-gold/[0.06] text-gold sm:flex">
            <Sparkles className="h-3 w-3" /> 5 conselheiros ativos
          </span>
        }
      />
      <InsightsView initial={data} agents={agents} />
    </div>
  );
}
