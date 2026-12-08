# 14 — Decisões e limites

Este documento registra as decisões arquiteturais que sustentam o MVP, o que foi deliberadamente deixado de fora e o que precisa acontecer antes de o ResolVida operar comercialmente. Ele existe para evitar duas falhas comuns: **esquecer por que algo foi feito** e **prometer o que o código não entrega**.

---

## 1. Como ler este documento

- **Decisão (ADR):** contexto, escolha, consequência.
- **Escopo:** o que está implementado e utilizável hoje.
- **Fora do escopo:** o que parece existir no marketing, mas é roadmap.
- **Dívida técnica:** o que funciona, mas precisa melhorar.
- **Limitações do ambiente:** o que não pôde ser validado na construção.
- **Pronto para produção:** critérios objetivos.

---

## 2. Decisões arquiteturais (ADRs)

### ADR 001 — Monorepo com npm workspaces

**Contexto:** web, API e domínio compartilham tipos e o motor de inteligência.

**Decisão:** um repositório com `apps/web`, `apps/api` e `packages/shared`, usando npm workspaces.

**Consequências:**

- Contratos de tipos únicos entre frontend, backend e engine.
- Build e testes coordenados; typecheck pega divergências cedo.
- Acoplamento de versões; requer disciplina de build do shared.
- Alternativa (polyrepo) traria duplicação de tipos e releases coordenados.

### ADR 002 — Next.js como BFF de leitura

**Contexto:** o browser não deve ver tokens e o dashboard precisa de dados agregados.

**Decisão:** páginas protegidas são server components que chamam a API com o cookie da sessão. O Next faz rewrite de `/v1/*` para a API.

**Consequências:**

- Cookie HttpOnly permanece no servidor; menos superfície de XSS.
- OAuth no domínio do web; sem CORS para o provedor.
- A API precisa ser acessível pelo servidor Next (`API_INTERNAL_URL`).
- Mutações continuam no client, com `credentials: include` e `router.refresh()`.

### ADR 003 — NestJS para a API

**Contexto:** necessidade de módulos claros, validação, DI, Swagger e agendamento.

**Decisão:** NestJS 11 com Prisma 6, `class-validator`, `@nestjs/schedule`, Throttler e Swagger.

**Consequências:**

- Estrutura previsível por módulo (`controller → service → Prisma`).
- Boa integração com testes e OpenAPI.
- Mais cerimônia que um framework minimalista; aceitável para o domínio.

### ADR 004 — PostgreSQL + pgvector

**Contexto:** dados relacionais de vida + busca semântica futura.

**Decisão:** PostgreSQL 16 com `pgvector`, HNSW e uma tabela `Embedding` multi-tenant.

**Consequências:**

- Uma fonte transacional e vetorial, menos sistemas.
- Migração inicial cria extensão e índice HNSW.
- Embeddings reais ainda não são gerados; a tabela está pronta.
- Em escala, pode exigir particionamento e/ou sharding.

### ADR 005 — Workspace como unidade de tenancy

**Contexto:** pessoa, família e times precisam do mesmo domínio sem reescrever.

**Decisão:** `Workspace` é o tenant; `WorkspaceMember` liga usuário e papel; todo dado tem `workspaceId`.

**Consequências:**

- Cobrança e limites por workspace.
- Isolamento testável e caminho para RLS.
- Serviços nunca aceitam `workspaceId` do cliente.
- `AuthGuard` revalida membership no banco a cada request.
- UI multi-workspace ainda é roadmap.

### ADR 006 — Sessão JWT em cookie HttpOnly

**Contexto:** simplicidade, segurança e deploy stateless.

**Decisão:** JWT assinado em cookie HttpOnly, `SameSite=Lax`, proxy `/v1` no Next, OAuth server-side.

**Consequências:**

- Sem sticky session; API escala horizontalmente.
- Sem token no JavaScript.
- Sem refresh rotativo nem revogação central no MVP.
- `JWT_SECRET` é obrigatório em produção; sem ele, o middleware de dev aceita qualquer token.

### ADR 007 — Motor determinístico com IA opcional

**Contexto:** custo, latência, confiabilidade e posicionamento.

**Decisão:** `LifeIntelligenceEngine` calcula scores, prioridades, riscos e oportunidades sem IA. A OpenAI apenas enriquece linguagem e agentes; falha → fallback.

**Consequências:**

- Produto funciona sem chave e sem rede.
- Scores são auditáveis e reproduzíveis.
- IA não pode inventar números ou decidir sozinha.
- Qualidade do texto é boa, mas não é a promessa central.

### ADR 008 — Engine no pacote shared

**Contexto:** o mesmo motor deve rodar na API, em jobs, testes e eventualmente no edge.

**Decisão:** engine puro em TypeScript, sem dependência de banco ou rede, em `packages/shared`.

**Consequências:**

- Testável com Vitest, determinístico, reutilizável.
- Web pode usar tipos e constantes sem duplicar.
- Mudanças no engine exigem rebuild do shared.

### ADR 009 — Redis com fallback em memória

**Contexto:** cache é útil, mas não pode ser ponto único de falha no MVP.

**Decisão:** cache tenta Redis e cai para memória; a API continua funcionando.

**Consequências:**

- Menos acoplamento operacional.
- Cache inconsistente entre réplicas quando Redis falta.
- Em escala, Redis passa a ser obrigatório para filas e orçamento.

### ADR 010 — Demo rica e idempotente

**Contexto:** vender exige mostrar o produto com dados reais em menos de 60 segundos.

**Decisão:** seed cria `demo@resolvida.app`, workspace `demo-joao`, plano Elite, com metas, finanças, agenda, hábitos, insights e scores.

**Consequências:**

- Demonstração convincente sem onboarding longo.
- Seed pode rodar repetidamente sem duplicar.
- Não deve rodar em produção pública por padrão.
- Contas demo não entram em métricas de receita.

### ADR 011 — Design premium, escuro e quente

**Contexto:** posicionamento contra apps genéricos e chatbots.

**Decisão:** tema obsidiana com dourado quente, tipografia contida, densidade de informação alta, sem tela de chat.

**Consequências:**

- Diferenciação visual e percepção de valor.
- Exige disciplina de contraste e acessibilidade.
- Tema claro suportado, mas o escuro é o padrão.

### ADR 012 — Limites de plano no backend

**Contexto:** paywall precisa ser confiável e ético.

**Decisão:** `PLAN_LIMITS` centralizado; quotas de metas, tarefas e hábitos ativos e simulação Elite aplicadas no serviço; erro `403` com `code` e `upgradeTo`.

**Consequências:**

- UI e API falam a mesma língua.
- Apenas parte das quotas está aplicada; o restante é roadmap.
- Marketing precisa refletir o que o backend realmente bloqueia.

### ADR 013 — IA orçada por workspace/dia

**Contexto:** evitar custo descontrolado e outliers.

**Decisão:** `AI_DAILY_TOKEN_BUDGET` somado a partir de `AIAnalysis`; ao estourar, usar determinístico.

**Consequências:**

- Custo previsível por tenant.
- Usuário pode perder enriquecimento em uso intenso, sem erro.
- Requer monitoramento e ajuste de orçamento por plano.

### ADR 014 — Sem chatbot

**Contexto:** o produto responde “o que importa hoje?”, não “converse comigo”.

**Decisão:** não há tela de chat. Agentes entregam leituras estruturadas e ações.

**Consequências:**

- Custo de IA controlado.
- Posicionamento claro e defensável.
- Usuários que querem chat não são o público.

### ADR 015 — Migração inicial única e versionada

**Contexto:** banco precisa ser reproduzível.

**Decisão:** migração SQL inicial com todas as tabelas, enums, índices, extensão `vector` e HNSW.

**Consequências:**

- `prisma migrate deploy` reproduz o schema.
- Mudanças futuras exigem novas migrações, nunca editar a aplicada.
- O índice HNSW pode precisar de tuning em volume.

---

## 3. Escopo implementado

### Produto

- Landing com posicionamento, seções e CTA.
- Pricing com Free, Pro e Elite, comparativo e FAQ.
- Login com Google, Apple, Microsoft e demo.
- Onboarding em cinco etapas e tela de conclusão.
- Shell autenticado com navegação, command menu e tema.
- Páginas: `/hoje`, `/prioridades`, `/metas`, `/financas`, `/calendario`, `/rotina`, `/insights`, `/life-graph`, `/perfil`.
- Componentes de interação para tarefas, metas, finanças, calendário, hábitos, insights, grafo e perfil.

### Backend

- API NestJS com prefixo `/v1` e Swagger em `/docs`.
- Auth, OAuth, demo, sessão, workspace e onboarding.
- Dashboard, briefings, tarefas, metas, hábitos, finanças, calendário, insights, Life Graph, IA e saúde.
- Validação, rate limit global, filtro de erro padronizado e `requestId`.
- Prisma schema completo, seed demo idempotente e migração inicial.

### Inteligência

- Engine determinístico com scores de vida, finanças, produtividade, foco, progresso de metas e consistência.
- Briefing com atenção, espera, oportunidade, risco e ação de maior ROI.
- Cinco agentes: Life Coach, Financial Advisor, Focus Manager, Habit Mentor, Opportunity Detector.
- Enriquecimento opcional por OpenAI com orçamento e fallback.
- Life Graph com nós, arestas e timeline.

### Infra e qualidade

- Dockerfiles de API e web, Compose com banco, Redis, migração, API e web.
- CI com typecheck, testes e build.
- `vercel.json`, `railway.json`, `robots.txt`, `manifest`, `icon` e `sitemap`.
- Documentação de arquitetura, banco, API, fluxos, wireframes, roadmap, growth, SaaS, segurança, deploy, testes, monetização, escala e decisões.
- Oito testes do engine passando; typecheck e build de API/web validados.

---

## 4. Fora do escopo do MVP

Tudo abaixo é **roadmap**, não funcionalidade atual.

| Área | O que não existe | Impacto |
| --- | --- | --- |
| **Billing** | Checkout, assinatura, webhook, recibo, trial real. | Não há receita; planos são estáticos. |
| **Cobrança** | Stripe/Mercado Pago, Pix, boleto, nota fiscal. | Bloqueia lançamento comercial. |
| **Integrações** | Google/Microsoft Calendar, Gmail/Outlook. | Dados são digitados manualmente. |
| **Open Finance** | Conexão bancária, importação, conciliação. | Finanças são manuais. |
| **E-mail** | Transacional, magic link, revisão semanal. | Sem canal de retenção. |
| **Mobile** | App nativo ou PWA refinado. | Experiência mobile é web. |
| **Uploads** | Documentos, extratos, imagens. | Sem ingestão de arquivos. |
| **Embeddings** | Pipeline real de vetorização e busca semântica. | `Embedding` está pronto, mas vazio. |
| **RBAC** | Convites, papéis aplicados, admin console. | Modelo existe; API não expõe. |
| **RLS** | Row Level Security no PostgreSQL. | Isolamento é app-enforced. |
| **Multi-workspace UI** | Troca de workspace no menu. | Endpoint existe; UI não. |
| **Exportação/exclusão** | Self-service completo e job de expurgo. | Direito LGPD precisa de operação manual. |
| **Observabilidade** | Sentry/OpenTelemetry/PostHog instrumentados. | Variáveis previstas, código não. |
| **IA avançada** | Memória longa, embeddings, avaliação contínua. | Agentes são determinísticos + enrichment. |
| **B2B** | SSO, SCIM, relatórios agregados, DPA. | Fase 7 do roadmap. |
| **Internacionalização** | Inglês e outros idiomas. | Produto em pt-BR. |
| **Acessibilidade formal** | Auditoria WCAG completa. | Checklist manual, sem certificação. |

### Por que essas exclusões são conscientes

O MVP precisa provar uma coisa: **o briefing diário muda a decisão do usuário**. Billing, integrações e mobile são multiplicadores, não a tese. Construir tudo antes de validar retenção seria a forma mais cara de errar.

---

## 5. Dívida técnica conhecida

| Item | Severidade | Descrição | Próximo passo |
| --- | --- | --- | --- |
| Sem testes de API | Alta | Jest configurado, nenhuma suíte escrita. | Testcontainers + testes de tenancy/plano. |
| Sem e2e real | Alta | Apenas scaffold. | Fluxo demo → onboarding → briefing → ação. |
| Sem billing | Alta | Planos estáticos. | Entitlements + Stripe/Mercado Pago. |
| Sem RLS | Alta | Isolamento depende de disciplina. | RLS + `SET LOCAL app.workspace_id`. |
| Sem RBAC aplicado | Média | Papéis modelados, não exigidos. | Guard de roles + convites. |
| Sem revogação de sessão | Média | JWT válido até expirar. | `sessionVersion` + logout global. |
| Sem refresh rotativo | Média | Sessão longa de 30 dias. | Refresh token + rotação. |
| Sem CSP | Média | Helmet com CSP desabilitada. | CSP com nonce no Next. |
| Sem exports/DSR | Média | LGPD manual. | Job de exportação e exclusão. |
| Sem observabilidade | Média | Só logs e health. | Sentry + OpenTelemetry + PostHog. |
| Cache sem invalidação fina | Baixa | TTL curto. | Invalidação por mutação. |
| Cron monolítico | Baixa | Lotes de 500. | Fila por timezone. |
| Sem i18n | Baixa | pt-BR fixo. | Estrutura de mensagens. |
| Migração não aplicada | Média | Validada estaticamente. | Rodar em Docker/CI com Postgres. |
| Seed não executado | Média | Idempotência não comprovada em runtime. | Rodar duas vezes e comparar. |

---

## 6. Limitações do ambiente de construção

O MVP foi construído em um ambiente com restrições objetivas:

- **Sem Docker:** Compose e Dockerfiles não foram executados.
- **Sem PostgreSQL/Redis locais:** migração, seed e dashboard não foram validados em runtime.
- **Sem git:** não houve commit, branch ou push.
- **Sem screenshots:** QA visual usou snapshots de acessibilidade/texto.
- **Sem deploy real:** Vercel/Railway não foram acionados.
- **Sem CI remoto:** o workflow não rodou no GitHub.

### O que foi validado

- Typecheck de shared, API e web.
- Build de API e web.
- Oito testes do engine.
- Renderização e conteúdo de landing, pricing e login via browser.
- Ausência de erros de console e overflow nas páginas testadas.
- Validação estática de migração, Compose e configurações de deploy.

### O que precisa ser validado no primeiro ambiente completo

1. `docker compose up --build`.
2. Migração em banco limpo.
3. Seed duas vezes (idempotência).
4. Login demo e dashboard com dados.
5. Onboarding completo.
6. Mutações e refresh.
7. OAuth com credenciais reais.
8. Health checks e restart.
9. Responsivo e acessibilidade no browser real.

---

## 7. Riscos

### Produto

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| Ser percebido como “mais um app” | Média | Alto | Briefing como núcleo; demo em 60 s; prova no D1. |
| Onboarding longo | Média | Alto | Testar versão de 3 etapas; salvar progresso. |
| Briefing genérico | Média | Alto | Heurísticas + entrevistas; evals de IA. |
| Churn após o primeiro mês | Alta | Alto | Revisão semanal, memória, metas vivas. |
| Dados insuficientes | Alta | Médio | Seed, sugestões, captura rápida. |
| Complexidade percebida | Média | Médio | Progressive disclosure; foco no Hoje. |

### Negócio

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| Conversão baixa | Média | Alto | Free útil; paywall contextual; trial. |
| CAC alto | Média | Alto | Conteúdo/SEO, indicação, parcerias. |
| Concorrência de big tech | Média | Médio | Life Graph e decisão, não features. |
| Custo de IA | Média | Médio | Determinístico, orçamento, cache. |
| Regulação de dados | Média | Alto | LGPD by design, DPA, auditoria. |

### Técnico

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| Vazamento entre tenants | Baixa/Média | Crítico | Testes, RLS, revisão. |
| Banco sem validação | Média | Alto | Docker + CI + restore. |
| Migração falhar | Média | Alto | Teste em banco limpo; backup. |
| OAuth quebrar | Média | Médio | `/auth/providers`, fallback demo. |
| IA indisponível | Alta | Baixo | Fallback determinístico. |
| Redis fora | Média | Baixo | Fallback em memória. |
| Dependência vulnerável | Média | Alto | Lockfile, audit, Dependabot. |

---

## 8. Critérios para “pronto para produção”

### P0 — bloqueantes

- [ ] Testes de tenancy e plano passando em CI com PostgreSQL real.
- [ ] E2E do fluxo demo → onboarding → briefing → ação.
- [ ] Migração e seed validados em banco limpo.
- [ ] RLS ou testes exaustivos de isolamento.
- [ ] Billing real com webhooks idempotentes e reconciliação.
- [ ] Entitlements centralizados e aplicados no backend.
- [ ] Exportação e exclusão de dados self-service.
- [ ] CSP, rate limit por workspace e revogação de sessão.
- [ ] Observabilidade mínima: erros, latência, funil e custo de IA.
- [ ] Backup e restore testados.
- [ ] Política de privacidade, termos e DPA.
- [ ] Runbook de incidentes e on-call.

### P1 — antes de escalar

- [ ] RBAC e convites.
- [ ] Multi-workspace UI.
- [ ] Integrações de calendário.
- [ ] Revisão semanal por e-mail.
- [ ] PWA/mobile refinado.
- [ ] Evals de IA contínuos.
- [ ] Testes de acessibilidade com auditoria externa.

### P2 — evolução

- [ ] Open Finance.
- [ ] Embeddings e busca semântica.
- [ ] SSO/SCIM.
- [ ] Data platform e relatórios anonimizados.
- [ ] Multi-região.

---

## 9. Próximos 30 / 60 / 90 dias

### 30 dias

1. Subir Docker Compose e validar migração, seed, login demo e dashboard.
2. Escrever testes P0 de tenancy e plano.
3. Adicionar e2e do fluxo demo.
4. Instrumentar Sentry e PostHog.
5. Corrigir qualquer divergência entre marketing e backend.

### 60 dias

1. Implementar `EntitlementsService`.
2. Integrar Stripe ou Mercado Pago com trial e webhooks.
3. Criar exportação e exclusão de dados.
4. Adicionar RBAC e convites.
5. Rodar auditoria de acessibilidade e performance.

### 90 dias

1. Lançar beta pago com 100 usuários.
2. Medir ativação, D2, D7 e conversão.
3. Revisar briefing com entrevistas.
4. Implementar revisão semanal por e-mail.
5. Preparar integração de calendário.

---

## 10. O que faria diferente com mais tempo

1. **Testes de API desde o primeiro serviço.** O engine está bem coberto; o isolamento entre tenants deveria estar também.
2. **Banco real no CI desde o início.** A migração é crítica e foi validada apenas estaticamente.
3. **Entitlements centralizados antes do marketing.** Evita prometer limites que o backend não aplica.
4. **Observabilidade no MVP.** Sem funil instrumentado, retenção é opinião.
5. **CSP e revogação de sessão.** Segurança de sessão é mais barata cedo.
6. **Um único caminho de onboarding.** Cinco etapas são boas, mas testaria três.

Nada disso invalida a entrega: são os próximos passos naturais de um MVP que já tem tese, produto, arquitetura e documentação.

---

## 11. Resumo

- O ResolVida tem uma tese clara: **três coisas certas por dia**.
- A arquitetura é simples, multi-tenant e preparada para escalar.
- O motor determinístico é o ativo; a IA é enriquecimento.
- O que falta é conhecido e está priorizado: testes de runtime, billing, RLS, observabilidade e DSR.
- O MVP é vendável como demonstração e base técnica; **não é** um SaaS pronto para cobrar sem os P0 acima.
- A maior vantagem não é a quantidade de features, e sim a clareza do que o produto se recusa a ser.
