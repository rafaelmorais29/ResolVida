'use client';

import { ArrowRight, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/utils';

interface ProvidersResponse {
  demo: boolean;
  password?: boolean;
  providers: Array<{ id: string; name: string; enabled: boolean }>;
}

const providerStyles: Record<string, string> = {
  google: 'hover:border-[#4285F4]/40 hover:bg-[#4285F4]/[0.06]',
  apple: 'hover:border-line/25 hover:bg-elevated',
  microsoft: 'hover:border-[#00A4EF]/40 hover:bg-[#00A4EF]/[0.06]',
};

const errorMessages: Record<string, string> = {
  access_denied: 'O acesso foi cancelado antes de concluir. Tente novamente.',
  invalid_state: 'A sessão de login expirou por segurança. Comece de novo.',
  oauth_failed: 'Não conseguimos concluir o login com esse provedor. Tente outro.',
  provider_not_configured: 'Esse provedor ainda não está configurado neste ambiente.',
  provider_unsupported: 'Provedor de login não reconhecido.',
  session_expired: 'Sua sessão expirou. Entre novamente para continuar.',
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.15-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.85 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.67-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.67 2.84c.86-2.6 3.29-4.51 6.15-4.51Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#F25022" d="M2 2h9.4v9.4H2z" />
      <path fill="#7FBA00" d="M12.6 2H22v9.4h-9.4z" />
      <path fill="#00A4EF" d="M2 12.6h9.4V22H2z" />
      <path fill="#FFB900" d="M12.6 12.6H22V22h-9.4z" />
    </svg>
  );
}

const providerIcons: Record<string, () => React.JSX.Element> = {
  google: GoogleIcon,
  apple: AppleIcon,
  microsoft: MicrosoftIcon,
};

export function LoginForm({
  nextPath,
  initialError,
  autoDemo = false,
}: {
  nextPath?: string;
  initialError?: string;
  autoDemo?: boolean;
}) {
  const router = useRouter();
  const [providers, setProviders] = useState<ProvidersResponse | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [credentialsLoading, setCredentialsLoading] = useState(false);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError ? errorMessages[initialError] ?? 'Não foi possível entrar. Tente novamente.' : null,
  );
  const demoStarted = useRef(false);

  const safeNext =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : undefined;

  useEffect(() => {
    let active = true;
    api
      .get<ProvidersResponse>('/auth/providers')
      .then((data) => {
        if (active) setProviders(data);
      })
      .catch(() => {
        if (active) setProviders({ demo: true, providers: [] });
      });
    return () => {
      active = false;
    };
  }, []);

  const loginWithCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCredentialsLoading(true);
    try {
      const result = await api.post<{ next: string }>('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });
      router.push(safeNext ?? result.next ?? '/hoje');
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Não foi possível entrar agora. Tente novamente.',
      );
      setCredentialsLoading(false);
    }
  };

  const loginDemo = async () => {
    setDemoLoading(true);
    setError(null);
    try {
      const result = await api.post<{ next: string }>('/auth/demo', {});
      router.push(safeNext ?? result.next ?? '/hoje');
      router.refresh();
    } catch {
      setError('A demonstração está indisponível agora. Tente novamente em instantes.');
      setDemoLoading(false);
    }
  };

  useEffect(() => {
    if (!autoDemo || demoStarted.current || !providers?.demo) return;
    demoStarted.current = true;
    void loginDemo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDemo, providers]);

  const startOauth = (provider: string) => {
    setError(null);
    setLoadingProvider(provider);
    window.location.href = `/v1/auth/oauth/${provider}/start`;
  };

  const enabledProviders = providers?.providers.filter((provider) => provider.enabled) ?? [];
  const disabledProviders = providers?.providers.filter((provider) => !provider.enabled) ?? [];
  const busy = demoLoading || credentialsLoading || Boolean(loadingProvider);

  return (
    <div className="w-full max-w-[420px]">
      <div className="mb-7">
        <p className="eyebrow">Bem-vindo de volta</p>
        <h1 className="mt-2.5 font-display text-[38px] leading-[1.03] tracking-[-0.03em]">
          Entre na sua vida.
        </h1>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
          Sua conta é o centro do seu Life Graph. Entre para ver o briefing de hoje e continuar de
          onde parou.
        </p>
      </div>

      {autoDemo && demoLoading && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-gold/25 bg-gold/[0.07] p-3.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <div>
            <p className="text-[11.5px] font-semibold text-ink">Preparando a demonstração…</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
              Estamos abrindo o workspace de demonstração.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose"
        >
          {error}
        </div>
      )}

      <form onSubmit={loginWithCredentials} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="login-email" className="label-base">
            E-mail
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="voce@exemplo.com"
            className="input-base h-12 rounded-2xl"
            disabled={busy}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="label-base">
              Senha
            </label>
            <Link
              href="/recuperar-senha"
              className="mb-1.5 text-[10.5px] font-medium text-gold underline-offset-4 hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Sua senha"
            className="input-base h-12 rounded-2xl"
            disabled={busy}
          />
        </div>

        <button type="submit" disabled={busy} className="btn-primary h-12 w-full text-[13px]">
          {credentialsLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Entrando
            </>
          ) : (
            <>
              Entrar <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-3 text-center text-[11px] text-muted">
        Ainda não tem conta?{' '}
        <Link
          href="/cadastro"
          className="font-semibold text-gold underline-offset-4 hover:underline"
        >
          Criar conta gratuita
        </Link>
      </p>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-line/[0.08]" />
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          ou entre de outra forma
        </span>
        <span className="h-px flex-1 bg-line/[0.08]" />
      </div>

      <div className="space-y-2.5">
        {providers === null &&
          ['google', 'apple', 'microsoft'].map((provider) => (
            <div key={provider} className="skeleton h-12 w-full rounded-2xl" />
          ))}

        {enabledProviders.map((provider) => {
          const Icon = providerIcons[provider.id] ?? GoogleIcon;
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => startOauth(provider.id)}
              disabled={busy}
              className={cn(
                'flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-line/[0.12] bg-elevated/50 text-[13px] font-semibold text-ink transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
                providerStyles[provider.id],
              )}
            >
              {loadingProvider === provider.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Icon />
              )}
              Continuar com {provider.name}
            </button>
          );
        })}

        {providers !== null && enabledProviders.length === 0 && disabledProviders.length > 0 && (
          <div className="rounded-2xl border border-line/[0.08] bg-elevated/30 px-4 py-3 text-[11px] leading-relaxed text-muted">
            Os provedores Google, Apple e Microsoft estão prontos no código, mas ainda não foram
            configurados neste ambiente. Entre com e-mail e senha ou use a demonstração abaixo.
          </div>
        )}
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-line/[0.08]" />
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          ou explore primeiro
        </span>
        <span className="h-px flex-1 bg-line/[0.08]" />
      </div>

      <button
        type="button"
        onClick={loginDemo}
        disabled={busy}
        className="btn-primary h-12 w-full text-[13px]"
      >
        {demoLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Abrindo demonstração
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" /> Entrar com a conta de demonstração
          </>
        )}
      </button>

      <p className="mt-3 text-center text-[10px] leading-relaxed text-faint">
        Workspace completo com metas, finanças, agenda e hábitos reais de exemplo.
        <br />
        Nenhum dado seu é necessário.
      </p>

      <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-line/[0.07] bg-surface/40 p-3.5">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
        <p className="text-[10px] leading-relaxed text-muted">
          Sessão protegida com cookie HttpOnly, SameSite e expiração curta. Ao continuar, você
          concorda com os{' '}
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
