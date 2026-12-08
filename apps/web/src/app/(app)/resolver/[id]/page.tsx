import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ProblemDetail } from '@resolvida/shared';
import { ProblemWorkspace } from '@/components/problems/problem-workspace';
import { ApiError } from '@/lib/api';
import { serverApi } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Plano de resolução' };

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();

  try {
    const [problem, availability] = await Promise.all([
      serverApi.get<ProblemDetail>('/problems/' + id),
      serverApi.get<{ aiAvailable: boolean }>('/problems/availability'),
    ]);
    return <ProblemWorkspace key={id} initial={problem} aiAvailable={availability.aiAvailable} />;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
