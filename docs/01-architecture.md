# 01 — Arquitetura

## 1. Visão geral

O ResolVida é um monorepo TypeScript com três pacotes e uma separação deliberada entre **interface**, **domínio** e **inteligência**.

```mermaid
flowchart TB
  U[Usuário] -->|HTTPS| W[Next.js 15 · apps/web]
  W -->|/v1 rewrite · cookie HttpOnly| A[NestJS 11 · apps/api]
  A --> P[(PostgreSQL 16 + pgvector)]
  A --> R[(Redis 7 · cache)]
  A --> O[OpenAI API · opcional]
  A --> S[packages/shared]
  W --> S
  S --> E[Life Intelligence Engine]
  E --> A
```

### Responsabilidades

| Camada | Responsabilidade | Não faz |
| --- | --- | --- |
| `apps/web` | Renderização, UX, formulários, sessão via cookie, proteção de rotas | Regra de negócio, cálculo de scores |
| `apps/api` | Auth, autorização, persistência, orquestração, agendamentos, IA | Renderização de UI |
| `packages/shared` | Tipos, schemas Zod, engine determinístico, contratos | Acesso a banco ou rede |
| PostgreSQL | Fonte da verdade transacional e vetorial | Lógica de apresentação |
| Redis | Cache, contadores, orçamento de IA | Fonte da verdade |
| OpenAI | Enriquecimento de linguagem e análise | Decisão final, cálculo de scores |

O pacote `shared` é consumido pela API e pelo web. Isso elimina divergência de contratos: um tipo de prioridade é o mesmo no engine, na resposta HTTP e na tela.

---

## 2. Fluxo de uma requisição autenticada

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant A as NestJS
  participant DB as PostgreSQL
  B->>N: GET /hoje (cookie)
  N->>N: middleware valida JWT
  N->>A: GET /v1/users/me (cookie repassado)
  A->>A: AuthGuard valida sessão
  A->>DB: usuário + workspace + profile
  DB-->>A: dados
  A-->>N: perfil normalizado
  N->>A: GET /v1/dashboard
  A->>DB: tasks, goals, habits, events, finanças, scores
  A->>A: engine determinístico
  A->>DB: persiste briefing, insights, recomendações
  A-->>N: DashboardData
  N-->>B: HTML + payload serializado
```

### Decisões importantes

1. **Next como BFF de leitura.** Páginas protegidas são server components; buscam dados direto da API com o cookie da sessão. O browser não vê tokens.
2. **Mutações via client.** Componentes interativos usam `/v1/*` com `credentials: include` e `router.refresh()` para reconciliar o server component.
3. **API stateless.** Sessão é um JWT assinado em cookie; escala horizontal sem sticky sessions.
4. **Engine no shared.** O mesmo motor pode rodar em jobs, testes, CLI ou edge sem depender do Nest.

---

## 3. Estrutura da API

```
apps/api/src/
├─ common/
│  ├─ cache/           Redis com fallback em memória
│  ├─ filters/         formato único de erro
│  ├─ middleware/      request-id
│  └─ prisma/          PrismaModule global
├─ config/             validação de env
├─ demo/               seed idempotente
├─ modules/
│  ├─ auth/            sessão, OAuth, guard, demo
│  ├─ users/           perfil, workspace, Life Profile
│  ├─ onboarding/      entrevista → Life Profile + meta inicial
│  ├─ dashboard/       agregação para a tela Seu Dia
│  ├─ briefings/       briefing diário, refresh, histórico
│  ├─ tasks/           CRUD + toggle
│  ├─ goals/           CRUD + aporte + simulação
│  ├─ habits/          CRUD + check diário
│  ├─ finance/         resumo, despesas, receitas, assinaturas
│  ├─ calendar/        eventos e próximos compromissos
│  ├─ insights/        sinais, recomendações, agentes, histórico
│  ├─ life-graph/      grafo, refresh, timeline
│  ├─ ai/              agentes, execução, orçamento
│  └─ health/          liveness/readiness
├─ app.module.ts
└─ main.ts
```

Cada módulo segue o padrão **controller → service → Prisma**. Controllers não contêm regra de negócio. Serviços recebem sempre `workspaceId` e `userId` da sessão, nunca do body.

---

## 4. Life Intelligence Engine

O engine é puro: recebe `EngineInput`, devolve `EngineResult`. Não acessa banco, rede ou relógio global além do instante recebido.

```mermaid
flowchart LR
  I[EngineInput] --> N[Normalização]
  N --> M[Métricas]
  M --> S[Scores]
  S --> P[Priorização]
  P --> B[Briefing]
  B --> G[Life Graph]
  G --> O[EngineResult]
```

### Entrada

- Perfil: renda, dívida, tolerância a risco, sono, jornada, objetivo, sonhos.
- Tarefas: status, prioridade, impacto, prazo.
- Metas: valor-alvo, valor atual, prazo, status.
- Eventos: início, fim, tipo, preparação necessária.
- Hábitos: frequência, checks recentes.
- Finanças: despesas, receitas, assinaturas, uso.
- Histórico: scores anteriores para delta.

### Saída

- `BriefingOutput`: saudação, headline, resumo, atenção, esperando, oportunidades, riscos, ação de maior ROI.
- `ScoreMap`: life, financial, productivity, focus, goalProgress, consistency.
- `LifeGraph`: nós, arestas e estatísticas.
- `metrics`: taxa de poupança, meses de reserva, tarefas atrasadas, horas de reunião, assinaturas sem uso, consistência de hábitos, gap de metas.

### Determinismo

Todos os cálculos usam funções puras, arredondamento explícito e ordenação estável. A IA só reescreve texto e impacto visual; nunca altera os IDs, a ordem das prioridades ou os scores. Se a chamada falhar, o resultado determinístico é retornado.

---

## 5. Camada de IA

- **Ativação:** `AI_PROVIDER=openai` + `OPENAI_API_KEY`.
- **Orçamento:** `AI_DAILY_TOKEN_BUDGET`, contabilizado via cache por workspace/dia.
- **Contexto:** compactado; apenas o necessário para o briefing.
- **Saída:** JSON validado, campos com limite de tamanho, IDs preservados.
- **Fallback:** qualquer erro, timeout ou orçamento esgotado → determinístico.
- **Privacidade:** dados de clientes não são usados para treinar modelos públicos.

A IA é um **editor**, não um oráculo. O produto funciona sem ela.

---

## 6. Cache e resiliência

| Recurso | Estratégia |
| --- | --- |
| Briefing | Cache curto por workspace/dia; invalidação em mutações relevantes. |
| Insights | Cache por janela; refresh manual disponível. |
| Orçamento de IA | Contador diário por workspace. |
| Redis indisponível | Fallback automático para memória, com aviso único no log. |
| Banco indisponível | Health check retorna 503; API não finge sucesso. |
| IA indisponível | Engine determinístico assume. |

O sistema é **degradável por camada**: perder Redis não derruba a experiência; perder IA não derruba a clareza; perder banco derruba corretamente.

---

## 7. Multi-tenancy

- `Workspace` é a fronteira de isolamento.
- Toda entidade de domínio possui `workspaceId`.
- O `AuthGuard` resolve `userId` + `workspaceId` a partir do cookie.
- Serviços nunca aceitam `workspaceId` do cliente.
- Queries sempre incluem `where: { workspaceId }`.
- `WorkspaceMember` define papel (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`).
- A trilha `AuditEvent` registra ações sensíveis.

Detalhes em [08 — SaaS e multi-tenancy](08-saas-multitenancy.md).

---

## 8. Estratégia de escala

### Fase 1 — 0 a 50 mil usuários

- Um PostgreSQL gerenciado com read replica.
- API horizontal atrás de load balancer.
- Redis gerenciado para cache e contadores.
- Briefings em cron com fila leve; refresh sob demanda.
- Next na Vercel.

### Fase 2 — 50 mil a 300 mil

- Separar workers de inteligência da API de leitura.
- Fila (BullMQ/SQS) para geração de briefings e embeddings.
- Particionar tabelas de eventos e scores por mês.
- Cache de dashboard com invalidação por evento.
- Feature flags e entitlements no workspace.

### Fase 3 — 300 mil a 1 milhão

- Sharding lógico por `workspaceId` (Citus ou app-level).
- Réplicas de leitura para dashboards e histórico.
- Data warehouse para analytics agregado sem PII.
- Separação de planos de dados: transacional, analítico, vetorial.
- Orçamento de IA por plano e por workspace com filas prioritárias.

Detalhes em [13 — Escala para 1M](13-scale-1m.md).

---

## 9. Decisões arquiteturais (resumo)

| ADR | Decisão | Motivo |
| --- | --- | --- |
| ADR-001 | Monorepo npm workspaces | Contratos compartilhados e build único. |
| ADR-002 | Engine no `shared` | Testabilidade, reuso e independência da IA. |
| ADR-003 | Sessão em cookie HttpOnly | Segurança contra XSS; sem token no JS. |
| ADR-004 | Multi-tenant por `workspaceId` | Isolamento simples e evolutivo. |
| ADR-005 | IA opcional e determinística por padrão | Custo, resiliência e confiança. |
| ADR-006 | Next server components + client mutations | Performance de leitura e interatividade pontual. |
| ADR-007 | PostgreSQL + pgvector | Menos infraestrutura; busca semântica no mesmo banco. |
| ADR-008 | Redis com fallback em memória | Dev local sem dependência obrigatória. |

---

## 10. O que não é

- Não é um chatbot com tela de conversa.
- Não é um agregador de e-mails.
- Não é um app de finanças isolado.
- Não é um substituto de terapia, medicina ou consultoria financeira.
- Não é uma IA que decide pela pessoa.

O produto é um **sistema de orientação diária** com memória estruturada e ética explícita.
