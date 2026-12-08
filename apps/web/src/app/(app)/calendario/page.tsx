import type { Metadata } from 'next';
import { CalendarDays } from 'lucide-react';
import { CalendarView, type EventRecord } from '@/components/calendar/calendar-view';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

interface RawEvent {
  id: string;
  title: string;
  description: string | null;
  startsAt: Date;
  endsAt: Date;
  location: string | null;
  kind: string;
  prepNeeded: boolean;
}

export const metadata: Metadata = {
  title: 'Calendário',
};

export default async function CalendarioPage() {
  const from = new Date();
  from.setDate(from.getDate() - 30);
  const to = new Date();
  to.setDate(to.getDate() + 100);
  const events = await serverApi.get<RawEvent[]>(
    `/calendar/events?from=${from.toISOString()}&to=${to.toISOString()}`,
  );

  const mapped: EventRecord[] = events.map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: new Date(event.startsAt).toISOString(),
    endsAt: new Date(event.endsAt).toISOString(),
    location: event.location,
    kind: event.kind,
    prepNeeded: event.prepNeeded,
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Tempo e presença"
        title="Calendário"
        description="O calendário não é um depósito de compromissos. É a forma como você escolhe gastar a única moeda que não volta."
        actions={
          <span className="chip hidden border-slate/20 bg-slate/[0.06] text-slate sm:flex">
            <CalendarDays className="h-3 w-3" /> {mapped.length} eventos no horizonte
          </span>
        }
      />
      <CalendarView initialEvents={mapped} />
    </div>
  );
}
