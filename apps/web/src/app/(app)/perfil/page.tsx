import type { Metadata } from 'next';
import {
  CalendarDays,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { BillingPanel } from '@/components/billing/billing-panel';
import type { BillingState } from '@/components/billing/types';
import { AccountPanels } from '@/components/profile/account-panels';
import { PageHeader, SectionHeader } from '@/components/ui/page-header';
import { ProfileSettings } from '@/components/profile/profile-settings';
import { serverApi } from '@/lib/server-api';
import { formatDate } from '@/lib/utils';
import type { LifeProfileView } from '@resolvida/shared';

export const dynamic = 'force-dynamic';

interface MeResponse {
  profile: LifeProfileView;
  user: {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string | null;
    hasPassword: boolean;
    createdAt: string;
  };
  workspace: {
    id: string;
    name: string;
    plan: string;
    role: string;
    members: Array<{ id: string; name: string; email: string; role: string }>;
  };
  score: {
    life: number;
    financial: number;
    productivity: number;
    focus: number;
    goalProgress: number;
    consistency: number;
  } | null;
}

export const metadata: Metadata = {
  title: 'Perfil',
};

export default async function PerfilPage() {
  const [me, billing] = await Promise.all([
    serverApi.get<MeResponse>('/users/me'),
    serverApi.get<BillingState>('/billing'),
  ]);
  const { profile, user, workspace } = me;

  return (
    <div className="space-y-7 animate-fade-up">
      <PageHeader
        eyebrow="Conta e contexto"
        title="Perfil e plano"
        description="O Life Intelligence Engine só é tão bom quanto o contexto que recebe. Mantenha sua realidade atualizada — sem perfeccionismo."
        actions={
          <Link href="/planos" className="btn-secondary">
            <Sparkles className="h-3.5 w-3.5" /> Ver planos
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[0.72fr_1.28fr]">
        <div className="space-y-4">
          <section className="surface-card p-5">
            <div className="flex items-center gap-4">
              <Avatar name={user.name} src={user.avatarUrl} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-display text-2xl leading-none tracking-[-0.02em]">
                  {user.name}
                </p>
                <p className="mt-1 truncate text-[11px] text-faint">{user.email}</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-line/[0.06] pt-4">
              <div className="flex items-center gap-2.5 text-[11px]">
                <Users className="h-3.5 w-3.5 text-faint" />
                <span className="text-faint">Workspace</span>
                <span className="ml-auto font-semibold text-ink">{workspace.name}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px]">
                <ShieldCheck className="h-3.5 w-3.5 text-faint" />
                <span className="text-faint">Papel</span>
                <span className="ml-auto font-semibold text-ink">{workspace.role}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px]">
                <Mail className="h-3.5 w-3.5 text-faint" />
                <span className="text-faint">Conta criada</span>
                <span className="ml-auto font-semibold text-ink">
                  {formatDate(user.createdAt, { month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px]">
                <CalendarDays className="h-3.5 w-3.5 text-faint" />
                <span className="text-faint">Fuso horário</span>
                <span className="ml-auto font-semibold text-ink">{profile.timezone}</span>
              </div>
            </div>
          </section>

          <section className="surface-card p-5">
            <SectionHeader title="Pessoas neste workspace" hint={`${workspace.members.length} membros`} />
            <div className="mt-3 space-y-2">
              {workspace.members.map((member) => (
                <div key={member.id} className="flex items-center gap-2.5 rounded-xl border border-line/[0.05] p-2">
                  <Avatar name={member.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold">{member.name}</p>
                    <p className="truncate text-[9px] text-faint">{member.email}</p>
                  </div>
                  <span className="rounded-full border border-line/[0.08] px-2 py-0.5 text-[8.5px] font-semibold text-faint">
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line/[0.07] bg-elevated/30 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
              <p className="text-[10px] leading-relaxed text-muted">
                Seus dados pertencem a você. Exportação, correção e exclusão estão disponíveis pelo
                e-mail{' '}
                <a
                  href="mailto:privacidade@resolvida.app"
                  className="text-gold underline-offset-4 hover:underline"
                >
                  privacidade@resolvida.app
                </a>
                . Nada é vendido ou usado para treinar modelos públicos.
              </p>
            </div>
          </section>
        </div>

        <div>
          <ProfileSettings
            initial={{
              name: user.name,
              headline: profile.headline ?? '',
              biggestConcern: profile.biggestConcern ?? '',
              primaryGoal: profile.primaryGoal ?? '',
              dreams: profile.dreams ?? [],
              monthlyIncome: profile.monthlyIncome,
              hasDebt: profile.hasDebt,
              debtAmount: profile.debtAmount,
              savingsGoal: profile.savingsGoal,
              sleepTarget: profile.sleepTarget,
              workStart: profile.workStart,
              workEnd: profile.workEnd,
              riskTolerance: profile.riskTolerance,
            }}
          />
        </div>
      </div>

      <BillingPanel initial={billing} />

      <div>
        <SectionHeader
          title="Conta, segurança e privacidade"
          hint="Troque a senha, exporte ou exclua seus dados quando quiser."
          className="mb-3"
        />
        <AccountPanels email={user.email} hasPassword={user.hasPassword} />
      </div>
    </div>
  );
}
