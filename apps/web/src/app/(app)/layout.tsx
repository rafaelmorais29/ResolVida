import { redirect } from 'next/navigation';
import { AppShell } from '@/components/app-shell/app-shell';
import { serverApi } from '@/lib/server-api';
import type { LifeProfileView } from '@resolvida/shared';

interface MeResponse {
  profile: LifeProfileView;
  workspace: { id: string; name: string; plan: string; role: string };
  user: { id: string; email: string; name: string; avatarUrl?: string | null };
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await serverApi.get<MeResponse>('/users/me');
  if (!me.profile.onboardingCompleted) redirect('/onboarding');

  return (
    <AppShell
      profile={{
        name: me.user.name,
        email: me.user.email,
        plan: me.workspace.plan,
        workspaceName: me.workspace.name,
        avatarUrl: me.user.avatarUrl,
      }}
    >
      {children}
    </AppShell>
  );
}
