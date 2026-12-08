'use client';

import { ArrowDownRight, ArrowRight, Check, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { ProblemDetail, ProblemSummary } from '@resolvida/shared';
import { api } from '@/lib/api';

export function ProblemsIndex({ items }: { items: ProblemSummary[] }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError('');
    try {
      const problem = await api.post<ProblemDetail>('/problems', {
        title: form.get('title'),
        description: form.get('description'),
      });
      router.push('/resolver/' + problem.id);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível registrar o problema.');
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex items-start justify-between gap-4 border-b border-line/10 pb-7 sm:mb-10">
        <div>
          <h1 className="font-display text-5xl tracking-tight text-ink sm:text-6xl">
            O que você precisa resolver?
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Conte o que está acontecendo, organize os próximos passos e acompanhe seu progresso.
          </p>
        </div>
        <ArrowDownRight
          aria-hidden
          className="mt-2 hidden h-12 w-12 shrink-0 text-gold sm:block"
          strokeWidth={1}
        />
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <form onSubmit={create} className="rounded-2xl border border-line/10 bg-surface p-5 sm:p-7">
          <h2 className="mb-5 font-display text-3xl">Novo problema</h2>
          <label className="block text-sm font-medium" htmlFor="problem-title">
            Título
          </label>
          <input
            id="problem-title"
            name="title"
            className="input-base mt-2"
            minLength={3}
            maxLength={100}
            required
          />
          <label className="mt-5 block text-sm font-medium" htmlFor="problem-description">
            O que está acontecendo?
          </label>
          <textarea
            id="problem-description"
            name="description"
            className="textarea-base mt-2 min-h-36"
            minLength={10}
            maxLength={4000}
            required
            placeholder="Descreva o que você quer mudar e o que já tentou."
          />
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Evite incluir senhas, documentos ou dados de outras pessoas.
          </p>
          {error && (
            <p role="alert" className="mt-4 text-sm text-rose">
              {error}
            </p>
          )}
          <button type="submit" disabled={saving} className="btn-primary mt-5 w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden /> {saving ? 'Salvando…' : 'Registrar problema'}
          </button>
        </form>

        <section aria-labelledby="problem-history">
          <h2 id="problem-history" className="mb-4 font-display text-3xl">
            Seus problemas
          </h2>
          {items.length ? (
            <ul className="divide-y divide-line/10 border-y border-line/10">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={'/resolver/' + item.id}
                    className="group flex items-center gap-3 rounded-lg px-2 py-4 hover:bg-elevated focus-visible:outline-gold"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-ink">{item.title}</p>
                      <p className="mt-1 text-xs text-muted">
                        {item.resolvedAt ? 'Resolvido' : 'Em aberto'}
                        {item.category && ' · ' + item.category}
                      </p>
                    </div>
                    {item.resolvedAt ? (
                      <Check aria-hidden className="h-4 w-4 text-sage" />
                    ) : (
                      <ArrowRight aria-hidden className="h-4 w-4 text-gold" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-y border-line/10 py-5 text-sm text-muted">
              Seus problemas aparecerão aqui conforme você os registrar.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
