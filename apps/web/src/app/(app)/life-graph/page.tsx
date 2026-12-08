import type { Metadata } from 'next';
import { Waypoints } from 'lucide-react';
import {
  LifeGraphView,
  type LifeGraphPayload,
} from '@/components/life-graph/life-graph-view';
import { PageHeader } from '@/components/ui/page-header';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

interface RawTimelineEntry {
  date: Date;
  stats: { nodes?: number; edges?: number } | null;
  version: string;
}

export const metadata: Metadata = {
  title: 'Life Graph',
};

export default async function LifeGraphPage() {
  const [graph, timeline] = await Promise.all([
    serverApi.get<LifeGraphPayload>('/life-graph'),
    serverApi.get<RawTimelineEntry[]>('/life-graph/timeline'),
  ]);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="O sistema operacional da sua vida"
        title="Life Graph"
        description="Sua vida não é uma lista de módulos. É uma rede. O Life Graph conecta metas, hábitos, dinheiro, tempo e relações para revelar onde uma decisão pequena muda todo o resto."
        actions={
          <span className="chip hidden border-lilac/20 bg-lilac/[0.06] text-lilac sm:flex">
            <Waypoints className="h-3 w-3" /> {graph.stats.nodes} nós conectados
          </span>
        }
      />
      <LifeGraphView
        graph={graph}
        timeline={timeline.map((entry) => ({
          date: new Date(entry.date).toISOString(),
          stats: entry.stats,
          version: entry.version,
        }))}
      />
    </div>
  );
}
