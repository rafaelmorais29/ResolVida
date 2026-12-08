'use client';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDollarSign,
  Compass,
  Loader2,
  Moon,
  Plus,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

type Horizon = '6m' | '1y' | '3y' | '5y' | '10y';
type Risk = 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
type Currency = 'BRL' | 'USD' | 'EUR';

export interface OnboardingInitial {
  name: string;
  biggestConcern: string;
  primaryGoal: string;
  goalHorizon: Horizon;
  monthlyIncome: number;
  hasDebt: boolean;
  debtAmount: number;
  savingsGoal: number;
  dreams: string[];
  sleepTarget: string;
  workStart: string;
  workEnd: string;
  riskTolerance: Risk;
  currency: Currency;
}

const concerns = [
  'Falta de clareza',
  'Dinheiro',
  'Falta de foco',
  'Metas paradas',
  'Rotina desorganizada',
  'Sobrecarga',
];

const goalIdeas = [
  'Aumentar minha renda',
  'Sair das dívidas',
  'Ter mais foco',
  'Cuidar da saúde',
  'Construir patrimônio',
  'Mais tempo livre',
];

const dreamIdeas = [
  'Liberdade financeira',
  'Viagem internacional',
  'Casa própria',
  'Negócio próprio',
  'Saúde consistente',
  'Tempo com a família',
  'Aprender algo novo',
  'Carreira internacional',
];

const horizons: Array<{ value: Horizon; label: string }> = [
  { value: '6m', label: '6 meses' },
  { value: '1y', label: '1 ano' },
  { value: '3y', label: '3 anos' },
  { value: '5y', label: '5 anos' },
  { value: '10y', label: '10 anos' },
];

const risks: Array<{ value: Risk; label: string; hint: string }> = [
  { value: 'CONSERVATIVE', label: 'Conservador', hint: 'Prefiro segurança e previsibilidade.' },
  { value: 'MODERATE', label: 'Moderado', hint: 'Aceito risco calculado por retorno real.' },
  { value: 'AGGRESSIVE', label: 'Arrojado', hint: 'Tolero volatilidade em busca de crescimento.' },
];

const steps = [
  { label: 'Você', eyebrow: 'Ponto de partida' },
  { label: 'Direção', eyebrow: 'Objetivo principal' },
  { label: 'Sonhos', eyebrow: 'O que proteger' },
  { label: 'Finanças', eyebrow: 'Realidade material' },
  { label: 'Ritmo', eyebrow: 'Energia e tempo' },
];

const currencySymbol: Record<Currency, string> = { BRL: 'R$', USD: '$', EUR: '€' };

interface FormState {
  name: string;
  biggestConcern: string;
  primaryGoal: string;
  goalHorizon: Horizon;
  monthlyIncome: string;
  hasDebt: boolean;
  debtAmount: string;
  savingsGoal: string;
  dreams: string[];
  dreamDraft: string;
  sleepTarget: string;
  workStart: string;
  workEnd: string;
  riskTolerance: Risk;
  currency: Currency;
}

function toNumber(value: string) {
  const normalized = value.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function OnboardingWizard({ initial }: { initial: OnboardingInitial }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    name: initial.name,
    biggestConcern: initial.biggestConcern,
    primaryGoal: initial.primaryGoal,
    goalHorizon: initial.goalHorizon,
    monthlyIncome: initial.monthlyIncome ? String(initial.monthlyIncome) : '',
    hasDebt: initial.hasDebt,
    debtAmount: initial.debtAmount ? String(initial.debtAmount) : '',
    savingsGoal: initial.savingsGoal ? String(initial.savingsGoal) : '',
    dreams: initial.dreams ?? [],
    dreamDraft: '',
    sleepTarget: initial.sleepTarget,
    workStart: initial.workStart,
    workEnd: initial.workEnd,
    riskTolerance: initial.riskTolerance,
    currency: initial.currency,
  });

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const toggleDream = (dream: string) => {
    setForm((current) => {
      const exists = current.dreams.includes(dream);
      if (exists) return { ...current, dreams: current.dreams.filter((item) => item !== dream) };
      if (current.dreams.length >= 4) return current;
      return { ...current, dreams: [...current.dreams, dream] };
    });
    setError(null);
  };

  const addDream = () => {
    const value = form.dreamDraft.trim();
    if (value.length < 2) return;
    if (form.dreams.includes(value)) {
      update('dreamDraft', '');
      return;
    }
    if (form.dreams.length >= 4) {
      setError('Escolha até 4 sonhos para manter o foco do seu Life Graph.');
      return;
    }
    setForm((current) => ({
      ...current,
      dreams: [...current.dreams, value.slice(0, 160)],
      dreamDraft: '',
    }));
    setError(null);
  };

  const validateStep = () => {
    if (step === 0) {
      if (form.name.trim().length < 2) return 'Conte seu nome para eu saber com quem estou falando.';
      if (form.biggestConcern.trim().length < 2)
        return 'Descreva, em poucas palavras, o que mais pesa hoje.';
    }
    if (step === 1) {
      if (form.primaryGoal.trim().length < 2)
        return 'Escolha ou escreva o objetivo que mais importa neste momento.';
    }
    if (step === 3) {
      if (form.monthlyIncome.trim().length === 0)
        return 'Informe uma renda mensal aproximada. Pode ser um intervalo.';
      if (form.hasDebt && form.debtAmount.trim().length === 0) {
        return 'Se você tem dívidas, informe um valor aproximado. Isso muda o plano.';
      }
    }
    if (step === 4) {
      const pattern = /^\d{2}:\d{2}$/;
      if (!pattern.test(form.sleepTarget) || !pattern.test(form.workStart) || !pattern.test(form.workEnd)) {
        return 'Use o formato HH:MM para os horários.';
      }
    }
    return null;
  };

  const next = () => {
    const message = validateStep();
    if (message) {
      setError(message);
      return;
    }
    setStep((current) => Math.min(steps.length, current + 1));
    setError(null);
  };

  const back = () => {
    setError(null);
    setStep((current) => Math.max(0, current - 1));
  };

  const submit = async () => {
    const message = validateStep();
    if (message) {
      setError(message);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.post('/onboarding', {
        name: form.name.trim(),
        biggestConcern: form.biggestConcern.trim(),
        primaryGoal: form.primaryGoal.trim(),
        goalHorizon: form.goalHorizon,
        monthlyIncome: toNumber(form.monthlyIncome),
        hasDebt: form.hasDebt,
        debtAmount: form.hasDebt ? toNumber(form.debtAmount) : 0,
        savingsGoal: toNumber(form.savingsGoal),
        dreams: form.dreams,
        sleepTarget: form.sleepTarget,
        workStart: form.workStart,
        workEnd: form.workEnd,
        riskTolerance: form.riskTolerance,
        currency: form.currency,
      });
      setCompleted(true);
    } catch (cause) {
      const apiError = cause as ApiError;
      setError(
        apiError?.message ??
          'Não conseguimos montar seu Life Profile agora. Tente novamente em instantes.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) {
    return <OnboardingComplete name={form.name} goal={form.primaryGoal} onContinue={() => router.push('/hoje')} />;
  }

  const progress = ((step + 1) / steps.length) * 100;
  const currentStep = steps[step] ?? steps[steps.length - 1];

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-48 top-0 h-[520px] w-[520px] rounded-full bg-gold/[0.06] blur-[150px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-slate/[0.04] blur-[130px]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[9px] border border-gold/30 bg-gold/10 text-[11px] font-bold text-gold">
              R
            </span>
            <span className="text-[14px] font-semibold tracking-[-0.02em]">
              Resol<span className="text-gold">Vida</span>
            </span>
          </div>
          <span className="text-[10px] font-medium text-faint">
            Etapa {step + 1} de {steps.length}
          </span>
        </div>

        <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-line/[0.07]">
          <div
            className="h-full rounded-full bg-gold transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="grid flex-1 gap-10 py-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16 lg:py-14">
          <aside className="hidden lg:block">
            <div className="sticky top-14">
              <p className="eyebrow">Onboarding inteligente</p>
              <h1 className="mt-3 max-w-xs font-display text-[38px] leading-[1.02] tracking-[-0.03em]">
                Três minutos para dar direção à sua vida.
              </h1>
              <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-muted">
                Não é um formulário burocrático. É uma entrevista curta para o Life Intelligence
                Engine entender o que importa — e o que precisa ser protegido.
              </p>

              <div className="mt-8 space-y-1">
                {steps.map((item, index) => {
                  const done = index < step;
                  const active = index === step;
                  return (
                    <div
                      key={item.label}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                        active && 'bg-elevated/70',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-semibold',
                          done
                            ? 'border-sage/40 bg-sage/15 text-sage'
                            : active
                              ? 'border-gold/50 bg-gold/15 text-gold'
                              : 'border-line/15 text-faint',
                        )}
                      >
                        {done ? <Check className="h-3 w-3" /> : index + 1}
                      </span>
                      <div>
                        <p
                          className={cn(
                            'text-[11.5px] font-semibold',
                            active ? 'text-ink' : done ? 'text-muted' : 'text-faint',
                          )}
                        >
                          {item.label}
                        </p>
                        <p className="text-[9px] text-faint">{item.eyebrow}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-line/[0.07] bg-surface/40 p-4">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                <p className="text-[10.5px] leading-relaxed text-muted">
                  Sem julgamento. Sem resposta certa. Quanto mais honesto, mais útil o seu primeiro
                  briefing será.
                </p>
              </div>
            </div>
          </aside>

          <div className="flex flex-col">
            <div className="min-w-0 flex-1">
              <p className="eyebrow">{currentStep?.eyebrow}</p>
              {step === 0 && (
                <div className="animate-fade-up">
                  <h2 className="mt-2.5 max-w-lg font-display text-[36px] leading-[1.03] tracking-[-0.03em] sm:text-[44px]">
                    Antes de organizar, quero te conhecer.
                  </h2>
                  <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">
                    Como posso te chamar? E o que mais pesa na sua vida hoje — mesmo que você ainda
                    não saiba nomear direito.
                  </p>

                  <div className="mt-7 max-w-lg space-y-5">
                    <div>
                      <label htmlFor="name" className="label-base">
                        Seu nome
                      </label>
                      <input
                        id="name"
                        value={form.name}
                        onChange={(event) => update('name', event.target.value)}
                        className="input-base h-12"
                        placeholder="Como você quer ser chamado?"
                        autoFocus
                        maxLength={80}
                      />
                    </div>
                    <div>
                      <label htmlFor="concern" className="label-base">
                        O que mais pesa hoje?
                      </label>
                      <textarea
                        id="concern"
                        value={form.biggestConcern}
                        onChange={(event) => update('biggestConcern', event.target.value)}
                        className="textarea-base min-h-[96px] resize-none"
                        placeholder="Ex.: sinto que trabalho muito e avanço pouco no que realmente importa."
                        maxLength={500}
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {concerns.map((concern) => (
                          <button
                            key={concern}
                            type="button"
                            onClick={() => update('biggestConcern', concern)}
                            className={cn(
                              'chip transition-colors hover:border-line/25 hover:text-ink',
                              form.biggestConcern === concern && 'border-gold/30 bg-gold/10 text-gold',
                            )}
                          >
                            {concern}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="animate-fade-up">
                  <h2 className="mt-2.5 max-w-lg font-display text-[36px] leading-[1.03] tracking-[-0.03em] sm:text-[44px]">
                    Se só uma coisa pudesse mudar, qual seria?
                  </h2>
                  <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">
                    Escolha o objetivo que, se conquistado, tornaria os outros mais fáceis. Ele será
                    o eixo do seu primeiro plano de ação.
                  </p>

                  <div className="mt-7 max-w-lg space-y-5">
                    <div>
                      <label htmlFor="goal" className="label-base">
                        Seu objetivo principal
                      </label>
                      <input
                        id="goal"
                        value={form.primaryGoal}
                        onChange={(event) => update('primaryGoal', event.target.value)}
                        className="input-base h-12"
                        placeholder="Ex.: aumentar minha renda em 30% neste ano"
                        maxLength={500}
                        autoFocus
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {goalIdeas.map((idea) => (
                          <button
                            key={idea}
                            type="button"
                            onClick={() => update('primaryGoal', idea)}
                            className={cn(
                              'chip transition-colors hover:border-line/25 hover:text-ink',
                              form.primaryGoal === idea && 'border-gold/30 bg-gold/10 text-gold',
                            )}
                          >
                            {idea}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="label-base">Em quanto tempo isso precisa acontecer?</p>
                      <div className="flex flex-wrap gap-2">
                        {horizons.map((horizon) => (
                          <button
                            key={horizon.value}
                            type="button"
                            onClick={() => update('goalHorizon', horizon.value)}
                            className={cn(
                              'rounded-full border px-4 py-2 text-[11.5px] font-medium transition-all',
                              form.goalHorizon === horizon.value
                                ? 'border-gold/40 bg-gold/12 text-gold'
                                : 'border-line/[0.1] text-muted hover:border-line/20 hover:text-ink',
                            )}
                          >
                            {horizon.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="animate-fade-up">
                  <h2 className="mt-2.5 max-w-lg font-display text-[36px] leading-[1.03] tracking-[-0.03em] sm:text-[44px]">
                    O que você quer proteger quando a vida apertar?
                  </h2>
                  <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">
                    Escolha até quatro sonhos. Eles não são metas com prazo — são o motivo pelo qual
                    o esforço faz sentido.
                  </p>

                  <div className="mt-7 max-w-lg">
                    <div className="flex flex-wrap gap-2">
                      {dreamIdeas.map((dream) => {
                        const selected = form.dreams.includes(dream);
                        return (
                          <button
                            key={dream}
                            type="button"
                            onClick={() => toggleDream(dream)}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11.5px] font-medium transition-all',
                              selected
                                ? 'border-gold/40 bg-gold/12 text-gold'
                                : 'border-line/[0.1] text-muted hover:border-line/20 hover:text-ink',
                            )}
                          >
                            {selected && <Check className="h-3 w-3" />}
                            {dream}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 flex gap-2">
                      <input
                        value={form.dreamDraft}
                        onChange={(event) => update('dreamDraft', event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            addDream();
                          }
                        }}
                        className="input-base"
                        placeholder="Adicionar um sonho só seu"
                        maxLength={160}
                      />
                      <button
                        type="button"
                        onClick={addDream}
                        className="btn-secondary h-11 shrink-0 px-3.5"
                        aria-label="Adicionar sonho"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {form.dreams.length > 0 && (
                      <div className="mt-4 rounded-2xl border border-line/[0.07] bg-elevated/40 p-3.5">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                          Seus sonhos ({form.dreams.length}/4)
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {form.dreams.map((dream) => (
                            <span
                              key={dream}
                              className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/[0.08] px-2.5 py-1 text-[10.5px] text-gold"
                            >
                              {dream}
                              <button
                                type="button"
                                onClick={() => toggleDream(dream)}
                                aria-label={`Remover ${dream}`}
                                className="transition-colors hover:text-ink"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="animate-fade-up">
                  <h2 className="mt-2.5 max-w-lg font-display text-[36px] leading-[1.03] tracking-[-0.03em] sm:text-[44px]">
                    Agora, a parte que ninguém gosta de olhar.
                  </h2>
                  <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">
                    Números aproximados bastam. O objetivo não é te auditar — é entender a realidade
                    sobre a qual o plano será construído.
                  </p>

                  <div className="mt-7 max-w-lg space-y-5">
                    <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
                      <div>
                        <label htmlFor="income" className="label-base">
                          Renda mensal aproximada
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-faint">
                            {currencySymbol[form.currency]}
                          </span>
                          <input
                            id="income"
                            inputMode="decimal"
                            value={form.monthlyIncome}
                            onChange={(event) => update('monthlyIncome', event.target.value)}
                            className="input-base h-12 pl-10"
                            placeholder="0"
                            autoFocus
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="currency" className="label-base">
                          Moeda
                        </label>
                        <select
                          id="currency"
                          value={form.currency}
                          onChange={(event) => update('currency', event.target.value as Currency)}
                          className="input-base h-12"
                        >
                          <option value="BRL">BRL</option>
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <p className="label-base">Você tem dívidas hoje?</p>
                      <div className="flex gap-2">
                        {[
                          { value: false, label: 'Não tenho' },
                          { value: true, label: 'Sim, tenho' },
                        ].map((option) => (
                          <button
                            key={String(option.value)}
                            type="button"
                            onClick={() => update('hasDebt', option.value)}
                            className={cn(
                              'rounded-full border px-4 py-2 text-[11.5px] font-medium transition-all',
                              form.hasDebt === option.value
                                ? 'border-gold/40 bg-gold/12 text-gold'
                                : 'border-line/[0.1] text-muted hover:border-line/20 hover:text-ink',
                            )}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {form.hasDebt && (
                      <div className="animate-fade-in">
                        <label htmlFor="debt" className="label-base">
                          Valor aproximado das dívidas
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-faint">
                            {currencySymbol[form.currency]}
                          </span>
                          <input
                            id="debt"
                            inputMode="decimal"
                            value={form.debtAmount}
                            onChange={(event) => update('debtAmount', event.target.value)}
                            className="input-base h-12 pl-10"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label htmlFor="savings" className="label-base">
                        Quanto você quer guardar por mês? (opcional)
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-faint">
                          {currencySymbol[form.currency]}
                        </span>
                        <input
                          id="savings"
                          inputMode="decimal"
                          value={form.savingsGoal}
                          onChange={(event) => update('savingsGoal', event.target.value)}
                          className="input-base h-12 pl-10"
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div>
                      <p className="label-base">Como você lida com risco?</p>
                      <div className="space-y-1.5">
                        {risks.map((risk) => (
                          <button
                            key={risk.value}
                            type="button"
                            onClick={() => update('riskTolerance', risk.value)}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                              form.riskTolerance === risk.value
                                ? 'border-gold/35 bg-gold/[0.07]'
                                : 'border-line/[0.08] hover:border-line/20',
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-4 w-4 items-center justify-center rounded-full border',
                                form.riskTolerance === risk.value
                                  ? 'border-gold bg-gold text-bg'
                                  : 'border-line/20',
                              )}
                            >
                              {form.riskTolerance === risk.value && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[11.5px] font-semibold text-ink">
                                {risk.label}
                              </span>
                              <span className="block text-[10px] text-muted">{risk.hint}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="animate-fade-up">
                  <h2 className="mt-2.5 max-w-lg font-display text-[36px] leading-[1.03] tracking-[-0.03em] sm:text-[44px]">
                    Por último: seu ritmo real, não o ideal.
                  </h2>
                  <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">
                    O sistema vai proteger suas janelas de energia. Para isso, precisa saber quando
                    você dorme e quando costuma trabalhar.
                  </p>

                  <div className="mt-7 max-w-lg space-y-5">
                    <div className="grid gap-4 sm:grid-cols-3">
                      {[
                        { id: 'sleepTarget', label: 'Horário de dormir', icon: Moon },
                        { id: 'workStart', label: 'Início do trabalho', icon: Compass },
                        { id: 'workEnd', label: 'Fim do trabalho', icon: Target },
                      ].map((field) => {
                        const Icon = field.icon;
                        return (
                          <div key={field.id}>
                            <label htmlFor={field.id} className="label-base">
                              {field.label}
                            </label>
                            <div className="relative">
                              <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                              <input
                                id={field.id}
                                type="time"
                                value={form[field.id as 'sleepTarget' | 'workStart' | 'workEnd']}
                                onChange={(event) =>
                                  update(
                                    field.id as 'sleepTarget' | 'workStart' | 'workEnd',
                                    event.target.value,
                                  )
                                }
                                className="input-base h-12 pl-10"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl border border-line/[0.07] bg-elevated/30 p-4">
                      <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                        O que vamos criar com isso
                      </p>
                      <div className="mt-3 space-y-2.5">
                        {[
                          'Seu Life Profile e o Life Graph inicial',
                          'Sua meta principal com um primeiro plano de ação',
                          'Uma leitura inicial de saúde financeira',
                          'Seu primeiro briefing diário com três prioridades',
                          'Uma rotina mínima coerente com o seu ritmo',
                        ].map((item) => (
                          <div key={item} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                            <span className="text-[11px] text-muted">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-4">
                      <div className="flex items-start gap-2.5">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                        <p className="text-[10.5px] leading-relaxed text-muted">
                          <span className="font-semibold text-ink">Seu objetivo:</span>{' '}
                          {form.primaryGoal || 'definir a direção principal'} ·{' '}
                          <span className="text-gold">
                            {horizons.find((horizon) => horizon.value === form.goalHorizon)?.label}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 max-w-lg rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose"
                >
                  {error}
                </div>
              )}
            </div>

            <div className="mt-8 flex max-w-lg items-center justify-between gap-3 border-t border-line/[0.07] pt-5">
              <button
                type="button"
                onClick={back}
                disabled={step === 0 || submitting}
                className={cn('btn-ghost', (step === 0 || submitting) && 'invisible')}
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Voltar
              </button>

              {step < steps.length - 1 ? (
                <button type="button" onClick={next} className="btn-primary px-6">
                  Continuar <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  disabled={submitting}
                  className="btn-primary px-6"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Montando seu Life Graph
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" /> Criar meu sistema
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OnboardingComplete({
  name,
  goal,
  onContinue,
}: {
  name: string;
  goal: string;
  onContinue: () => void;
}) {
  const firstName = name.split(' ')[0] ?? name;
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-5">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.09] blur-[140px]" />
      </div>
      <div className="relative w-full max-w-xl text-center animate-fade-up">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sage/30 bg-sage/10">
          <Check className="h-6 w-6 text-sage" />
        </div>
        <p className="eyebrow mt-6">Life Graph inicial criado</p>
        <h1 className="mt-3 font-display text-[42px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
          Seu sistema está no ar, {firstName}.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[13px] leading-relaxed text-muted">
          Seu Life Profile foi criado, a meta principal ganhou um primeiro plano e o briefing de hoje
          já está pronto. A pergunta agora tem uma resposta.
        </p>
        <div className="mx-auto mt-7 max-w-md space-y-2 text-left">
          {[
            'Life Profile e preferências salvas',
            `Objetivo principal conectado: ${goal}`,
            'Primeiro briefing com três prioridades gerado',
            'Scores iniciais calculados a partir dos seus dados',
          ].map((item) => (
            <div
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-line/[0.06] bg-surface/50 px-3.5 py-2.5"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
              <span className="text-[11.5px] leading-relaxed text-muted">{item}</span>
            </div>
          ))}
        </div>
        <button type="button" onClick={onContinue} className="btn-primary mt-8 h-12 px-7">
          Abrir meu briefing de hoje <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 text-[10px] text-faint">
          Você pode ajustar tudo depois em Perfil e plano.
        </p>
      </div>
    </div>
  );
}
