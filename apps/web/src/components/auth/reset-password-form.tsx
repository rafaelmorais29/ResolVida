'use client';

import { ArrowRight, KeyRound, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';

export function ResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!token) {
      setError('O link está incompleto. Solicite uma nova recuperação de senha.');
      return;
    }
    if (password.length < 8) {
      setError('A nova senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmation) {
      setError('As duas senhas não são iguais.');
      return;
    }
    setLoading(true);
    try {
      const result = await api.post<{ next?: string }>('/auth/reset-password', {
        token,
        password,
      });
      router.push(result.next ?? '/hoje');
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível redefinir a senha agora. Tente novamente.',
      );
      setLoading(false);
    }
  };

  return (
    <div className="surface-card p-6 sm:p-7">
      <div className="mb-6">
        <p className="eyebrow">Nova senha</p>
        <h1 className="mt-2.5 font-display text-[34px] leading-[1.03] tracking-[-0.03em]">
          Crie uma senha nova.
        </h1>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
          Depois de salvar, você entra automaticamente e os outros links de recuperação deixam de valer.
        </p>
      </div>

      {!token ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose">
            Este link não contém um token válido. Solicite uma nova recuperação de senha.
          </div>
          <Link href="/recuperar-senha" className="btn-primary h-11 w-full text-[12.5px]">
            Solicitar novo link <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3.5" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reset-password" className="label-base">
              Nova senha
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Mínimo de 8 caracteres"
                className="input-base h-12 rounded-2xl pl-10"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="reset-confirmation" className="label-base">
              Repita a nova senha
            </label>
            <input
              id="reset-confirmation"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="As duas senhas precisam ser iguais"
              className="input-base h-12 rounded-2xl"
              disabled={loading}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary h-12 w-full text-[13px]">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Salvando
              </>
            ) : (
              <>
                Salvar e entrar <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}

      <p className="mt-4 text-center text-[11px] text-muted">
        O link expirou?{' '}
        <Link
          href="/recuperar-senha"
          className="font-semibold text-gold underline-offset-4 hover:underline"
        >
          Solicitar outro
        </Link>
      </p>
    </div>
  );
}
