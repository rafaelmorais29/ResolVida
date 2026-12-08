import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { ThemeToggle } from '@/components/theme-toggle';

export function AuthPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-gold/[0.07] blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-slate/[0.05] blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(255,255,255,0.03),transparent_55%)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5">
        <header className="flex h-[76px] items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost hidden sm:inline-flex">
              Entrar
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </main>

        <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 py-7 text-[10px] text-faint">
          <span>ResolVida © {new Date().getFullYear()}</span>
          <span className="text-line/20">·</span>
          <Link href="/termos" className="transition-colors hover:text-ink">
            Termos
          </Link>
          <Link href="/privacidade" className="transition-colors hover:text-ink">
            Privacidade
          </Link>
          <span className="ml-auto">Privacidade por padrão.</span>
        </footer>
      </div>
    </div>
  );
}
