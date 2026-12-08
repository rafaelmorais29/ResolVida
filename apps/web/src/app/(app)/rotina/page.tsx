import type { Metadata } from 'next';
import { Flame } from 'lucide-react';
import { HabitsView, type HabitRecord } from '@/components/habits/habits-view';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rotina',
};

export default async function RotinaPage() {
  const habits = await serverApi.get<HabitRecord[]>('/habits');

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Consistência"
        title="Rotina"
        description="Disciplina não é força. É um sistema que continua funcionando quando a motivação desaparece. Aqui, você desenha a menor versão possível — e a repete."
        actions={
          <span className="chip hidden border-rose/20 bg-rose/[0.06] text-rose sm:flex">
            <Flame className="h-3 w-3" /> {habits.filter((habit) => habit.active).length} hábitos ativos
          </span>
        }
      />
      <HabitsView initialHabits={habits} />
    </div>
  );
}
