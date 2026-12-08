# 06 — Roadmap de 24 meses

Este roadmap assume uma equipe pequena e sênior, foco em retenção antes de aquisição e monetização só depois de ativação comprovada. As datas são relativas ao início do desenvolvimento (mês 0 = novembro de 2026).

Princípios de sequência:

1. **Profundidade antes de amplitude.** Um briefing excelente vale mais que dez integrações medianas.
2. **Retenção antes de growth.** Não se compra tráfego para um produto que não é aberto no segundo dia.
3. **Cobrança só com valor provado.** Paywall entra quando a ativação e a retenção já são mensuráveis.
4. **IA é editora, não dependência.** O motor determinístico precisa continuar vendável sem OpenAI.
5. **Privacidade é produto.** Exportação, exclusão e transparência entram no MVP comercial, não “depois”.

---

## 1. Visão de 24 meses

```mermaid
flowchart LR
  Q1[Q1 · Fundação] --> Q2[Q2 · Ativação]
  Q2 --> Q3[Q3 · Monetização]
  Q3 --> Q4[Q4 · Retenção]
  Q4 --> Q5[Q5 · Expansão]
  Q5 --> Q6[Q6 · Integrações]
  Q6 --> Q7[Q7 · Escala]
  Q7 --> Q8[Q8 · Plataforma]
```

| Fase | Meses | Tema | Meta |
| --- | --- | --- | --- |
| 0 | 0–3 | Fundação | MVP comercial, 100 usuários de teste, ativação medida. |
| 1 | 3–6 | Ativação | 1.000 usuários, 35% de ativação, retenção D7 > 25%. |
| 2 | 6–9 | Monetização | Primeiros 100 assinantes, MRR R$ 6–10k, churn < 8%. |
| 3 | 9–12 | Retenção | 5.000 usuários, D30 > 20%, NPS > 45. |
| 4 | 12–15 | Expansão | 15.000 usuários, 500 assinantes, receita anualizada R$ 300k. |
| 5 | 15–18 | Integrações | Calendário/e-mail reais, Open Finance inicial, mobile web. |
| 6 | 18–21 | Escala | 50.000 usuários, 2.000 assinantes, operação multi-tenant robusta. |
| 7 | 21–24 | Plataforma | 100.000+ usuários, API/parcerias, time de 12–18 pessoas. |

---

## 2. Fase 0 — Fundação (meses 0–3)

**Objetivo:** provar que o briefing diário é útil e que alguém volta no dia seguinte.

### Entregas

- Landing, pricing, login Google/Apple/Microsoft e demo.
- Onboarding de cinco etapas e Life Profile.
- Dashboard, prioridades, metas, finanças, calendário, rotina.
- Insights, Life Graph, perfil.
- Life Intelligence Engine determinístico + enriquecimento opcional por IA.
- API multi-tenant, PostgreSQL + pgvector, Redis com fallback.
- Seed demo rico, Docker Compose, CI, documentação.
- Analytics de produto (eventos de ativação e retenção).
- Primeiros 100 usuários em beta fechado.

### Critérios de saída

| Critério | Meta |
| --- | --- |
| Onboarding concluído | ≥ 70% dos que começam. |
| Primeiro briefing visto | ≥ 80% dos onboarded. |
| Ação executada no D1 | ≥ 50%. |
| Retorno no D2 | ≥ 30%. |
| Erros de console em produção | 0 críticos. |
| p95 do dashboard | < 1,5 s. |

### Riscos

- Onboarding longo demais → testar versão de 3 etapas.
- Briefing genérico → revisar heurísticas de priorização com 20 entrevistas.
- Dados iniciais insuficientes → seed e sugestões de primeira ação.

---

## 3. Fase 1 — Ativação (meses 3–6)

**Objetivo:** transformar curiosidade em hábito de dois dias.

### Entregas

- Instrumentação completa do funil: visita → login → onboarding → briefing → ação → D2.
- Revisão semanal por e-mail (opt-in).
- Melhorias no briefing: “o que pode esperar” mais claro, riscos acionáveis.
- Captura rápida de tarefas (command menu).
- Templates de metas e hábitos por contexto (dívida, carreira, saúde, estudos).
- Exportação de dados (JSON/CSV).
- Exclusão de conta self-service.
- Testes A/B de headline e ordem das prioridades.
- Programa de beta com 1.000 usuários.

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Ativação (onboarding + briefing + ação) | ≥ 35% |
| Retenção D7 | ≥ 25% |
| Retenção D30 | ≥ 12% |
| Sessões/dia | ≥ 1,2 |
| Tempo até primeiro valor | < 8 min |
| NPS | ≥ 40 |

### Decisões

- Se D7 < 20%, não avançar para monetização; investigar valor percebido.
- Se a maioria usa só tarefas, reposicionar o briefing como centro ou simplificar o produto.

---

## 4. Fase 2 — Monetização (meses 6–9)

**Objetivo:** provar disposição a pagar sem destruir confiança.

### Entregas

- Billing real com Stripe (cartão) e Mercado Pago (Pix/boleto) — escolher um no início.
- Planos Free/Pro/Elite com entitlements aplicados no backend.
- Trial de 14 dias no Pro, sem cartão.
- Paywall contextual (limite de metas, simulação, IA avançada).
- Gestão de assinatura: upgrade, downgrade, cancelamento, recibo.
- Webhooks idempotentes e reconciliação.
- Política de reembolso e falha de pagamento.
- Página de plano no `/perfil`.

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Trial → pago | ≥ 25% |
| Conversão free → pago | ≥ 3% |
| MRR | R$ 6–10k |
| Churn mensal | < 8% |
| LTV/CAC | > 3 |
| Reclamações de cobrança | < 1% |

### Riscos

- Paywall cedo demais → manter valor essencial no Free.
- Preço baixo → testar R$ 49 no Pro e R$ 129 no Elite.
- Falha de webhook → idempotência e reconciliação diária.

---

## 5. Fase 3 — Retenção (meses 9–12)

**Objetivo:** fazer o produto sobreviver ao mês 3.

### Entregas

- Revisão semanal (domingo) com plano da semana.
- Revisão mensal com diagnóstico e ajuste de metas.
- Notificações opt-in por e-mail e push web, com frequência controlada.
- “Memory”: o produto lembra decisões e padrões do usuário.
- Melhor detecção de oportunidade e risco.
- Histórico de scores com explicações.
- Onboarding adaptativo por segmento.
- Suporte in-app e base de conhecimento.
- Programa de entrevistas com churners.

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Retenção D30 | ≥ 20% |
| Retenção M3 | ≥ 12% |
| Usuários | 5.000 |
| Assinantes | 250 |
| NPS | ≥ 45 |
| Churn | < 6% |

---

## 6. Fase 4 — Expansão (meses 12–15)

**Objetivo:** crescer com canal repetível e marca.

### Entregas

- Conteúdo editorial e SEO (guias de decisão, finanças, tempo).
- Programa de indicação ético (benefício mútuo, sem gamificação predatória).
- Parcerias com creators de produtividade/finanças.
- PWA instalável e experiência mobile refinada.
- Multi-workspace no Pro/Elite (já modelado no banco).
- Relatório compartilhável (sem dados sensíveis).
- Expansão de idioma: inglês (EUA) como teste.
- Automações simples (aportes recorrentes, lembretes).

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Usuários | 15.000 |
| Assinantes | 500 |
| Receita anualizada | R$ 300k |
| CAC | < R$ 80 |
| Orgânico | ≥ 40% dos novos usuários |

---

## 7. Fase 5 — Integrações (meses 15–18)

**Objetivo:** reduzir atrito de dados e aumentar confiança.

### Entregas

- Google Calendar e Microsoft Calendar (leitura e escrita).
- Gmail/Outlook: extração de compromissos e “waiting on” com consentimento.
- Open Finance Brasil: conexão inicial via agregador (Pluggy/Belvo).
- Importação de extrato CSV/OFX.
- Upload de documentos com extração de texto.
- Embeddings reais e busca semântica no Life Graph.
- Regras de privacidade por integração (o que entra, o que fica).
- Auditoria de acessos e revogação.

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Usuários com integração | ≥ 25% |
| Aumento de retenção D30 | +5 p.p. |
| Usuários | 30.000 |
| Assinantes | 1.000 |

### Riscos

- Complexidade de OAuth e escopos → começar por calendário.
- Dados financeiros sensíveis → criptografia, consentimento granular, auditoria.
- Custos de agregador → repassar apenas no Elite ou cobrar add-on.

---

## 8. Fase 6 — Escala (meses 18–21)

**Objetivo:** operar 50 mil usuários sem degradar confiança.

### Entregas

- Workers de inteligência separados da API.
- Fila para briefings, embeddings e e-mails (BullMQ/SQS).
- Particionamento de tabelas de alto volume.
- Read replicas e cache de dashboard.
- Feature flags e entitlements por workspace.
- Observabilidade completa (Sentry, OpenTelemetry, PostHog).
- Runbooks, on-call e SLOs.
- Programa de segurança e pentest.
- Time de suporte com SLA.

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Usuários | 50.000 |
| Assinantes | 2.000 |
| Uptime | 99,9% |
| p95 dashboard | < 1,2 s |
| Custo de IA/usuário | < R$ 0,80/mês |
| Churn | < 5% |

---

## 9. Fase 7 — Plataforma (meses 21–24)

**Objetivo:** deixar de ser apenas um app e virar uma camada de inteligência.

### Entregas

- API pública para parceiros (coaches, consultores, empresas).
- SSO e administração de times (B2B2C).
- Relatórios agregados e anonimizados para empresas (opt-in).
- Marketplace de templates de metas/rotinas.
- SDK/plugins para integrações de terceiros.
- Expansão internacional (EUA e LATAM).
- Conselho consultivo de produto e ética.
- Auditoria externa de IA e privacidade.

### Critérios de saída

| Métrica | Meta |
| --- | --- |
| Usuários | 100.000+ |
| Assinantes | 5.000+ |
| ARR | R$ 3–5M |
| Parceiros ativos | 10 |
| Receita B2B | ≥ 15% do total |

---

## 10. Time por fase

| Fase | Time | Papéis |
| --- | --- | --- |
| 0 | 4–5 | 1 founder/PM, 2 full-stack, 1 design, 1 growth/ops. |
| 1–2 | 6–8 | +1 backend, +1 data/analytics, +1 customer success. |
| 3–4 | 9–11 | +1 mobile/PWA, +1 content/SEO, +1 support. |
| 5–6 | 12–16 | +2 backend/infra, +1 security, +2 integrações, +1 data. |
| 7 | 18–24 | +sales/partnerships, +ML, +compliance, +support leads. |

Regra: **não contratar growth antes de retenção**. O primeiro hire comercial deve vir depois de D30 estável.

---

## 11. KPIs por fase

| KPI | Definição | Meta fase 0 | Fase 2 | Fase 4 | Fase 7 |
| --- | --- | --- | --- | --- | --- |
| Ativação | onboarding + briefing + ação | 35% | 40% | 45% | 50% |
| D7 | volta em 7 dias | 25% | 30% | 35% | 40% |
| D30 | volta em 30 dias | 12% | 20% | 25% | 30% |
| Free → pago | assinatura ativa | — | 3% | 4% | 5% |
| Churn mensal | cancelamentos/ativos | — | <8% | <6% | <5% |
| NPS | pesquisa trimestral | 40 | 45 | 50 | 55 |
| LTV/CAC | receita vs. aquisição | — | >3 | >4 | >5 |
| Uptime | API/web | 99,5% | 99,8% | 99,9% | 99,95% |
| Custo IA/usuário | tokens + infra | <R$1 | <R$0,80 | <R$0,60 | <R$0,40 |

---

## 12. Riscos e mitigação

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| Produto percebido como “mais um app” | Média | Alto | Briefing como núcleo; demo em 60 s; prova de valor no D1. |
| IA cara ou instável | Média | Médio | Determinístico por padrão; orçamento por workspace; cache. |
| Dados sensíveis e LGPD | Média | Alto | Minimização, consentimento, criptografia, auditoria. |
| Churn após o primeiro mês | Alta | Alto | Revisão semanal, memória, metas vivas, suporte. |
| Concorrência de grandes players | Média | Médio | Foco em Life Graph e decisão, não em features isoladas. |
| Dependência de um provedor de IA | Média | Médio | Abstração de provedor; fallback; prompt versionado. |
| Complexidade de Open Finance | Alta | Médio | Parceiro agregador; fase dedicada; consentimento claro. |

---

## 13. Fora do roadmap (deliberadamente)

- Rede social, feed ou comparação pública de scores.
- Chatbot generalista.
- Diagnóstico médico ou psicológico.
- Promessas de retorno financeiro.
- Gamificação agressiva.
- Venda de dados.
- Anúncios dentro do produto.
- Substituição de terapeuta, médico ou consultor.

Essas exclusões são posicionamento, não falta de ambição.
