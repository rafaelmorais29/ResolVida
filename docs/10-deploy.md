# 10 — Deploy

O ResolVida tem dois caminhos de deploy:

1. **Docker Compose** — reproduz a stack completa localmente ou em uma VM.
2. **Vercel (web) + Railway/AWS (API/banco/Redis)** — produção gerenciada.

O repositório já inclui Dockerfiles, Compose, `vercel.json`, `railway.json` e CI. O que falta é preencher credenciais e executar o primeiro deploy real.

---

## 1. Topologia de produção

```mermaid
flowchart TB
  U[Usuário] -->|HTTPS| V[Vercel · Next.js]
  V -->|rewrite /v1| R[Railway/AWS · NestJS]
  R --> P[(PostgreSQL 16 + pgvector)]
  R --> C[(Redis 7)]
  R --> O[OpenAI · opcional]
  V -->|OAuth redirect| G[Google/Apple/Microsoft]
  G --> V
```

| Componente | Onde | Observação |
| --- | --- | --- |
| Web | Vercel | Região `gru1` (São Paulo). |
| API | Railway ou AWS ECS/Fargate | Container Docker, `/v1/health`. |
| Banco | Railway Postgres / AWS RDS | PostgreSQL 16 + pgvector. |
| Redis | Railway Redis / ElastiCache | Cache e contadores. |
| IA | OpenAI | Opcional; `AI_PROVIDER=mock` desliga. |
| DNS | Cloudflare/Registrador | `app.resolvida.com`, `api.resolvida.com`. |

### Decisão importante: o OAuth passa pelo web

O `redirect_uri` é `${APP_PUBLIC_URL}/v1/auth/oauth/{provider}/callback`. O Next faz rewrite de `/v1/*` para a API interna. Isso mantém o cookie de sessão no domínio do web e evita problemas de CORS/terceiros. O provedor nunca precisa conhecer o domínio da API.

---

## 2. Variáveis de ambiente

### Obrigatórias

| Variável | Exemplo | Observação |
| --- | --- | --- |
| `NODE_ENV` | `production` | Ativa validações e cookies seguros. |
| `DATABASE_URL` | `postgresql://user:pass@host:5432/resolvida?schema=public&sslmode=require` | Banco com pgvector. |
| `JWT_SECRET` | string aleatória de 64+ chars | Mínimo 32 em produção. |
| `APP_PUBLIC_URL` | `https://app.resolvida.com` | Usada em OAuth e redirects. |
| `API_INTERNAL_URL` | `http://api:4000` (Docker) ou URL interna | Next usa para server fetch. |
| `COOKIE_SECURE` | `true` | Obrigatório em HTTPS. |
| `AUTH_DEMO_ENABLED` | `false` | Desligar demo em produção pública. |

### Recomendadas

| Variável | Default | Observação |
| --- | --- | --- |
| `PORT` | `4000` | API. |
| `REDIS_URL` | — | Sem Redis, usa memória. |
| `JWT_EXPIRES_IN` | `30d` | Expiração da sessão. |
| `SESSION_COOKIE_NAME` | `resolvida_session` | Mesmo nome no web e API. |
| `AI_PROVIDER` | `mock` | `openai` para enriquecimento. |
| `OPENAI_API_KEY` | — | Obrigatória se `AI_PROVIDER=openai`. |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Modelo de enriquecimento. |
| `AI_DAILY_TOKEN_BUDGET` | `250000` | Limite por workspace/dia. |
| `CACHE_DISABLED` | `false` | `true` força cache em memória e ignora Redis. |
| `BRIEFING_CRON_ENABLED` | `true` | `false` desliga o cron. |

### OAuth

| Provedor | Variáveis |
| --- | --- |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Apple | `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` |
| Microsoft | `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` |

`APPLE_PRIVATE_KEY` aceita `\n` literais; o serviço converte para quebras de linha reais.

### Observabilidade (opcional)

`SENTRY_DSN`, `POSTHOG_KEY`. Ainda não instrumentados no código.

---

## 3. Docker Compose

### Subir

```bash
cp .env.example .env
# edite JWT_SECRET, provedores e AI_PROVIDER
docker compose up --build
```

Serviços:

| Serviço | Porta | Função |
| --- | --- | --- |
| `db` | 5432 | `pgvector/pgvector:pg16`. |
| `redis` | 6379 | Redis 7 com AOF. |
| `migrate` | — | Executa `prisma migrate deploy` antes de iniciar a API. |
| `api` | 4000 | NestJS. |
| `web` | 3000 | Next.js standalone. |

O `migrate` roda até concluir e o `api` só sobe depois (`service_completed_successfully`). O `web` espera o health da API.

Gere um `JWT_SECRET` exclusivo e use o mesmo valor na API e na web. Configure `APP_PUBLIC_URL` com a origem real da web e `COOKIE_SECURE=true` quando houver HTTPS. O build do Next incorpora o destino dos rewrites. Forneça `API_INTERNAL_URL` no build caso a rede use outro endereço de API.

### Health checks

- DB: `pg_isready`.
- Redis: `redis-cli ping`.
- API: `fetch('/v1/health')`.
- Web: `fetch('/')`.

### Comandos úteis

```bash
docker compose logs -f api
docker compose exec api node -e "console.log(process.env.NODE_ENV)"
docker compose down          # mantém volumes
docker compose down -v       # apaga dados locais
```

### Limitações do ambiente de desenvolvimento original

O ambiente onde o MVP foi construído **não tinha Docker disponível**. Os arquivos foram validados estaticamente, mas o `docker compose up` não foi executado. Antes do primeiro deploy, rode a stack em uma máquina com Docker e confirme:

- Migração e cadastro.
- Abertura da Central Resolver pelo menu e funcionamento do proxy `/v1`.
- Dashboard com dados.
- OAuth (se configurado).
- Health checks.

---

## 4. Vercel (web)

### Configuração

1. Importe o repositório na Vercel.
2. Root directory: `apps/web` (o `vercel.json` já ajusta install/build a partir da raiz).
3. Framework: Next.js (detectado).
4. Build command: `cd ../.. && npm run build -w @resolvida/shared && npm run build -w @resolvida/web`.
5. Install command: `cd ../.. && npm ci --no-audit --no-fund`.
6. Região: `gru1`.

### Variáveis na Vercel

- `APP_PUBLIC_URL=https://app.resolvida.com`
- `API_INTERNAL_URL=https://api.resolvida.com` (ou URL interna do Railway)
- `JWT_SECRET` (mesmo da API)
- `SESSION_COOKIE_NAME=resolvida_session`
- `NEXT_TELEMETRY_DISABLED=1`

> Configure `JWT_SECRET` na web e na API com o mesmo valor. O build web precisa de `API_INTERNAL_URL` antes de gerar os rewrites.

### Rewrites

`apps/web/next.config.ts`:

```ts
async rewrites() {
  return [{ source: '/v1/:path*', destination: `${apiUrl}/v1/:path*` }];
}
```

Em produção, `API_INTERNAL_URL` deve apontar para a API pública ou para a rede privada, conforme o provedor. O cookie flui no mesmo domínio do web.

---

## 5. Railway (API)

### Passos

1. Crie um projeto e adicione **PostgreSQL** com a extensão `vector` (ou use uma imagem `pgvector/pgvector:pg16`).
2. Adicione **Redis**.
3. Crie um serviço a partir do repositório com `railway.json`.
4. Configure as variáveis da API.
5. Configure o comando de release para migração:

```bash
node node_modules/prisma/build/index.js migrate deploy --schema apps/api/prisma/schema.prisma
```

O `railway.json` atual usa:

```json
{
  "build": { "builder": "DOCKERFILE", "dockerfilePath": "apps/api/Dockerfile" },
  "deploy": {
    "preDeployCommand": ["node node_modules/prisma/build/index.js migrate deploy --schema apps/api/prisma/schema.prisma"],
    "startCommand": "node apps/api/dist/src/main.js",
    "healthcheckPath": "/v1/health",
    "healthcheckTimeout": 120
  }
}
```

### Migração

Opções:

- **Pre-deploy command** com o caminho do schema do monorepo, conforme a configuração acima.
- **Serviço one-off** no deploy.
- **Job de CI** com acesso ao banco de produção (menos recomendado).

Nunca rode `prisma migrate dev` em produção. Nunca use `db push` em produção.

### Seed

A demonstração e o seed são destinados ao ambiente local. O Compose aplica as migrações antes de subir a API e as contas são criadas pelo cadastro.

### Antes de publicar

- Para usar a central com IA, configure `AI_PROVIDER=openai`, `OPENAI_API_KEY` e `OPENAI_MODEL`. Confirme a geração, a continuidade com uma atualização e o comportamento diante de uma falha do provedor. [Referência da OpenAI](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
- Para habilitar cobrança, configure chaves, preços, webhook e portal em modo de teste do Stripe. Exercite checkout, alteração de plano, cancelamento e retomada pelo provedor. [Referência do Stripe](https://docs.stripe.com/api/subscriptions/update)
- Para recuperar contas em produção, valide com o Resend um remetente verificado e a entrega do e-mail. Configure OAuth apenas para os provedores que forem homologados com URLs HTTPS. O login Apple usa um callback POST e depende de cookies seguros.
- Para novos serviços no Railway, configure a imagem, o comando de migração, o comando de inicialização e o health check no ambiente da conta. O Railway está encerrando o suporte ao formato legado `railway.json`. [Orientação do Railway](https://docs.railway.com/config-as-code)

### Escala

- 1 réplica inicial; API stateless permite escalar horizontalmente.
- Health check e `restartPolicyType: ON_FAILURE`.
- Configurar `PORT` e `HOSTNAME=0.0.0.0`.
- Atrás de proxy, `trust proxy` já está habilitado.

---

## 6. AWS (alternativa)

| Componente | Serviço |
| --- | --- |
| API | ECS Fargate + ALB. |
| Banco | RDS PostgreSQL 16 com pgvector (extensão suportada). |
| Redis | ElastiCache. |
| Web | Vercel ou Amplify/CloudFront. |
| Segredos | Secrets Manager / SSM. |
| Logs | CloudWatch. |
| CI/CD | GitHub Actions + ECR. |

Passos essenciais:

1. Criar repositório ECR e push da imagem da API.
2. Task definition com secrets e health check `/v1/health`.
3. Serviço ECS com ALB e autoscaling por CPU/RPS.
4. RDS com backup automático e PITR.
5. Security groups: API → RDS/Redis apenas.
6. Migração como task one-off no deploy.

---

## 7. OAuth — configuração por provedor

### Google

1. Google Cloud Console → APIs & Services → Credentials.
2. OAuth client ID → Web application.
3. Authorized redirect URI: `https://app.resolvida.com/v1/auth/oauth/google/callback`.
4. Escopos: `openid email profile`.
5. Copie `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

### Apple

1. Apple Developer → Certificates, Identifiers & Profiles.
2. Service ID para web (ex.: `app.resolvida.web`).
3. Configure “Sign in with Apple” com o domínio e o redirect.
4. Crie uma Key (ES256) e baixe o `.p8`.
5. Variáveis: `APPLE_CLIENT_ID` (Service ID), `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`.
6. Redirect: `https://app.resolvida.com/v1/auth/oauth/apple/callback`.

### Microsoft

1. Entra ID → App registrations → New registration.
2. Redirect URI (Web): `https://app.resolvida.com/v1/auth/oauth/microsoft/callback`.
3. Certificates & secrets → novo client secret.
4. API permissions: `openid`, `profile`, `email`, `User.Read`.
5. Variáveis: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` (`common` ou tenant específico).

### Teste

```bash
curl -s https://app.resolvida.com/v1/auth/providers | jq
```

Cada provedor deve aparecer com `enabled: true`. Se o botão estiver desabilitado, falta variável ou o redirect não confere.

---

## 8. Banco e migrações

### Primeira subida

```bash
DATABASE_URL=... npx prisma migrate deploy
```

A migração inicial cria todas as tabelas, enums, índices, a extensão `vector` e o índice HNSW.

### Nova migração

```bash
# desenvolvimento
npm run db:migrate

# revisar o SQL gerado em apps/api/prisma/migrations
# produção
npm run db:deploy
```

### Cuidados

- Backup antes de migrações destrutivas.
- Migrações devem ser compatíveis com a versão anterior da API (deploy azul/verde).
- Campos novos: nullable ou default.
- Índices grandes: criar com `CONCURRENTLY` quando possível.
- Seed demo nunca em produção pública.

---

## 9. Observabilidade

### Mínimo para lançar

| Sinal | Onde |
| --- | --- |
| Health | `/v1/health` + uptime monitor. |
| Logs da API | Railway/AWS, retenção 30 dias. |
| Erros 5xx | Sentry (a instrumentar). |
| Latência p95 | APM ou logs. |
| Funil de produto | PostHog (a instrumentar). |
| Custo de IA | `AIAnalysis` agregado por workspace. |
| Fila/cron | Logs do `BriefingCron`. |

### Alertas recomendados

- API 5xx > 1% por 5 min.
- p95 do dashboard > 2 s por 10 min.
- Health check falhando.
- Banco com conexões > 80%.
- Cron sem sucesso por 2 dias.
- Orçamento de IA estourado em > 10% dos workspaces.
- Taxa de erro OAuth > 5%.

### Logs

- Nunca logar tokens, senhas, cookies ou payload financeiro completo.
- `requestId` correlaciona log e resposta.
- Em produção, `logger` do Nest com níveis `error`, `warn`, `log`.

---

## 10. Runbook

### API fora

1. Verificar health check e logs.
2. Confirmar status do banco e do Redis.
3. Reiniciar o serviço.
4. Se persistir, rollback para a imagem anterior.
5. Comunicar incidente se > 15 min.

### Banco indisponível

1. Health retorna 503.
2. Verificar conexões e disco.
3. Restaurar snapshot/PITR se necessário.
4. Não reiniciar em loop; investigar causa.

### Migração falhou

1. O deploy deve parar.
2. Ler o erro e o SQL.
3. Corrigir em nova migração; nunca editar uma migração já aplicada.
4. Restaurar backup se houver corrupção.

### OAuth quebrado

1. Verificar `/auth/providers`.
2. Conferir redirect URI e secrets.
3. Testar em janela anônima.
4. Desabilitar o provedor e manter demo/e-mail como fallback temporário.

### IA fora ou caro

1. Trocar `AI_PROVIDER=mock`.
2. Reduzir `AI_DAILY_TOKEN_BUDGET`.
3. O produto continua determinístico.
4. Investigar latência/custo no `AIAnalysis`.

### Vazamento suspeito

1. Revogar `JWT_SECRET` (invalida sessões).
2. Revogar chaves OAuth/OpenAI.
3. Isolar o banco.
4. Seguir [09 — Segurança e LGPD](09-security-lgpd.md).

---

## 11. Rollback

- **Web:** Vercel mantém deployments; promover o anterior.
- **API:** reverter para a imagem/tag anterior no Railway/ECS.
- **Banco:** migrações devem ser compatíveis; se não, restaurar backup.
- **Feature flag:** desligar IA, cron ou demo sem novo deploy.

Rollback de código não desfaz dados. Planeje migrações reversíveis ou com período de compatibilidade.

---

## 12. Checklist de primeiro deploy

- [ ] `.env` de produção com segredos fortes.
- [ ] `COOKIE_SECURE=true` e `NODE_ENV=production`.
- [ ] `AUTH_DEMO_ENABLED=false` (ou consciente).
- [ ] Banco com pgvector e migração aplicada.
- [ ] Redis conectado (ou fallback aceito).
- [ ] `APP_PUBLIC_URL` e `API_INTERNAL_URL` corretos.
- [ ] Redirect URIs dos provedores conferem.
- [ ] Health check verde.
- [ ] Login demo/OAuth testado.
- [ ] Dashboard com dados reais ou seed controlado.
- [ ] Backup e restore testados.
- [ ] Monitoramento e alertas ativos.
- [ ] Política de privacidade e termos publicados.
- [ ] Exportação/exclusão de dados disponíveis.
- [ ] Runbook acessível ao time.

---

## 13. Custos iniciais (referência)

| Item | Faixa mensal |
| --- | --- |
| Vercel Pro | US$ 20 |
| Railway (API + Postgres + Redis) | US$ 25–80 |
| OpenAI (baixo volume) | US$ 20–100 |
| Domínio | ~US$ 12/ano |
| Sentry/PostHog | Free tier |
| **Total** | **US$ 70–220/mês** |

Em AWS, o custo base tende a ser maior (ALB, RDS, ElastiCache), mas com mais controle e compliance.
