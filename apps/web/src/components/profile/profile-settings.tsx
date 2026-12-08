'use client';

import { Check, Loader2, Moon, Save, Sparkles, Target } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

export interface ProfileSettingsData {
  name: string;
  headline: string;
  biggestConcern: string;
  primaryGoal: string;
  dreams: string[];
  monthlyIncome: number;
  hasDebt: boolean;
  debtAmount: number;
  savingsGoal: number;
  sleepTarget: string;
  workStart: string;
  workEnd: string;
  riskTolerance: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
}

const risks: Array<{ value: ProfileSettingsData['riskTolerance']; label: string }> = [
  { value: 'CONSERVATIVE', label: 'Conservador' },
  { value: 'MODERATE', label: 'Moderado' },
  { value: 'AGGRESSIVE', label: 'Arrojado' },
];

export function ProfileSettings({ initial }: { initial: ProfileSettingsData }) {
  const router = useRouter();
  const [form, setForm] = useState({
    ...initial,
    monthlyIncome: initial.monthlyIncome ? String(initial.monthlyIncome) : '',
    debtAmount: initial.debtAmount ? String(initial.debtAmount) : '',
    savingsGoal: initial.savingsGoal ? String(initial.savingsGoal) : '',
    dreamsText: initial.dreams.join(', '),
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setError(null);
  };

  const toNumber = (value: string) => {
    const normalized = value.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await api.patch('/users/me', {
        name: form.name.trim(),
        headline: form.headline.trim(),
        biggestConcern: form.biggestConcern.trim(),
        primaryGoal: form.primaryGoal.trim(),
        dreams: form.dreamsText
          .split(',')
          .map((dream) => dream.trim())
          .filter(Boolean)
          .slice(0, 8),
        monthlyIncome: toNumber(form.monthlyIncome),
        hasDebt: form.hasDebt,
        debtAmount: toNumber(form.debtAmount),
        savingsGoal: toNumber(form.savingsGoal),
        sleepTarget: form.sleepTarget,
        workStart: form.workStart,
        workEnd: form.workEnd,
        riskTolerance: form.riskTolerance,
      });
      setSaved(true);
      router.refresh();
    } catch (cause) {
      const apiError = cause as ApiError;
      setError(apiError?.message ?? 'Não foi possível salvar agora. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-4"
    >
      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
            <Target className="h-4 w-4 text-gold" />
          </div>
          <div>
            <p className="text-[13px] font-semibold">Identidade e direção</p>
            <p className="mt-0.5 text-[11px] text-muted">
              O que o Life Intelligence Engine usa para contextualizar cada recomendação.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="label-base">
              Nome
            </label>
            <input
              id="profile-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              className="input-base"
              maxLength={80}
            />
          </div>
          <div>
            <label htmlFor="profile-headline" className="label-base">
              Headline
            </label>
            <input
              id="profile-headline"
              value={form.headline}
              onChange={(event) => update('headline', event.target.value)}
              className="input-base"
              placeholder="Ex.: construindo um negócio com tempo para a família"
              maxLength={160}
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="profile-goal" className="label-base">
            Objetivo principal
          </label>
          <input
            id="profile-goal"
            value={form.primaryGoal}
            onChange={(event) => update('primaryGoal', event.target.value)}
            className="input-base"
            maxLength={500}
          />
        </div>

        <div className="mt-4">
          <label htmlFor="profile-concern" className="label-base">
            O que mais pesa hoje
          </label>
          <textarea
            id="profile-concern"
            value={form.biggestConcern}
            onChange={(event) => update('biggestConcern', event.target.value)}
            className="textarea-base min-h-[76px] resize-none"
            maxLength={500}
          />
        </div>

        <div className="mt-4">
          <label htmlFor="profile-dreams" className="label-base">
            Sonhos (separados por vírgula)
          </label>
          <input
            id="profile-dreams"
            value={form.dreamsText}
            onChange={(event) => update('dreamsText', event.target.value)}
            className="input-base"
            placeholder="Liberdade financeira, casa própria, mais tempo com a família"
          />
        </div>
      </section>

      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
            <Sparkles className="h-4 w-4 text-sage" />
          </div>
          <div>
            <p className="text-[13px] font-semibold">Realidade financeira</p>
            <p className="mt-0.5 text-[11px] text-muted">
              Números aproximados. Usados para calcular saúde financeira e prioridades — nunca
              compartilhados.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="profile-income" className="label-base">
              Renda mensal
            </label>
            <input
              id="profile-income"
              inputMode="decimal"
              value={form.monthlyIncome}
              onChange={(event) => update('monthlyIncome', event.target.value)}
              className="input-base"
              placeholder="0"
            />
          </div>
          <div>
            <label htmlFor="profile-debt" className="label-base">
              Dívidas
            </label>
            <input
              id="profile-debt"
              inputMode="decimal"
              value={form.debtAmount}
              onChange={(event) => update('debtAmount', event.target.value)}
              className="input-base"
              placeholder="0"
            />
          </div>
          <div>
            <label htmlFor="profile-savings" className="label-base">
              Meta de poupança / mês
            </label>
            <input
              id="profile-savings"
              inputMode="decimal"
              value={form.savingsGoal}
              onChange={(event) => update('savingsGoal', event.target.value)}
              className="input-base"
              placeholder="0"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-muted">Tenho dívidas:</span>
          {[
            { value: false, label: 'Não' },
            { value: true, label: 'Sim' },
          ].map((option) => (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => update('hasDebt', option.value)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition-all',
                form.hasDebt === option.value
                  ? 'border-gold/40 bg-gold/12 text-gold'
                  : 'border-line/[0.1] text-muted hover:border-line/20 hover:text-ink',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <p className="label-base">Tolerância a risco</p>
          <div className="flex flex-wrap gap-2">
            {risks.map((risk) => (
              <button
                key={risk.value}
                type="button"
                onClick={() => update('riskTolerance', risk.value)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition-all',
                  form.riskTolerance === risk.value
                    ? 'border-gold/40 bg-gold/12 text-gold'
                    : 'border-line/[0.1] text-muted hover:border-line/20 hover:text-ink',
                )}
              >
                {risk.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/[0.08] bg-elevated/70">
            <Moon className="h-4 w-4 text-slate" />
          </div>
          <div>
            <p className="text-[13px] font-semibold">Ritmo e energia</p>
            <p className="mt-0.5 text-[11px] text-muted">
              Usado para proteger janelas de foco e evitar recomendações fora do seu ritmo real.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            { id: 'sleepTarget', label: 'Dormir' },
            { id: 'workStart', label: 'Início do trabalho' },
            { id: 'workEnd', label: 'Fim do trabalho' },
          ].map((field) => (
            <div key={field.id}>
              <label htmlFor={`profile-${field.id}`} className="label-base">
                {field.label}
              </label>
              <input
                id={`profile-${field.id}`}
                type="time"
                value={form[field.id as 'sleepTarget' | 'workStart' | 'workEnd']}
                onChange={(event) =>
                  update(field.id as 'sleepTarget' | 'workStart' | 'workEnd', event.target.value)
                }
                className="input-base"
              />
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose/25 bg-rose/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-rose"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[10.5px] text-faint">
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5 text-sage" />
              <span className="text-sage">Alterações salvas. O próximo briefing já usará o novo contexto.</span>
            </>
          ) : (
            <span>As mudanças afetam scores, briefing e recomendações.</span>
          )}
        </div>
        <button type="submit" disabled={saving} className="btn-primary px-5">
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Salvando
            </>
          ) : (
            <>
              <Save className="h-4 w-4" /> Salvar alterações
            </>
          )}
        </button>
      </div>
    </form>
  );
}
