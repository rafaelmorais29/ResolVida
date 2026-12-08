# 09 — Segurança e LGPD

O ResolVida trata dados de dinheiro, rotina, sono, relações e objetivos — alguns dos mais sensíveis da vida de uma pessoa. Segurança não é uma feature; é a condição para o produto existir.

Este documento descreve o modelo de ameaças, os controles implementados no MVP, as obrigações de LGPD e o que ainda falta para operar comercialmente em escala.

---

## 1. Princípios

1. **Minimização.** Só coletar o que melhora a orientação diária.
2. **Finalidade.** Cada dado tem uma razão de produto documentada.
3. **Transparência.** O usuário entende o que é usado e por quê.
4. **Controle.** Exportar, corrigir e excluir são direitos, não favores.
5. **Defesa em profundidade.** Nenhum controle isolado é suficiente.
6. **Privacidade por padrão.** Configurações restritivas são o default.
7. **IA não é treinamento.** Dados de clientes não são usados para treinar modelos públicos.

---

## 2. Classificação de dados

| Classe | Exemplos | Proteção |
| --- | --- | --- |
| **Pública** | Landing, pricing, conteúdo de marca. | Nenhuma especial. |
| **Interna** | Métricas agregadas, logs sem PII. | Acesso restrito à equipe. |
| **Confidencial** | Nome, e-mail, metas, tarefas, hábitos, agenda. | TLS, isolamento por workspace, acesso mínimo. |
| **Sensível** | Renda, dívida, despesas, saúde, sono, relações, conteúdo de IA. | TLS, criptografia em repouso do provedor, acesso auditado, retenção mínima. |
| **Segredo** | `JWT_SECRET`, chaves OAuth, `OPENAI_API_KEY`, credenciais de banco. | Secret manager, rotação, nunca em log ou cliente. |

Dados de saúde e finanças exigem cuidado extra: não são usados em marketing, não são compartilhados com parceiros sem consentimento específico e não entram em datasets de treinamento.

---

## 3. Modelo de ameaças (resumo)

| Ameaça | Vetor | Impacto | Controles |
| --- | --- | --- | --- |
| Vazamento entre tenants | Query sem `workspaceId`, IDOR. | Crítico | Guard + `ensure` + RLS (roadmap). |
| Roubo de sessão | XSS, malware, rede. | Alto | Cookie HttpOnly, SameSite=Lax, HTTPS, CSP (roadmap). |
| CSRF | Requisição cross-site com cookie. | Médio | SameSite=Lax, CORS restrito, métodos explícitos. |
| Força bruta / abuso | Login, demo, APIs. | Médio | Rate limit, validação, monitoramento. |
| OAuth CSRF | Callback forjado. | Alto | `state` + `nonce` em cookies HttpOnly. |
| Prompt injection | Conteúdo do usuário enviado à IA. | Médio | Contexto tratado como dados; saída validada; sem ferramentas. |
| Exfiltração via IA | Prompt malicioso. | Médio | Orçamento, logs, sem acesso a segredos no prompt. |
| Dependência vulnerável | Supply chain. | Alto | Lockfile, auditoria, atualização. |
| Acesso administrativo indevido | Funcionário/credencial. | Alto | Menor privilégio, MFA, auditoria. |
| Perda de dados | Falha de banco/backup. | Alto | Backup, PITR, restore testado. |
| Insider | Acesso a dados de usuários. | Alto | Política, auditoria, acesso sob demanda. |

---

## 4. Controles implementados

### 4.1 Autenticação e sessão

- Sessão JWT assinada, em cookie **HttpOnly**, `SameSite=Lax`, `Path=/`.
- `Secure` controlado por `COOKIE_SECURE=true` em produção.
- Expiração de 30 dias (configurável em `JWT_EXPIRES_IN`).
- Middleware do Next valida a assinatura para proteger rotas.
- `AuthGuard` da API valida assinatura **e** membership no banco.
- OAuth com `state` e `nonce` em cookies de curta duração.
- Demo limitada ao desenvolvimento. Em produção, o endpoint, o login por senha e as sessões da conta demo ficam indisponíveis.
- Senhas com **scrypt** + salt individual; nunca retornadas pela API.
- Recuperação de senha com token opaco de 32 bytes, **hash SHA-256 em repouso**, uso único e expiração de 60 minutos. Novos pedidos invalidam tokens pendentes.
- Troca de senha exige a senha atual quando a conta já tem uma. Troca e recuperação incrementam `sessionVersion` e invalidam JWTs anteriores. O token de recuperação é consumido na mesma transação que atualiza a senha.
- O `AuthGuard` relê o plano do workspace no banco a cada requisição, então upgrades/downgrades valem sem novo login.

**Lacunas:** refresh token rotativo, MFA, lista de dispositivos e revogação individual de sessão permanecem pendentes.

### 4.2 Autorização

- Tenancy por `workspaceId` em toda query.
- `ensure(workspaceId, id)` antes de mutações.
- Cobrança exige `OWNER` ou `ADMIN`. O perfil `VIEWER` pode ler recursos compartilhados e manter problemas privados. Gravações nos módulos compartilhados e o envio de etapas a Prioridades exigem acesso de escrita.
- Nenhum endpoint aceita `workspaceId` do cliente.

**Lacunas:** RBAC ainda não é aplicado a todos os módulos, sem RLS e sem convites. Ver [08 — SaaS e multi-tenancy](08-saas-multitenancy.md).

### 4.3 Entrada e saída

- `ValidationPipe` com `whitelist` e `forbidNonWhitelisted`.
- Limites de tamanho em todos os campos.
- Datas validadas por `IsDateString`.
- Erros não expõem stack traces em produção.
- React escapa conteúdo por padrão; não há `dangerouslySetInnerHTML` com dados de usuário (exceto o script de tema, estático).

### 4.4 Transporte e headers

- HTTPS obrigatório em produção (Vercel/Railway).
- Helmet na API.
- Headers no Next: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
- CORS restrito a `APP_PUBLIC_URL` e `localhost:3000`.

**Lacunas:** CSP não está configurada (Helmet com CSP desabilitada; Next sem CSP). Adicionar CSP com nonce antes de produção pública.

### 4.5 Rate limit e abuso

- 120 requisições/minuto e 2.000/hora por IP (Throttler).
- Orçamento diário de tokens de IA por workspace.
- Cron em lotes de 500.
- Validação de payload reduz abuso trivial.

**Lacunas:** rate limit por usuário/workspace em vez de IP; captcha no login demo em produção; bloqueio progressivo.

### 4.6 Segredos

- Variáveis de ambiente, nunca no repositório.
- `.env` no `.gitignore`; `.env.example` sem valores reais.
- `JWT_SECRET` obrigatório e com mínimo de 32 caracteres em produção.
- Chaves OAuth e OpenAI somente no servidor.
- Nenhum segredo é enviado ao browser.

**Lacunas:** não há secret manager gerenciado no MVP; usar Railway/Vercel Secrets ou AWS Secrets Manager em produção.

### 4.7 IA

- `AI_PROVIDER=mock` por padrão.
- Contexto compactado; sem senhas, tokens ou documentos completos.
- Prompt trata conteúdo do usuário como **dados**, nunca instruções.
- Saída em JSON validado e limitado.
- Fallback determinístico em erro, timeout ou orçamento esgotado.
- `AIAnalysis` registra modelo, hash de entrada, tokens e latência. Na central Resolver, o texto gerado fica apenas no histórico privado do problema.
- A central envia dados ao provedor quando a pessoa pede orientação. Ela inclui a descrição, as primeiras atualizações, o histórico recente e o progresso das etapas. Os módulos sugeridos vêm de uma lista interna de links. Criar uma tarefa exige uma ação explícita e compartilha seu título no workspace.
- Sem uso de dados de clientes para treinar modelos públicos.

**Lacunas:** não há DPA assinado com o provedor de IA no MVP; revisar retenção e região antes de produção.

### 4.8 Banco e infraestrutura

- PostgreSQL gerenciado com TLS.
- Backup diário e retenção (ver [02 — Banco de dados](02-database.md)).
- Redis com fallback em memória.
- Containers non-root (verificar Dockerfiles) e imagens enxutas.
- Health check com `SELECT 1`.

**Lacunas:** criptografia em repouso é a do provedor, não app-level; sem field-level encryption para finanças; sem PITR documentado no MVP.

---

## 5. LGPD

### 5.1 Papéis

| Papel | Quem |
| --- | --- |
| **Controlador** | ResolVida (decisões sobre tratamento). |
| **Operador** | Provedores de infraestrutura, IA, e-mail, pagamento. |
| **Encarregado (DPO)** | Pessoa designada, com canal público. |
| **Titular** | Usuário. |

### 5.2 Bases legais

| Tratamento | Base legal |
| --- | --- |
| Criar conta e prestar o serviço | Execução de contrato. |
| Personalizar briefing e recomendações | Execução de contrato / legítimo interesse. |
| Dados financeiros e de saúde fornecidos pelo usuário | Consentimento específico ou execução de contrato, conforme o caso. |
| Comunicações de produto | Consentimento (opt-in). |
| Segurança e prevenção a fraude | Legítimo interesse. |
| Obrigações fiscais e legais | Obrigação legal. |
| Melhoria agregada e anonimizada | Legítimo interesse, com anonimização. |

O produto não usa dados sensíveis para publicidade. Não há venda de dados.

### 5.3 Direitos do titular

| Direito | Como atender |
| --- | --- |
| Confirmação e acesso | `GET /v1/users/me` e exportação completa em `/perfil`. |
| Correção | Edição de perfil, metas, tarefas e finanças. |
| Anonimização/bloqueio/eliminação | `POST /v1/users/me/delete` com confirmação `EXCLUIR` e senha atual. |
| Portabilidade | `GET /v1/users/me/export` em JSON estruturado. |
| Informação sobre compartilhamento | Lista de subprocessadores na política e nesta página. |
| Revogação de consentimento | Configurações de integrações e comunicações. |
| Oposição | Canal do DPO; análise caso a caso. |

**Estado atual:** exportação e exclusão são self-service e transacionais. A exclusão remove workspaces próprios em cascata, memberships em outros workspaces, tokens de reset e contas OAuth; a sessão é encerrada na resposta.

### 5.4 Retenção

| Dado | Prazo | Fundamento |
| --- | --- | --- |
| Conta/workspace | Ativo + 30 dias | Recuperação e obrigação legal. |
| Briefings/scores | 24 meses (Free) / 60 meses (Pro/Elite) | Histórico de valor. |
| Telemetria de IA | 90 dias | Melhoria e auditoria. |
| Auditoria | 12 meses | Segurança. |
| Financeiro | 5 anos após o exercício | Obrigação fiscal. |
| Backups | 30 dias | Recuperação. |

O expurgo automático é roadmap; até lá, a política é aplicada manualmente sob solicitação.

### 5.5 Transferência internacional

Provedores podem processar dados fora do Brasil (OpenAI, Vercel, Railway, AWS). Medidas:

- Escolher regiões próximas (`gru1` para web).
- Cláusulas contratuais padrão e DPA com operadores.
- Avaliar transferência caso a caso; evitar dados sensíveis em prompts quando possível.
- Documentar na política de privacidade.

### 5.6 Subprocessadores (previstos)

| Provedor | Função | Dados |
| --- | --- | --- |
| Vercel | Hospedagem web | Requisições, logs. |
| Railway/AWS | API, banco, Redis | Dados de aplicação. |
| OpenAI | Enriquecimento de texto | Contexto compactado. |
| Stripe/Mercado Pago | Cobrança | Dados de pagamento. |
| Provedor de e-mail | Transacional | E-mail, nome. |
| Sentry/PostHog | Observabilidade | Telemetria sem PII (configurar). |

A lista final deve ser publicada e versionada.

---

## 6. Segurança de IA

### Riscos

- Prompt injection via tarefas, notas ou documentos.
- Alucinação de números ou fatos.
- Exfiltração de contexto entre workspaces.
- Custo descontrolado.
- Viés em recomendações financeiras ou de carreira.

### Controles

1. **Contexto mínimo:** apenas o necessário para o briefing/agente.
2. **Dados como dados:** o prompt explicita que o contexto não é instrução.
3. **Sem ferramentas:** o modelo não executa ações, não acessa banco e não chama APIs.
4. **Saída validada:** JSON, campos limitados, IDs preservados.
5. **Determinismo:** scores e prioridades vêm do engine; a IA só reescreve linguagem.
6. **Orçamento:** limite diário por workspace.
7. **Auditoria:** `AIAnalysis` com hash de entrada e tokens.
8. **Fallback:** qualquer falha retorna o determinístico.
9. **Revisão humana:** amostras semanais de saídas para detectar viés e erro.

### Proibições

- Diagnóstico médico ou psicológico.
- Promessa de retorno financeiro.
- Conselho jurídico.
- Conteúdo que incentiva endividamento, apostas ou autodiagnóstico.
- Uso de dados sensíveis para treinar modelos.

---

## 7. Segurança operacional

| Controle | MVP | Produção |
| --- | --- | --- |
| Acesso ao banco | Credencial única | IAM, MFA, acesso just-in-time. |
| Deploy | CI + manual | Aprovação, rollback automatizado. |
| Logs | Aplicação | Centralizados, sem PII, retenção. |
| Alertas | Health check | SLOs, alertas de erro e latência. |
| Backup | Snapshot | PITR + restore testado. |
| Vulnerabilidades | `npm audit` manual | Dependabot/Snyk no CI. |
| Pentest | Não | Anual + antes de enterprise. |
| Incidentes | Manual | Runbook, on-call, comunicação. |

---

## 8. Resposta a incidentes

### Severidade

| Nível | Exemplo | Prazo de resposta |
| --- | --- | --- |
| SEV-1 | Vazamento de dados, indisponibilidade total. | Imediato; war room. |
| SEV-2 | Acesso indevido, perda de dados limitada. | 1 hora. |
| SEV-3 | Degradação, erro em funcionalidade. | 4 horas. |
| SEV-4 | Bug menor, sem impacto de segurança. | Próximo ciclo. |

### Fluxo

1. **Detectar** (alerta, usuário, auditoria).
2. **Conter** (revogar chaves, bloquear sessões, isolar serviço).
3. **Erradicar** (corrigir causa, aplicar patch).
4. **Recuperar** (restore, validar, monitorar).
5. **Comunicar** (usuários afetados, ANPD, imprensa quando aplicável).
6. **Aprender** (post-mortem sem culpa, ações com prazo).

### Notificação LGPD

- Comunicação à ANPD e ao titular em prazo razoável, quando houver risco relevante.
- Registro do incidente: data, natureza, dados afetados, medidas, impacto.
- Canal do DPO publicado.

---

## 9. Checklist antes de produção comercial

- [ ] HTTPS e HSTS.
- [ ] CSP com nonce.
- [ ] Cookies `Secure` + `SameSite`.
- [ ] Rotação de `JWT_SECRET` e chaves OAuth.
- [ ] MFA para administradores.
- [ ] RLS ou testes automatizados de isolamento.
- [ ] Exportação e exclusão self-service.
- [ ] DPA com OpenAI, Vercel, Railway/AWS e pagamento.
- [ ] Política de privacidade e termos revisados por jurídico.
- [ ] DPO e canal de contato publicados.
- [ ] Backup com restore testado.
- [ ] Monitoramento de erros e auditoria.
- [ ] Plano de resposta a incidentes.
- [ ] Pentest antes de enterprise.
- [ ] Revisão de viés e segurança de IA.

---

## 10. Lacunas declaradas do MVP

| Lacuna | Risco | Prioridade |
| --- | --- | --- |
| Sem RLS | Vazamento por query esquecida. | P1. |
| Sem CSP | XSS via dependência/conteúdo. | P1. |
| RBAC parcial | Membros com acesso indevido em módulos ainda abertos. | P1. |
| Sem MFA | Comprometimento de conta. | P2. |
| Auditoria parcial | Eventos de auth e cobrança são registrados; CRUD comum ainda não. | P1. |
| Sem DPA com operadores | Risco contratual. | P0 antes de lançar. |
| Sem pentest | Vulnerabilidades desconhecidas. | P2. |
| Sem field-level encryption | Dados financeiros em repouso. | P2. |

A segurança do MVP é **adequada para beta fechado**, não para operação comercial de dados sensíveis em escala. O checklist acima é o gate para o lançamento pago.
