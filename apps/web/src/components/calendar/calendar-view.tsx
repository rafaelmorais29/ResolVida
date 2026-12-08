'use client';

import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { api, ApiError } from '@/lib/api';
import { cn, eventKindLabel, formatDate, formatTime } from '@/lib/utils';

export interface EventRecord {
  id: string;
  title: string;
  description?: string | null;
  startsAt: string;
  endsAt: string;
  location?: string | null;
  kind: string;
  prepNeeded: boolean;
}

const kindColor: Record<string, string> = {
  WORK: '#8BA4C7',
  PERSONAL: '#C6A87C',
  HEALTH: '#7FB69B',
  FAMILY: '#C98F86',
  LEARNING: '#B9A2D0',
  SOCIAL: '#C98F86',
  FINANCE: '#7FB69B',
  TRAVEL: '#C6A87C',
  FOCUS: '#8BA4C7',
};

const weekdays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const eventKinds = ['WORK', 'PERSONAL', 'HEALTH', 'FAMILY', 'LEARNING', 'SOCIAL', 'FINANCE', 'FOCUS'];

const dateKey = (date: Date) => date.toDateString();

export function CalendarView({ initialEvents }: { initialEvents: EventRecord[] }) {
  const router = useRouter();
  const today = new Date();
  const [events, setEvents] = useState(initialEvents);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<Date>(today);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
    start: '09:00',
    end: '10:00',
    kind: 'WORK',
    location: '',
    prepNeeded: false,
  });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, EventRecord[]>();
    for (const event of events) {
      const key = dateKey(new Date(event.startsAt));
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    }
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(year, monthIndex, index - firstWeekday + 1);
      return {
        date,
        inMonth: date.getMonth() === monthIndex,
        isToday: dateKey(date) === dateKey(today),
      };
    });
  }, [month, today]);

  const selectedEvents = eventsByDay.get(dateKey(selected)) ?? [];
  const monthEvents = events.filter((event) => {
    const date = new Date(event.startsAt);
    return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();
  });
  const meetingHours = monthEvents.reduce(
    (sum, event) => sum + (new Date(event.endsAt).getTime() - new Date(event.startsAt).getTime()) / 3_600_000,
    0,
  );
  const upcoming = events
    .filter((event) => new Date(event.startsAt).getTime() >= Date.now() - 3_600_000)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 5);

  const shiftMonth = (delta: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    setSelected(next);
  };

  const goToday = () => {
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(today);
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const startsAt = new Date(`${form.date}T${form.start}:00`);
      let endsAt = new Date(`${form.date}T${form.end}:00`);
      if (endsAt.getTime() <= startsAt.getTime()) {
        endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
      }
      const created = await api.post<EventRecord>('/calendar/events', {
        title: form.title,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        kind: form.kind,
        prepNeeded: form.prepNeeded,
        ...(form.location ? { location: form.location } : {}),
      });
      setEvents((current) => [
        ...current,
        {
          ...created,
          startsAt: new Date(created.startsAt).toISOString(),
          endsAt: new Date(created.endsAt).toISOString(),
        },
      ]);
      setOpen(false);
      const createdDate = new Date(`${form.date}T12:00:00`);
      setSelected(createdDate);
      setMonth(new Date(createdDate.getFullYear(), createdDate.getMonth(), 1));
      setForm((current) => ({ ...current, title: '', location: '', prepNeeded: false }));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Não foi possível criar o evento.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setPendingId(id);
    try {
      await api.delete(`/calendar/events/${id}`);
      setEvents((current) => current.filter((event) => event.id !== id));
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const openCreate = (date?: Date) => {
    const target = date ?? selected;
    const key = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
    setForm((current) => ({ ...current, date: key }));
    setError(null);
    setOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Eventos no mês', value: monthEvents.length, hint: formatMonth(month) },
          { label: 'Horas comprometidas', value: `${meetingHours.toFixed(1)}h`, hint: 'no calendário' },
          { label: 'Precisam de preparo', value: monthEvents.filter((event) => event.prepNeeded).length, hint: 'não deixe para a hora' },
          { label: 'Dias com agenda', value: new Set(monthEvents.map((event) => dateKey(new Date(event.startsAt)))).size, hint: 'de 30/31 dias' },
        ].map((stat) => (
          <div key={stat.label} className="surface-subtle px-4 py-3.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-faint">{stat.label}</p>
            <p className="mt-1 font-display text-2xl leading-none">{stat.value}</p>
            <p className="mt-1 text-[10px] text-muted">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card p-4 sm:p-5 lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl capitalize leading-none tracking-[-0.01em]">
                {formatMonth(month)}
              </h2>
              <p className="mt-1.5 text-[10px] text-faint">
                Clique em um dia para ver ou criar. O que precisa de preparo é sinalizado.
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => shiftMonth(-1)} className="icon-button h-8 w-8" aria-label="Mês anterior">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={goToday} className="btn-ghost h-8 px-2.5 text-[10px]">
                Hoje
              </button>
              <button type="button" onClick={() => shiftMonth(1)} className="icon-button h-8 w-8" aria-label="Próximo mês">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => openCreate()} className="btn-primary ml-1 h-8 px-3 text-[10.5px]">
                <Plus className="h-3 w-3" /> Evento
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1">
            {weekdays.map((weekday) => (
              <div key={weekday} className="pb-2 text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
                {weekday}
              </div>
            ))}
            {cells.map((cell) => {
              const dayEvents = eventsByDay.get(dateKey(cell.date)) ?? [];
              const isSelected = dateKey(cell.date) === dateKey(selected);
              return (
                <button
                  key={cell.date.toISOString()}
                  type="button"
                  onClick={() => setSelected(cell.date)}
                  onDoubleClick={() => openCreate(cell.date)}
                  className={cn(
                    'group relative flex min-h-[68px] flex-col items-start rounded-xl border p-1.5 text-left transition-all sm:min-h-[86px]',
                    isSelected
                      ? 'border-gold/40 bg-gold/[0.06]'
                      : 'border-transparent hover:border-line/[0.08] hover:bg-elevated/40',
                    !cell.inMonth && 'opacity-35',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold',
                      cell.isToday ? 'bg-gold text-bg' : 'text-muted',
                    )}
                  >
                    {cell.date.getDate()}
                  </span>
                  <div className="mt-1 w-full space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div key={event.id} className="flex items-center gap-1">
                        <span
                          className="h-1 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: kindColor[event.kind] ?? '#C6A87C' }}
                        />
                        <span className="truncate text-[8.5px] leading-tight text-muted">{event.title}</span>
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <span className="block text-[8px] text-faint">+{dayEvents.length - 2} eventos</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <div className="space-y-4 lg:col-span-4">
          <section className="surface-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold capitalize">
                  {formatDate(selected, { weekday: 'long', day: '2-digit', month: 'long' })}
                </h2>
                <p className="mt-0.5 text-[10px] text-faint">
                  {selectedEvents.length} {selectedEvents.length === 1 ? 'compromisso' : 'compromissos'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreate(selected)}
                className="icon-button h-8 w-8"
                aria-label="Novo evento neste dia"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {selectedEvents.map((event) => {
                const prep = event.prepNeeded;
                return (
                  <div key={event.id} className="group rounded-xl border border-line/[0.06] bg-elevated/30 p-3">
                    <div className="flex items-start gap-2.5">
                      <span
                        className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: kindColor[event.kind] ?? '#C6A87C' }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11.5px] font-semibold leading-snug text-ink">{event.title}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[9.5px] text-faint">
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="h-2.5 w-2.5" />
                            {formatTime(event.startsAt)} — {formatTime(event.endsAt)}
                          </span>
                          <span>{eventKindLabel(event.kind)}</span>
                        </p>
                        {event.location && (
                          <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-faint">
                            <MapPin className="h-2.5 w-2.5" /> {event.location}
                          </p>
                        )}
                        {prep && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gold/10 px-1.5 py-0.5 text-[8.5px] font-semibold text-gold">
                            <Sparkles className="h-2 w-2" /> precisa de preparo
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(event.id)}
                        disabled={pendingId === event.id}
                        className="text-faint opacity-0 transition-opacity hover:text-rose group-hover:opacity-100"
                        aria-label="Remover evento"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {selectedEvents.length === 0 && (
                <div className="rounded-xl border border-dashed border-line/10 px-4 py-8 text-center">
                  <CalendarDays className="mx-auto h-5 w-5 text-faint" />
                  <p className="mt-2 text-[11px] font-medium text-ink">Dia livre</p>
                  <p className="mt-1 text-[10px] text-muted">
                    Um espaço sem agenda é onde o trabalho profundo acontece.
                  </p>
                  <button type="button" onClick={() => openCreate(selected)} className="btn-ghost mt-2 h-7 text-[10px] text-gold">
                    Adicionar algo <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold">Próximos compromissos</h2>
            <p className="mt-0.5 text-[10px] text-faint">O que exige sua presença em breve.</p>
            <div className="mt-3 space-y-2.5">
              {upcoming.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => {
                    const date = new Date(event.startsAt);
                    setSelected(date);
                    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                  }}
                  className="flex w-full items-center gap-2.5 text-left"
                >
                  <div className="w-9 shrink-0 text-center">
                    <p className="text-[9px] uppercase text-faint">
                      {formatDate(event.startsAt, { month: 'short' })}
                    </p>
                    <p className="font-display text-base leading-none">
                      {formatDate(event.startsAt, { day: '2-digit' })}
                    </p>
                  </div>
                  <span className="h-6 w-px bg-line/10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium text-ink">{event.title}</p>
                    <p className="text-[9.5px] text-faint">
                      {formatTime(event.startsAt)} · {eventKindLabel(event.kind)}
                    </p>
                  </div>
                </button>
              ))}
              {upcoming.length === 0 && (
                <p className="py-4 text-center text-[11px] text-faint">Nenhum compromisso à frente.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Novo evento"
        description="Tempo é o recurso mais escasso. Coloque no calendário apenas o que merece existir."
      >
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="label-base">Título</label>
            <input
              required
              autoFocus
              maxLength={180}
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Ex.: Reunião de planejamento"
              className="input-base"
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="label-base">Data</label>
              <input
                type="date"
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                className="input-base px-2.5"
              />
            </div>
            <div>
              <label className="label-base">Início</label>
              <input
                type="time"
                value={form.start}
                onChange={(event) => setForm((current) => ({ ...current, start: event.target.value }))}
                className="input-base px-2.5"
              />
            </div>
            <div>
              <label className="label-base">Fim</label>
              <input
                type="time"
                value={form.end}
                onChange={(event) => setForm((current) => ({ ...current, end: event.target.value }))}
                className="input-base px-2.5"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base">Tipo</label>
              <select
                value={form.kind}
                onChange={(event) => setForm((current) => ({ ...current, kind: event.target.value }))}
                className="input-base"
              >
                {eventKinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {eventKindLabel(kind)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-base">Local</label>
              <input
                maxLength={200}
                value={form.location}
                onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))}
                placeholder="Opcional"
                className="input-base"
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line/[0.08] px-3 py-2.5">
            <input
              type="checkbox"
              checked={form.prepNeeded}
              onChange={(event) => setForm((current) => ({ ...current, prepNeeded: event.target.checked }))}
              className="h-3.5 w-3.5 accent-gold"
            />
            <span className="text-xs text-muted">Exige preparação antes</span>
          </label>
          {error && <p className="text-xs text-rose">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary h-9 px-4 text-xs">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary h-9 px-4 text-xs">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarDays className="h-3.5 w-3.5" />}
              Criar evento
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

function formatMonth(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date);
}
