# 02 — Banco de dados

PostgreSQL 16 + `pgvector` é a fonte da verdade do ResolVida. O modelo foi desenhado para três coisas ao mesmo tempo: **isolamento multi-tenant**, **consultas rápidas para o briefing diário** e **memória estruturada de longo prazo** (o Life Graph).

O schema canônico está em [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma). A migração inicial está em [`apps/api/prisma/migrations/20261109000000_init/migration.sql`](../apps/api/prisma/migrations/20261109000000_init/migration.sql).

A migração [`20261208000000_problem_resolution`](../apps/api/prisma/migrations/20261208000000_problem_resolution/migration.sql) cria `Problem`, `ProblemTurn` e `ProblemStep` e adiciona `User.sessionVersion` com padrão zero. A central usa o par usuário/workspace em todas as leituras e mutações. A etapa vinculada consulta o estado da própria tarefa. Problemas, etapas e histórico acompanham a exclusão da conta. O índice HNSW de `Embedding` continua gerenciado pelo SQL da migração original.

---

## 1. Princípios

| Princípio | Consequência prática |
| --- | --- |
| Workspace é a fronteira de tenancy | Toda entidade de domínio carrega `workspaceId`. |
| Identidade é global, dados são locais | `User` existe uma vez; o mesmo usuário pode ter vários workspaces. |
| Apagar é arquivar | Tarefas, metas e hábitos usam status (`ARCHIVED` / `active=false`), preservando histórico. |
| Histórico é imutável por dia | `LifeScore`, `DailyBriefing` e `LifeGraphSnapshot` têm chave única por `workspaceId + date`. |
| Fatos transacionais ficam em colunas | Valores, datas e status não são escondidos em JSON. |
| Saídas do motor ficam em JSON | Prioridades, sinais e recomendações evoluem sem migração a cada ajuste de prompt. |
| Vetores no mesmo banco | `Embedding` usa `vector(1536)` e índice HNSW, sem serviço vetorial separado no MVP. |

### Convenções

- IDs são `uuid` nativos (`@db.Uuid`), gerados pela aplicação/banco.
- Dinheiro é `Decimal(14,2)`; nunca `float`.
- Dias de calendário usam `@db.Date` (`HabitLog`, `LifeScore`, `DailyBriefing`, `Expense`, `Income`).
- Instantes usam `DateTime` (timestamp com timezone no PostgreSQL).
- Campos de apresentação em JSON têm contrato tipado no pacote `@resolvida/shared`.
- `createdAt` / `updatedAt` existem nas entidades mutáveis; entidades de evento são append-only.
- O timezone de exibição vem de `Workspace.timezone`; o motor recebe `now` explicitamente.

---

## 2. Mapa de entidades

```mermaid
erDiagram
  User ||--o{ Account : "login social"
  User ||--o{ WorkspaceMember : "participa"
  User ||--o{ Workspace : "possui"
  Workspace ||--o{ WorkspaceMember : "membros"
  Workspace ||--o| LifeProfile : "perfil de vida"
  Workspace ||--o{ Goal : "metas"
  Workspace ||--o{ Task : "tarefas"
  Workspace ||--o{ Event : "agenda"
  Workspace ||--o{ Habit : "hábitos"
  Habit ||--o{ HabitLog : "checks"
  Workspace ||--o{ Expense : "gastos"
  Workspace ||--o{ Income : "receitas"
  Workspace ||--o{ Subscription : "assinaturas"
  Workspace ||--o{ Insight : "sinais"
  Workspace ||--o{ Recommendation : "recomendações"
  Workspace ||--o{ AIAnalysis : "chamadas de IA"
  Workspace ||--o{ ActionPlan : "planos"
  Goal ||--o{ ActionPlan : "plano da meta"
  Workspace ||--o{ LifeScore : "scores diários"
  Workspace ||--o{ DailyBriefing : "briefing diário"
  Workspace ||--o{ LifeGraphSnapshot : "snapshots"
  Workspace ||--o{ Embedding : "memória vetorial"
  Workspace ||--o{ BillingEvent : "cobrança"
  Workspace ||--o{ AuditEvent : "auditoria"
```

---

## 3. Catálogo de tabelas

### 3.1 Identidade e tenancy

| Tabela | Papel | Campos-chave | Restrições |
| --- | --- | --- | --- |
| `User` | Pessoa física global. | `email` único, `name`, `timezone`, `locale`, `lastLoginAt`, `deletedAt`. | `email @unique`; soft delete por `deletedAt`. |
| `Account` | Vínculo OAuth. | `provider`, `providerAccountId`, tokens, `expiresAt`. | `@@unique([provider, providerAccountId])`; cascade no usuário. |
| `Workspace` | Tenant e unidade de cobrança. | `slug` único, `plan`, `ownerId`, `currency`, `timezone`, `trialEndsAt`. | `slug @unique`; índex por `plan`. |
| `WorkspaceMember` | Associação usuário ↔ workspace. | `role` (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`). | `@@unique([workspaceId, userId])`. |
| `LifeProfile` | Entrevista e contexto de vida. | Renda, dívida, reserva, sonhos, sono, jornada, `onboardingCompleted`, `rawAnswers`. | `workspaceId @unique` (1:1). |

**Por que `Workspace` e não `User` como tenant?** Porque uma pessoa pode separar vida pessoal, família e um projeto profissional sem misturar dados, e porque o modelo já nasce pronto para times e para o plano Elite multi-workspace.

### 3.2 Execução

| Tabela | Papel | Campos-chave | Restrições e índices |
| --- | --- | --- | --- |
| `Goal` | Objetivo com progresso. | `title`, `status`, `priority`, `targetAmount`, `currentAmount`, `targetDate`, `why`, `category`, `completedAt`. | `@@index([workspaceId, status])`, `@@index([workspaceId, targetDate])`. |
| `Task` | Unidade de ação. | `status`, `priority`, `impact` (1–5), `estimatedMinutes`, `dueAt`, `category`, `source`, `tags`. | `@@index([workspaceId, status, dueAt])`, `@@index([workspaceId, priority])`. |
| `Reminder` | Lembrete de tarefa. | `remindAt`, `channel`, `status`, `sentAt`. | `@@index([workspaceId, status, remindAt])`. |
| `Event` | Compromisso de calendário. | `startsAt`, `endsAt`, `kind`, `prepNeeded`, `externalId`. | `@@index([workspaceId, startsAt])`. |
| `Habit` | Rotina recorrente. | `frequency`, `targetPerWeek`, `color`, `icon`, `active`. | `@@index([workspaceId, active])`. |
| `HabitLog` | Check diário. | `date`, `completed`, `note`. | `@@unique([habitId, date])`, `@@index([workspaceId, date])`. |
| `ActionPlan` | Plano derivado de uma meta. | `status`, `steps` (JSON), `goalId`. | `@@index([workspaceId, status])`; `goalId` com `SetNull`. |

`HabitLog` usa `@@unique([habitId, date])` para tornar o check **idempotente**: marcar duas vezes não duplica histórico.

### 3.3 Dinheiro

| Tabela | Papel | Campos-chave | Observações |
| --- | --- | --- | --- |
| `Expense` | Gasto realizado. | `amount`, `category`, `essential`, `occurredAt`, `subscriptionId`. | Categorias vêm de `CATEGORY_LABELS` no shared. |
| `Income` | Receita recebida. | `amount`, `source`, `recurring`, `receivedAt`. | Usada para renda média e taxa de poupança. |
| `Subscription` | Assinatura recorrente. | `amount`, `billingCycle`, `nextChargeAt`, `essential`, `lastUsedAt`, `status`. | Normalizada para equivalente mensal no serviço. |
| `BillingEvent` | Evento do provedor de pagamento. | `provider`, `externalId`, `type`, `amount`, `payload`. | `@@unique([provider, externalId])` garante idempotência de webhooks. Ainda não é escrito no MVP. |

### 3.4 Inteligência

| Tabela | Papel | Campos-chave | Observações |
| --- | --- | --- | --- |
| `Insight` | Sinal interpretado (risco, oportunidade, padrão). | `type`, `severity`, `title`, `body`, `data`, `status`, `validUntil`. | `NEW`/`SEEN`/`ACTED`/`DISMISSED`. |
| `Recommendation` | Ação sugerida por um agente. | `agent`, `title`, `body`, `rationale`, `expectedImpact`, `effort`, `confidence`, `score`, `status`. | Ordenada por score; feedback do usuário é registrado no status. |
| `AIAnalysis` | Telemetria e auditoria de IA. | `agent`, `model`, `promptVersion`, `inputHash`, `output`, tokens, latência. | Base do orçamento diário de tokens. |
| `LifeScore` | Snapshot diário dos seis scores. | `life`, `financial`, `productivity`, `focus`, `goalProgress`, `consistency`. | Único por `workspaceId + date`; deltas calculados contra o dia anterior. |
| `DailyBriefing` | Briefing materializado. | `greeting`, `headline`, `summary`, `attention`, `waiting`, `opportunities`, `risks`, `highestRoiAction`, `priorities`, `scores`, `scoreDelta`, `source`. | Único por `workspaceId + date`; evita recomputar a cada request. |
| `LifeGraphSnapshot` | Grafo do dia. | `version`, `nodes`, `edges`, `stats`. | Único por `workspaceId + date + version`. |
| `Embedding` | Memória semântica. | `ownerType`, `ownerId`, `content`, `embedding vector(1536)`, `metadata`. | Índice HNSW; pipeline de escrita ainda não exposto no MVP. |

**JSON vs. tabela normalizada.** `attention`, `waiting`, `opportunities`, `risks` e `priorities` são saídas calculadas de um motor versionado. Guardá-las em JSON permite evoluir o formato sem migração destrutiva e preserva exatamente o que o usuário viu naquele dia. Fatos que precisam de consulta (valores, datas, status) continuam em colunas.

### 3.5 Conteúdo e governança

| Tabela | Papel | Observações |
| --- | --- | --- |
| `Note` | Nota livre com tags. | Base para captura rápida; UI ainda não expõe. |
| `Document` | Metadados de documento. | `url`, `mimeType`, `sizeBytes`, `extractedText`, `metadata`. Upload ainda não exposto. |
| `Reminder` | Notificação agendada. | Canais previstos: push, e-mail, WhatsApp, in-app. Só o modelo existe. |
| `AuditEvent` | Trilha de ações sensíveis. | `action`, `resource`, `resourceId`, `ip`, `userAgent`, `metadata`. Escrita ainda não instrumentada. |

---

## 4. Enums

| Enum | Valores | Usado em |
| --- | --- | --- |
| `Plan` | `FREE`, `PRO`, `ELITE` | `Workspace.plan` |
| `WorkspaceRole` | `OWNER`, `ADMIN`, `MEMBER`, `VIEWER` | `WorkspaceMember.role` |
| `AuthProvider` | `GOOGLE`, `APPLE`, `MICROSOFT`, `DEMO` | `Account.provider` |
| `GoalStatus` | `ACTIVE`, `ACHIEVED`, `PAUSED`, `ARCHIVED` | `Goal.status` |
| `TaskStatus` | `TODO`, `IN_PROGRESS`, `DONE`, `ARCHIVED` | `Task.status` |
| `Priority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | Metas e tarefas |
| `HabitFrequency` | `DAILY`, `WEEKLY`, `CUSTOM` | `Habit.frequency` |
| `BillingCycle` | `MONTHLY`, `YEARLY`, `WEEKLY` | `Subscription.billingCycle` |
| `SubscriptionStatus` | `ACTIVE`, `PAUSED`, `CANCELLED` | `Subscription.status` |
| `EventKind` | `MEETING`, `PERSONAL`, `FOCUS`, `TRAVEL`, `HEALTH`, `OTHER` | `Event.kind` |
| `InsightType` | `FINANCIAL`, `PRODUCTIVITY`, `HEALTH`, `RELATIONSHIP`, `OPPORTUNITY`, `RISK`, `GOAL`, `CONSISTENCY` | Insights e sinais |
| `InsightSeverity` | `INFO`, `ATTENTION`, `CRITICAL`, `POSITIVE` | `Insight.severity` |
| `InsightStatus` | `NEW`, `SEEN`, `ACTED`, `DISMISSED` | `Insight.status` |
| `RecommendationStatus` | `NEW`, `ACCEPTED`, `DISMISSED`, `DONE` | `Recommendation.status` |
| `BriefingSource` | `DETERMINISTIC`, `OPENAI`, `HYBRID` | `DailyBriefing.source` |
| `ActionPlanStatus` | `DRAFT`, `ACTIVE`, `DONE`, `ABANDONED` | `ActionPlan.status` |
| `ReminderChannel` | `PUSH`, `EMAIL`, `WHATSAPP`, `IN_APP` | `Reminder.channel` |
| `ReminderStatus` | `PENDING`, `SENT`, `CANCELLED` | `Reminder.status` |
| `DocumentKind` | `CONTRACT`, `RECEIPT`, `STATEMENT`, `IDENTITY`, `MEDICAL`, `OTHER` | `Document.kind` |
| `AIAgent` | `LIFE_COACH`, `FINANCIAL_ADVISOR`, `FOCUS_MANAGER`, `HABIT_MENTOR`, `OPPORTUNITY_DETECTOR` | Recomendações e análises |

---

## 5. Índices e performance

O caminho crítico é o dashboard do dia:

1. `Workspace` + `LifeProfile` por `id`.
2. `Task` por `workspaceId + status + dueAt` (até 60).
3. `Goal` por `workspaceId + status`, ordenado por `targetDate` (até 30).
4. `Habit` ativo + logs dos últimos 60 dias (até 20 hábitos).
5. `Event` na janela de −12h a +21 dias (até 40).
6. `Expense` dos últimos 30 dias (até 500).
7. `Subscription` ativos (até 50).
8. `DailyBriefing` único do dia.

Índices que sustentam isso:

- `Task(workspaceId, status, dueAt)` e `Task(workspaceId, priority)`.
- `Goal(workspaceId, status)` e `Goal(workspaceId, targetDate)`.
- `Event(workspaceId, startsAt)`.
- `Habit(workspaceId, active)` e `HabitLog(workspaceId, date)`.
- `Expense(workspaceId, occurredAt)` e `Expense(workspaceId, category)`.
- `Income(workspaceId, receivedAt)`.
- `Subscription(workspaceId, status)`.
- `Insight(workspaceId, status, createdAt)`.
- `Recommendation(workspaceId, status, score)`.
- `LifeScore(workspaceId, date)` (único).
- `DailyBriefing(workspaceId, generatedAt)`.
- `LifeGraphSnapshot(workspaceId, createdAt)`.
- `Embedding(workspaceId, ownerType, ownerId)`.
- `AuditEvent(workspaceId, createdAt)` e `AuditEvent(userId, createdAt)`.

O schema não usa paginação por cursor nas listas do MVP porque todos os `take` são limitados. Ao crescer, as rotas de lista devem migrar para cursor por `createdAt`/`id`, mantendo o mesmo contrato de resposta.

---

## 6. pgvector

A migração habilita a extensão e cria o índice:

```sql
CREATE EXTENSION IF NOT EXISTS "vector";

CREATE INDEX "Embedding_embedding_hnsw_idx"
  ON "Embedding"
  USING hnsw ("embedding" vector_cosine_ops);
```

- Dimensão: **1536** (compatível com `text-embedding-3-small`).
- Métrica: **cosseno**.
- Uso pretendido: recuperar contexto histórico relevante (metas, notas, decisões) para agentes e para o briefing.
- Estado atual: a tabela e o índice existem, mas o pipeline de geração/consulta de embeddings ainda não está ligado ao produto. O motor determinístico não depende disso.

Em produção, o índice HNSW deve ser criado depois da carga inicial ou com `maintenance_work_mem` adequado; o build é mais rápido e evita pressão em um banco já quente.

---

## 7. Migrações e seed

### Comandos

```bash
npm run db:generate   # prisma generate
npm run db:migrate    # prisma migrate dev (desenvolvimento)
npm run db:deploy     # prisma migrate deploy (produção)
npm run db:seed       # seed demo idempotente
npm run setup         # generate + migrate + seed
```

### Seed demo

`apps/api/prisma/seed.ts` chama `seedDemo` (`apps/api/src/demo/demo.seed.ts`). O seed é **idempotente** e cria/atualiza:

- Usuário `demo@resolvida.app`.
- Workspace `demo-joao` com plano `ELITE`.
- Life Profile completo e onboarding concluído.
- Metas, tarefas, eventos, hábitos e logs dos últimos dias.
- Despesas, receitas e assinaturas.
- Insights, recomendações, Life Scores e briefing do dia.

O mesmo seed é usado pelo login demo em runtime (`POST /v1/auth/demo`), o que garante que a demonstração nunca esteja vazia em um ambiente novo.

### Estratégia de migração

- `migrate deploy` apenas aplica migrações versionadas; nunca gera diff.
- Migrações destrutivas exigem janela e backup.
- Campos novos entram como nullable ou com default; backfill é feito em job separado.
- O nome da migração inicial (`20261109000000_init`) é fixo; novas migrações usam timestamp real.

---

## 8. Multi-tenancy no banco

O isolamento é **app-enforced**. Não há Row Level Security (RLS) no MVP.

Invariantes:

1. O `AuthGuard` resolve `workspaceId` do JWT e valida `WorkspaceMember`.
2. Nenhum controller aceita `workspaceId` no body.
3. Toda query de domínio inclui `where: { workspaceId }`.
4. `ensure()` dos serviços busca por `id + workspaceId` antes de mutar.
5. Relações usam `onDelete: Cascade` a partir do workspace, exceto referências opcionais que usam `SetNull`.

Riscos e mitigação:

| Risco | Mitigação atual | Próximo passo |
| --- | --- | --- |
| Query esquecer `workspaceId` | Revisão de código e padrão de serviço | Teste automatizado que inspeciona queries; RLS no PostgreSQL. |
| IDOR em `PATCH/DELETE` | `ensure(workspaceId, id)` antes da mutação | Testes e2e por tenant. |
| Vazamento em agregações | Serviços sempre recebem `workspaceId` da sessão | Lint customizado para `prisma.*.findMany` sem `workspaceId`. |
| Workspace deletado | `deletedAt` validado no guard | Job de expurgo e aviso prévio. |

---

## 9. Retenção e ciclo de vida

| Dado | Retenção padrão | Observação |
| --- | --- | --- |
| Conta e workspace | Enquanto ativos + 30 dias após exclusão | Soft delete primeiro; expurgo depois. |
| Tarefas/metas arquivadas | Indefinido no MVP | Exportáveis; elegíveis a expurgo configurável. |
| Briefings e scores | 24 meses no plano Free; 60 meses em Pro/Elite (roadmap) | Hoje sem expurgo automático. |
| `AIAnalysis` | 90 dias | Contém output e telemetria; não contém segredos. |
| `AuditEvent` | 12 meses | Requisito de segurança/LGPD. |
| `Embedding` | Enquanto o conteúdo de origem existir | Expurgar junto com o dono. |
| Backups | 7 dias (dev) / 30 dias (produção) | Criptografados pelo provedor. |

O expurgo automático ainda não está implementado; a política acima é o alvo contractual do produto.

---

## 10. Backup, restore e integridade

- **Backup:** snapshot diário gerenciado + WAL archiving no provedor (Railway/AWS RDS). Retenção mínima de 7 dias no MVP; 30 dias em produção comercial.
- **Restore:** ensaio trimestral em banco isolado; medir RPO/RTO.
- **Integridade:** `prisma migrate deploy` no deploy; health check faz `SELECT 1`; falha de migração bloqueia a subida da API.
- **Réplica de leitura:** recomendada a partir de 50 mil usuários para dashboards e histórico.
- **PITR:** obrigatório antes de lançar cobrança real.

---

## 11. Dimensionamento inicial

Para 10 mil workspaces ativos:

| Tabela | Linhas estimadas | Observação |
| --- | --- | --- |
| `Task` | 1–3 M | 100–300 por workspace. |
| `Goal` | 100–300 mil | 10–30 por workspace. |
| `HabitLog` | 10–20 M | 5 hábitos × 365 dias × 10 mil. |
| `Expense` | 3–6 M | 300–600 por workspace/ano. |
| `DailyBriefing` | 3,65 M | 1 por workspace/dia. |
| `LifeScore` | 3,65 M | 1 por workspace/dia. |
| `Insight` | 10–30 M | 3–8 por briefing. |
| `Recommendation` | 5–15 M | 2–5 por briefing. |

Um PostgreSQL com 4 vCPU / 16 GB / SSD atende com folga essa fase, desde que briefings sejam materializados e não recalculados a cada request. O gargalo real é o volume de `HabitLog` e `Insight`, que devem ser particionados por mês na fase de 100 mil+ workspaces.

---

## 12. Dívidas e lacunas conhecidas

| Lacuna | Impacto | Próximo passo |
| --- | --- | --- |
| RLS não habilitado | Isolamento depende de disciplina de código. | Habilitar RLS com `app.workspace_id` por transação. |
| `Embedding` sem pipeline | Memória semântica é apenas estrutural. | Job de embeddings + busca híbrida. |
| `AuditEvent` sem escrita | Trilha de auditoria incompleta. | Instrumentar auth, exports, deletes e billing. |
| `BillingEvent` sem webhook | Cobrança real não integrada. | Stripe/Mercado Pago + idempotência. |
| Limites de plano parciais | Metas, tarefas e hábitos são bloqueados; workspaces e simulações mensais ainda não. | Aplicar `EntitlementsService` e quota de workspaces. |
| Sem particionamento | Tabelas diárias crescem linearmente. | Particionar `HabitLog`, `Insight`, `DailyBriefing` por mês. |
| Sem expurgo automático | Dados além da política permanecem. | Job de retenção com dry-run e auditoria. |

Essas lacunas estão refletidas em [14 — Decisões e limites](14-decisions-limits.md).
