# 03 — API

A API do ResolVida é um serviço NestJS 11 stateless, com prefixo global **`/v1`** e documentação Swagger em **`/docs`**. Ela é a única camada que fala com o banco; o Next.js consome a API no servidor e o browser usa `/v1/*` via rewrite.

- Base local: `http://localhost:4000/v1`
- Swagger: `http://localhost:4000/docs`
- Health: `GET http://localhost:4000/v1/health`
- OpenAPI JSON: `http://localhost:4000/docs-json`

---

## 1. Convenções

| Item | Regra |
| --- | --- |
| Formato | JSON UTF-8. |
| Versionamento | Prefixo de URL (`/v1`). Mudanças breaking exigem `/v2`. |
| Autenticação | Cookie HttpOnly `resolvida_session` **ou** `Authorization: Bearer <jwt>`. |
| Tenancy | `workspaceId` vem da sessão; nunca do body, query ou path. |
| Validação | `class-validator` com `whitelist`, `forbidNonWhitelisted` e `transform`. Campos desconhecidos retornam 400. |
| Datas | ISO 8601 (`2026-11-09T14:00:00.000Z`). Datas de calendário usam `YYYY-MM-DD`. |
| Dinheiro | Número decimal em reais (ou moeda do workspace), sem formatação. |
| Listas | Limitadas no servidor (`take`). Não há paginação por cursor no MVP. |
| Erros | Formato único com `statusCode`, `message`, `error`, `requestId`, `path`, `timestamp`. |
| Request ID | `x-request-id` de entrada é preservado; caso ausente, um UUID é gerado e devolvido no header e no erro. |
| CORS | Origem de `APP_PUBLIC_URL` e, no desenvolvimento, `http://localhost:3000`, com credenciais. |
| Rate limit | 120 requisições/minuto e 2.000/hora por IP. |
| Segurança | Helmet, cookies `HttpOnly` + `SameSite=Lax`, validação de payload e queries sempre escopadas por workspace. |

### Autenticação

```http
POST /v1/auth/demo
Content-Type: application/json

{}
```

Resposta:

```json
{
  "ok": true,
  "user": {
    "userId": "…",
    "workspaceId": "…",
    "email": "demo@resolvida.app",
    "name": "João Ribeiro",
    "plan": "ELITE",
    "role": "OWNER"
  },
  "onboardingCompleted": true,
  "next": "/hoje"
}
```

O cookie é definido na resposta (`Set-Cookie: resolvida_session=…; HttpOnly; SameSite=Lax; Path=/`). O browser não lê o token.

Para clientes de API (testes, integrações internas), o guard também aceita `Authorization: Bearer <jwt>` assinado com o mesmo segredo.

### Formato de erro

```json
{
  "statusCode": 403,
  "message": "Seu plano FREE permite 1 meta ativa. Conclua uma meta ou evolua seu plano.",
  "error": "Forbidden",
  "code": "PLAN_LIMIT",
  "upgradeTo": "PRO",
  "requestId": "8f4c0f0e-…",
  "path": "/v1/goals",
  "timestamp": "2026-11-09T12:00:00.000Z"
}
```

Erros de validação retornam `message` como array de strings. Erros de plano incluem `code` e `upgradeTo` para a UI abrir o paywall correto.

### Códigos comuns

| Código | Quando |
| --- | --- |
| `200` | Leitura ou mutação concluída. |
| `201` | Criação (Nest padrão em `POST` sem `@HttpCode`). |
| `400` | Payload inválido, data inválida, referência inválida. |
| `401` | Sessão ausente, expirada ou inválida. |
| `403` | Sem acesso ao workspace, demo desabilitada ou limite de plano. |
| `404` | Recurso inexistente **no workspace da sessão**. |
| `409` | Unicidade violada (ex.: e-mail já cadastrado). |
| `429` | Rate limit excedido. |
| `503` | Banco indisponível no health check. |

---

## 2. Endpoints

### 2.1 Auth

| Método | Rota | Público | Descrição |
| --- | --- | --- | --- |
| `GET` | `/auth/providers` | Sim | Lista Google/Apple/Microsoft com `enabled`, login por senha e se o demo está ativo. |
| `POST` | `/auth/register` | Sim | Cria conta com e-mail/senha + workspace Free + perfil. Body: `{ "name", "email", "password", "workspaceName?" }`. |
| `POST` | `/auth/login` | Sim | Autentica com e-mail/senha. Body: `{ "email", "password" }`. |
| `POST` | `/auth/forgot-password` | Sim | Envia link de recuperação. Resposta sempre `{ ok: true }`; em desenvolvimento sem e-mail configurado inclui `devResetUrl`. |
| `POST` | `/auth/reset-password` | Sim | Redefine a senha com token de uso único e cria a sessão. Body: `{ "token", "password" }`. |
| `POST` | `/auth/change-password` | Não | Troca a senha da conta autenticada. Body: `{ "currentPassword?", "newPassword" }`. |
| `GET` | `/auth/oauth/:provider/start` | Sim | Inicia OAuth server-side; grava `state` e `nonce` em cookies de 10 min. |
| `GET` | `/auth/oauth/:provider/callback` | Sim | Callback OAuth; cria sessão e redireciona para `/hoje` ou `/onboarding`. |
| `POST` | `/auth/oauth/:provider/callback` | Sim | Callback POST (Apple usa `response_mode=form_post`). |
| `POST` | `/auth/demo` | Sim | Entra/cria a conta demo e define o cookie. |
| `GET` | `/auth/me` | Não | Usuário e workspaces da sessão. |
| `POST` | `/auth/workspace` | Não | Troca o workspace ativo; reemite o cookie. Body: `{ "workspaceId": "uuid" }`. |
| `POST` | `/auth/logout` | Não | Limpa o cookie. |
| `GET` | `/auth/session` | Não | Valida e devolve `{ userId, workspaceId, email, name, plan, role }`. |

Provedores suportados: `google`, `apple`, `microsoft`. Valores inválidos redirecionam para `/login?error=provider_unsupported`.

`/auth/register` e `/auth/login` retornam `{ ok, user, onboardingCompleted, next }` e definem o cookie de sessão. Senhas usam scrypt e nunca aparecem em respostas. A conta demo também aceita `demo@resolvida.app` / `resolvida-demo`.

### 2.2 Usuário, onboarding e perfil

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/users/me` | Perfil de vida, usuário, workspace, membros e último Life Score. Inclui `hasPassword`. |
| `PATCH` | `/users/me` | Atualiza nome, timezone, locale e campos do Life Profile. |
| `GET` | `/users/me/export` | Exportação LGPD completa em JSON, como download (`resolvida-dados.json`). |
| `POST` | `/users/me/delete` | Exclusão definitiva. Body: `{ "confirmation": "EXCLUIR", "password?" }`. Remove workspaces próprios em cascata e encerra a sessão. |
| `POST` | `/onboarding` | Conclui a entrevista, cria Life Profile, meta inicial, hábito de sono e primeiro briefing. |

Payload mínimo do onboarding:

```json
{
  "name": "João Ribeiro",
  "biggestConcern": "Sinto que trabalho muito e avanço pouco no que importa.",
  "primaryGoal": "Construir uma reserva de 6 meses e sair da dívida do cartão.",
  "monthlyIncome": 18500,
  "hasDebt": true,
  "debtAmount": 12400
}
```

Opcionais: `goalHorizon` (`6m`, `1y`, `3y`, `5y`, `10y`), `savingsGoal`, `dreams[]`, `sleepTarget`, `workStart`, `workEnd`, `riskTolerance` (`CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`), `currency` (`BRL`, `USD`, `EUR`). O timezone vem do workspace/usuário.

Resposta: `{ "profile": { … }, "next": "/hoje" }`.

### 2.3 Dashboard e briefing

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/dashboard` | Payload completo de `/hoje`: perfil, briefing, tarefas, metas, hábitos, eventos, finanças, insights e Life Graph. |
| `GET` | `/briefings/today` | Briefing materializado do dia; gera se não existir. |
| `POST` | `/briefings/refresh` | Recalcula engine + IA (se habilitada) e persiste. |
| `GET` | `/briefings/history?days=7` | Histórico de briefings e scores (1–30 dias). |

`GET /dashboard` é o endpoint mais pesado do produto. Ele agrega em paralelo e materializa o briefing/scores/snapshot na primeira leitura do dia. A resposta segue `DashboardData` de `@resolvida/shared`.

### 2.4 Tarefas

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/tasks?status=TODO` | Lista tarefas do workspace (máx. 250). Status inválido é ignorado e retorna não-arquivadas. |
| `POST` | `/tasks` | Cria tarefa, respeitando o limite de tarefas ativas do plano. |
| `PATCH` | `/tasks/:id` | Atualiza tarefa. |
| `POST` | `/tasks/:id/toggle` | Alterna `DONE` ↔ `TODO` e ajusta `completedAt`. |
| `DELETE` | `/tasks/:id` | Arquiva (`ARCHIVED`). |

Criação:

```json
{
  "title": "Fechar proposta da consultoria",
  "priority": "URGENT",
  "impact": 5,
  "estimatedMinutes": 45,
  "dueAt": "2026-11-09T18:00:00.000Z",
  "category": "WORK"
}
```

Limites de payload: título 180, descrição 2.000, impacto 1–5, duração 5–1.440 min.

Limite de tarefas ativas: `FREE = 10`, Pro/Elite praticamente ilimitados. Tarefas `DONE` e `ARCHIVED` não contam. Ao exceder, retorna 403 com `code=PLAN_LIMIT` e `upgradeTo`.

### 2.5 Metas

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/goals` | Metas não arquivadas com até dois planos de ação. |
| `POST` | `/goals` | Cria meta, respeitando o limite de metas ativas do plano. |
| `PATCH` | `/goals/:id` | Atualiza meta; `ACHIEVED` grava `completedAt`. |
| `POST` | `/goals/:id/contribute` | Body `{ "amount": 1500 }`; soma ao progresso e conclui se atingir o alvo. |
| `POST` | `/goals/:id/simulate` | **Elite.** Simula aporte mensal e taxa anual; retorna série, datas e meses economizados. |
| `DELETE` | `/goals/:id` | Arquiva. |

Limite de metas ativas: `FREE = 1`, `PRO = 50`, `ELITE = 999` (`PLAN_LIMITS` no shared). Ao exceder, retorna 403 com `code=PLAN_LIMIT`.

### 2.6 Finanças

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/finance/summary` | Resumo de 30 dias, categorias, assinaturas, próximas cobranças, score e recomendações. |
| `GET` | `/finance/expenses` | Últimos 200 gastos. |
| `POST` | `/finance/expenses` | Registra gasto. |
| `DELETE` | `/finance/expenses/:id` | Remove gasto. |
| `POST` | `/finance/incomes` | Registra receita. |
| `DELETE` | `/finance/incomes/:id` | Remove receita. |
| `POST` | `/finance/subscriptions` | Cria assinatura. |
| `PATCH` | `/finance/subscriptions/:id` | Atualiza assinatura. |
| `POST` | `/finance/subscriptions/:id/used` | Marca uso hoje (reduz desperdício detectado). |
| `DELETE` | `/finance/subscriptions/:id` | Cancela assinatura. |

Assinaturas anuais e semanais são normalizadas para equivalente mensal no resumo. Uma assinatura não essencial sem uso há mais de 45 dias é sinalizada como desperdício.

### 2.7 Calendário

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/calendar/events?from=…&to=…` | Eventos no intervalo (default: semana corrente). |
| `GET` | `/calendar/upcoming` | Próximos eventos. |
| `POST` | `/calendar/events` | Cria evento (`startsAt` e `endsAt` obrigatórios). |
| `PATCH` | `/calendar/events/:id` | Atualiza evento. |
| `DELETE` | `/calendar/events/:id` | Remove evento. |

Tipos: `MEETING`, `PERSONAL`, `FOCUS`, `TRAVEL`, `HEALTH`, `OTHER`.

### 2.8 Hábitos

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/habits` | Lista hábitos com streak, `checkedToday` e últimos 30 dias. |
| `POST` | `/habits` | Cria hábito, respeitando o limite de hábitos ativos do plano. |
| `PATCH` | `/habits/:id` | Atualiza hábito. |
| `POST` | `/habits/:id/check` | Check idempotente de hoje. |
| `DELETE` | `/habits/:id/check` | Remove o check de hoje. |
| `DELETE` | `/habits/:id` | Desativa (soft delete). |

O “hoje” é calculado no timezone do workspace, não no timezone do servidor.

Limite de hábitos ativos: `FREE = 5`, Pro/Elite praticamente ilimitados. Hábitos desativados não contam. Ao exceder, retorna 403 com `code=PLAN_LIMIT` e `upgradeTo`.

### 2.9 Insights e recomendações

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/insights` | Insights, recomendações e evolução dos scores. |
| `PATCH` | `/insights/:id` | Body `{ "status": "SEEN" }` (`NEW`, `SEEN`, `ACTED`, `DISMISSED`). |
| `PATCH` | `/insights/recommendations/:id` | Body `{ "status": "ACCEPTED" }` (`NEW`, `ACCEPTED`, `DISMISSED`, `DONE`). |

### 2.10 Life Graph

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/life-graph` | Nós, arestas, scores, métricas e top 5 prioridades. |
| `POST` | `/life-graph/refresh` | Recalcula e materializa snapshot do dia. |
| `GET` | `/life-graph/timeline` | Snapshots dos últimos 30 dias (até 60). |

### 2.11 Agentes

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/ai/agents` | Lista os cinco agentes com headline, resumo e confiança. |
| `GET` | `/ai/agents/:agent` | Leitura determinística de um agente. |
| `POST` | `/ai/agents/:agent/run` | Executa o agente com IA quando habilitada; fallback determinístico. |

Agentes: `life-coach`, `financial-advisor`, `focus-manager`, `habit-mentor`, `opportunity-detector` (a API normaliza para maiúsculas; o path é case-insensitive na prática via normalização).

### 2.12 Health

| Método | Rota | Público | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | Sim | Liveness/readiness. Executa `SELECT 1`; retorna 503 se o banco estiver indisponível. |

```json
{
  "status": "ok",
  "service": "resolvida-api",
  "version": "0.1.0",
  "database": "up",
  "timestamp": "2026-11-09T12:00:00.000Z",
  "uptime": 1234
}
```

### 2.13 Billing

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/billing` | Estado da assinatura, limites do plano, preços e últimos eventos do workspace. |
| `POST` | `/billing/checkout` | Cria checkout Stripe ou aplica upgrade local. Body: `{ "plan": "PRO" \| "ELITE", "cycle": "MONTHLY" \| "YEARLY" }`. |
| `POST` | `/billing/trial` | Inicia o teste Pro de 14 dias, uma vez por workspace, sem cartão. |
| `POST` | `/billing/cancel` | Agenda o cancelamento no fim do período (Stripe) ou faz downgrade imediato (trial/mock). |
| `POST` | `/billing/resume` | Reverte um cancelamento agendado. |
| `POST` | `/billing/portal` | Abre o portal de cobrança do Stripe; em modo mock retorna `/perfil`. |
| `POST` | `/billing/webhook` | Público. Valida HMAC `stripe-signature`, trata checkout, assinatura e invoice com idempotência por `event.id`. |

Apenas `OWNER` e `ADMIN` alteram o plano (`403 BILLING_FORBIDDEN`). O modo é decidido por ambiente:

- **Stripe:** `STRIPE_SECRET_KEY` + ao menos um `STRIPE_PRICE_*` configurado.
- **Mock local:** sem essas variáveis, o upgrade é aplicado na hora, sem cobrança, e o checkout redireciona para `/assinar/sucesso?mock=1&plan=…`.
- **Trial:** `provider = "trial"`, `planRenewsAt = trialEndsAt` e `trialUsedAt` impedem reutilização.

---

## 3. Fluxos de autenticação

### 3.1 Sessão por cookie

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant A as API
  B->>N: POST /v1/auth/demo (via rewrite)
  N->>A: POST /v1/auth/demo
  A->>A: seedDemo + JWT
  A-->>N: Set-Cookie HttpOnly
  N-->>B: Cookie no domínio do web
  B->>N: GET /hoje
  N->>A: GET /v1/users/me (cookie repassado)
```

O Next atua como proxy e repassa o cookie. O middleware valida a assinatura do JWT para proteger rotas; a API revalida a assinatura **e** a membership no banco.

### 3.2 OAuth

1. `GET /v1/auth/oauth/google/start` grava `resolvida_oauth_state_google` e `resolvida_oauth_nonce_google` (HttpOnly, 10 min).
2. Redireciona ao provedor com `state` e `nonce`.
3. Callback valida `state`, troca o código por tokens, busca o perfil, cria/atualiza `User` + `Account`, cria workspace se necessário.
4. Cria sessão e redireciona para `/hoje` (onboarding completo) ou `/onboarding`.

Apple envia o callback via `POST` com `response_mode=form_post`; o nome do usuário só vem no primeiro login e é lido de `user`.

### 3.3 Troca de workspace

`POST /v1/auth/workspace` valida a membership, reemite o JWT com o novo `wid` e atualiza o cookie. O frontend deve recarregar os dados após a troca.

---

## 4. Contratos e tipagem

Os contratos de resposta vivem em [`packages/shared/src/types.ts`](../packages/shared/src/types.ts):

- `DashboardData`
- `BriefingOutput`
- `EngineResult`
- `LifeGraph`
- `RecommendationItem`
- `AgentAnswer`
- `LifeProfileView`

O frontend importa esses tipos; não há duplicação manual de shapes. Zod é usado para schemas de entrada compartilhados no pacote (`packages/shared/src/schemas.ts`).

---

## 5. Limites, quotas e falhas

| Situação | Comportamento |
| --- | --- |
| Sem sessão | 401 + redirect para `/login` no server component. |
| Sessão expirada | 401; middleware limpa o cookie e redireciona com `session_expired`. |
| Workspace de outro usuário | 401/403; nunca 404 com dados. |
| Meta acima do plano | 403 `PLAN_LIMIT` + `upgradeTo`. |
| Tarefa/hábito acima do plano | 403 `PLAN_LIMIT` + `upgradeTo`. |
| Simulação fora do Elite | 403 `PLAN_LIMIT`. |
| IA desligada | `source=DETERMINISTIC`; produto completo. |
| IA falha/timeout | Fallback determinístico, log de warning, resposta 200. |
| Orçamento de IA esgotado | IA é ignorada até o próximo dia; determinístico assume. |
| Redis indisponível | Cache em memória; API continua. |
| Banco indisponível | Health 503; endpoints falham com 500 e request ID. |
| Cobrança sem Stripe configurado | Modo mock local; upgrade/cancelamento imediatos, sem cobrança. |
| Webhook com assinatura inválida ou expirada | 400; nenhum workspace é alterado. |
| Webhook repetido | 200 com `duplicate: true`; sem efeito colateral. |
| Reset de senha inválido/expirado | 400 `RESET_TOKEN_INVALID`; link novo precisa ser solicitado. |
| Rate limit | 429 (Throttler). |

---

## 6. Swagger e exploração

- UI: `/docs`
- JSON: `/docs-json`
- Autenticação: cookie `resolvida_session` ou Bearer.
- O Swagger é gerado a partir dos decorators dos controllers; os DTOs de entrada documentam os campos.

Para testar localmente:

```bash
curl -i -X POST http://localhost:4000/v1/auth/demo \
  -H "content-type: application/json" -d '{}'
# copie o Set-Cookie e use:
curl http://localhost:4000/v1/dashboard -H "Cookie: resolvida_session=…"
```

---

## 7. Central Resolver

As operações de problemas usam a conta e o workspace da sessão. Um membro do mesmo workspace recebe 404 ao consultar ou tentar alterar um problema de outra pessoa.

| Método e rota em `/v1` | Função |
| --- | --- |
| `GET /problems` | Lista os problemas do usuário no workspace atual. |
| `GET /problems/availability` | Informa se o provedor de IA está configurado. |
| `POST /problems` | Registra `title` e `description` em texto livre. |
| `GET /problems/:id` | Lê problema, histórico, etapas e status das tarefas vinculadas. |
| `PATCH /problems/:id` | Define `status` como `open` ou `resolved`. |
| `DELETE /problems/:id` | Exclui problema, atualizações e etapas. |
| `POST /problems/:id/notes` | Salva uma atualização com `message`. |
| `POST /problems/:id/advice` | Solicita orientação, categoria e etapas. Retorna 503 quando o provedor estiver desativado ou a geração falhar. |
| `POST /problems/:id/steps` | Adiciona uma etapa com `title`. |
| `PATCH /problems/:id/steps/:stepId` | Define `status` como `pending` ou `done` para uma etapa manual. |
| `DELETE /problems/:id/steps/:stepId` | Remove a etapa do plano. |
| `POST /problems/:id/steps/:stepId/task` | Cria ou retorna a tarefa vinculada em Prioridades, respeitando o limite do plano. |

Edições concorrentes podem retornar 409. A descrição e as atualizações permanecem no problema quando o usuário cria uma tarefa.

## 8. Integrações pendentes

- Upload de documentos e extração de texto.
- Envio de e-mail/WhatsApp/push além da recuperação de senha (Resend).
- Sincronização bidirecional com Google/Microsoft Calendar.
- Busca semântica via `Embedding`.
- Paginação por cursor.

Essas lacunas estão detalhadas em [14 — Decisões e limites](14-decisions-limits.md).
