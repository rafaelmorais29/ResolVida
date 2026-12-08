import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { PaidPlan } from '@resolvida/shared';
import { PlanCheckout } from '@/components/billing/plan-checkout';
import type { BillingState } from '@/components/billing/types';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Assinar',
  description: 'Escolha o plano do ResolVida que acompanha a profundidade que você quer viver.',
};

interface AssinarPageProps {
  params: Promise<{ plan: string }>;
}

export default async function AssinarPage({ params }: AssinarPageProps) {
  const { plan } = await params;
  const normalized = plan.toLowerCase();
  if (normalized !== 'pro' && normalized !== 'elite') notFound();
  const billing = await serverApi.get<BillingState>('/billing');

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Assinatura"
        title="Invista em direção."
        description="Sem fidelidade, sem letras miúdas. Você pode mudar de plano ou cancelar quando quiser — seus dados continuam seus."
        actions={
          <Link href="/perfil" className="btn-secondary h-9 text-[11.5px]">
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao perfil
          </Link>
        }
      />
      <PlanCheckout initial={billing} plan={normalized.toUpperCase() as PaidPlan} />
    </div>
  );
}
