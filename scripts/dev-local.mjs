#!/usr/bin/env node
/**
 * ResolVida — ambiente local zero-config.
 *
 * Sobe um PostgreSQL real em WASM (PGlite) com pgvector, aplica as migrations,
 * semeia a conta de demonstração e inicia shared + API + web.
 *
 * Requisitos: Node >= 22 e `npm install` já executado.
 * Não precisa de Docker nem de PostgreSQL instalado.
 *
 * Uso:
 *   npm run dev              # banco local + serviços
 *   npm run dev -- --setup-only   # só prepara o banco (migrations + seed)
 *
 * Variáveis opcionais:
 *   PGLITE_PORT      porta TCP do banco local (default: 55432)
 *   PGLITE_DATA_DIR  diretório de dados (default: .data/pglite)
 *   API_PORT         porta da API (default: 4000)
 *   WEB_PORT         porta do web (default: 3000)
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
if (existsSync(envFile)) loadEnvFile(envFile);
const setupOnly = process.argv.includes('--setup-only');

const pglitePort = Number(process.env.PGLITE_PORT ?? 55432);
const apiPort = Number(process.env.API_PORT ?? 4000);
const webPort = Number(process.env.WEB_PORT ?? 3000);
const dataDir = path.resolve(root, process.env.PGLITE_DATA_DIR ?? '.data/pglite');
// `pgbouncer=true` desativa prepared statements nomeados do Prisma. O PGlite
// multiplexa as conexões TCP em um único backend, então nomes como "s0"
// colidiriam entre conexões sem esse parâmetro.
const databaseUrl =
  process.env.RESOLVIDA_LOCAL_DATABASE_URL ??
  `postgresql://postgres:postgres@127.0.0.1:${pglitePort}/postgres?pgbouncer=true`;

const pgliteServer = path.join(
  root,
  'node_modules',
  '@electric-sql',
  'pglite-socket',
  'dist',
  'scripts',
  'server.js',
);

const childEnv = {
  ...process.env,
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  DATABASE_URL: databaseUrl,
  APP_PUBLIC_URL: process.env.APP_PUBLIC_URL ?? `http://localhost:${webPort}`,
  API_INTERNAL_URL: process.env.API_INTERNAL_URL ?? `http://localhost:${apiPort}`,
  JWT_SECRET: process.env.JWT_SECRET ?? 'dev-only-change-me-to-a-64-char-random-string',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '30d',
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME ?? 'resolvida_session',
  COOKIE_SECURE: process.env.COOKIE_SECURE ?? 'false',
  AUTH_DEMO_ENABLED: process.env.AUTH_DEMO_ENABLED ?? 'true',
  AI_PROVIDER: process.env.AI_PROVIDER ?? 'mock',
  CACHE_DISABLED: process.env.CACHE_DISABLED ?? 'true',
  BRIEFING_CRON_ENABLED: process.env.BRIEFING_CRON_ENABLED ?? 'false',
  PORT: String(apiPort),
};

const log = (message) => console.log(`\x1b[36m[local]\x1b[0m ${message}`);
const fail = (message) => {
  console.error(`\x1b[31m[local]\x1b[0m ${message}`);
  process.exitCode = 1;
};

function run(command, args, options = {}) {
  const useShell = process.platform === 'win32' && /\.cmd$/i.test(command);
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: childEnv,
      stdio: 'inherit',
      shell: useShell,
      ...options,
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

function waitForPort(port, timeoutMs = 30_000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect({ port, host: '127.0.0.1' });
      socket.once('connect', () => {
        socket.destroy();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error(`O banco local não abriu a porta ${port} em ${timeoutMs / 1000}s.`));
          return;
        }
        setTimeout(attempt, 250);
      });
    };
    attempt();
  });
}

async function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function ensureSharedBuilt() {
  const entry = path.join(root, 'packages', 'shared', 'dist', 'index.js');
  if (existsSync(entry)) return;
  log('compilando @resolvida/shared…');
  await run(process.platform === 'win32' ? 'npm.cmd' : 'npm', [
    'run',
    'build',
    '-w',
    '@resolvida/shared',
  ]);
}

async function main() {
  if (!existsSync(pgliteServer)) {
    throw new Error(
      'Dependências não instaladas. Rode `npm install` na raiz do projeto antes de `npm run dev`.',
    );
  }

  await mkdir(dataDir, { recursive: true });
  await ensureSharedBuilt();

  if (await isPortInUse(pglitePort)) {
    throw new Error(
      `A porta ${pglitePort} já está em uso. Feche o outro processo ou use PGLITE_PORT=outra-porta.`,
    );
  }

  log(`iniciando PostgreSQL local (PGlite) em 127.0.0.1:${pglitePort}`);
  log(`dados em ${path.relative(root, dataDir) || dataDir}`);

  const server = spawn(
    process.execPath,
    [
      pgliteServer,
      `--db=${dataDir}`,
      `--port=${pglitePort}`,
      '-e',
      '@electric-sql/pglite-pgvector:vector',
      '--max-connections=10',
    ],
    { cwd: root, env: childEnv, stdio: 'inherit' },
  );

  const cleanup = () => {
    if (!server.killed) server.kill();
  };
  process.once('exit', cleanup);

  await waitForPort(pglitePort);
  log('banco pronto; aplicando migrations…');

  await run(process.execPath, [
    path.join(root, 'node_modules', 'prisma', 'build', 'index.js'),
    'migrate',
    'deploy',
    '--schema',
    path.join('apps', 'api', 'prisma', 'schema.prisma'),
  ]);

  log('gerando Prisma Client…');
  await run(process.execPath, [
    path.join(root, 'node_modules', 'prisma', 'build', 'index.js'),
    'generate',
    '--schema',
    path.join('apps', 'api', 'prisma', 'schema.prisma'),
  ]);

  if (childEnv.NODE_ENV !== 'production' && childEnv.AUTH_DEMO_ENABLED === 'true') {
    log('semeando a conta de demonstração…');
    await run(process.execPath, [
      path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'),
      path.join('apps', 'api', 'prisma', 'seed.ts'),
    ]);
  }

  if (setupOnly) {
    log('banco preparado. Encerrando (--setup-only).');
    cleanup();
    return;
  }

  log('iniciando shared, API e web…');
  log(`web: http://localhost:${webPort}  ·  API: http://localhost:${apiPort}/v1  ·  docs: http://localhost:${apiPort}/docs`);
  if (childEnv.AUTH_DEMO_ENABLED === 'true' && childEnv.NODE_ENV !== 'production') {
    log('login de teste: demo@resolvida.app / resolvida-demo');
  }

  const concurrently = path.join(
    root,
    'node_modules',
    'concurrently',
    'dist',
    'bin',
    'concurrently.js',
  );

  const dev = spawn(
    process.execPath,
    [
      concurrently,
      '-n',
      'shared,api,web',
      '-c',
      'magenta,cyan,green',
      '--kill-others-on-fail',
      'npm run dev -w @resolvida/shared',
      'npm run dev -w @resolvida/api',
      `npm run dev -w @resolvida/web -- --port ${webPort}`,
    ],
    { cwd: root, env: childEnv, stdio: 'inherit' },
  );

  const shutdown = () => {
    if (!dev.killed) dev.kill();
    cleanup();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  dev.on('exit', (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
