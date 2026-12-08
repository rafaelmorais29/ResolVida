# 05 — Wireframes e design

O design do ResolVida é **editorial, silencioso e premium**. A referência não é um dashboard corporativo; é a sensação de abrir um jornal bem impresso pela manhã. A interface deve reduzir ansiedade, não aumentá-la.

Princípios:

1. **Uma decisão por tela.** O olho encontra a prioridade antes do menu.
2. **Hierarquia por tipografia, não por cor.** Cor é usada para significado, não decoração.
3. **Escuro por padrão, luz opcional.** O tema claro é completo, não um remendo.
4. **Densidade controlada.** Muito espaço em branco; cartões com respiro.
5. **Movimento discreto.** Transições de 150–250 ms; respeito a `prefers-reduced-motion`.
6. **Nada de “chat”.** A inteligência aparece como briefing, sinais e recomendações — não como bolha de conversa.

---

## 1. Design tokens

Definidos em `apps/web/src/app/globals.css` como variáveis RGB e consumidos pelo Tailwind.

| Token | Escuro (padrão) | Claro | Uso |
| --- | --- | --- | --- |
| `--bg` | `9 10 12` | `247 245 240` | Fundo da aplicação. |
| `--surface` | `15 17 20` | `255 255 255` | Cartões e sidebar. |
| `--elevated` | `21 24 28` | `250 248 244` | Inputs, chips, hover. |
| `--ink` | `244 241 234` | `22 22 21` | Texto principal. |
| `--muted` | `164 159 150` | `105 101 94` | Texto secundário. |
| `--faint` | `113 110 104` | `148 143 134` | Metadados e hints. |
| `--line` | `255 255 255` | `22 22 21` | Bordas com opacidade. |
| `--gold` | `198 168 124` | `154 123 79` | Ação, Life Score, destaque. |
| `--sage` | `127 182 155` | `74 128 101` | Positivo, saúde, oportunidade. |
| `--slate` | `139 164 199` | `89 117 150` | Dados, finanças, neutro. |
| `--rose` | `201 143 134` | `166 102 92` | Risco, atenção. |
| `--lilac` | `185 162 208` | `125 99 152` | Reflexão, hábitos, identidade. |

### Tipografia

- **Display:** `Instrument Serif` — títulos, números grandes, Life Score.
- **Sans:** `Manrope` — corpo, UI, labels.
- Escala: display 46/42/36 px; títulos de seção 13 px semibold; corpo 12–15 px; metadados 9–11 px.
- `font-feature-settings: 'ss01' 1, 'cv01' 1` para uma leitura mais limpa.
- Títulos usam `text-balance`; parágrafos usam `text-pretty`.

### Forma e profundidade

- Raios: 12 px (inputs), 16 px (chips), 24 px (cartões), 999 px (botões).
- Borda: `border-line` com opacidade 6–12%.
- Sombra: `shadow-card` sutil; sem sombras duras.
- Vidro: `backdrop-blur` apenas em header/sidebar, nunca em conteúdo denso.

### Componentes base

| Classe | Uso |
| --- | --- |
| `.surface-card` | Cartão principal de conteúdo. |
| `.surface-subtle` | Cartão secundário/estatística. |
| `.eyebrow` | Label maiúsculo com tracking. |
| `.display-title` | Título editorial. |
| `.section-title` | Título de seção. |
| `.btn-primary` | Ação principal (fundo `ink`). |
| `.btn-secondary` | Ação secundária (borda). |
| `.btn-ghost` | Ação terciária. |
| `.icon-button` | Ícone circular. |
| `.input-base` / `.textarea-base` | Formulários. |
| `.label-base` | Label de campo. |
| `.chip` | Status compacto. |
| `.nav-item` / `.nav-item-active` | Navegação lateral. |
| `.skeleton` | Carregamento. |
| `.grain` | Textura sutil em superfícies grandes. |

---

## 2. Shell autenticado

Desktop ≥ 1024 px:

```
┌───────────────┬──────────────────────────────────────────────────────────────┐
│ ResolVida     │  ResolVida › Seu Dia                 ● Life Graph   ◐  (JR)  │
│               ├──────────────────────────────────────────────────────────────┤
│ ┌───────────┐ │                                                              │
│ │ JR  Vida  │ │  NOVEMBER 9, 2026                                            │
│ │ de João   │ │  Bom dia, João.                                              │
│ │ Elite     │ │  Sua próxima década é decidida por poucas escolhas repetidas.│
│ └───────────┘ │                                                              │
│ [ Buscar... ] │  ┌──────────────────────────────────┐ ┌───────────────────┐  │
│               │  │ As três coisas que importam hoje │ │ Life Score        │  │
│ VIDA          │  │ 01 Fechar proposta     urgente   │ │   ███  78         │  │
│ › Seu Dia     │  │ 02 Revisar reserva     hoje      │ │ +3 vs. ontem      │  │
│ › Prioridades │  │ 03 Conversar com Ana   esta sem. │ │ Financeiro  72    │  │
│ › Metas       │  └──────────────────────────────────┘ │ Foco        81    │  │
│ › Finanças    │  ┌──────────────────────────────────┐ └───────────────────┘  │
│ › Calendário  │  │ A alavancagem de hoje            │                        │
│ › Rotina      │  │ Negociar prazo da dívida          │                        │
│               │  │ Economia estimada: R$ 4.200/ano   │                        │
│ INTELIGÊNCIA  │  └──────────────────────────────────┘                        │
│ › Insights    │  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐ │
│ › Life Graph  │  │ Agenda       │ │ Rotina       │ │ Saúde financeira     │ │
│               │  │ 09:00 ...    │ │ [x] Sono     │ │ R$ 6.300 de margem   │ │
│ CONTA         │  └──────────────┘ └──────────────┘ └──────────────────────┘ │
│ › Perfil      │  ┌─────────────────────────┐ ┌────────────────────────────┐ │
│               │  │ Oportunidades           │ │ Riscos no radar            │ │
│ ┌───────────┐ │  └─────────────────────────┘ └────────────────────────────┘ │
│ │ Engine    │ │  ┌──────────────────────────────────────────────────────────┐│
│ │ 5 agentes │ │  │ Seu conselho de inteligência                             ││
│ └───────────┘ │  └──────────────────────────────────────────────────────────┘│
│ JR João  ⏻   │                                                              │
└───────────────┴──────────────────────────────────────────────────────────────┘
```

### Comportamento

- Sidebar fixa de **248 px**; conteúdo com largura máxima de **1320 px**.
- Header sticky de **64 px** com breadcrumb, status do Life Graph, tema e avatar.
- Em `< 1024 px`, a sidebar vira drawer de 280 px com overlay.
- O menu de conta abre dropdown com perfil, Life Graph e sair.
- O command menu (`⌘K` / `Ctrl+K`) abre busca de páginas e ações.
- O footer é discreto: ano, princípio de privacidade e status do engine.

### Acessibilidade do shell

- Botões de menu têm `aria-label`.
- Foco visível em todos os elementos interativos (`outline` dourado).
- Drawer fecha ao navegar e bloqueia scroll do body.
- Tema persiste em `localStorage` (`resolvida-theme`).
- Contraste mínimo AA para texto; metadados usam `faint` apenas em informações não essenciais.

---

## 3. `/hoje` — Seu Dia

Hierarquia:

```
SAUDAÇÃO + HEADLINE
┌─────────────────────────────────────────────┬──────────────────────┐
│ 01  Fechar proposta da consultoria          │ Life Score 78        │
│     Porque destrava R$ 18k em novembro      │ ███████░░  9/10     │
│     [impacto] [score ████░]          →      │ Financeiro 72        │
│                                             │ Foco 84              │
│ 02  ...                                     │ Consistência 69      │
└─────────────────────────────────────────────┴──────────────────────┘
A ALAVANCAGEM DE HOJE (faixa dourada)
AGENDA | ROTINA MÍNIMA | SAÚDE FINANCEIRA
OPORTUNIDADES | RISCOS
CONSELHO (5 agentes)
ESTATÍSTICAS (tarefas, metas, insights)
RESUMO DO DIA (texto pequeno e centralizado)
```

### Regras visuais

- As prioridades usam numeração editorial `01`, `02`, `03`.
- O impacto é uma frase, não um adjetivo.
- A faixa de alavancagem é o único bloco com fundo dourado; por isso não é repetida em outras telas.
- Scores usam anel no Life Score e barras finas nos demais.
- Estados vazios são positivos (“Nada exige você agora”), nunca alarmistas.
- O rodapé do conteúdo mostra o `summary` do briefing em 10 px — um fecho editorial.

---

## 4. `/prioridades`

```
PRIORIDADES
O que merece sua atenção — e o que pode esperar.

[ Todas ] [ A fazer ] [ Em andamento ] [ Concluídas ]     [+ Nova tarefa]

┌─────────────────────────────────────────────────────────────────────┐
│ ○  Fechar proposta da consultoria          URGENTE    hoje   45 min │
│    Impacto 5/5 · Trabalho                                         │
├─────────────────────────────────────────────────────────────────────┤
│ ○  Revisar reserva de emergência           ALTA       amanhã 30 min │
├─────────────────────────────────────────────────────────────────────┤
│ ✓  Pagar contador                          MÉDIA      feito        │
└─────────────────────────────────────────────────────────────────────┘
```

- Lista vertical, não kanban (o produto não quer simular gestão de projeto).
- Checkbox grande à esquerda; título; metadados à direita.
- Criar em modal/dialog com campos curtos.
- Filtros por status em chips.
- Arquivar disponível no menu do item (roadmap: swipe).

---

## 5. `/metas`

```
METAS
Intenção vira progresso, ou não é meta.

[ Ativas ] [ Concluídas ] [ Pausadas ] [ Arquivadas ]              [+ Nova meta]

┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Reserva de 6 meses            │ │ Trocar de carreira            │
│ R$ 18.000 / R$ 36.000         │ │ 45% · sem valor financeiro    │
│ ██████████░░░░░░  50%         │ │ ████████░░░░░░  45%           │
│ Mar 2027 · ALTA               │ │ Dez 2026 · MÉDIA              │
│ [+ Aporte]                    │ │ [Ver plano]                   │
└───────────────────────────────┘ └───────────────────────────────┘
```

- Grid de 2–3 colunas em desktop; 1 em mobile.
- Barra de progresso fina; valor atual/alvo em destaque.
- Simulação Elite abre painel com gráfico de linha (base vs. acelerado), datas e insight.
- Limite de plano aparece como banner, não como erro de sistema.

---

## 6. `/financas`

```
FINANÇAS
Quanto você pode decidir sem se machucar.

┌──────────────┬──────────────┬──────────────┬──────────────┐
│ Renda        │ Custo de vida│ Margem       │ Reserva      │
│ R$ 18.500    │ R$ 12.200    │ R$ 6.300     │ 2,4 meses    │
└──────────────┴──────────────┴──────────────┴──────────────┘

┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Gastos por categoria          │ │ Assinaturas                   │
│ Moradia      ████████ 38%     │ │ Netflix  R$ 55  usado ontem   │
│ Alimentação  █████ 24%        │ │ Adobe    R$ 120 sem uso 62d ⚠ │
│ Transporte   ███ 15%          │ │ [+ Nova assinatura]           │
└───────────────────────────────┘ └───────────────────────────────┘

┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Últimos gastos                │ │ Recomendações financeiras     │
└───────────────────────────────┘ └───────────────────────────────┘
```

- Quatro KPIs no topo; números em display.
- Categorias com barras horizontais e percentual.
- Assinatura sem uso recebe ícone de alerta e cor `rose`, não vermelho vivo.
- Registrar gasto em modal curto (descrição, valor, categoria, essencial).

---

## 7. `/calendario`

```
CALENDÁRIO
Proteja o tempo que sustenta o resto.

[ < Outubro ]  Novembro 2026  [ Dezembro > ]        [+ Novo evento]

        SEG      TER      QUA      QUI      SEX      SÁB      DOM
        2        3        4        5        6        7        8
      ┌────────┬────────┬────────┬────────┬────────┬────────┬────────┐
09:00 │        │ Reunião│        │ Foco   │        │        │        │
10:00 │        │ equipe │        │ profundo│       │        │        │
11:00 │        │        │ 1:1    │        │        │        │        │
      └────────┴────────┴────────┴────────┴────────┴────────┴────────┘
```

- Visão semanal com colunas por dia e linhas por hora.
- Evento é um bloco com cor por tipo.
- Clicar abre detalhe/edição.
- Em mobile, lista cronológica por dia (o grid não cabe).
- Preparação necessária aparece como chip no evento.

---

## 8. `/rotina`

```
ROTINA
Consistência que sobrevive a semanas difíceis.

┌─────────────────────────────────────────────────────────────────────┐
│ ● Dormir antes das 23:00      7x/semana   🔥 12 dias    [x] hoje   │
│   █ █ █ █ █ █ █ ░ █ █ █ █ █ █ █ ░ █ █ █ █ █ █ █ █ █ █ █ █ █ █     │
├─────────────────────────────────────────────────────────────────────┤
│ ● Treinar 20 minutos          4x/semana   🔥 3 dias     [ ] hoje   │
└─────────────────────────────────────────────────────────────────────┘
                                                          [+ Novo hábito]
```

- Cada hábito tem cor, streak, meta semanal e mini-grade de 30 dias.
- Check é um botão grande e imediato.
- Desativar hábito fica em menu secundário.
- Sem badges infantilizados; o streak é um fato, não um prêmio.

---

## 9. `/insights`

```
INSIGHTS
O que o sistema percebeu. O que você pode fazer com isso.

[ Visão geral ] [ Agentes ] [ Histórico ]

┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Life Coach                    │ │ Financial Advisor             │
│ “Direção antes de velocidade” │ │ “Sua margem pede alocação”    │
│ Confiança 86%                 │ │ Confiança 91%                 │
│ [Abrir leitura]               │ │ [Abrir leitura]               │
└───────────────────────────────┘ └───────────────────────────────┘

SINAIS
┌─────────────────────────────────────────────────────────────────────┐
│ ⚠ Assinaturas sem uso podem custar R$ 2.340/ano     [Aceitar] [×]  │
│ ↗ Aporte automático encurta a meta em 4 meses       [Aceitar] [×]  │
└─────────────────────────────────────────────────────────────────────┘
```

- Cinco cartões de agentes com acento próprio.
- Recomendações têm ação clara: aceitar, concluir, descartar.
- Histórico mostra evolução dos scores, não vaidade.
- Nunca um chat de texto livre no MVP.

---

## 10. `/life-graph`

```
LIFE GRAPH
Sua vida não é uma lista. É um sistema.

┌─────────────────────────────────────────────────────────────────────┐
│                          [ VOCÊ ]                                   │
│                        /    |    \                                  │
│                  [Meta]  [Hábito]  [Finanças]                       │
│                    |        |          |                            │
│                 [Tarefa] [Rotina]  [Assinatura]                     │
└─────────────────────────────────────────────────────────────────────┘
Nós 24 · Arestas 38 · Densidade 0,14 · Metas ativas 4 · Hábitos 6
[ Atualizar snapshot ]

TIMELINE
Nov 09  ████████████████████  78
Nov 08  ██████████████████    74
```

- Grafo em SVG com nós coloridos por tipo.
- Painel lateral com estatísticas e top prioridades.
- Timeline de snapshots.
- Em mobile, o grafo vira lista de conexões (o SVG é reduzido e permite scroll horizontal controlado).

---

## 11. `/perfil`

```
PERFIL E PLANO
Seu contexto. Suas regras.

┌───────────────────────────────┐ ┌───────────────────────────────┐
│ Conta                         │ │ Workspace                     │
│ João Ribeiro                  │ │ Vida de João                  │
│ demo@resolvida.app            │ │ Plano Elite · OWNER           │
└───────────────────────────────┘ └───────────────────────────────┘

LIFE PROFILE
[ Headline ................................ ]
[ Maior preocupação ....................... ]
[ Objetivo principal ...................... ]
[ Renda mensal ] [ Dívida ] [ Reserva ]
[ Sono ] [ Início do trabalho ] [ Fim ]
[ Tolerância a risco v ] [ Timezone v ] [ Idioma v ]
                                                     [ Salvar alterações ]
```

- Formulário em duas colunas no desktop; uma no mobile.
- Salvar é explícito; feedback inline.
- Plano e workspace são somente leitura no MVP (billing é roadmap).
- Exportar dados e excluir conta aparecem como ações futuras desabilitadas ou documentadas.

---

## 12. Público

### 12.1 Landing

```
┌─────────────────────────────────────────────────────────────────────┐
│ ResolVida        Produto  Como funciona  Planos  Entrar  [Começar]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   O SISTEMA OPERACIONAL DA VIDA PESSOAL                             │
│                                                                     │
│   Quais são as três coisas                                          │
│   mais importantes da minha vida hoje?                              │
│                                                                     │
│   [Começar gratuitamente]  [Ver como funciona]                      │
│                                                                     │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │  Bom dia, João.                                             │   │
│   │  01 Fechar proposta        Life Score 78                    │   │
│   │  02 Revisar reserva        ███████░░                        │   │
│   │  03 Conversar com Ana                                       │   │
│   └─────────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────┤
│  5 módulos · 5 agentes · Life Graph · scores · manifesto            │
└─────────────────────────────────────────────────────────────────────┘
```

- Sem imagens externas; prévia construída em HTML/CSS.
- Fundo com gradiente sutil e textura `grain`.
- CTA fixo no header; um CTA principal no hero.
- Seções alternam texto e visual, sem parallax pesado.

### 12.2 Pricing

```
PLANOS
Clareza tem preço. Ansiedade não.

┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Free         │ │ Pro  ★       │ │ Elite        │
│ R$ 0         │ │ R$ 39/mês    │ │ R$ 99/mês    │
│ [Começar]    │ │ [Testar 14d] │ │ [Entrar]     │
└──────────────┘ └──────────────┘ └──────────────┘

COMPARATIVO
Inteligência | Execução | Dados e confiança
FAQ
```

- Pro em destaque com borda dourada.
- Preço anual exibido como economia, não como pressão.
- Comparativo em tabela acessível, com `scope` e labels.

### 12.3 Login

```
┌───────────────────────────────┬─────────────────────────────────────┐
│                               │  Entrar no ResolVida                │
│  “Quais são as três coisas    │  [ G  Continuar com Google ]        │
│   mais importantes da minha   │  [   Continuar com Apple ]          │
│   vida hoje?”                 │  [ M  Continuar com Microsoft ]     │
│                               │  ─────────── ou ───────────         │
│  Uma camada de inteligência   │  [ Entrar na conta demo ]           │
│  sobre metas, dinheiro,       │                                     │
│  tempo, hábitos e relações.   │  Ao entrar, você aceita os Termos   │
│                               │  e a Política de Privacidade.       │
└───────────────────────────────┴─────────────────────────────────────┘
```

- Split-screen no desktop; coluna única no mobile.
- O lado esquerdo é manifesto, não formulário.
- Erros aparecem em faixa acima dos botões.
- Demo é o caminho mais curto para ver o produto.

### 12.4 Onboarding

```
PASSO 2 DE 5                                  ● ● ○ ○ ○

O que mais pesa hoje?

[ Qual é a maior fonte de tensão na sua vida agora? ................ ]

[ Voltar ]                                             [ Continuar ]
```

- Uma pergunta por tela.
- Barra de progresso discreta.
- Linguagem humana, sem jargão.
- Conclusão mostra um resumo do que foi criado.

---

## 13. Responsividade

| Breakpoint | Comportamento |
| --- | --- |
| `< 640 px` | Uma coluna; sidebar em drawer; números menores; tabelas viram listas. |
| `640–1023 px` | Duas colunas quando fizer sentido; header compacto; sem sidebar fixa. |
| `≥ 1024 px` | Sidebar fixa; grids de 3–12 colunas; gráficos completos. |
| `≥ 1380 px` | Conteúdo centralizado em 1320 px; margens generosas. |

Regras:

- Nunca scroll horizontal no body.
- Textos longos têm `max-w` e `text-pretty`.
- Gráficos e tabelas têm container com overflow controlado.
- Botões têm alvo mínimo de 36–44 px.

---

## 14. Movimento

| Elemento | Animação |
| --- | --- |
| Entrada de página | `fade-up` 240 ms. |
| Modal | `fade-in` + `scale-in` 180 ms. |
| Hover de cartão | `translateY(-0.5)` e borda mais visível. |
| Score ring | Preenchimento animado no mount. |
| Status “Life Graph conectado” | Pulso suave de 2 s. |
| Drawer | `fade-in` 180 ms. |

`prefers-reduced-motion: reduce` zera animações e transições.

---

## 15. Acessibilidade

- Contraste AA para texto e ações.
- Foco visível global em dourado.
- `aria-label` em ícones e botões sem texto.
- Diálogos com foco preso e fechamento por `Esc`.
- Formulários com `label` associado e mensagens de erro próximas ao campo.
- Ícones nunca são o único indicador de significado (sempre acompanham texto).
- Tema claro/escuro respeita preferência salva; não há flash branco no carregamento.
- `lang="pt-BR"` no documento.
- Conteúdo principal em `<main>`; navegação em `<nav>`; cabeçalhos hierárquicos.

---

## 16. O que evitar

- Gradientes saturados, neon ou “AI purple”.
- Cards com sombra pesada e bordas brilhantes.
- Chat como tela principal.
- Emojis decorativos em excesso.
- Gráficos 3D ou gauges exagerados.
- Texto motivacional genérico (“Você consegue!”).
- Paywall no meio de uma tarefa.
- Notificações que simulam urgência.

O design deve parecer **um produto que respeita a vida do usuário** — e não um aplicativo que compete por atenção.
