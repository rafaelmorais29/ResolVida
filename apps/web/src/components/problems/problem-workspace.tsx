'use client';

import { ArrowLeft, ArrowUpRight, ListChecks, Plus, Sparkles, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { problemTools, type ProblemDetail } from '@resolvida/shared';
import { Dialog } from '@/components/ui/dialog';
import { api, ApiError } from '@/lib/api';

function stepDone(step: ProblemDetail['steps'][number]) {
  return step.task ? step.task.status === 'DONE' : Boolean(step.completedAt);
}

export function ProblemWorkspace({
  initial,
  aiAvailable,
}: {
  initial: ProblemDetail;
  aiAvailable: boolean;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState(initial);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmTask, setConfirmTask] = useState<ProblemDetail['steps'][number]>();
  const [note, setNote] = useState('');
  const [stepTitle, setStepTitle] = useState('');
  const path = '/problems/' + problem.id;
  const resolved = Boolean(problem.resolvedAt);
  const completed = problem.steps.filter(stepDone).length;
  const disabled = Boolean(busy);

  async function run(label: string, operation: () => Promise<ProblemDetail | void>) {
    setBusy(label);
    setError('');
    try {
      const updated = await operation();
      if (updated) setProblem(updated);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const latest = await api.get<ProblemDetail>(path).catch(() => undefined);
        if (latest) setProblem(latest);
      }
      setError(error instanceof Error ? error.message : 'Não foi possível concluir a ação.');
    } finally {
      setBusy('');
    }
  }

  function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('note', async () => {
      const result = await api.post<ProblemDetail>(path + '/notes', { message: note });
      setNote('');
      return result;
    });
  }

  function saveStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('step', async () => {
      const result = await api.post<ProblemDetail>(path + '/steps', { title: stepTitle });
      setStepTitle('');
      return result;
    });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/resolver"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Seus problemas
      </Link>
      <header className="mb-7 border-b border-line/10 pb-6 sm:mb-9">
        <p className="mb-2 text-sm font-semibold text-gold">
          {resolved ? 'Resolvido' : 'Em aberto'}
          {problem.category && ' · ' + problem.category}
        </p>
        <h1 className="max-w-4xl break-words font-display text-4xl leading-tight sm:text-6xl">
          {problem.title}
        </h1>
        <p className="mt-3 max-w-3xl whitespace-pre-wrap break-words text-sm leading-relaxed text-muted sm:text-base">
          {problem.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-secondary"
            disabled={disabled}
            onClick={() =>
              void run('status', () => api.patch(path, { status: resolved ? 'open' : 'resolved' }))
            }
          >
            {resolved ? 'Reabrir problema' : 'Marcar como resolvido'}
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={disabled}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden className="h-4 w-4" /> Excluir
          </button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-rose/25 px-4 py-3 text-sm text-rose"
        >
          {error}
        </p>
      )}
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="min-w-0 lg:order-2" aria-labelledby="problem-plan">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="problem-plan" className="flex items-center gap-2 font-display text-3xl">
              <ListChecks aria-hidden className="h-5 w-5 text-gold" /> Plano de ação
            </h2>
            <span className="text-xs tabular-nums text-muted" aria-live="polite">
              {completed} de {problem.steps.length} concluídas
            </span>
          </div>
          {problem.steps.length > 0 && (
            <progress
              className="mb-4 block h-1.5 w-full accent-gold"
              value={completed}
              max={problem.steps.length}
              aria-label="Progresso do plano"
            />
          )}
          {problem.steps.length === 0 && (
            <p className="border-y border-line/10 py-4 text-sm text-muted">
              {resolved
                ? 'O problema foi resolvido sem etapas registradas.'
                : aiAvailable
                  ? 'Adicione uma etapa ou peça à IA um plano.'
                  : 'Adicione a primeira etapa do seu plano.'}
            </p>
          )}
          <ul className="divide-y divide-line/10 border-line/10">
            {problem.steps.map((step) => {
              const done = stepDone(step);
              const tool =
                step.tool && Object.hasOwn(problemTools, step.tool)
                  ? problemTools[step.tool as keyof typeof problemTools]
                  : null;
              return (
                <li key={step.id} className="flex gap-3 py-4">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 accent-gold"
                    aria-label={step.title}
                    checked={done}
                    disabled={disabled || resolved || Boolean(step.taskId)}
                    onChange={(event) =>
                      void run('step-status', () =>
                        api.patch(path + '/steps/' + step.id, {
                          status: event.target.checked ? 'done' : 'pending',
                        }),
                      )
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={
                        'break-words text-sm font-semibold ' +
                        (done ? 'text-muted line-through' : 'text-ink')
                      }
                    >
                      {step.title}
                    </p>
                    {step.details && (
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">
                        {step.details}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                      {tool && (
                        <Link
                          href={tool.href}
                          className="inline-flex items-center gap-1 text-gold hover:underline"
                        >
                          {tool.label}
                          <ArrowUpRight aria-hidden className="h-3 w-3" />
                        </Link>
                      )}
                      {step.taskId ? (
                        <Link href="/prioridades" className="text-gold hover:underline">
                          {step.task?.status === 'ARCHIVED'
                            ? 'Tarefa arquivada'
                            : 'Ver em Prioridades'}
                        </Link>
                      ) : (
                        !done &&
                        !resolved && (
                          <button
                            type="button"
                            className="text-gold hover:underline disabled:opacity-50"
                            disabled={disabled}
                            onClick={() => setConfirmTask(step)}
                          >
                            Criar tarefa
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  {!resolved && (
                    <button
                      type="button"
                      disabled={disabled}
                      className="icon-button shrink-0"
                      aria-label={'Remover etapa ' + step.title}
                      onClick={() =>
                        void run('step-delete', () => api.delete(path + '/steps/' + step.id))
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {!resolved && (
            <form onSubmit={saveStep} className="mt-4 flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 text-sm">
                Nova etapa
                <input
                  className="input-base mt-2"
                  maxLength={180}
                  required
                  value={stepTitle}
                  onChange={(event) => setStepTitle(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="btn-secondary"
                disabled={disabled || !stepTitle.trim()}
              >
                <Plus aria-hidden className="h-4 w-4" /> Adicionar
              </button>
            </form>
          )}
        </section>

        <section
          className="min-w-0 rounded-2xl border border-line/10 bg-surface p-5 sm:p-7"
          aria-labelledby="problem-journal"
        >
          <h2 id="problem-journal" className="mb-4 font-display text-3xl">
            Histórico e orientação
          </h2>
          <div aria-live="polite">
            {problem.turns.length > 0 && (
              <ol className="mb-5 space-y-4">
                {problem.turns.map((turn) => (
                  <li
                    key={turn.id}
                    className={
                      turn.answer
                        ? 'border-l-2 border-gold/60 pl-4'
                        : 'border-l-2 border-line/15 pl-4'
                    }
                  >
                    <p className="mb-1 text-xs font-semibold text-gold">
                      {turn.answer ? 'Orientação da IA' : 'Sua atualização'}
                    </p>
                    {turn.risk === 'urgent' && (
                      <p className="mb-2 text-sm font-semibold text-rose">
                        Pode haver risco imediato
                      </p>
                    )}
                    {turn.risk === 'specialist' && (
                      <p className="mb-2 text-sm font-semibold text-gold">
                        Considere orientação profissional
                      </p>
                    )}
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                      {turn.answer ?? turn.message}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {!resolved && (
            <>
              <form onSubmit={saveNote}>
                <label htmlFor="problem-note" className="block text-sm font-medium">
                  O que mudou?
                </label>
                <textarea
                  id="problem-note"
                  className="textarea-base mt-2 min-h-24"
                  maxLength={2500}
                  placeholder="Registre uma tentativa, dúvida ou informação nova."
                  required
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <button
                  type="submit"
                  className="btn-secondary mt-3"
                  disabled={disabled || !note.trim()}
                >
                  {busy === 'note' ? 'Salvando…' : 'Salvar atualização'}
                </button>
              </form>
              <div className="mt-5 border-t border-line/10 pt-4">
                {aiAvailable ? (
                  <>
                    <p className="mb-3 text-xs leading-relaxed text-muted">
                      Ao pedir orientação, você envia à OpenAI a descrição, parte do histórico e o
                      progresso do plano.
                    </p>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={disabled || Boolean(note.trim())}
                      onClick={() => void run('advice', () => api.post(path + '/advice'))}
                    >
                      <Sparkles aria-hidden className="h-4 w-4" />{' '}
                      {busy === 'advice' ? 'Analisando…' : 'Pedir orientação à IA'}
                    </button>
                    {note.trim() && (
                      <p className="mt-2 text-xs text-muted">
                        Salve a atualização para incluí-la na próxima análise.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted">
                    A IA está indisponível neste ambiente. Você pode registrar atualizações e montar
                    seu plano.
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir problema"
        description="O histórico e as etapas serão apagados. As tarefas já enviadas a Prioridades continuarão no workspace."
      >
        <button
          type="button"
          className="btn-secondary"
          disabled={disabled}
          onClick={() => {
            setConfirmDelete(false);
            void run('delete', async () => {
              await api.delete(path);
              router.push('/resolver');
            });
          }}
        >
          Excluir problema
        </button>
      </Dialog>
      <Dialog
        open={Boolean(confirmTask)}
        onClose={() => setConfirmTask(undefined)}
        title="Enviar para Prioridades"
        description="O título desta etapa será visível aos membros do workspace. O histórico fica privado."
      >
        <button
          type="button"
          className="btn-primary"
          disabled={disabled}
          onClick={() => {
            if (!confirmTask) return;
            const stepId = confirmTask.id;
            setConfirmTask(undefined);
            void run('task', () => api.post(path + '/steps/' + stepId + '/task'));
          }}
        >
          Criar tarefa no workspace
        </button>
      </Dialog>
    </div>
  );
}
