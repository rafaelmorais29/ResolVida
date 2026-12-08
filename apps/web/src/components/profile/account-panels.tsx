'use client';

import {
  AlertTriangle,
  Check,
  Download,
  KeyRound,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/utils';

export function AccountPanels({
  email,
  hasPassword,
}: {
  email: string;
  hasPassword: boolean;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SecurityPanel hasPassword={hasPassword} />
      <DataPanel email={email} hasPassword={hasPassword} />
    </div>
  );
}

function SecurityPanel({ hasPassword }: { hasPassword: boolean }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    if (newPassword.length < 8) {
      setError('A nova senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmation) {
      setError('As duas senhas não são iguais.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: hasPassword ? currentPassword : '',
        newPassword,
      });
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível trocar a senha agora. Tente novamente.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
          <LockKeyhole className="h-4 w-4 text-slate" />
        </div>
        <div>
          <p className="text-[13px] font-semibold">Senha e segurança</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            {hasPassword
              ? 'Troque sua senha periodicamente. A sessão atual continua ativa.'
              : 'Sua conta usa login social. Defina uma senha para também entrar por e-mail.'}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-3" noValidate>
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose/25 bg-rose/[0.07] px-3 py-2.5 text-[10.5px] leading-relaxed text-rose"
          >
            {error}
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-xl border border-sage/25 bg-sage/[0.07] px-3 py-2.5 text-[10.5px] text-sage">
            <Check className="h-3.5 w-3.5" /> Senha alterada com sucesso.
          </div>
        )}

        {hasPassword && (
          <div>
            <label htmlFor="security-current" className="label-base">
              Senha atual
            </label>
            <input
              id="security-current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="input-base"
              placeholder="Sua senha atual"
            />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="security-new" className="label-base">
              Nova senha
            </label>
            <input
              id="security-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="input-base"
              placeholder="Mínimo de 8 caracteres"
            />
          </div>
          <div>
            <label htmlFor="security-confirm" className="label-base">
              Repita a nova senha
            </label>
            <input
              id="security-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="input-base"
              placeholder="As duas senhas precisam ser iguais"
            />
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn-secondary h-10 w-full text-[11.5px]">
          {busy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando
            </>
          ) : (
            <>
              <KeyRound className="h-3.5 w-3.5" /> {hasPassword ? 'Trocar senha' : 'Definir senha'}
            </>
          )}
        </button>
      </form>
    </section>
  );
}

function DataPanel({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      const response = await fetch('/v1/users/me/export', { credentials: 'include' });
      if (!response.ok) throw new Error('export_failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `resolvida-dados-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Não foi possível gerar a exportação agora. Tente novamente.');
    } finally {
      setDownloading(false);
    }
  };

  const remove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (confirmation.trim().toUpperCase() !== 'EXCLUIR') {
      setError('Digite EXCLUIR para confirmar a exclusão definitiva.');
      return;
    }
    setDeleting(true);
    try {
      await api.post('/users/me/delete', {
        confirmation: 'EXCLUIR',
        ...(hasPassword ? { password } : {}),
      });
      window.location.href = '/?conta=excluida';
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível excluir a conta agora. Tente novamente.',
      );
      setDeleting(false);
    }
  };

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
          <ShieldCheck className="h-4 w-4 text-sage" />
        </div>
        <div>
          <p className="text-[13px] font-semibold">Seus dados, seu controle</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Direitos LGPD disponíveis em um clique. Dados vinculados a {email}.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose/25 bg-rose/[0.07] px-3 py-2.5 text-[10.5px] leading-relaxed text-rose"
        >
          {error}
        </div>
      )}

      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="flex w-full items-center gap-2.5 rounded-xl border border-line/[0.08] bg-elevated/40 px-3 py-2.5 text-left transition-colors hover:border-line/20"
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gold" />
          ) : (
            <Download className="h-4 w-4 shrink-0 text-gold" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-ink">Exportar meus dados</span>
            <span className="block text-[9.5px] text-faint">
              JSON completo: perfil, metas, tarefas, finanças, hábitos e histórico.
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line/[0.06] px-3 py-2.5 text-[10px] text-muted">
          <Link href="/privacidade" className="underline-offset-4 hover:text-ink hover:underline">
            Política de privacidade
          </Link>
          <Link href="/termos" className="underline-offset-4 hover:text-ink hover:underline">
            Termos de uso
          </Link>
          <a
            href="mailto:privacidade@resolvida.app"
            className="underline-offset-4 hover:text-ink hover:underline"
          >
            privacidade@resolvida.app
          </a>
        </div>
      </div>

      <div className="mt-5 border-t border-line/[0.06] pt-4">
        {!confirming ? (
          <button
            type="button"
            onClick={() => {
              setConfirming(true);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-muted transition-colors hover:text-rose"
          >
            <Trash2 className="h-3.5 w-3.5" /> Excluir minha conta e meus dados
          </button>
        ) : (
          <form onSubmit={remove} className="space-y-3" noValidate>
            <div className="flex items-start gap-2 rounded-xl border border-rose/25 bg-rose/[0.06] px-3 py-2.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose" />
              <p className="text-[10px] leading-relaxed text-rose">
                Esta ação é definitiva. Metas, tarefas, finanças, hábitos, insights e o workspace
                serão apagados. Não há como recuperar depois.
              </p>
            </div>
            {hasPassword && (
              <div>
                <label htmlFor="delete-password" className="label-base">
                  Senha atual
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-base"
                  placeholder="Confirme com sua senha"
                />
              </div>
            )}
            <div>
              <label htmlFor="delete-confirmation" className="label-base">
                Digite <span className="text-rose">EXCLUIR</span> para confirmar
              </label>
              <input
                id="delete-confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                className="input-base"
                placeholder="EXCLUIR"
                autoComplete="off"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={deleting || confirmation.trim().toUpperCase() !== 'EXCLUIR'}
                className={cn(
                  'inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-rose/35 bg-rose/10 px-4 text-[10.5px] font-semibold text-rose transition-all disabled:cursor-not-allowed disabled:opacity-40',
                )}
              >
                {deleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Excluir definitivamente
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setConfirming(false);
                  setConfirmation('');
                  setPassword('');
                  setError(null);
                }}
                className="rounded-full px-3 text-[10.5px] text-muted hover:text-ink"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
