# 11 — Testes e qualidade

O ResolVida precisa ser confiável em duas frentes ao mesmo tempo: **correção de domínio** (dinheiro, prazos, scores, isolamento entre workspaces) e **qualidade percebida** (o briefing precisa fazer sentido, não apenas renderizar). Este documento descreve a estratégia de testes, o que já existe no MVP e o que precisa ser construído antes de operar comercialmente em escala.

---

## 1. Princípios

1. **Testar decisões, não pixels.** O núcleo do produto é o Life Intelligence Engine. Ele deve ser o código mais testado do repositório.
2. **Determinismo é contrato.** A mesma entrada precisa produzir a mesma saída. Isso vale para scores, prioridades e briefing.
3. **Isolamento é requisito de segurança.** Todo teste de API deve assumir que um `workspaceId` errado é um incidente crítico.
4. **Fallback também é produto.** IA desligada, Redis fora e banco lento são cenários de teste, não exceções.
5. **Poucos testes, bons testes.** Um teste e2e que cobre onboarding → briefing → ação vale mais que cinquenta snapshots frágeis.
6. **Qualidade no CI.** Nenhum merge sem typecheck, testes e build verdes.

---

## 2. Pirâmide adotada

```mermaid
flowchart TB
  E2E[E2E · fluxos críticos · poucos]
  INT[Integração · API + banco real · médio]
  UNIT[Unitários · engine, schemas, serviços · muitos]
  UNIT --> INT --> E2E
```

| Camada | Foco | Ferramenta | Estado no MVP |
| --- | --- | --- | --- |
| Unitário | Engine, cobrança, senhas e contrato de saída da IA | Vitest / Jest | Cobertura de regras do domínio e regressões da API. |
| Integração | Serviços com Prisma e migrações reais | Jest + PGlite com pgvector | Banco temporário criado do zero na suíte. |
| E2E | Cadastro, onboarding, problemas, progresso, isolamento, senha e cobrança | Jest + Supertest | Exercita a aplicação Nest e os endpoints HTTP no CI. |
| Contrato | Tipos compartilhados entre web e API | TypeScript | Coberto pelo typecheck. |
| UI | Componentes e fluxos | Playwright (roadmap) | Não implementado. |
| Manual | Visual, responsivo, acessibilidade | Checklist | Executado parcialmente no MVP. |

---

## 3. O que já está implementado

### 3.1 Engine determinístico — 8 testes

`packages/shared/src/engine.test.ts` usa Vitest e cobre o comportamento central do motor:

| Teste | Garante |
| --- | --- |
| `produces bounded scores and a coherent life score` | Todos os scores ficam entre 0 e 100; o score de vida é coerente. |
| `prioritizes the urgent financial commitment first` | A tarefa financeira urgente vira prioridade e ação de maior ROI; atenção tem 3 itens. |
| `detects unused subscription and quantifies annual savings` | Assinatura ociosa é detectada e a economia anual é calculada (R$ 720). |
| `calculates monthly savings and emergency coverage` | Burn mensal, economia e meses de reserva batem com o fixture. |
| `flags overdue work and low reserve as risks` | Atraso e reserva insuficiente aparecem como riscos. |
| `builds a connected life graph from personal entities` | O grafo tem nós e arestas suficientes e o nó `self` correto. |
| `stays calm and useful when there is little data` | Sem dados, o produto não quebra e ainda sugere um bloco de foco. |
| `is deterministic for the same input` | Duas execuções iguais produzem os mesmos scores e prioridades. |

O fixture é intencionalmente realista: renda, dívida, despesas essenciais, assinatura ociosa, tarefa atrasada, meta com valor e hábitos com logs. Ele funciona como documentação viva das heurísticas.

### 3.2 Typecheck como teste de contrato

O monorepo compartilha tipos entre web, API e engine. `npm run typecheck` cobre:

- Schemas Zod e tipos exportados por `@resolvida/shared`.
- DTOs da API e respostas dos serviços.
- Consumo dos tipos pelo Next (server components e client components).
- Assinaturas de OAuth, Prisma e configuração de ambiente.

Isso não substitui testes de comportamento, mas impede a classe mais comum de regressão em monorepos TypeScript: contrato divergente entre pacotes.

### 3.3 Build de produção

`npm run build` compila shared (tsup), API (Nest) e web (Next). O build do Next é particularmente útil porque:

- Executa a análise de rotas e server components.
- Detecta imports de módulos de servidor em componentes client.
- Valida metadata, sitemap e manifest.

### 3.4 Suíte de integração

```bash
npm run build -w @resolvida/shared
npm run db:generate
npm test
npm run test:e2e
```

A suíte e2e usa PostgreSQL em WASM com pgvector e aplica os mesmos arquivos de migração usados na implantação. Ela cobre privacidade entre duas pessoas do mesmo workspace, persistência das etapas, criação repetida de tarefa, redefinição de senha e webhooks assinados de teste. Os testes de contrato do provedor de IA usam respostas controladas. As chamadas reais a serviços externos precisam de homologação com as respectivas credenciais.
- Revela problemas de serialização de props.

### 3.5 CI

`.github/workflows/ci.yml` roda em push/PR para `main`:

1. `npm ci`.
2. Build do shared.
3. `prisma generate`.
4. `npm run typecheck`.
5. `npm test`.
6. Build de API e web.

O pipeline usa `AI_PROVIDER=mock` e um `JWT_SECRET` de CI. Ele **não** sobe PostgreSQL nem Redis; por isso, testes que exigem banco ainda não rodam no CI.

### 3.5 Estado real dos testes de API

`apps/api` tem Jest configurado com `--passWithNoTests` e um scaffold de e2e em `apps/api/test/jest-e2e.json`, mas **não há suíte de API escrita**. Isso é uma lacuna consciente do MVP: a prioridade foi entregar o produto completo e o motor testado. Antes de produção, a suíte de API é obrigatória.

---

## 4. Como rodar

```bash
# todos os testes unitários (shared + API)
npm test

# apenas o engine
npm run test -w @resolvida/shared

# watch do engine
npm run test:watch -w @resolvida/shared

# e2e (quando existirem testes)
npm run test:e2e

# verificação de tipos dos três pacotes
npm run typecheck

# build completo
npm run build
```

### Pré-requisitos

- Node.js 22+.
- Shared construído antes do typecheck do web (`npm run build -w @resolvida/shared`).
- Para testes de integração futuros: PostgreSQL 16 com `vector` e Redis 7.

---

## 5. Próximos testes prioritários

A ordem abaixo reflete risco, não vaidade de cobertura.

### 5.1 Segurança e tenancy (P0)

| Teste | O que valida |
| --- | --- |
| `AuthGuard` rejeita token sem membership | Usuário não acessa workspace alheio. |
| `AuthGuard` rejeita workspace deletado | Soft delete bloqueia acesso. |
| `ensure(workspaceId, id)` em cada serviço | Nenhuma mutação cruza tenants. |
| JWT expirado/assinatura inválida | 401 consistente. |
| OAuth state/nonce inválido | Callback rejeitado. |
| Demo desabilitada | `AUTH_DEMO_ENABLED=false` retorna 403/404. |

### 5.2 Regras de plano (P0)

| Teste | O que valida |
| --- | --- |
| Free cria 1 meta ativa | Segunda meta retorna 403 `PLAN_LIMIT` com `upgradeTo`. |
| Free cria 10 tarefas ativas | Décima primeira retorna 403; concluir/arquivar libera slot. |
| Free cria 5 hábitos ativos | Sexto retorna 403; desativar libera slot. |
| Meta arquivada libera slot | Quota conta apenas `ACTIVE`. |
| Simulação exige Elite | Free/Pro recebem 403 com código correto. |
| Briefing Free não chama IA | `ensureForWorkspace` mantém determinístico. |
| Orçamento de IA esgotado | `AiService` retorna fallback em vez de erro. |

### 5.3 Domínio (P1)

| Teste | O que valida |
| --- | --- |
| Aporte em meta | `currentAmount` atualizado, histórico preservado. |
| Check de hábito idempotente | Dois cliques no mesmo dia não duplicam log. |
| Cálculo de finanças | Receitas, despesas e assinaturas batem com o resumo. |
| Calendário | Janela de eventos e timezone. |
| Persistência de briefing | Um briefing por workspace/dia; refresh controlado. |
| Life Graph | Snapshot e timeline consistentes. |

### 5.4 Integração e e2e (P1)

Fluxo mínimo de aceitação:

```mermaid
flowchart LR
  A[POST /auth/demo] --> B[GET /users/me]
  B --> C[POST /onboarding]
  C --> D[GET /dashboard]
  D --> E[POST /tasks]
  E --> F[PATCH /tasks/:id/toggle]
  F --> G[GET /insights]
```

Esse fluxo deve rodar contra um PostgreSQL real (Testcontainers ou serviço do CI) e validar:

- Cookie de sessão emitido e aceito.
- Onboarding cria perfil, meta e hábito.
- Dashboard retorna briefing com três prioridades.
- Mutação reflete no dashboard após refresh.
- Nenhum dado vaza entre dois workspaces criados no teste.

### 5.5 UI e acessibilidade (P2)

Com Playwright:

- Landing renderiza headline e CTA em desktop e mobile.
- Login demo leva a `/hoje`.
- Onboarding completa as cinco etapas e mostra conclusão.
- Teclado navega no command menu e nos formulários.
- Tema claro/escuro mantém contraste.
- Nenhum erro de console em rotas críticas.

---

## 6. Fixtures e dados de teste

### Regras

1. **Nada de dados reais.** Fixtures são sintéticos e versionados.
2. **Tempo controlado.** O engine recebe `now` explícito; testes não dependem do relógio da máquina.
3. **Valores legíveis.** Use números que permitam conferência mental (ex.: renda 12.000, aluguel 3.200).
4. **Um cenário por intenção.** Não misture “sem dados” com “dívida alta” no mesmo fixture.
5. **Seed demo é separado.** O seed é para demonstração, não para testes unitários.

### Cenários recomendados

| Cenário | Objetivo |
| --- | --- |
| `healthy` | Renda estável, reserva de 6 meses, metas no prazo. |
| `overloaded` | Muitas tarefas urgentes, pouco tempo, sono ruim. |
| `indebted` | Dívida alta, juros, fluxo apertado. |
| `starting` | Perfil recém-criado, sem histórico. |
| `inconsistent` | Metas paradas, hábitos abandonados, assinaturas ociosas. |
| `high-income-low-clarity` | Renda alta, sem direção; testa priorização não financeira. |

Cada cenário deve gerar um briefing qualitativamente diferente. Se dois cenários produzem o mesmo texto, a heurística está genérica.

---

## 7. Qualidade de IA

A IA é opcional, mas quando ligada precisa ser testável.

### Testes determinísticos

- **Mock de provider:** simular resposta OpenAI válida, inválida, timeout e erro 429.
- **Validação de saída:** JSON inválido, campos ausentes, texto acima do limite e IDs desconhecidos devem cair no determinístico.
- **Orçamento:** soma de tokens do dia bloqueia novas chamadas.
- **Prompt injection:** conteúdo do usuário com instruções maliciosas não altera o formato de saída.
- **Sem invenção:** o enriquecimento não pode introduzir números que não estejam no contexto (verificação por heurística e revisão humana).

### Testes de avaliação (evals)

Antes de aumentar o uso de IA:

1. Criar 30 briefings de referência com dados sintéticos.
2. Rodar o modelo em temperatura baixa.
3. Avaliar em escala 1–5: especificidade, clareza, ausência de hype, ausência de números inventados, utilidade da ação.
4. Bloquear promoção se a média cair abaixo de 4 ou se houver invenção de fatos.

Evals não são testes unitários; são controle de qualidade editorial.

---

## 8. Critérios de qualidade por release

| Gate | Critério |
| --- | --- |
| Typecheck | Zero erros nos três pacotes. |
| Unit tests | 100% verdes; engine sem regressão. |
| Build | API e web compilam em modo produção. |
| Migração | `prisma migrate deploy` aplica em banco limpo. |
| Seed | Idempotente: rodar duas vezes não duplica dados. |
| E2E crítico | Login demo → briefing → ação. |
| Console | Zero erros críticos nas rotas principais. |
| Responsivo | Sem overflow horizontal em 360, 768, 1024 e 1440 px. |
| Acessibilidade | Contraste, foco visível e navegação por teclado. |
| Performance | p95 do dashboard < 1,5 s em dados de demo. |

---

## 9. Matriz de QA manual

Executar antes de cada deploy relevante.

### Público

- [ ] `/` carrega headline, seções e CTA.
- [ ] `/planos` mostra Free, Pro e Elite com preços corretos.
- [ ] FAQ abre e fecha.
- [ ] `/login` mostra Google, Apple, Microsoft e demo.
- [ ] Provedor sem credencial aparece desabilitado com explicação.
- [ ] Tema claro/escuro funciona.

### Autenticação e onboarding

- [ ] Login demo entra e leva a `/hoje`.
- [ ] `/onboarding` completa cinco etapas.
- [ ] Validação impede avanço com campo obrigatório vazio.
- [ ] Conclusão mostra resumo e CTA para o dashboard.
- [ ] Logout limpa cookie e volta para `/login`.
- [ ] Rota protegida sem sessão redireciona para `/login`.

### App

- [ ] `/hoje` mostra briefing, três prioridades, scores e ação de maior ROI.
- [ ] Criar, concluir e arquivar tarefa.
- [ ] Criar meta; Free bloqueia segunda meta com mensagem clara.
- [ ] Registrar aporte em meta.
- [ ] Criar despesa, receita e assinatura.
- [ ] Criar evento e ver na agenda.
- [ ] Marcar hábito; streak atualiza.
- [ ] `/insights` mostra agentes e recomendações.
- [ ] `/life-graph` renderiza grafo e timeline.
- [ ] `/perfil` salva contexto e mostra plano/workspace.

### Resiliência

- [ ] Redis indisponível: API continua com cache em memória.
- [ ] `AI_PROVIDER=mock`: briefing e agentes funcionam.
- [ ] OpenAI indisponível: fallback sem erro visível.
- [ ] Banco indisponível: health retorna 503 e UI mostra estado de erro.
- [ ] Sessão expirada: redireciona sem loop.

---

## 10. Acessibilidade

Checklist mínimo (WCAG 2.1 AA como referência):

- Contraste de texto ≥ 4,5:1 no tema escuro e claro.
- Foco visível em links, botões, inputs e itens do menu.
- Navegação completa por teclado.
- Labels associados a inputs; erros anunciados.
- Não depender apenas de cor para status (usar texto/ícone).
- `prefers-reduced-motion` respeitado em animações.
- Estrutura semântica: headings hierárquicos, landmarks, listas.
- Gráficos com alternativa textual (scores e resumo).

O produto usa uma estética premium e escura; isso aumenta a exigência de contraste. Testar com ferramentas automatizadas e leitura manual.

---

## 11. Performance e orçamentos

| Métrica | Orçamento | Como medir |
| --- | --- | --- |
| LCP da landing | < 2,0 s | Lighthouse mobile. |
| LCP do dashboard | < 2,5 s | Lighthouse/APM. |
| p95 `GET /dashboard` | < 800 ms | Logs/APM. |
| p95 `POST /auth/demo` | < 1,0 s | Logs. |
| Payload do dashboard | < 300 KB | Network. |
| JS inicial da landing | < 180 KB gzip | Next build. |
| Consultas por dashboard | < 12 | Prisma logging. |

O dashboard faz várias consultas em paralelo (`Promise.all`). Se o número crescer, consolidar agregações ou cachear.

---

## 12. Segurança em testes

- Testar IDOR em todos os endpoints com ID.
- Testar mass assignment: `workspaceId`, `plan` e `role` no body devem ser ignorados/rejeitados.
- Testar rate limit (120/min, 2.000/h).
- Testar headers de segurança.
- Testar cookie: `HttpOnly`, `SameSite`, `Secure` em produção.
- Testar upload futuro com tipo/tamanho maliciosos.
- Rodar `npm audit` no CI (não bloqueante no MVP, bloqueante antes de produção).
- Fazer pentest externo antes de lançar cobrança.

---

## 13. Limitações do ambiente de construção

O MVP foi construído em um ambiente **sem Docker, sem PostgreSQL/Redis locais e sem git**. Consequências:

- A migração foi validada estaticamente, não aplicada em banco real.
- O seed idempotente não foi executado contra um banco.
- O dashboard autenticado não foi validado com dados persistidos.
- O CI não foi executado no GitHub.
- QA visual usou snapshots de acessibilidade/texto, não screenshots.

Essas limitações estão registradas em [14 — Decisões e limites](14-decisions-limits.md). O primeiro ambiente com Docker deve rodar a matriz da seção 9 antes de qualquer deploy público.

---

## 14. Definição de pronto (DoD)

Uma entrega só está pronta quando:

1. Typecheck e build passam.
2. Testes existentes passam.
3. Novos comportamentos têm teste ou justificativa explícita.
4. Migração aplica em banco limpo.
5. Seed continua idempotente.
6. UI foi verificada em mobile e desktop.
7. Erros têm mensagem útil e código estável.
8. Documentação afetada foi atualizada.
9. Nenhum segredo foi adicionado ao repositório.
10. Limitações conhecidas foram registradas.

---

## 15. Próximo passo recomendado

Ordem de implementação para sair do MVP para produção:

1. **Testcontainers + PostgreSQL** no CI.
2. **Testes de tenancy e plano** (P0).
3. **E2E do fluxo demo** com Supertest.
4. **Playwright** para onboarding e dashboard.
5. **Evals de IA** com conjunto fixo de briefings.
6. **`npm audit` bloqueante** e Dependabot.
7. **Lighthouse CI** com orçamentos.

Sem os itens 1–3, não há como afirmar que o isolamento entre workspaces e os limites de plano funcionam em runtime.
