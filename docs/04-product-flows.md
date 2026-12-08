# 04 — Fluxos de produto

O ResolVida não começa com uma tela vazia nem com um chat. Ele começa com uma **entrevista curta**, continua com um **briefing diário** e se prova na execução. Este documento descreve os fluxos reais implementados no MVP e os pontos de decisão de produto.

---

## 1. Fluxo de entrada

```mermaid
flowchart LR
  L[Landing] --> P[Pricing]
  L --> Login
  P --> Login
  Login -->|OAuth| O{Onboarding completo?}
  Login -->|Demo| D[Dashboard demo]
  O -->|não| W[Onboarding 5 etapas]
  O -->|sim| H[/hoje]
  W --> H
  D --> H
```

### 1.1 Landing

Objetivo: fazer o usuário reconhecer a dor em 10 segundos.

- Hero com a pergunta central: “Quais são as três coisas mais importantes da minha vida hoje?”
- Prévia visual do briefing (sem screenshot externo).
- Módulos, agentes, Life Graph, scores e manifesto.
- Prova de privacidade e ausência de “chat genérico”.
- CTA primário: começar grátis. CTA secundário: ver planos.

**Métrica:** visita → `/login` e visita → `/planos`.

### 1.2 Pricing

- Free, Pro e Elite com preço mensal e anual.
- Comparativo por grupo: inteligência, execução e confiança.
- FAQ sobre cancelamento, dados e IA.
- CTA leva ao login com intenção registrada (query `plan` pode ser usada no futuro).

### 1.3 Login

- Botões Google, Apple e Microsoft (desabilitados se não configurados).
- Login demo visível e direto.
- Erros mapeados: `provider_unsupported`, `provider_not_configured`, `access_denied`, `invalid_state`, `oauth_failed`, `session_expired`.
- Se já houver sessão válida, o middleware redireciona para `/hoje`.

### 1.4 Onboarding

Cinco etapas, uma decisão por tela. O objetivo é criar contexto suficiente para o primeiro briefing — não coletar tudo.

| Etapa | Pergunta | Campo | Por que importa |
| --- | --- | --- | --- |
| 1 | Como você se chama? | `name` | Personaliza o briefing e o workspace (“Vida de João”). |
| 2 | O que mais pesa hoje? | `biggestConcern` | Define o tom e a headline do Life Profile. |
| 3 | Qual é o seu objetivo principal? | `primaryGoal` + `goalHorizon` | Cria a primeira meta ativa e ancora os scores. |
| 4 | Como está sua vida financeira? | `monthlyIncome`, `hasDebt`, `debtAmount` | Permite calcular margem, risco e ação de maior ROI. |
| 5 | Como você quer viver? | `dreams`, `sleepTarget`, `workStart`, `workEnd`, `riskTolerance` | Ajusta rotina, foco e recomendações. |

Comportamento:

- Validação local antes de enviar; erros da API são exibidos sem perder o preenchimento.
- `POST /v1/onboarding` é transacional: usuário, workspace, Life Profile, meta inicial e hábito de sono.
- O briefing é gerado em seguida; falha de IA não bloqueia a conclusão.
- Tela de conclusão mostra o que foi criado e leva a `/hoje`.
- Se o onboarding já foi concluído, `/onboarding` redireciona para `/hoje`.

**Edge cases:**

| Caso | Comportamento |
| --- | --- |
| Usuário recarrega no meio | Estado local é perdido; etapa 1 recomeça. Aceitável no MVP. |
| Nome com acentos/espaços | Preservado; primeiro nome é extraído por whitespace. |
| Renda zero | Permitido; scores e recomendações usam 0 e não quebram. |
| Dívida marcada sem valor | `debtAmount` assume 0. |
| Meta sem valor financeiro | Não entra em simulação; continua no Life Graph. |
| IA indisponível | Briefing determinístico é gerado. |

---

## 2. Fluxo diário central

```mermaid
flowchart TB
  A[Abrir /hoje] --> B{Briefing do dia existe?}
  B -->|não| C[Carregar Life Graph]
  C --> D[Calcular scores e prioridades]
  D --> E[Gerar briefing determinístico]
  E --> F[Persistir briefing, scores, insights, recomendações]
  B -->|sim| G[Ler briefing materializado]
  F --> H[Renderizar]
  G --> H
  H --> I[Usuário age: conclui, aporta, agenda, marca hábito]
  I --> J[router.refresh]
  J --> A
```

### 2.1 `Seu Dia` (`/hoje`)

Ordem visual:

1. **Saudação + headline** — o tom do dia.
2. **As três prioridades** — o coração do produto.
3. **Ação de maior ROI** — uma decisão, não uma lista.
4. **O que espera / riscos / oportunidades** — o que pode ser ignorado sem culpa.
5. **Scores** — Life, Financeiro, Produtividade, Foco, Metas, Consistência.
6. **Agenda e hábitos de hoje** — execução imediata.
7. **Dinheiro** — margem, categorias e cobranças.
8. **Life Graph** — visão sistêmica.

Regras:

- Se não houver tarefas, o briefing ainda entrega direção (metas, finanças, hábitos, agenda).
- Se não houver dados, o produto não inventa: mostra um estado inicial honesto e sugere a primeira ação.
- Nada de notificação ansiosa. O briefing espera o usuário.

### 2.2 Atualização

- Ações do usuário chamam a API e depois `router.refresh()`.
- O dashboard é `force-dynamic`; não há cache de página.
- O briefing do dia é único; refresh manual (`POST /briefings/refresh`) é explícito.
- O cron diário das 05:00 (America/São_Paulo) pré-gera briefings para até 500 workspaces por execução.

---

## 3. Prioridades (`/prioridades`)

**Objetivo:** transformar tarefas em decisões.

- Lista priorizada por impacto, prazo e urgência.
- Filtros por status.
- Criar tarefa com título, prioridade, impacto (1–5), duração e prazo.
- Concluir/reabrir com um clique.
- Arquivar sem apagar histórico.
- Explicação do “porquê” de cada item vir do engine, não de uma lista genérica.

**Decisão de produto:** não existe “inbox infinita”. A tela mostra o que importa e permite arquivar o resto.

**Edge cases:**

| Caso | Comportamento |
| --- | --- |
| Tarefa atrasada | Aparece como risco e sobe no score de prioridade. |
| Tarefa concluída | Sai da lista ativa, mantém `completedAt`. |
| Tarefa sem prazo | Priorizada por impacto e categoria. |
| Muitas tarefas | Lista limitada a 250; ordenação estável. |

---

## 4. Metas (`/metas`)

**Objetivo:** tornar intenção em progresso mensurável.

- Abas por status: ativas, concluídas, pausadas, arquivadas.
- Criar meta com título, porquê, valor-alvo, valor atual, prazo e categoria.
- Aporte rápido (`contribute`) atualiza o progresso.
- Ao atingir o alvo, a meta vira `ACHIEVED` automaticamente.
- Elite: simulação de cenário com aporte mensal e taxa anual, mostrando data provável e meses economizados ao cortar desperdício.
- Limite de metas ativas por plano (Free 1, Pro 50, Elite 999).
- Ao bater o limite, a UI recebe `PLAN_LIMIT` e mostra o upgrade correto.

**Edge cases:**

| Caso | Comportamento |
| --- | --- |
| Meta sem valor-alvo | Progresso não é percentual; simulação é bloqueada com mensagem clara. |
| Aporte acima do alvo | Meta é concluída; valor pode ultrapassar o alvo. |
| Aporte zero/negativo | Rejeitado pela validação (mínimo 0,01). |
| Simulação no Pro/Free | 403 com `upgradeTo=ELITE`. |
| Meta arquivada | Some da listagem; não entra nos scores ativos. |

---

## 5. Finanças (`/financas`)

**Objetivo:** responder “quanto posso decidir sem me machucar?”.

- Resumo de 30 dias: renda, queima, margem, taxa de poupança, meses de reserva.
- Gastos por categoria com percentual.
- Assinaturas com equivalente mensal, próximo charge e sinal de desperdício.
- Últimas despesas e receitas.
- Score financeiro e recomendações do Financial Advisor.
- Registrar gasto, receita e assinatura.
- Marcar assinatura como usada hoje; cancelar.

**Regras:**

- Gasto essencial não entra no cálculo de desperdício.
- Assinatura não essencial sem uso há 45+ dias é sinalizada.
- Assinatura anual é dividida por 12; semanal é multiplicada por 52/12.
- O motor usa a mesma base; a tela não recalcula regra de negócio.

**Edge cases:**

| Caso | Comportamento |
| --- | --- |
| Sem renda cadastrada | Margem pode ser negativa; o tom não culpa o usuário. |
| Muitos gastos | Resumo limita a 100 recentes; categorias agregam todos os carregados. |
| Assinatura cancelada | Sai do total ativo, permanece no histórico. |
| Moeda diferente | O workspace tem uma moeda; o MVP não converte. |

---

## 6. Calendário (`/calendario`)

**Objetivo:** proteger tempo, não apenas listar compromissos.

- Visão semanal com eventos.
- Criar, editar e remover eventos.
- Tipos: reunião, pessoal, foco, viagem, saúde, outro.
- `prepNeeded` entra nas prioridades como preparação antecipada.
- O engine calcula horas de reunião nos próximos 7 dias e usa isso no score de foco.

**Edge cases:**

| Caso | Comportamento |
| --- | --- |
| Evento sem fim | Validação exige `endsAt`. |
| Evento no passado | Visível no intervalo consultado, não entra em prioridades futuras. |
| Conflito de horário | MVP não bloqueia; o produto sinaliza sobrecarga no score. |
| Sincronização externa | Ainda não existe; eventos são próprios. |

---

## 7. Rotina (`/rotina`)

**Objetivo:** consistência honesta, sem gamificação vazia.

- Lista de hábitos com cor, frequência, meta semanal, streak e últimos 30 dias.
- Check/descheck do dia (idempotente por `habitId + date`).
- Criar, editar e desativar hábito.
- O onboarding cria um hábito de sono alinhado ao horário escolhido.
- O engine calcula taxa de conclusão dos últimos 28 dias e alimenta o score de consistência.

**Regras:**

- Streak conta dias consecutivos; se hoje ainda não foi marcado, começa ontem (não pune o dia em andamento).
- Desativar não apaga logs.
- “Hoje” respeita o timezone do workspace.

**Edge cases:**

| Caso | Comportamento |
| --- | --- |
| Dois cliques no check | `upsert` garante um único log por dia. |
| Check após meia-noite | Pertence ao novo dia local. |
| Hábito semanal | A meta semanal é exibida; o check diário continua disponível. |
| Streak quebrado | Recomeça em 0; sem mensagem de culpa. |

---

## 8. Insights (`/insights`)

**Objetivo:** explicar o que o sistema percebeu e qual a próxima ação.

- Feed de insights por tipo e severidade.
- Recomendações dos cinco agentes, ordenadas por score.
- Ações: aceitar, concluir, descartar, marcar como visto.
- Evolução dos scores.
- Execução de um agente sob demanda.

**Agentes e perguntas:**

| Agente | Pergunta que responde |
| --- | --- |
| Life Coach | “O que estou optimizando e para quê?” |
| Financial Advisor | “Minha margem está sendo bem alocada?” |
| Focus Manager | “O que merece minha atenção hoje?” |
| Habit Mentor | “Minha rotina sobrevive a uma semana ruim?” |
| Opportunity Detector | “Qual é a maior alavancagem disponível agora?” |

**Regras:**

- Insights são gerados no refresh do briefing; os `NEW` do dia são substituídos.
- Feedback do usuário (`ACCEPTED`, `DONE`, `DISMISSED`) é preservado e não é sobrescrito.
- IA reescreve linguagem; não cria fatos nem muda scores.

---

## 9. Life Graph (`/life-graph`)

**Objetivo:** mostrar que a vida é um sistema, não uma lista de apps.

- Nós: self, metas, tarefas, hábitos, finanças, relações, eventos.
- Arestas: “serve”, “sustenta”, “financia”, “compromete”, “depende”.
- Estatísticas: nós, arestas, conexões por nó, densidade, metas ativas, hábitos.
- Timeline de snapshots dos últimos 30 dias.
- Refresh manual materializa o snapshot do dia.

**Valor:** o usuário vê por que uma meta trava quando um hábito ou uma decisão financeira não a sustenta.

---

## 10. Perfil (`/perfil`)

**Objetivo:** contexto editável e transparente.

- Dados da conta, workspace, plano e papel.
- Edição do Life Profile: headline, preocupação, objetivo, sonhos, renda, dívida, reserva, sono, jornada, tolerância a risco.
- Timezone e locale.
- Link para exportação (roadmap) e privacidade.

**Regras:**

- Atualização é parcial; campos não enviados permanecem.
- O nome do usuário é global; o nome do workspace é o “Vida de X”.
- Alterar renda/dívida afeta o próximo refresh do briefing, não o histórico.

---

## 11. Retenção e hábito de uso

O produto quer ser aberto **uma vez por dia, com propósito**. Não quer notificações a cada hora.

| Momento | Mecânica | Ética |
| --- | --- | --- |
| Manhã | Briefing do dia pronto às 05:00. | Sem push ansioso; o usuário escolhe quando abrir. |
| Durante o dia | Ação de maior ROI e prioridades. | Uma decisão por vez. |
| Noite | Revisão de hábitos e fechamento. | Sem culpa; streak não pune o dia em andamento. |
| Semanal | Revisão de metas, dinheiro e tempo. | Roadmap: resumo semanal. |
| Mensal | Diagnóstico e ajuste de rota. | Roadmap: revisão mensal. |

### Gatilhos de retorno

- Briefing diário novo.
- Meta perto do prazo.
- Assinatura prestes a cobrar sem uso.
- Hábito em risco de quebrar (sem notificação agressiva).
- Insight de oportunidade com janela.

### Anti-padrões proibidos

- FOMO fabricado (“seu score vai cair se você não abrir”).
- Notificação de culpa.
- Streak que zera por um dia e humilha.
- Paywall no meio de uma crise.
- IA que promete resultado financeiro.

---

## 12. Estados vazios e recuperação

| Tela | Estado vazio | Ação sugerida |
| --- | --- | --- |
| Hoje | Sem dados suficientes | Completar perfil ou criar primeira tarefa/meta. |
| Prioridades | Nenhuma tarefa ativa | Criar uma tarefa de 15 minutos ligada à meta principal. |
| Metas | Nenhuma meta | Criar meta com valor e prazo, ou usar a do onboarding. |
| Finanças | Sem gastos | Registrar o primeiro gasto ou revisar assinaturas. |
| Calendário | Semana livre | Bloquear tempo para a prioridade principal. |
| Rotina | Nenhum hábito | Criar um hábito mínimo de 2 minutos. |
| Insights | Sem sinais | Gerar briefing ou aguardar dados. |

A regra é **sempre oferecer um próximo passo concreto**, nunca apenas “sem dados”.

---

## 13. Jornada de ativação (produto)

```mermaid
flowchart LR
  A[Cadastro] --> B[Onboarding concluído]
  B --> C[Primeiro briefing]
  C --> D[Primeira ação concluída]
  D --> E[Segundo dia com briefing]
  E --> F[Primeira meta com progresso]
  F --> G[Assinatura Pro]
```

Definição de ativação do MVP:

1. Onboarding concluído **e**
2. Primeiro briefing visualizado **e**
3. Pelo menos uma ação executada (tarefa concluída, aporte, check de hábito ou gasto registrado).

Esse é o evento que deve ser medido antes de qualquer otimização de preço.

---

## 14. Falhas e degradação

| Falha | Experiência |
| --- | --- |
| IA fora | Briefing determinístico; cópia um pouco menos editorial, mesma direção. |
| Redis fora | Cache em memória; latência um pouco maior. |
| Banco fora | Página de erro/health 503; não há dado falso. |
| OAuth mal configurado | Botão desabilitado e erro claro. |
| API lenta | Server component aguarda; não há skeleton infinito. |
| Briefing não gerado | `GET /briefings/today` gera sob demanda. |

O princípio é: **clareza é o produto; IA é um acelerador opcional**.
