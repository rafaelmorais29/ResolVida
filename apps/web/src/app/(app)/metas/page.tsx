import type { Metadata } from 'next';
import { Sparkles, Target } from 'lucide-react';
import { GoalsBoard, type GoalRecord } from '@/components/goals/goals-board';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';
import type { LifeProfileView } from '@resolvida/shared';

export const dynamic = 'force-dynamic';

interface RawGoal {
  id: string;
  title: string;
  description: string | null;
  why: string | null;
  status: string;
  priority: string;
  targetAmount: string | number | null;
  currentAmount: string | number;
  targetDate: Date | null;
  category: string | null;
  createdAt: Date;
  actionPlans: Array<{ id: string; title: string; status: string }>;
}

interface MeResponse {
  profile: LifeProfileView;
}

export const metadata: Metadata = {
  title: 'Metas',
};

export default async function MetasPage() {
  const [goals, me] = await Promise.all([
    serverApi.get<RawGoal[]>('/goals'),
    serverApi.get<MeResponse>('/users/me'),
  ]);

  const mapped: GoalRecord[] = goals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    description: goal.description,
    why: goal.why,
    status: goal.status,
    priority: goal.priority,
    targetAmount: goal.targetAmount === null ? null : Number(goal.targetAmount),
    currentAmount: Number(goal.currentAmount),
    targetDate: goal.targetDate ? new Date(goal.targetDate).toISOString() : null,
    category: goal.category,
    createdAt: new Date(goal.createdAt).toISOString(),
    actionPlans: goal.actionPlans.map((plan) => ({
      id: plan.id,
      title: plan.title,
      status: plan.status,
    })),
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Direção de vida"
        title="Metas"
        description="Não é uma lista de desejos. Cada meta conecta um porquê a um número, uma data e um plano que cabe na vida real."
        actions={
          <span className="chip hidden border-gold/20 bg-gold/[0.06] text-gold sm:flex">
            <Target className="h-3 w-3" /> Progresso conectado
          </span>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-line/[0.07] bg-elevated/30 px-4 py-3">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
        <p className="text-[11px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">Como a engine pensa:</span> uma meta sem aporte é
          intenção; uma meta com aporte e prazo é um sistema. O Life Graph mede a distância entre as duas
          e ajusta suas prioridades diárias.
        </p>
      </div>

      <GoalsBoard initialGoals={mapped} plan={me.profile.plan} />
    </div>
  );
}
