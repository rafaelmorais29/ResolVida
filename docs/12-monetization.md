# 12 — Monetização

O ResolVida cobra por **direção**, não por armazenamento. A monetização precisa preservar a promessa central: o usuário deve sentir que o produto o ajuda a decidir melhor, não que está sendo segurado como refém. Este documento define planos, entitlements, momentos de paywall, trial, unit economics e os limites éticos da retenção.

> **Estado do MVP:** a estrutura de planos, limites e paywall contextual existe no produto, mas **não há cobrança real**. `Workspace.plan` é definido pelo seed (`ELITE`) ou pela criação (`FREE`). `BillingEvent` está modelado, porém não é escrito. Billing é roadmap declarado em [06 — Roadmap](06-roadmap.md) e [14 — Decisões e limites](14-decisions-limits.md).

---

## 1. Princípios

1. **Valor antes de paywall.** O usuário precisa ver o primeiro briefing antes de encontrar qualquer limite.
2. **Free é útil de verdade.** Um produto gratuito que não orienta não gera confiança nem indicação.
3. **Limite é sobre profundidade, não sobre dignidade.** Nunca bloquear acesso aos próprios dados.
4. **Nenhum downgrade apaga dados.** Apenas restringe criação e recursos avançados.
5. **Sem medo fabricado.** Nada de “sua vida está piorando” para vender upgrade.
6. **Preço transparente.** Mensal e anual claros, sem taxa escondida, cancelamento simples.
7. **Ética auditável.** Toda mecânica de retenção precisa passar pelo teste: “isso ajuda o usuário ou apenas o retém?”.

---

## 2. Planos

### Preços

| Plano | Mensal | Anual (equivalente/mês) | Anual (total) | Economia |
| --- | ---: | ---: | ---: | ---: |
| **Free** | R$ 0 | R$ 0 | R$ 0 | — |
| **Pro** | R$ 39 | R$ 31 | R$ 372 | ~20% |
| **Elite** | R$ 99 | R$ 79 | R$ 948 | ~20% |

Valores em BRL. O plano anual é cobrado uma vez por ano. Não há plano trimestral no MVP.

### Posicionamento

| Plano | Para quem | Promessa |
| --- | --- | --- |
| **Free** | Quem quer enxergar a própria vida e testar o briefing. | “Três prioridades por dia e clareza essencial.” |
| **Pro** | Quem quer direção contínua e execução sem atrito. | “O sistema completo, com os cinco agentes e IA contextual.” |
| **Elite** | Quem trata a própria vida como um ativo. | “Profundidade executiva, simulações e memória longa.” |

### Entitlements

| Recurso | Free | Pro | Elite |
| --- | --- | --- | --- |
| Workspaces | 1 | 2 | Ilimitados |
| Metas ativas | 1 | 50 | 999 |
| Tarefas ativas | 10 | Ilimitadas | Ilimitadas |
| Hábitos | 5 | Ilimitados | Ilimitados |
| Briefing | Essencial | Completo | Completo + IA |
| Agentes | 1 | 5 | 5 + memória longa |
| Simulações de cenário | 0 | 0 | 999 |
| Life Graph | Essencial | Completo | Completo + exportação |
| Integrações | — | Google/Apple/Microsoft | + profundidade |
| Suporte | Comunidade | E-mail | Prioritário |

> **Importante:** no backend do MVP estão aplicadas: **quota de metas ativas**, **quota de tarefas ativas**, **quota de hábitos ativos** (`PLAN_LIMITS`) e **simulação exclusiva do Elite**. A contagem mensal de simulações e a quota de workspaces ainda são roadmap e não bloqueiam no servidor. Ver [08 — SaaS e multi-tenancy](08-saas-multitenancy.md).

### Free: por que 1 meta ativa

O Free precisa provar valor sem virar um sistema de organização ilimitado. Uma meta ativa força foco e cria a primeira decisão real: “qual é a coisa mais importante agora?”. Ao concluir ou arquivar a meta, o usuário pode criar outra — o limite é de **metas simultâneas**, não de metas ao longo da vida.

O marketing foi harmonizado com essa regra: **1 meta ativa**, não 3.

---

## 3. Arquitetura de entitlements

### Estado atual

- `PLAN_LIMITS` em `packages/shared/src/constants.ts`.
- `GoalsService.create` conta metas `ACTIVE` e retorna 403 `PLAN_LIMIT` com `upgradeTo` quando excede.
- `TasksService.create` e `HabitsService.create` aplicam as quotas de tarefas e hábitos ativos.
- `GoalsService.simulate` exige `ELITE`.
- `BriefingsService.ensureForWorkspace` usa IA apenas para planos diferentes de `FREE`.
- Quota de workspaces e contagem mensal de simulações são roadmap.

### Alvo

Centralizar regras em um `EntitlementsService`:

```ts
type Entitlement =
  | 'goals.active'
  | 'tasks.active'
  | 'habits.active'
  | 'workspaces.max'
  | 'simulations.monthly'
  | 'briefing.ai'
  | 'agents.all'
  | 'graph.full'
  | 'graph.export';

can(workspace, entitlement): boolean;
assert(workspace, entitlement): void;
usage(workspace, entitlement): number;
```

Vantagens:

- Uma única fonte de verdade para UI, API e billing.
- Trial e add-ons sem refatorar serviços.
- Mensagens de erro consistentes com `code` e `upgradeTo`.
- Facilita auditoria e testes.

### Regras de implementação

1. O limite é sempre verificado no backend, nunca só na UI.
2. O erro é `403` com `code: 'PLAN_LIMIT'`, `upgradeTo` e mensagem humana.
3. A UI mostra o limite antes do usuário perder tempo preenchendo um formulário.
4. Quotas contam apenas entidades ativas quando fizer sentido (metas `ACTIVE`, tarefas não arquivadas).
5. Downgrade não apaga nada; apenas impede novas criações acima do limite.

---

## 4. Momentos de paywall

Paywall contextual é mais ético e mais eficaz que bloqueio cego.

| Momento | Plano | Mensagem | Alternativa oferecida |
| --- | --- | --- | --- |
| Segunda meta ativa | Free | “O Free mantém uma meta ativa por vez. Você pode concluir ou arquivar a atual.” | Arquivar meta / upgrade Pro |
| Simulação de cenário | Free/Pro | “Simulações fazem parte do Elite.” | Ver diagnóstico simples |
| Briefing com IA | Free | “O briefing essencial continua gratuito. A versão contextual é Pro.” | Continuar no determinístico |
| Quinto agente | Free | “O Free inclui um conselheiro. O Pro libera os cinco.” | Usar o conselheiro disponível |
| Segundo workspace | Free | “O Pro permite dois workspaces.” | Continuar no workspace atual |
| Exportação completa do grafo | Free/Pro | “Exportação completa é Elite.” | Exportar dados básicos |
| Revisão trimestral | Pro | “Diagnóstico aprofundado é Elite.” | Revisão mensal |

### O que nunca fazer

- Bloquear o acesso ao briefing do dia.
- Esconder dados já criados.
- Interromper uma tarefa no meio com modal de upgrade.
- Usar contagem regressiva falsa.
- Dizer que a vida do usuário vai piorar se ele não pagar.
- Dificultar cancelamento.
- Cobrar automaticamente após trial sem aviso.

---

## 5. Trial

### Desenho

- **14 dias de Pro**, sem cartão.
- Aviso em D-3 e D-1.
- Ao expirar: downgrade suave para Free, dados preservados.
- Nenhuma cobrança automática.
- O trial pode ser iniciado uma vez por workspace.

### Por que sem cartão

O produto vende confiança. Pedir cartão antes de provar valor aumenta atrito e reduz ativação. A conversão vem da experiência, não da captura de cartão.

### Métricas

| Métrica | Meta |
| --- | --- |
| Início de trial / usuários ativos | ≥ 12% |
| Trial → pago | ≥ 25% |
| Trial → pago anual | ≥ 30% do total |
| Cancelamento durante trial | < 40% |
| Reativação após expirar | ≥ 8% |

---

## 6. Billing — desenho de implementação

### Provedores

| Provedor | Uso | Métodos |
| --- | --- | --- |
| **Stripe** | Cartão internacional e assinatura recorrente. | Cartão, Apple/Google Pay. |
| **Mercado Pago** | Brasil. | Pix, boleto, cartão. |

Recomendação: começar por **Stripe** se o público for cartão/internacional; **Mercado Pago** se Pix for essencial. O modelo de dados já suporta ambos.

### Fluxo

```mermaid
sequenceDiagram
  participant U as Usuário
  participant W as Web
  participant A as API
  participant P as Provedor
  U->>W: Clica em assinar
  W->>A: POST /billing/checkout
  A->>P: Cria sessão de checkout
  P-->>W: Redireciona
  U->>P: Paga
  P-->>A: Webhook checkout.completed
  A->>A: Atualiza Workspace.plan + BillingEvent
  A-->>W: Plano ativo
```

### Eventos

| Evento | Ação |
| --- | --- |
| `checkout.completed` | Ativar plano, gravar `BillingEvent`, atualizar `Workspace.plan`. |
| `invoice.paid` | Renovar período, registrar receita. |
| `invoice.payment_failed` | Marcar inadimplência, avisar, manter acesso por 7 dias. |
| `subscription.cancelled` | Downgrade no fim do período; não apagar dados. |
| `subscription.updated` | Upgrade/downgrade com pro-rated. |
| `charge.refunded` | Reverter entitlement e registrar auditoria. |

### Regras

1. Webhook valida assinatura do provedor.
2. `BillingEvent` tem `@@unique([provider, externalId])` para idempotência.
3. Responder 200 mesmo em erro de negócio, registrando o payload.
4. Reconciliação diária entre provedor e banco.
5. Nunca confiar no cliente para definir plano.
6. Logs sem dados completos de cartão.
7. Impostos e nota fiscal tratados conforme o Brasil.

### Estado atual

Implementado neste MVP:

- `GET/POST /billing` com checkout, trial de 14 dias, cancelamento, reativação e portal.
- Checkout Stripe com preços por ambiente (`STRIPE_PRICE_*`), `customer_email`, `client_reference_id` e metadados de workspace/plano/ciclo.
- Webhook com validação HMAC (`stripe-signature`), tolerância de 5 minutos e idempotência por `event.id`.
- Handlers para `checkout.session.completed`, `customer.subscription.created/updated/deleted` e `invoice.paid`.
- `BillingEvent` + `AuditEvent` gravados para trial, upgrade, cancelamento, reativação e faturas.
- UI em `/assinar/pro`, `/assinar/elite`, `/assinar/sucesso` e `/perfil`.
- **Modo demonstração local:** sem `STRIPE_SECRET_KEY`/preços, o upgrade é aplicado na hora e o cancelamento faz downgrade imediato, sem cobrança. Serve para testar o fluxo completo antes de configurar o provedor.

Ainda depende de configuração de produção: price IDs reais, chaves do Stripe, webhook público, recibos/nota fiscal, conciliação diária e dashboard de MRR.

---

## 7. Unit economics

### Premissas iniciais (conservadoras)

| Premissa | Valor |
| --- | --- |
| Ticket médio Pro | R$ 35/mês (mix mensal/anual) |
| Ticket médio Elite | R$ 85/mês |
| Mix Pro/Elite | 85% / 15% |
| ARPU pago | ~R$ 42,50/mês |
| Churn mensal alvo | 6% |
| Vida média | ~16,7 meses |
| LTV bruto | ~R$ 709 |
| CAC alvo | < R$ 120 |
| LTV/CAC | ~5,9 |
| Payback | ~3 meses |

### Custos variáveis por usuário

| Item | Free | Pro | Elite |
| --- | ---: | ---: | ---: |
| Infra (API, banco, Redis, CDN) | R$ 0,30 | R$ 0,60 | R$ 1,20 |
| IA (tokens) | R$ 0 | R$ 0,40 | R$ 1,50 |
| Suporte | R$ 0,05 | R$ 0,30 | R$ 1,00 |
| **Total variável** | **~R$ 0,35** | **~R$ 1,30** | **~R$ 3,70** |
| Margem bruta | — | **~96%** | **~96%** |

A IA é barata no desenho atual porque o motor é determinístico por padrão e a IA enriquece apenas o briefing e os agentes, com orçamento diário por workspace. O risco não é o custo médio; é o outlier que usa o produto como chatbot. O produto não é chatbot por design.

### Sensibilidade

| Cenário | Efeito |
| --- | --- |
| Churn 10% | LTV cai para ~R$ 425; payback sobe. |
| IA 5× mais cara | Margem Pro cai para ~91%; ainda saudável. |
| CAC R$ 200 | LTV/CAC ~3,5; ainda aceitável. |
| Conversão Free → pago 1% | Receita cresce devagar; focar em ativação. |
| Desconto anual 30% | Reduz ARPU, mas melhora retenção e caixa. |

### Metas por fase

| Fase | Assinantes | MRR | Churn | LTV/CAC |
| --- | ---: | ---: | ---: | ---: |
| 2 (meses 6–9) | 100 | R$ 6–10k | < 8% | > 3 |
| 3 (meses 9–12) | 250 | R$ 10–15k | < 6% | > 4 |
| 4 (meses 12–15) | 500 | R$ 20–30k | < 6% | > 4 |
| 6 (meses 18–21) | 2.000 | R$ 80–120k | < 5% | > 5 |

---

## 8. Experimentos de preço

Testar sem destruir confiança:

1. **Ancoragem anual:** destacar “2 meses grátis” em vez de percentual.
2. **Pro vs. Elite:** testar R$ 49 e R$ 129 no Elite apenas em coortes novas.
3. **Trial 14 vs. 21 dias:** medir conversão e retenção pós-trial.
4. **Paywall de simulação:** testar no momento da criação vs. no resultado.
5. **Brinde de onboarding:** sessão guiada no Elite, sem desconto.
6. **Estudantes/professores:** desconto verificável, não permanente.

Regras:

- Nunca testar preço diferente para usuários do mesmo coorte sem transparência.
- Não usar dark patterns para “prender” quem já está no trial.
- Medir receita líquida e retenção, não apenas conversão imediata.

---

## 9. Retenção ética

### Permitido

- Revisão semanal opt-in com resumo do que avançou.
- Lembretes de hábitos no horário escolhido pelo usuário.
- “Você decidiu X; quer revisar?” com contexto.
- Streaks honestos, que quebram quando o hábito não foi feito.
- Celebração discreta de marcos reais.
- Conteúdo educativo sobre decisão, dinheiro e tempo.
- Ofertas de upgrade contextuais e fáceis de dispensar.

### Proibido

- Notificação ansiosa (“sua vida está travada”).
- Streak que não quebra para não frustrar.
- Comparação social de scores.
- Culpa por não abrir o app.
- Escassez falsa (“última chance”).
- Gamificação com recompensas viciantes.
- Venda de dados ou anúncios.
- IA que substitui decisão humana.

### Teste de ética

Antes de lançar qualquer mecânica de retenção, responder:

1. Isso ajuda o usuário a agir melhor?
2. Funcionaria se o usuário soubesse exatamente como foi desenhado?
3. Eu aceitaria isso no meu próprio produto?
4. A métrica melhora porque o usuário está melhor ou porque está preso?

Se a resposta for “preso”, não lançar.

---

## 10. Dashboard de monetização

| Métrica | Definição | Frequência |
| --- | --- | --- |
| MRR | Receita recorrente mensal normalizada. | Diária |
| ARR | MRR × 12. | Mensal |
| Novos assinantes | Primeira cobrança paga. | Diária |
| Churn de receita | MRR perdido / MRR inicial. | Mensal |
| Churn de logo | Assinantes cancelados / ativos. | Mensal |
| Conversão Free → pago | Novos pagos / Free ativos. | Mensal |
| Trial → pago | Pagos / trials encerrados. | Semanal |
| ARPU | MRR / assinantes. | Mensal |
| LTV | ARPU / churn. | Mensal |
| CAC | Marketing + vendas / novos clientes. | Mensal |
| Payback | CAC / (ARPU × margem). | Mensal |
| Inadimplência | Falhas de pagamento / cobranças. | Mensal |
| Custo de IA | Tokens + infra por workspace. | Diária |
| Reembolsos | Valor reembolsado / receita. | Mensal |

### Alertas

- Churn mensal > 8% por dois meses.
- Conversão de trial < 15%.
- Inadimplência > 3%.
- Custo de IA > 10% da receita em um coorte.
- Aumento de reembolsos após mudança de paywall.

---

## 11. Riscos

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Paywall cedo demais | Baixa ativação e reputação. | Free útil; paywall só após primeiro valor. |
| Free generoso demais | Conversão baixa. | Limite de meta ativa e profundidade, não de acesso. |
| Preço percebido como alto | Baixa conversão. | Prova de valor, anual com desconto, trial sem cartão. |
| Churn alto | LTV insustentável. | Revisão semanal, memória, metas vivas, suporte. |
| Custo de IA fora de controle | Margem comprimida. | Determinístico por padrão; orçamento; cache; modelo menor. |
| Cobrança quebrada | Perda de confiança. | Idempotência, reconciliação, runbook. |
| Dark pattern acidental | Dano de marca. | Teste de ética e revisão de copy. |
| Impostos e compliance | Multas e atrito. | Contador e provider especializado antes do lançamento. |

---

## 12. Checklist para lançar cobrança

- [x] Quotas de metas, tarefas, hábitos e workspaces aplicadas no backend.
- [x] Checkout e portal do provedor funcionando (Stripe-ready; mock local sem chaves).
- [x] Webhooks idempotentes e reconciliados.
- [x] Trial com avisos e downgrade suave.
- [x] Cancelamento em até dois cliques.
- [ ] `EntitlementsService` centralizado e testado.
- [ ] Recibos, histórico e atualização de cartão.
- [ ] Política de reembolso e falha de pagamento.
- [ ] Impostos, nota fiscal e termos revisados.
- [ ] Dashboard de MRR, churn, ARPU, LTV e CAC.
- [ ] Runbook de incidente de cobrança.
- [ ] Comunicação transparente sobre preço e renovação.

---

## 13. Resumo executivo

- O produto tem três planos claros: Free, Pro e Elite.
- O Free precisa ser genuinamente útil; o limite é de foco, não de dignidade.
- O Pro é o centro da monetização; o Elite captura profundidade.
- Billing está implementado e testável em modo local; a receita real depende de configurar Stripe, preços e webhook.
- A economia é saudável porque a IA é opcional e orçada.
- Retenção ética é posicionamento e vantagem competitiva, não apenas compliance.
