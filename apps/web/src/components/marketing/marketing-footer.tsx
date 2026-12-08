import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

const groups = [
  {
    title: 'Produto',
    links: [
      { href: '/#produto', label: 'Visão geral' },
      { href: '/#inteligencia', label: 'Life Intelligence Engine' },
      { href: '/#life-graph', label: 'Life Graph' },
      { href: '/planos', label: 'Planos e preços' },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { href: '/#manifesto', label: 'Manifesto' },
      { href: '/#seguranca', label: 'Segurança e privacidade' },
      { href: 'mailto:hello@resolvida.app', label: 'Contato' },
      { href: '/login', label: 'Entrar' },
    ],
  },
  {
    title: 'Confiança',
    links: [
      { href: '/privacidade', label: 'Política de privacidade' },
      { href: '/privacidade#7', label: 'Direitos LGPD' },
      { href: '/termos', label: 'Termos de uso' },
      { href: 'mailto:privacidade@resolvida.app', label: 'Encarregado de dados' },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="relative border-t border-line/[0.07] bg-bg">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              O Sistema Operacional da Vida Pessoal. Menos ruído, mais direção — todos os dias.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-sage/20 bg-sage/[0.06] px-3 py-1.5">
              <LockKeyhole className="h-3 w-3 text-sage" />
              <span className="text-[10px] font-semibold tracking-wide text-sage">
                Privacidade por padrão
              </span>
            </div>
          </div>

          {groups.map((group) => (
            <div key={group.title}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                {group.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={`${group.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1 text-[12.5px] text-muted transition-colors hover:text-ink"
                    >
                      {link.label}
                      <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line/[0.06] pt-6 text-[10.5px] text-faint sm:flex-row sm:items-center">
          <span>ResolVida © {new Date().getFullYear()}. Feito para vidas com direção.</span>
          <span className="hidden text-line/20 sm:block">·</span>
          <span>Não substitui aconselhamento médico, jurídico ou financeiro profissional.</span>
          <span className="sm:ml-auto">pt-BR · BRL</span>
        </div>
      </div>
    </footer>
  );
}
