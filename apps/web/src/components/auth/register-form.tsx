'use client';

import { ArrowRight, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';

interface RegisterResponse {
  next?: string;
  onboardingCompleted?: boolean;
}

export function RegisterForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : undefined;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Escreva seu nome para personalizarmos o seu briefing.');
      return;
    }
    if (password.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const result = await api.post<RegisterResponse>('/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      router.push(safeNext ?? result.next ?? '/onboarding');
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível criar sua conta agora. Tente novamente.',
      );
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px]">
      <div className="mb-7">
        <p className="eyebrow">Comece pelo essencial</p>
        <h1 className="mt-2.5 font-display text-[38px] leading-[1.03] tracking-[-0.03em]">
          Crie a sua conta.
        </h1>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
          Em menos de um minuto você configura o seu Life Graph e recebe as três prioridades de
          hoje.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose"
        >
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="register-name" className="label-base">
            Seu nome
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Como você quer ser chamado"
            className="input-base h-12 rounded-2xl"
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="register-email" className="label-base">
            E-mail
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="voce@exemplo.com"
            className="input-base h-12 rounded-2xl"
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="register-password" className="label-base">
            Senha
          </label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Pelo menos 8 caracteres"
            className="input-base h-12 rounded-2xl"
            disabled={loading}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary h-12 w-full text-[13px]">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Criando sua conta
            </>
          ) : (
            <>
              Criar conta gratuita <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] text-muted">
        Já tem uma conta?{' '}
        <Link href="/login" className="font-semibold text-gold underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-line/[0.08]" />
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          ou sem compromisso
        </span>
        <span className="h-px flex-1 bg-line/[0.08]" />
      </div>

      <Link
        href="/login?demo=1"
        className="btn-secondary h-12 w-full justify-center text-[12.5px]"
      >
        <Sparkles className="h-4 w-4 text-gold" /> Explorar com a conta de demonstração
      </Link>

      <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-line/[0.07] bg-surface/40 p-3.5">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
        <p className="text-[10px] leading-relaxed text-muted">
          Senha protegida com hash scrypt e sessão em cookie HttpOnly. Ao continuar, você concorda
          com os{' '}
          <a href="/#seguranca" className="text-gold underline-offset-4 hover:underline">
            termos e a política de privacidade
          </a>
          .
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between text-[10.5px] text-faint">
        <a href="/" className="transition-colors hover:text-ink">
          ← Voltar ao site
        </a>
        <a
          href="/planos"
          className="inline-flex items-center gap-1 transition-colors hover:text-ink"
        >
          Ver planos <ArrowRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
