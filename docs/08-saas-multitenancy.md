# 08 — SaaS e multi-tenancy

O ResolVida é um SaaS multi-tenant desde o primeiro commit. A unidade de isolamento é o **Workspace**; a unidade de cobrança também. Isso permite vender para uma pessoa, uma família ou um time sem reescrever o domínio.

---

## 1. Modelo de tenancy

```mermaid
flowchart TB
  U1[User A] --> M1[WorkspaceMember OWNER]
  U2[User B] --> M2[WorkspaceMember ADMIN]
  U1 --> M3[WorkspaceMember MEMBER]
  M1 --> W1[Workspace Pessoal]
  M2 --> W1
  M3 --> W2[Workspace Família]
  W1 --> D1[Dados: metas, tarefas, finanças...]
  W2 --> D2[Dados isolados]
```

### Regras

1. `User` é global e identificado por e-mail único.
2. `Workspace` é o tenant; tem `slug` único, `plan`, `ownerId`, moeda, timezone e locale.
3. `WorkspaceMember` liga usuário e workspace com um papel.
4. Toda tabela de domínio tem `workspaceId` e é filtrada por ele.
5. O JWT carrega `sub` (usuário), `wid` (workspace ativo), `plan` e `role`.
6. O `AuthGuard` revalida a membership no banco a cada request; o token sozinho não basta.
7. Serviços nunca aceitam `workspaceId` do cliente.
8. `ownerId` é o criador; `WorkspaceMember` com `OWNER` é a autoridade administrativa.

### Por que não “user-centric”?

- Um usuário pode ter vida pessoal, família e projeto.
- Cobrança e limites ficam claros por workspace.
- Times e empresas entram sem migração.
- Exportação e exclusão podem ser feitas por workspace.

---

## 2. Ciclo de vida do tenant

```mermaid
flowchart LR
  A[Login] --> B{Usuário existe?}
  B -->|não| C[Criar User + Workspace + Membership]
  B -->|sim| D{Onboarding completo?}
  D -->|não| E[/onboarding]
  D -->|sim| F[/hoje]
  C --> E
```

### Criação

- OAuth cria `User` + `Account` + `Workspace` + `WorkspaceMember(OWNER)`.
- O workspace nasce `FREE`, com timezone do usuário e moeda `BRL`.
- O onboarding cria `LifeProfile`, primeira meta e hábito de sono.
- O nome do workspace vira “Vida de {primeiro nome}”.

### Suspensão

- `Workspace.deletedAt` bloqueia acesso sem apagar dados.
- O guard rejeita sessão de workspace deletado.
- Um job de expurgo remove dados após a janela de retenção.

### Exclusão

- Usuário solicita exclusão → soft delete → 30 dias de recuperação → expurgo.
- Exportação completa antes do expurgo (JSON/CSV).
- `AuditEvent` registra a solicitação e a execução.

### Transferência

- `OWNER` pode transferir a propriedade para outro membro (roadmap).
- O antigo owner vira `ADMIN` ou `MEMBER`.
- A cobrança acompanha o workspace, não a pessoa.

---

## 3. Papéis e permissões

| Papel | Ler | Criar/editar | Convidar | Billing | Excluir workspace | Transferir owner |
| --- | --- | --- | --- | --- | --- | --- |
| `OWNER` | Sim | Sim | Sim | Sim | Sim | Sim |
| `ADMIN` | Sim | Sim | Sim | Não | Não | Não |
| `MEMBER` | Sim | Sim | Não | Não | Não | Não |
| `VIEWER` | Sim | Não | Não | Não | Não | Não |

### Estado atual do MVP

- O seed demo e o OAuth criam `OWNER`.
- `WorkspaceMember` já suporta `ADMIN`, `MEMBER`, `VIEWER`, mas a API ainda não expõe convites nem gestão de membros.
- O `role` é retornado em `/auth/me`, `/auth/session` e `/users/me`.
- Não há UI de membros; `/perfil` lista os membros existentes.

### Próximos passos de RBAC

1. Endpoint de convite (`POST /workspaces/:id/members`).
2. Convite por e-mail com token de uso único.
3. Middleware de autorização por papel (`@Roles('OWNER','ADMIN')`).
4. UI de membros e papéis.
5. Testes de autorização por papel e por tenant.

---

## 4. Planos e entitlements

| Recurso | Free | Pro | Elite |
| --- | --- | --- | --- |
| Preço mensal | R$ 0 | R$ 39 | R$ 99 |
| Preço anual (mês) | R$ 0 | R$ 31 | R$ 79 |
| Workspaces | 1 | 2 | Ilimitados |
| Metas ativas | 1 | 50 | 999 |
| Briefing | Essencial | Completo | Completo + IA |
| Agentes | 1 | 5 | 5 + memória longa |
| Simulações | 0 | 0 | 999 |
| Life Graph | Essencial | Completo | Completo |
| Suporte | Comunidade | E-mail | Prioritário |

### Onde os limites são aplicados

- `PLAN_LIMITS` em `packages/shared/src/constants.ts`.
- `GoalsService.create` conta metas `ACTIVE` e bloqueia acima do limite com 403 `PLAN_LIMIT`.
- `TasksService.create` conta tarefas não concluídas/arquivadas e aplica o limite do plano.
- `HabitsService.create` conta hábitos ativos e aplica o limite do plano.
- `GoalsService.simulate` exige `ELITE`.
- Briefing com IA: `BriefingsService.ensureForWorkspace` usa IA apenas para planos diferentes de `FREE`.
- Ainda são **roadmap**: quota de workspaces por plano e contagem mensal de simulações. O marketing não deve prometer bloqueio que o backend não aplica.

### Recomendação de implementação

Criar um `EntitlementsService` único:

```ts
type Entitlement =
  | 'goals.active'
  | 'simulations.monthly'
  | 'workspaces.max'
  | 'briefing.ai'
  | 'agents.all'
  | 'graph.full';

can(workspace, entitlement): boolean
assert(workspace, entitlement): void
```

Isso evita regras espalhadas e permite trial, add-ons e enterprise sem refatorar serviços.

---

## 5. Trial e cobrança

### Trial

- 14 dias de Pro, sem cartão.
- `Workspace.trialEndsAt` marca o fim.
- Ao expirar: downgrade suave para Free, dados preservados.
- Aviso em 3 dias e 1 dia antes do fim.
- Sem cobrança automática surpresa.

### Assinatura

```mermaid
stateDiagram-v2
  [*] --> FREE
  FREE --> TRIAL: iniciar trial
  TRIAL --> PRO: pagar
  TRIAL --> FREE: expirar
  PRO --> ELITE: upgrade
  ELITE --> PRO: downgrade
  PRO --> FREE: cancelar
  FREE --> PRO: assinar
```

### Eventos de billing

| Evento | Ação |
| --- | --- |
| `checkout.completed` | Ativar plano, gravar `BillingEvent`, atualizar `Workspace.plan`. |
| `invoice.paid` | Renovar período, registrar receita. |
| `invoice.payment_failed` | Marcar inadimplência, avisar, manter acesso por 7 dias. |
| `subscription.cancelled` | Downgrade no fim do período; não apagar dados. |
| `subscription.updated` | Upgrade/downgrade imediato com pro-rated. |

`BillingEvent` tem `@@unique([provider, externalId])` para idempotência. O webhook deve validar assinatura e responder 200 mesmo em erro de negócio, registrando o payload.

### Estado atual

- Não há integração de pagamento no MVP.
- `Workspace.plan` é definido pelo seed (`ELITE`) ou criação (`FREE`).
- Não há checkout, portal ou webhook.
- `BillingEvent` existe no schema, mas não é escrito.

Isso está declarado como fora do escopo em [14 — Decisões e limites](14-decisions-limits.md).

---

## 6. Quotas e abuso

| Área | Estratégia |
| --- | --- |
| API | Rate limit 120/min e 2.000/h por IP. |
| IA | Orçamento diário de tokens por workspace (`AI_DAILY_TOKEN_BUDGET`). |
| Briefing | 1 por workspace/dia materializado; refresh manual controlado. |
| Cron | Lotes de 500 workspaces por execução. |
| Uploads | Limite de tamanho e tipo (roadmap). |
| Exportação | Job assíncrono com limite de frequência (roadmap). |
| Contas demo | Podem ser reutilizadas; não entram em métricas de receita. |

Futuro: quotas por plano + filas prioritárias. Elite pode ter IA com prioridade e limites maiores.

---

## 7. Isolamento de dados

### App-enforced (atual)

- `workspaceId` em toda query.
- `ensure(workspaceId, id)` antes de mutações.
- JWT + membership revalidada.
- CORS restrito.
- Sem `workspaceId` no body.

### RLS (próximo passo)

Habilitar Row Level Security no PostgreSQL e definir o workspace por transação:

```sql
ALTER TABLE "Task" ENABLE ROW LEVEL SECURITY;
CREATE POLICY task_workspace ON "Task"
  USING ("workspaceId" = current_setting('app.workspace_id')::uuid);
```

A aplicação executa `SET LOCAL app.workspace_id = $1` no início de cada transação. Vantagem: uma query esquecida não vaza dados. Custo: complexidade de conexão e testes.

### Defesa em profundidade

1. Guard valida sessão e membership.
2. Serviço recebe `workspaceId` da sessão.
3. Query filtra por `workspaceId`.
4. RLS (roadmap) como última barreira.
5. Auditoria e alertas de acesso anômalo.

---

## 8. Multi-workspace

### UX

- O usuário troca de workspace no menu de conta (roadmap de UI; endpoint já existe).
- Cada workspace tem nome, plano, moeda e timezone próprios.
- O briefing e o Life Graph são sempre do workspace ativo.
- A troca reemite o cookie; o frontend recarrega os dados.

### API

```http
POST /v1/auth/workspace
{ "workspaceId": "uuid" }
```

Valida membership, assina novo JWT com `wid` e atualiza o cookie.

### Limites

- Free: 1 workspace.
- Pro: 2.
- Elite: ilimitados.
- O backend ainda não bloqueia criação acima do limite; a criação de workspace é feita no OAuth/onboarding.

---

## 9. Enterprise e B2B2C (fase 7)

| Recurso | Desenho |
| --- | --- |
| SSO | SAML/OIDC com Okta, Entra ID, Google Workspace. |
| SCIM | Provisionamento e desprovisionamento. |
| Admin console | Membros, papéis, uso, exportação. |
| Relatórios agregados | Sem PII; opt-in explícito. |
| DPA | Contrato de processamento de dados. |
| Residência de dados | Região Brasil/EUA. |
| SLA | 99,9% com crédito. |
| Auditoria | Logs exportáveis e retenção configurável. |

O modelo de `Workspace` + `WorkspaceMember` já suporta o domínio; falta a camada de administração e compliance.

---

## 10. Migração e evolução do modelo

| Mudança | Estratégia |
| --- | --- |
| Novo papel | Adicionar enum; default seguro; migração sem downtime. |
| Novo plano | Adicionar enum + entitlements; não quebrar queries. |
| Novo tenant | Workspace já é a fronteira; criar membership. |
| Mudança de owner | Transação com auditoria. |
| Exclusão de workspace | Soft delete → job de expurgo → backups expiram. |
| Sharding | `workspaceId` já é a chave natural; Citus ou roteamento por hash. |

---

## 11. Riscos

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Query sem `workspaceId` | Vazamento entre tenants. | Revisão, testes, RLS. |
| JWT antigo após troca de plano | Limite desatualizado. | Guard lê `plan` do banco a cada request. |
| Webhook duplicado | Cobrança dupla. | `BillingEvent` único + idempotência. |
| Downgrade apaga dados | Perda de confiança. | Nunca apagar; apenas restringir criação. |
| Convite para e-mail errado | Acesso indevido. | Token de uso único, expiração, confirmação. |
| Workspace órfão | Dados sem owner. | Transação de criação + job de integridade. |

---

## 12. Checklist para lançar cobrança

- [ ] Entitlements centralizados e testados.
- [ ] Checkout, portal e webhooks idempotentes.
- [ ] Trial com aviso e downgrade suave.
- [ ] Recibos e histórico de cobrança.
- [ ] Política de reembolso e falha de pagamento.
- [ ] Impostos e nota fiscal (Brasil).
- [ ] Termos de uso e política de privacidade revisados.
- [ ] Suporte para cobrança.
- [ ] Dashboard de MRR, churn e inadimplência.
- [ ] Runbook de incidente de cobrança.
