# ResolVida

**O Sistema Operacional da Vida Pessoal.**

O ResolVida ajuda a registrar problemas da vida real, organizar próximos passos e acompanhar o que foi resolvido. Também conecta metas, dinheiro, tempo, hábitos e relações em um **Life Graph** para orientar o briefing diário.

---

## 1. O produto em uma tela

| Módulo | O que resolve |
| --- | --- |
| **Resolver** | Problemas privados, histórico, orientação por IA, planos e progresso integrado a Prioridades. |
| **Seu Dia** | Briefing diário com três prioridades, riscos, oportunidades e a ação de maior ROI. |
| **Prioridades** | Tarefas, eventos e decisões ordenados por impacto — não por urgência. |
| **Metas** | Objetivos vivos com progresso, aportes e simulação de cenários. |
| **Finanças** | Margem, assinaturas, dívidas e saúde financeira integradas à vida. |
| **Calendário** | Tempo como ativo escasso, com preparação antecipada. |
| **Rotina** | Hábitos mínimos, consistência real e streaks honestos. |
| **Insights** | Cinco agentes, sinais, recomendações e evolução dos scores. |
| **Life Graph** | Memória conectada que torna a inteligência mais precisa com o tempo. |
| **Perfil e plano** | Contexto editável, workspace, membros, plano e privacidade. |

**Life Intelligence Engine** — agentes internos com perspectivas distintas:

- **Life Coach** — direção e coerência de longo prazo.
- **Financial Advisor** — margem, patrimônio e liberdade.
- **Focus Manager** — atenção, tempo profundo e priorização.
- **Habit Mentor** — consistência e rotinas sustentáveis.
- **Opportunity Detector** — alavancagem e maior retorno por esforço.

O motor é **determinístico por padrão**. A IA enriquece linguagem e contexto quando configurada; se falhar ou estiver desligada, o produto continua funcionando. Clareza não depende de um provedor externo.

### Central Resolver

1. Abra **Resolver** no menu ou em **Seu Dia** e descreva o problema em texto livre.
2. Registre atualizações e adicione etapas. Com OpenAI configurada, **Pedir orientação à IA** analisa a descrição, parte do histórico e o progresso. A resposta pode fazer perguntas, atribuir uma categoria, propor etapas ou indicar ajuda profissional ou de emergência.
3. Conclua etapas no plano ou crie tarefas em **Prioridades**. O estado da tarefa vinculada determina o progresso da etapa.
4. Marque o problema como resolvido, reabra quando precisar ou exclua pelo próprio problema. O histórico entra na exportação da conta. Tarefas enviadas a Prioridades podem ser gerenciadas nesse módulo.

---

## 2. Stack

- **Web:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, lucide-react.
- **API:** NestJS 11, Prisma 6, PostgreSQL 16 + pgvector, Redis 7 (cache tolerante a falhas).
- **IA:** OpenAI API opcional, com fallback determinístico (`AI_PROVIDER=mock`).
- **Auth:** e-mail/senha (scrypt) + sessão JWT em cookie HttpOnly + OAuth server-side (Google, Apple, Microsoft) + demo.
- **Monorepo:** npm workspaces — `apps/web`, `apps/api`, `packages/shared`.
- **Infra:** Docker Compose, Vercel (web), Railway/AWS (API), GitHub Actions.

```
ResolVida/
├─ apps/
│  ├─ api/              NestJS, Prisma, seed demo, Dockerfile
│  └─ web/              Next.js, design system, Dockerfile
├─ packages/
│  └─ shared/           tipos, schemas Zod e Life Intelligence Engine
├─ docs/                documentação completa (14 documentos)
├─ docker-compose.yml
├─ railway.json
└─ .env.example
```

---

## 3. Começando

### Pré-requisitos

- **Node.js 22+** com npm.
- O caminho local inclui PGlite com pgvector e dispensa um serviço de banco à parte.
- Para usar a stack com PostgreSQL e Redis, instale Docker com o plugin Docker Compose.

### Caminho rápido local (sem Docker)

```bash
npm ci
npm run dev
```

O `npm run dev` sobe o banco local em `.data/pglite`, aplica as migrations, semeia a conta demo e inicia shared, API e web:

- Web: http://localhost:3000
- Cadastro: http://localhost:3000/cadastro
- API: http://localhost:4000/v1
- Swagger: http://localhost:4000/docs
- Health: http://localhost:4000/v1/health
- Demo: **demo@resolvida.app** / **resolvida-demo**

O usuário demo (`demo@resolvida.app`, workspace `demo-joao`, plano Elite) é semeado de forma idempotente com metas, finanças, agenda, hábitos, insights e histórico de scores.

> O banco local é persistente em `.data/pglite` (ignorado pelo Git). Para zerar, pare o `npm run dev` e apague essa pasta.
> Para apenas preparar o banco sem subir os serviços, use `npm run db:local`.

Sem chaves externas, o ambiente local já permite testar o fluxo comercial inteiro: upgrade Pro/Elite aplicado na hora (modo demonstração), teste de 14 dias, cancelamento, reativação, recuperação de senha com link na tela e exclusão de conta. Para cobrança real, configure `STRIPE_*`; para e-mail real, `RESEND_API_KEY` + `MAIL_FROM`.

Para habilitar o assistente, use `.env.example` como referência para criar seu `.env` local. Defina `AI_PROVIDER=openai` e preencha `OPENAI_API_KEY`. Reinicie o ambiente. A central permanece utilizável para registro e planejamento manual quando a IA estiver indisponível.

### Caminho com Docker (stack completa)

```bash
cp .env.example .env
# Troque JWT_SECRET por um segredo aleatório de pelo menos 32 caracteres.
docker compose up --build
```

A stack aplica migrações e sobe PostgreSQL com pgvector, Redis, API e web. Use o cadastro para criar uma conta. O Compose usa a API em modo produção e desabilita a demonstração.

Antes de publicar a stack, configure a URL HTTPS real em `APP_PUBLIC_URL` e use `COOKIE_SECURE=true`. Mantenha o `.env` fora do Git e forneça os segredos pelo ambiente de implantação.

### Banco externo (PostgreSQL + Redis)

```bash
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev:external
```

> É necessário ter PostgreSQL 16 com pgvector e Redis disponíveis nas URLs do `.env`.
> Se o Redis não estiver disponível, a API usa cache em memória automaticamente.

### Variáveis essenciais

| Variável | Função |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL com pgvector. |
| `REDIS_URL` | Cache e contadores. Fallback em memória. |
| `JWT_SECRET` | Segredo da sessão. **Obrigatório em produção.** |
| `APP_PUBLIC_URL` | URL pública do web (redirects OAuth). |
| `API_INTERNAL_URL` | URL interna da API usada pelo Next. |
| `AI_PROVIDER` | `mock` (determinístico) ou `openai`. |
| `OPENAI_API_KEY` | Obrigatória quando `AI_PROVIDER=openai`. |
| `AUTH_DEMO_ENABLED` | Habilita a demonstração fora de produção. |
| `STRIPE_SECRET_KEY` | Ativa o Stripe com webhook e preços configurados. A cobrança simulada funciona em desenvolvimento. |
| `STRIPE_WEBHOOK_SECRET` | Valida a assinatura HMAC do webhook de cobrança. |
| `STRIPE_PRICE_*` | Price IDs de Pro/Elite, mensal/anual. |
| `RESEND_API_KEY` + `MAIL_FROM` | Envio real de e-mail. Em produção, a recuperação depende do provedor configurado. |
| `AUTH_DEV_EXPOSE_RESET` | Em desenvolvimento, devolve o link de reset na API quando não há e-mail configurado. |

Veja `.env.example` para a lista completa e `docs/10-deploy.md` para produção.

---

## 4. Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Banco local PGlite + migrations + seed + shared/API/web. Sem Docker. |
| `npm run dev:external` | Shared em watch + API + web usando o banco/Redis do `.env`. |
| `npm run db:local` | Só prepara o banco local (migrations + seed). |
| `npm run build` | Build de shared, API e web. |
| `npm start` | Sobe API e web em modo produção. |
| `npm run typecheck` | Typecheck dos três pacotes, com geração dos tipos de rotas do Next.js. |
| `npm test` | Testes unitários de shared e API. |
| `npm run test:e2e` | Testes e2e da API (Jest + Supertest). |
| `npm run db:generate` | Gera o Prisma Client. |
| `npm run db:migrate` | Aplica migrações em desenvolvimento. |
| `npm run db:deploy` | Aplica migrações em produção. |
| `npm run db:seed` | Semeia a conta demo (idempotente). |
| `npm run setup` | Generate + migrate + seed. |
| `npm run docker:up` | Sobe a stack completa. |
| `npm run docker:down` | Derruba a stack. |

---

## 5. Autenticação

- **E-mail e senha:** `POST /v1/auth/register` cria usuário, workspace (plano Free) e perfil em uma transação; `POST /v1/auth/login` autentica. A senha é protegida com **scrypt** e nunca é retornada.
- **Cadastro no produto:** http://localhost:3000/cadastro (também acessível pelo link "Criar conta gratuita" no login).
- **Recuperação de senha:** `/recuperar-senha` solicita um link de uso único, válido por 60 minutos. O Resend envia o link quando configurado. Em desenvolvimento, `AUTH_DEV_EXPOSE_RESET` permite obter o link pela resposta da API para teste.
- **Troca de senha:** em `/perfil`, com confirmação da senha atual quando a conta já tem uma. Troca e redefinição encerram sessões anteriores e emitem um cookie novo para a operação concluída.
- Sessão em cookie **HttpOnly**, `SameSite=Lax`, expiração de 30 dias, JWT assinado.
- O frontend conversa com `/v1/*` via rewrite do Next; o cookie nunca é exposto ao JavaScript.
- O middleware valida o JWT e o layout autenticado conduz ao onboarding quando necessário.
- OAuth usa `state`, `nonce` e o identificador emitido pelo provedor. Contas existentes continuam usando o método de entrada associado.
- Login demo: `POST /v1/auth/demo` → cria/entra no workspace de demonstração (também por e-mail/senha com `resolvida-demo`).
- A demonstração pode ser aberta direto em `/login?demo=1`.

> Contas novas começam no plano Free e passam pelo onboarding. Contas OAuth podem definir senha no Perfil. A conta demo local já vem configurada.

Para habilitar Google, Apple ou Microsoft, configure as credenciais no `.env` e os redirect URIs descritos em `docs/10-deploy.md`.

---

## 6. Documentação

| Documento | Conteúdo |
| --- | --- |
| [01 — Arquitetura](docs/01-architecture.md) | Visão de sistema, camadas, engine, decisões e escalabilidade. |
| [02 — Banco de dados](docs/02-database.md) | Modelo, entidades, multi-tenancy, índices, pgvector. |
| [03 — API](docs/03-api.md) | Convenções, auth, endpoints e erros. |
| [04 — Fluxos de produto](docs/04-product-flows.md) | Onboarding, briefing, metas, finanças, insights, retenção. |
| [05 — Wireframes e design](docs/05-wireframes.md) | Telas, design system e comportamento responsivo. |
| [06 — Roadmap 24 meses](docs/06-roadmap.md) | Fases, entregas, KPIs e time. |
| [07 — Growth e GTM](docs/07-growth-gtm.md) | Posicionamento, canais, funil e lançamento. |
| [08 — SaaS e multi-tenancy](docs/08-saas-multitenancy.md) | Tenants, RBAC, planos, billing, quotas. |
| [09 — Segurança e LGPD](docs/09-security-lgpd.md) | Modelo de ameaças, dados, direitos e resposta a incidentes. |
| [10 — Deploy](docs/10-deploy.md) | Docker, Vercel, Railway, OAuth, observabilidade, runbook. |
| [11 — Testes](docs/11-testing.md) | Pirâmide, fixtures, critérios de qualidade. |
| [12 — Monetização](docs/12-monetization.md) | Planos, paywalls, unit economics, retenção ética. |
| [13 — Escala para 1M](docs/13-scale-1m.md) | Capacidade, sharding, filas, custos e organização. |
| [14 — Decisões e limites](docs/14-decisions-limits.md) | ADRs, o que é MVP, o que não é, riscos. |

---

## 7. Estado do MVP

**Implementado**

- Landing e pricing com posicionamento, comparativo e FAQ.
- Cadastro e login com e-mail/senha, OAuth Google/Apple/Microsoft, demo e tratamento de erros.
- Onboarding conversacional em cinco etapas + tela de conclusão.
- Shell autenticado, navegação, command menu, tema claro/escuro.
- Dashboard, prioridades, metas, finanças, calendário, rotina, insights, Life Graph e perfil.
- API multi-tenant com todos os módulos, validação, rate limit e Swagger.
- Life Intelligence Engine determinístico + enriquecimento opcional por IA.
- Assinaturas Pro/Elite com teste de 14 dias, upgrade/downgrade, cancelamento e reativação. Stripe ativado por ambiente; sem chaves, modo demonstração local sem cobrança.
- Recuperação e troca de senha, incluindo envio por Resend ou link de teste no ambiente local.
- Direitos LGPD em um clique: exportação completa em JSON e exclusão definitiva da conta.
- Termos de uso, Política de Privacidade, 404, error boundary e estados de carregamento.
- Seed demo rico e idempotente.
- Migração inicial com pgvector, HNSW e índices de domínio.
- Testes determinísticos do Life Intelligence Engine (8 cenários), senha, catálogo de preços e assinatura HMAC do webhook (34 testes), com CI de typecheck, testes e build.
- Dockerfiles, Compose, CI e configuração Vercel/Railway.

**Fora do escopo deste MVP (roadmap)**

- Cobrança real em produção exige configurar Stripe, preços e webhook (o código já está pronto).
- Integrações de e-mail/calendário em tempo real (hoje os dados são próprios).
- Open Finance, importação de extratos e conciliação bancária.
- Aplicativos móveis nativos.
- Templates de e-mail além da recuperação de senha e magic link.
- Observabilidade gerenciada (Sentry/PostHog), embora as variáveis estejam previstas.

---

## 8. Princípios

1. **Direção antes de velocidade.** O produto ajuda a escolher o que merece ser feito.
2. **Você decide.** A IA recomenda; nunca substitui agência humana.
3. **Privacidade por padrão.** Dados isolados por workspace, exportáveis e apagáveis.
4. **Ética antes de retenção.** Sem medo fabricado, culpa ou notificações ansiosas.
5. **Clareza resiliente.** O motor determinístico funciona sem IA.

---

ResolVida © 2026. Feito para vidas com direção.
