import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { OnboardingWizard, type OnboardingInitial } from '@/components/onboarding/onboarding-wizard';
import { serverApi } from '@/lib/server-api';
import type { LifeProfileView } from '@resolvida/shared';

export const metadata: Metadata = {
  title: 'Configurar sua vida',
  description: 'Uma entrevista curta para o ResolVida entender o que importa para você.',
};

interface MeResponse {
  profile: LifeProfileView;
  user: { name: string; email: string };
}

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const me = await serverApi.get<MeResponse>('/users/me');

  if (me.profile.onboardingCompleted) redirect('/hoje');

  const currency =
    me.profile.currency === 'USD' || me.profile.currency === 'EUR' ? me.profile.currency : 'BRL';

  const initial: OnboardingInitial = {
    name: me.user.name || me.profile.name || '',
    biggestConcern:
      me.profile.biggestConcern === 'Ainda não definido.' ? '' : me.profile.biggestConcern,
    primaryGoal: me.profile.primaryGoal === 'Ainda não definido.' ? '' : me.profile.primaryGoal,
    goalHorizon: '1y',
    monthlyIncome: me.profile.monthlyIncome,
    hasDebt: me.profile.hasDebt,
    debtAmount: me.profile.debtAmount,
    savingsGoal: me.profile.savingsGoal,
    dreams: me.profile.dreams ?? [],
    sleepTarget: me.profile.sleepTarget || '23:00',
    workStart: me.profile.workStart || '09:00',
    workEnd: me.profile.workEnd || '18:00',
    riskTolerance: me.profile.riskTolerance,
    currency,
  };

  return <OnboardingWizard initial={initial} />;
}
