'use client';

import {
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  CreditCard,
  Flame,
  Goal,
  House,
  ListChecks,
  LifeBuoy,
  LogOut,
  Menu,
  Settings2,
  Sparkles,
  Waypoints,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/avatar';
import { Logo } from '@/components/brand/logo';
import { CommandMenu } from '@/components/command-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const navigation = [
  {
    label: 'Vida',
    items: [
      { href: '/hoje', label: 'Seu Dia', icon: House },
      { href: '/resolver', label: 'Resolver', icon: LifeBuoy },
      { href: '/prioridades', label: 'Prioridades', icon: ListChecks },
      { href: '/metas', label: 'Metas', icon: Goal },
      { href: '/financas', label: 'Finanças', icon: CreditCard },
      { href: '/calendario', label: 'Calendário', icon: CalendarDays },
      { href: '/rotina', label: 'Rotina', icon: Flame },
    ],
  },
  {
    label: 'Inteligência',
    items: [
      { href: '/insights', label: 'Insights', icon: Sparkles },
      { href: '/life-graph', label: 'Life Graph', icon: Waypoints },
    ],
  },
  {
    label: 'Conta',
    items: [{ href: '/perfil', label: 'Perfil e plano', icon: Settings2 }],
  },
];

const planLabel: Record<string, string> = {
  FREE: 'Free',
  PRO: 'Pro',
  ELITE: 'Elite',
};

export interface ShellProfile {
  name: string;
  email: string;
  plan: string;
  workspaceName: string;
  avatarUrl?: string | null;
}

export function AppShell({
  profile,
  children,
}: {
  profile: ShellProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const current =
    navigation
      .flatMap((group) => group.items)
      .find((item) => pathname === item.href || pathname.startsWith(item.href + '/'))?.label ?? 'ResolVida';

  const logout = async () => {
    setSigningOut(true);
    try {
      await api.post('/auth/logout');
    } catch {
      // A sessão local é encerrada mesmo se a API estiver indisponível.
    } finally {
      router.push('/login');
      router.refresh();
    }
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href="/hoje" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="icon-button lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-4 pb-4">
        <div className="flex items-center gap-3 rounded-2xl border border-line/[0.07] bg-elevated/50 p-3">
          <Avatar name={profile.name} src={profile.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{profile.workspaceName}</p>
            <p className="truncate text-[10px] text-faint">Plano {planLabel[profile.plan] ?? profile.plan}</p>
          </div>
          <span className="rounded-full border border-gold/25 bg-gold/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-gold">
            {planLabel[profile.plan] ?? profile.plan}
          </span>
        </div>
      </div>

      <div className="px-4 pb-4">
        <CommandMenu />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn('nav-item', active && 'nav-item-active')}
                  >
                    <Icon className={cn('h-4 w-4', active ? 'text-gold' : 'text-faint')} />
                    <span className="flex-1">{item.label}</span>
                    {active && <span className="h-1 w-1 rounded-full bg-gold" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line/[0.06] p-4">
        <div className="mb-3 rounded-2xl border border-line/[0.07] bg-gradient-to-br from-elevated/80 to-transparent p-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <p className="text-[11px] font-semibold text-ink">Life Intelligence Engine</p>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
            Consulte cinco perspectivas sobre o seu Life Graph.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Avatar name={profile.name} src={profile.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{profile.name}</p>
            <p className="truncate text-[10px] text-faint">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={signingOut}
            className="icon-button h-8 w-8"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-0 h-[420px] w-[420px] rounded-full bg-gold/[0.035] blur-[110px]" />
        <div className="absolute right-0 top-1/3 h-[360px] w-[360px] rounded-full bg-slate/[0.03] blur-[120px]" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line/[0.06] bg-surface/70 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
          />
          <aside className="relative h-full w-[280px] border-r border-line/10 bg-surface shadow-soft animate-fade-in">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="relative lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line/[0.06] bg-bg/80 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="icon-button lg:hidden"
            aria-label="Abrir menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] text-faint">
              <span>ResolVida</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-muted">{current}</span>
            </div>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <div className="mr-1 flex items-center gap-2 rounded-full border border-sage/20 bg-sage/[0.07] px-3 py-1.5">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-sage" />
              <span className="text-[10px] font-semibold tracking-wide text-sage">
                Life Graph conectado
              </span>
            </div>
            <ThemeToggle />
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              className="flex items-center gap-2 rounded-full border border-line/10 bg-elevated/60 py-1 pl-1 pr-2.5 transition-colors hover:border-line/20"
              aria-label="Abrir menu da conta"
            >
              <Avatar name={profile.name} src={profile.avatarUrl} size="sm" />
              <span className="hidden max-w-[110px] truncate text-xs font-semibold text-ink sm:block">
                {profile.name.split(' ')[0]}
              </span>
            </button>
            {menuOpen && (
              <>
                <button
                  type="button"
                  aria-label="Fechar menu da conta"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-10 cursor-default"
                />
                <div className="absolute right-0 top-12 z-20 w-60 overflow-hidden rounded-2xl border border-line/10 bg-surface p-1.5 shadow-soft animate-scale-in">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-xs font-semibold">{profile.name}</p>
                    <p className="truncate text-[10px] text-faint">{profile.email}</p>
                  </div>
                  <div className="my-1 h-px bg-line/[0.07]" />
                  <Link
                    href="/perfil"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-muted transition-colors hover:bg-elevated hover:text-ink"
                  >
                    <Settings2 className="h-3.5 w-3.5" /> Perfil e plano
                  </Link>
                  <Link
                    href="/life-graph"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-muted transition-colors hover:bg-elevated hover:text-ink"
                  >
                    <ChartNoAxesCombined className="h-3.5 w-3.5" /> Meu Life Graph
                  </Link>
                  <div className="my-1 h-px bg-line/[0.07]" />
                  <button
                    type="button"
                    onClick={logout}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-muted transition-colors hover:bg-elevated hover:text-ink disabled:opacity-60"
                  >
                    <LogOut className="h-3.5 w-3.5" /> {signingOut ? 'Saindo...' : 'Sair da conta'}
                  </button>
                </div>
              </>
            )}
          </div>
          <div className="sm:hidden">
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-2 px-5 pb-8 text-[10px] text-faint sm:px-8 lg:px-10">
          <span>ResolVida © {new Date().getFullYear()}</span>
          <span className="text-line/20">·</span>
          <span>Privacidade por padrão. Seus dados, seu Life Graph.</span>
          <span className="ml-auto hidden items-center gap-1.5 sm:flex">
            <span className="h-1 w-1 rounded-full bg-sage" /> Engine determinística + IA
          </span>
        </footer>
      </div>
    </div>
  );
}
