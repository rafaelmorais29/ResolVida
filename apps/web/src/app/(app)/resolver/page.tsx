import type { Metadata } from 'next';
import type { ProblemSummary } from '@resolvida/shared';
import { ProblemsIndex } from '@/components/problems/problems-index';
import { serverApi } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Resolver' };

export default async function ResolverPage() {
  const { items } = await serverApi.get<{ items: ProblemSummary[] }>('/problems');
  return <ProblemsIndex items={items} />;
}
