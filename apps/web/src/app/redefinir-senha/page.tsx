import type { Metadata } from 'next';
import { AuthPageShell } from '@/components/auth/auth-page-shell';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata: Metadata = {
  title: 'Criar nova senha',
  description: 'Defina uma nova senha para voltar ao seu Life Graph com segurança.',
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  return (
    <AuthPageShell>
      <ResetPasswordForm token={params.token} />
    </AuthPageShell>
  );
}
