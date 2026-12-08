'use client';

import { Loader2, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

export function RefreshButton({
  path = '/briefings/refresh',
  label = 'Recalcular briefing',
  busyLabel = 'Analisando seu Life Graph...',
  className,
}: {
  path?: string;
  label?: string;
  busyLabel?: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const run = async () => {
    setBusy(true);
    setError(false);
    try {
      await api.post(path);
      router.refresh();
    } catch {
      setError(true);
      window.setTimeout(() => setError(false), 4000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      className={cn('btn-secondary h-9 px-3.5 text-xs', className)}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" />
      ) : (
        <RefreshCw className="h-3.5 w-3.5" />
      )}
      {busy ? busyLabel : error ? 'Tente novamente' : label}
    </button>
  );
}
