import type { Metadata } from 'next';
import { ListChecks, Loader2, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';
import type { BriefingOutput } from '@resolvida/shared';
import type { TaskRecord } from '@/components/priorities/priorities-board';
import { PrioritiesBoard } from '@/components/priorities/priorities-board';

export const dynamic = 'force-dynamic';

interface RawTask {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  impact: number;
  estimatedMinutes: number;
  dueAt: Date | null;
  category: string | null;
  createdAt: Date;
}

export const metadata: Metadata = {
  title: 'Prioridades',
};

export default async function PrioridadesPage() {
  const [tasks, briefing] = await Promise.all([
    serverApi.get<RawTask[]>('/tasks'),
    serverApi.get<BriefingOutput>('/briefings/today'),
  ]);

  const mapped: TaskRecord[] = tasks.map((task) => ({
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    impact: task.impact,
    estimatedMinutes: task.estimatedMinutes ?? 30,
    dueAt: task.dueAt ? new Date(task.dueAt).toISOString() : null,
    category: task.category,
    createdAt: new Date(task.createdAt).toISOString(),
  }));

  const open = mapped.filter((task) => task.status !== 'DONE');
  const overdue = open.filter(
    (task) => task.dueAt && new Date(task.dueAt).getTime() < Date.now(),
  ).length;
  const completion = mapped.length
    ? Math.round(((mapped.length - open.length) / mapped.length) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Atenção protegida"
        title="Prioridades"
        description="Sua fila foi reduzida ao que muda o resultado. O que não tem impacto real fica em espera — visível, mas fora do caminho."
        actions={
          <div className="hidden items-center gap-2 sm:flex">
            <span className="chip border-gold/20 bg-gold/[0.06] text-gold">
              <Sparkles className="h-3 w-3" /> Engine ativa
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Abertas', value: open.length, hint: 'na fila agora' },
          { label: 'Atrasadas', value: overdue, hint: overdue > 0 ? 'exigem decisão' : 'nada vencido' },
          { label: 'Conclusão', value: `${completion}%`, hint: 'histórico recente' },
          { label: 'Espera', value: briefing.waiting.length, hint: 'adiar não custa' },
        ].map((stat) => (
          <div key={stat.label} className="surface-subtle px-4 py-3.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-faint">{stat.label}</p>
            <p className="mt-1 font-display text-2xl leading-none">{stat.value}</p>
            <p className="mt-1 text-[10px] text-muted">{stat.hint}</p>
          </div>
        ))}
      </div>

      <PrioritiesBoard
        initialTasks={mapped}
        attention={briefing.attention}
        waiting={briefing.waiting}
      />

      <div className="flex items-center justify-center gap-2 text-[10px] text-faint">
        <ListChecks className="h-3 w-3" />
        Prioridades são recalculadas a cada atualização do Life Graph.
        <Loader2 className="h-3 w-3" />
      </div>
    </div>
  );
}
