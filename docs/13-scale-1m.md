# 13 — Escala para 1 milhão de usuários

O ResolVida foi desenhado para escalar sem reescrever o domínio: a unidade de isolamento é o **workspace**, a API é **stateless**, o motor é **determinístico** e a IA é **opcional**. Este documento mostra como a arquitetura evolui de 1.000 para 1.000.000 de usuários, com números, gargalos e decisões.

> **Realismo:** 1 milhão de usuários cadastrados não é 1 milhão de usuários ativos. O plano abaixo separa cadastros, MAU e DAU. A maior parte do custo e da complexidade vem de **DAU, hábitos diários e IA**, não do cadastro.

---

## 1. Premissas de capacidade

### Modelo base

| Métrica | 100k cadastros | 1M cadastros |
| --- | ---: | ---: |
| MAU (30%) | 30.000 | 300.000 |
| DAU (12% dos cadastros / 40% do MAU) | 12.000 | 120.000 |
| Requisições por DAU/dia | 12 | 12 |
| Requisições/dia | 144.000 | 1.440.000 |
| Média (req/s) | ~1,7 | ~17 |
| Pico 5× (req/s) | ~8 | ~85 |
| Briefings/dia | 12.000 | 120.000 |
| Chamadas de IA/dia (com Pro/Elite) | ~2.400 | ~24.000 |
| Tokens de IA/dia (briefing + agentes) | ~6M | ~60M |

### Cenário agressivo

Se 1M forem DAU (produto viral e diário):

- ~12M requisições/dia.
- ~140 req/s de média e ~700 req/s de pico.
- ~1M briefings/dia.
- ~200k chamadas de IA/dia.

Esse cenário exige sharding, filas e orçamento de IA agressivo. O desenho abaixo cobre ambos, com marcos claros.

### Crescimento de dados (por usuário ativo/mês)

| Entidade | Volume estimado | 300k MAU | 1M MAU |
| --- | ---: | ---: | ---: |
| Tarefas | 20/mês | 6M | 20M |
| Eventos | 20/mês | 6M | 20M |
| Despesas/receitas | 40/mês | 12M | 40M |
| Logs de hábito | 30/mês | 9M | 30M |
| Insights | 20/mês | 6M | 20M |
| Briefings | 30/mês | 9M | 30M |
| Scores | 30/mês | 9M | 30M |
| Nós/arestas de grafo | 50/mês | 15M | 50M |
| AIAnalysis | 5/mês | 1,5M | 5M |

Sem particionamento e retenção, o banco cresce centenas de milhões de linhas em poucos meses. Isso é gerenciável com PostgreSQL bem indexado, mas exige disciplina.

---

## 2. Estágios de escala

| Estágio | Usuários | Arquitetura | Foco |
| --- | ---: | --- | --- |
| **S0 — MVP** | 0–1k | 1 API, 1 Postgres, 1 Redis, Vercel. | Produto e retenção. |
| **S1 — Tração** | 1k–10k | 2–4 réplicas de API, PgBouncer, read replica, Redis gerenciado. | Ativação e confiabilidade. |
| **S2 — Crescimento** | 10k–100k | Workers separados, filas, cache de dashboard, particionamento inicial. | Custo e latência. |
| **S3 — Escala** | 100k–500k | Sharding lógico, réplicas de leitura, CDN, observabilidade completa. | Operação e SLOs. |
| **S4 — 1M** | 500k–1M+ | Sharding por workspace, multi-região opcional, data platform. | Eficiência e organização. |

A regra é **não antecipar complexidade**: cada estágio resolve o gargalo atual, não o hipotético. Mas algumas decisões do MVP (workspaceId, API stateless, engine no shared) existem justamente para permitir os estágios seguintes.

---

## 3. Evolução da arquitetura

### S0 — MVP (atual)

```mermaid
flowchart LR
  W[Next.js/Vercel] --> A[NestJS]
  A --> P[(PostgreSQL + pgvector)]
  A --> R[(Redis)]
  A --> O[OpenAI opcional]
```

- Um processo de API.
- Dashboard faz queries em paralelo.
- Briefing materializado no primeiro acesso do dia.
- Cron em lotes de 500 workspaces.
- Redis com fallback em memória.

**Limite prático:** ~1k–5k usuários ativos, dependendo do p95 aceitável.

### S1 — Tração (1k–10k)

- 2–4 réplicas da API atrás de load balancer.
- **PgBouncer** para multiplexar conexões.
- Read replica para dashboards e relatórios.
- Redis gerenciado com persistência.
- Health checks e restart automático.
- Sentry/OpenTelemetry.
- Backup com PITR testado.

**Gargalo:** conexões do Prisma e queries do dashboard. PgBouncer e índices resolvem a maior parte.

### S2 — Crescimento (10k–100k)

- **Workers** separados da API para briefings, embeddings e e-mails.
- **Fila** (BullMQ/Redis ou SQS) com retries e dead-letter.
- Cache de dashboard por workspace/dia.
- Particionamento de tabelas de alto volume.
- Rate limit por workspace, não só por IP.
- CDN para assets e landing.
- Feature flags e entitlements centralizados.

**Gargalo:** escrita de hábitos e leitura do dashboard em horários de pico (manhã e noite).

### S3 — Escala (100k–500k)

- Sharding lógico por `workspaceId` (hash) ou Citus.
- Réplicas de leitura por região.
- Separação de workloads: OLTP, analytics e IA.
- Cache em múltiplas camadas (CDN, Redis, memória).
- Observabilidade com SLOs e alertas por tenant.
- Data retention e arquivamento frio.

**Gargalo:** banco e custo de IA. Sharding e cache agressivo são obrigatórios.

### S4 — 1M+

- Multi-região (Brasil + EUA) com residência de dados.
- Data platform para analytics anonimizado.
- Autoscaling por fila e por latência.
- Sharding por workspace com roteamento no serviço.
- Time de plataforma dedicado.
- Auditoria e compliance contínuos.

---

## 4. Banco de dados

### 4.1 Índices essenciais

O schema já tem índices por `workspaceId` e campos de consulta. Em escala, confirmar:

| Tabela | Índices críticos |
| --- | --- |
| `Task` | `(workspaceId, status, dueAt)`, `(workspaceId, priority)` |
| `Goal` | `(workspaceId, status, targetDate)` |
| `Habit` | `(workspaceId, active)` |
| `HabitLog` | `(habitId, date)` único; `(workspaceId, date)` |
| `Event` | `(workspaceId, startsAt)`, `(workspaceId, endsAt)` |
| `Expense` | `(workspaceId, occurredAt)`, `(workspaceId, category)` |
| `Income` | `(workspaceId, receivedAt)` |
| `Subscription` | `(workspaceId, status, nextChargeAt)` |
| `DailyBriefing` | `(workspaceId, date)` único |
| `Insight` | `(workspaceId, createdAt)`, `(workspaceId, type)` |
| `LifeGraphSnapshot` | `(workspaceId, createdAt)` |
| `AIAnalysis` | `(workspaceId, createdAt)`, `(agent, createdAt)` |
| `Embedding` | HNSW em `embedding`; `(workspaceId, sourceType, sourceId)` |

### 4.2 Conexões

- Prisma + PgBouncer em modo transaction.
- Pool por réplica, com limite proporcional ao número de pods.
- Timeouts curtos para queries de dashboard.
- Monitorar conexões ativas, espera e saturação.

### 4.3 Particionamento

Começar pelas tabelas que crescem por tempo:

- `HabitLog` por mês (`date`).
- `Expense`/`Income` por mês (`occurredAt`/`receivedAt`).
- `DailyBriefing` por mês (`date`).
- `Insight` e `ScoreSnapshot` por mês (`createdAt`).
- `AIAnalysis` por mês (`createdAt`).
- `Embedding` por hash de workspace (ou Citus).

Partição por tempo facilita retenção e vacuum. Chave de partição deve alinhar com as queries mais comuns.

### 4.4 Sharding

`workspaceId` é a chave natural.

Opções:

| Estratégia | Prós | Contras |
| --- | --- | --- |
| **Citus** | Sharding transparente, SQL distribuído. | Operação mais complexa. |
| **Roteamento na aplicação** | Controle total, multi-região. | Mais código e migrações. |
| **Schema por tenant** | Isolamento forte. | Explosão de schemas e migrações. |
| **Banco por tenant** | Isolamento máximo. | Inviável para 1M de pequenos tenants. |

Recomendação: **Citus ou roteamento por hash de workspace** a partir de S3. Antes disso, índices, PgBouncer e réplicas resolvem.

### 4.5 Retenção e arquivamento

- Manter dados quentes: 12–24 meses.
- Arquivar briefings, insights e logs antigos em storage frio.
- Exportação antes do arquivamento.
- Exclusão de conta com expurgo em 30 dias.
- Backups com retenção definida e restore testado trimestralmente.

---

## 5. Cache

### Camadas

| Camada | Uso | TTL |
| --- | --- | --- |
| CDN | Landing, pricing, assets, sitemap. | Longo, com invalidação por deploy. |
| Next | Páginas estáticas e ISR. | Conforme rota. |
| Redis | Dashboard, briefing do dia, perfil, scores. | 1–15 min. |
| Memória | Fallback quando Redis falha. | Curto. |
| Banco | Fonte da verdade. | — |

### Regras

1. Cache é **opcional**: a API funciona sem Redis.
2. Chave sempre inclui `workspaceId`.
3. Invalidação em mutação relevante (tarefa, meta, finanças, hábito).
4. Nunca cachear dados sensíveis em CDN.
5. Cache de dashboard é o maior ganho: mesma resposta para o mesmo workspace/dia.
6. Evitar cache stampede com lock ou jitter.

---

## 6. Filas e workers

### O que sai da API

| Job | Frequência | Fila |
| --- | --- | --- |
| Briefing diário em lote | Diária, madrugada por timezone. | `briefing` |
| Geração de embeddings | Após mutação ou em lote. | `embeddings` |
| Revisão semanal | Semanal, opt-in. | `email` |
| Exportação de dados | Sob demanda. | `export` |
| Expurgo de contas | Diária. | `maintenance` |
| Reconciliação de billing | Diária. | `billing` |
| Recalculo de scores históricos | Sob demanda. | `analytics` |

### Desenho

```mermaid
flowchart LR
  A[API] --> Q[(Fila)]
  Q --> W1[Worker de briefing]
  Q --> W2[Worker de embeddings]
  Q --> W3[Worker de e-mail]
  W1 --> P[(PostgreSQL)]
  W2 --> P
  W3 --> E[Provedor de e-mail]
```

### Regras

- Jobs idempotentes (chave por workspace/dia/tipo).
- Retries com backoff exponencial.
- Dead-letter queue e alerta.
- Concorrência limitada por tipo.
- Prioridade para Elite/Pro.
- Visibilidade e métricas por fila.

---

## 7. IA em escala

### O risco real

O custo de IA não escala com cadastros; escala com **briefings e agentes acionados**. O desenho atual já mitiga:

- Determinístico por padrão.
- IA apenas para planos pagos no briefing.
- Orçamento diário por workspace.
- Contexto compactado.
- Timeout e fallback.

### Estratégias para 1M

| Estratégia | Ganho |
| --- | --- |
| Cache de briefing enriquecido por dia | Evita regenerar o mesmo texto. |
| Model routing | Modelo menor para resumo; maior para Elite. |
| Batch de agentes | Uma chamada para múltiplos agentes quando possível. |
| Prompt versionado e compacto | Menos tokens por chamada. |
| Gating por plano | Free nunca chama IA. |
| Orçamento por workspace e global | Evita outliers. |
| Fallback determinístico | Nunca falha por custo. |
| Avaliação de qualidade | Evita pagar por texto genérico. |

### Ordem de grandeza

Para 120k DAU, com 20% pagos e briefing enriquecido:

- ~24k chamadas/dia.
- ~2k tokens por chamada.
- ~48M tokens/dia.
- Custo na casa de **US$ 15–60/dia** dependendo do modelo e do mix (verificar preços vigentes).
- Com cache e gating, o custo por usuário pago fica abaixo de R$ 1,50/mês.

O ponto de atenção é o **agente sob demanda**: se o produto virar chat, o custo explode. O ResolVida não é chat; agentes respondem perguntas estruturadas com contexto limitado.

---

## 8. API e web

### API

- Stateless: escala horizontal sem sticky session.
- Rate limit por IP e, em escala, por workspace/usuário.
- Timeouts e circuit breaker para OpenAI, Redis e banco.
- Paginação em listas.
- Compressão e ETag.
- Health check separado de readiness.
- Graceful shutdown.

### Web

- Landing e pricing estáticos/ISR na CDN.
- Páginas autenticadas `force-dynamic`.
- Server components buscam dados no servidor; browser não vê token.
- Imagens e fontes otimizadas.
- Code splitting por rota.
- Streaming quando o dashboard ficar mais pesado.

---

## 9. Observabilidade e SLOs

### SLOs sugeridos

| Sinal | SLO |
| --- | --- |
| Disponibilidade da API | 99,9% |
| p95 `GET /dashboard` | < 800 ms |
| p95 `POST /auth/demo` | < 1,0 s |
| p95 briefing diário | < 2,0 s |
| Taxa de erro 5xx | < 0,5% |
| Sucesso do cron de briefing | > 99% |
| Latência de fila | < 5 min no pico |

### Instrumentação

- OpenTelemetry (traces, métricas, logs).
- Sentry para erros.
- PostHog para produto.
- Dashboards por tenant e por rota.
- Alertas: 5xx, latência, saturação de banco, fila, custo de IA, falha de cron, erro OAuth.
- `requestId` correlacionando log e resposta.

### Custo de observabilidade

Amostrar traces em produção (10–20%) e manter logs estruturados com retenção de 30 dias.

---

## 10. Segurança e compliance em escala

| Área | Evolução |
| --- | --- |
| Isolamento | RLS no PostgreSQL + sharding por workspace. |
| Sessões | Refresh rotativo, revogação central, MFA, lista de dispositivos. |
| RBAC | Middleware de papéis, convites, auditoria. |
| Segredos | Secret manager, rotação automática. |
| Dados | Criptografia em repouso e em trânsito, campos sensíveis com envelope encryption. |
| LGPD | DSR automatizado, exportação, exclusão, registro de consentimento. |
| Auditoria | `AuditEvent` imutável, acesso sob demanda. |
| Pentest | Anual e antes de lançamento de billing. |
| Residência | Brasil e EUA, conforme contrato. |

Em 1M de usuários, um vazamento entre tenants é um evento existencial. RLS e testes de tenancy deixam de ser “boa prática” e viram pré-requisito.

---

## 11. Organização

| Estágio | Time | Estrutura |
| --- | ---: | --- |
| S0 | 4–5 | Founder/PM, full-stack, design, growth/ops. |
| S1 | 6–8 | + backend, + data, + customer success. |
| S2 | 9–12 | + infra, + mobile/PWA, + content. |
| S3 | 13–18 | + security, + integrações, + support leads. |
| S4 | 20–30 | Plataforma, dados, IA, compliance, parcerias. |

### Regras

- Dono claro para o briefing e para o Life Graph.
- Plataforma como time de produto interno, com SLOs.
- Segurança e privacidade com autoridade de veto.
- Growth não contrata antes de retenção estável.

---

## 12. Custos por estágio

Estimativas mensais, em USD, com margem de erro.

| Estágio | Infra | IA | Observabilidade | Total aprox. |
| --- | ---: | ---: | ---: | ---: |
| S0 (1k) | 70–220 | 0–100 | 0–50 | **US$ 70–370** |
| S1 (10k) | 400–1.200 | 100–600 | 100–300 | **US$ 600–2.100** |
| S2 (100k) | 2.000–6.000 | 600–3.000 | 500–1.500 | **US$ 3.100–10.500** |
| S3 (500k) | 8.000–25.000 | 3.000–12.000 | 2.000–5.000 | **US$ 13.000–42.000** |
| S4 (1M) | 20.000–60.000 | 6.000–25.000 | 4.000–10.000 | **US$ 30.000–95.000** |

Com receita de 5.000 assinantes a ARPU ~R$ 42,50 (MRR ~R$ 212k), a infra de S4 representa uma fração saudável da receita. O risco é crescer usuários Free sem receita correspondente.

---

## 13. Riscos

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Banco vira gargalo | Latência e indisponibilidade. | Índices, PgBouncer, réplicas, particionamento, sharding. |
| Custo de IA explode | Margem negativa. | Gating, cache, orçamento, modelo menor, determinístico. |
| Vazamento entre tenants | Evento existencial. | RLS, testes, auditoria, sharding. |
| Cron não escala | Briefing atrasado. | Filas por timezone, lotes, idempotência. |
| Pico matinal | Timeout no dashboard. | Cache antecipado, pré-geração, autoscaling. |
| Dívida de schema | Migrações dolorosas. | Migrações compatíveis, revisão, testes. |
| Complexidade prematura | Velocidade cai. | Evoluir por estágio, não por moda. |
| Dependência de provedor | Preço e disponibilidade. | Abstração, fallback, multi-provider. |

---

## 14. O que não muda

Independentemente da escala:

1. O workspace é a fronteira de dados.
2. O briefing continua sendo o núcleo.
3. O motor determinístico funciona sem IA.
4. O usuário decide; a IA recomenda.
5. Nenhum downgrade apaga dados.
6. Privacidade é produto, não custo.
7. Clareza vale mais que quantidade de features.

---

## 15. Plano de 12 meses para 1M

| Trimestre | Meta | Foco técnico |
| --- | --- | --- |
| Q1 | 10k usuários | Réplicas, PgBouncer, observabilidade. |
| Q2 | 50k | Workers, filas, cache de dashboard. |
| Q3 | 200k | Particionamento, read replicas, RLS. |
| Q4 | 500k–1M | Sharding, multi-região, data platform. |

A escala é consequência de retenção e receita, não de infraestrutura. Construir para 1M antes de ter 10k é a forma mais cara de não chegar a 1M.
