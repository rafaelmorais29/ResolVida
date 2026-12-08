'use client';

import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';

interface ForgotResponse {
  ok: boolean;
  devResetUrl?: string;
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await api.post<ForgotResponse>('/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });
      setSent(true);
      setDevResetUrl(result.devResetUrl ?? null);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível enviar o link agora. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card p-6 sm:p-7">
      <div className="mb-6">
        <p className="eyebrow">Recuperar acesso</p>
        <h1 className="mt-2.5 font-display text-[34px] leading-[1.03] tracking-[-0.03em]">
          Vamos devolver o acesso.
        </h1>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
          Informe o e-mail da sua conta. Enviamos um link de uso único, válido por 60 minutos.
        </p>
      </div>

      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-sage/25 bg-sage/[0.07] p-3.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
            <div>
              <p className="text-[11.5px] font-semibold text-ink">Se o e-mail existir, o link foi enviado.</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                Confira também a pasta de spam. Por segurança, não confirmamos se um e-mail está cadastrado.
              </p>
            </div>
          </div>

          {devResetUrl && (
            <div className="rounded-2xl border border-gold/25 bg-gold/[0.07] p-3.5">
              <p className="text-[11px] font-semibold text-gold">Ambiente local — link de teste</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Nenhum provedor de e-mail está configurado. Use o link abaixo para continuar o teste.
              </p>
              <Link
                href={devResetUrl}
                className="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-gold underline-offset-4 hover:underline"
              >
                Abrir link de redefinição <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <Link href="/login" className="btn-secondary h-11 w-full text-[12.5px]">
            <ArrowLeft className="h-4 w-4" /> Voltar para o login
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
            <label htmlFor="forgot-email" className="label-base">
              E-mail
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@exemplo.com"
                className="input-base h-12 rounded-2xl pl-10"
                disabled={loading}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary h-12 w-full text-[13px]">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Enviando
              </>
            ) : (
              <>
                Enviar link de recuperação <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}

      {!sent && (
        <p className="mt-4 text-center text-[11px] text-muted">
          Lembrou a senha?{' '}
          <Link href="/login" className="font-semibold text-gold underline-offset-4 hover:underline">
            Entrar
          </Link>
        </p>
      )}
    </div>
  );
}
