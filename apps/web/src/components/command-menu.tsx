'use client';

import {
  CalendarDays,
  ChartNoAxesCombined,
  Command,
  CreditCard,
  Flame,
  Gauge,
  Goal,
  House,
  ListChecks,
  LifeBuoy,
  Loader2,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Waypoints,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const items = [
  { href: '/hoje', label: 'Seu Dia', group: 'Vida', icon: House },
  { href: '/resolver', label: 'Resolver', group: 'Vida', icon: LifeBuoy },
  { href: '/prioridades', label: 'Prioridades', group: 'Vida', icon: ListChecks },
  { href: '/metas', label: 'Metas', group: 'Vida', icon: Goal },
  { href: '/financas', label: 'Finanças', group: 'Vida', icon: CreditCard },
  { href: '/calendario', label: 'Calendário', group: 'Vida', icon: CalendarDays },
  { href: '/rotina', label: 'Rotina', group: 'Vida', icon: Flame },
  { href: '/insights', label: 'Insights', group: 'Inteligência', icon: Sparkles },
  { href: '/life-graph', label: 'Life Graph', group: 'Inteligência', icon: Waypoints },
  { href: '/perfil', label: 'Perfil e preferências', group: 'Conta', icon: Settings2 },
];

export function CommandMenu({ className }: { className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((current) => !current);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setMessage(null);
      window.setTimeout(() => inputRef.current?.focus(), 30);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const filtered = items.filter((item) =>
    `${item.label} ${item.group}`.toLowerCase().includes(query.toLowerCase()),
  );

  const refresh = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await api.post('/briefings/refresh');
      router.refresh();
      setMessage('Seu dia foi recalculado.');
      window.setTimeout(() => {
        setOpen(false);
        router.push('/hoje');
      }, 500);
    } catch {
      setMessage('Não foi possível recalcular agora.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'group flex h-9 w-full items-center gap-2.5 rounded-full border border-line/[0.09] bg-elevated/60 px-3.5 text-left text-xs text-faint transition-all hover:border-line/20 hover:bg-elevated hover:text-muted',
          className,
        )}
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1">Buscar ou ir para...</span>
        <span className="hidden items-center gap-0.5 rounded-md border border-line/10 bg-surface px-1.5 py-0.5 text-[10px] text-faint sm:flex">
          <Command className="h-2.5 w-2.5" />K
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[110] flex items-start justify-center px-4 pt-[12vh] sm:pt-[18vh]">
          <button
            aria-label="Fechar"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-md animate-fade-in"
          />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-line/10 bg-surface shadow-soft animate-scale-in">
            <div className="flex items-center gap-3 border-b border-line/[0.07] px-4">
              <Search className="h-4 w-4 text-faint" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Para onde você quer ir?"
                className="h-14 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              />
              <kbd className="rounded border border-line/10 px-1.5 py-0.5 text-[10px] text-faint">ESC</kbd>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {filtered.length === 0 && (
                <p className="px-3 py-8 text-center text-xs text-muted">Nada encontrado.</p>
              )}
              {filtered.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(item.href);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-muted transition-colors hover:bg-elevated hover:text-ink"
                  >
                    <Icon className="h-4 w-4 text-faint" />
                    <span className="flex-1">{item.label}</span>
                    <span className="text-[10px] uppercase tracking-wider text-faint">{item.group}</span>
                  </button>
                );
              })}
              <div className="my-1 h-px bg-line/[0.06]" />
              <button
                type="button"
                onClick={refresh}
                disabled={busy}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-muted transition-colors hover:bg-elevated hover:text-ink disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin text-gold" />
                ) : (
                  <RefreshCw className="h-4 w-4 text-gold" />
                )}
                <span className="flex-1">Recalcular meu dia com IA</span>
                <span className="text-[10px] uppercase tracking-wider text-faint">Ação</span>
              </button>
              {message && <p className="px-3 py-2 text-xs text-sage">{message}</p>}
            </div>
            <div className="flex items-center gap-4 border-t border-line/[0.07] px-4 py-2.5 text-[10px] text-faint">
              <span className="flex items-center gap-1">
                <Gauge className="h-3 w-3" /> Navegação instantânea
              </span>
              <span className="ml-auto flex items-center gap-1">
                <ChartNoAxesCombined className="h-3 w-3" /> Life Graph conectado
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
