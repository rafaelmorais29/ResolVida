import 'reflect-metadata';
import { execFile } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '../src/common/prisma/prisma.module';
import { configureHttp } from '../src/config/http';
import { AuthService } from '../src/modules/auth/auth.service';

jest.setTimeout(90_000);

let db: PGlite;
let socket: PGLiteSocketServer;
let app: NestExpressApplication;
const webhookSecret = 'whsec_' + randomUUID();

beforeAll(async () => {
  db = await PGlite.create({ extensions: { vector } });
  socket = new PGLiteSocketServer({ db, port: 0, maxConnections: 12 });
  await socket.start();
  Object.assign(process.env, {
    DATABASE_URL:
      'postgresql://postgres:postgres@' + socket.getServerConn() + '/postgres?pgbouncer=true',
    JWT_SECRET: randomUUID() + randomUUID(),
    NODE_ENV: 'test',
    CACHE_DISABLED: 'true',
    BRIEFING_CRON_ENABLED: 'false',
    AUTH_DEMO_ENABLED: 'false',
    AUTH_DEV_EXPOSE_RESET: 'true',
    APP_PUBLIC_URL: 'http://localhost:3000',
    COOKIE_SECURE: 'false',
    AI_PROVIDER: 'mock',
    STRIPE_SECRET_KEY: '',
    STRIPE_WEBHOOK_SECRET: webhookSecret,
    RESEND_API_KEY: '',
  });
  const schema = resolve(__dirname, '../prisma/schema.prisma');
  await promisify(execFile)(
    process.execPath,
    [require.resolve('prisma/build/index.js'), 'migrate', 'deploy', '--schema', schema],
    { env: { ...process.env } },
  );
  const { AppModule } = await import('../src/app.module');
  app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: false,
    rawBody: true,
    abortOnError: false,
  });
  configureHttp(app);
  await app.init();
});

afterAll(async () => {
  await app?.close();
  await socket?.stop();
  await db?.close();
});

const api = () => request(app.getHttpServer());
const password = 'teste-de-integracao-123';

function sessionCookie(response: { headers: Record<string, unknown> }) {
  const header = response.headers['set-cookie'];
  const cookie = Array.isArray(header) && typeof header[0] === 'string' && header[0].split(';')[0];
  if (!cookie) throw new Error('A API não retornou o cookie da sessão.');
  return cookie;
}

async function newAccount(name: string) {
  const email = randomUUID() + '@example.test';
  const response = await api()
    .post('/v1/auth/register')
    .send({ name, email, password })
    .expect(201);
  return { ...response.body.user, email, cookie: sessionCookie(response) };
}

test('cadastro, onboarding, isolamento por pessoa, plano persistente e Prioridades funcionam juntos', async () => {
  await api().get('/v1/health').expect(200);
  await api().get('/v1/problems').expect(401);
  const owner = await newAccount('Pessoa A');
  const peer = await newAccount('Pessoa B');

  await api()
    .post('/v1/onboarding')
    .set('Cookie', owner.cookie)
    .send({
      name: 'Pessoa A',
      biggestConcern: 'Organizar estudos',
      primaryGoal: 'Preparar apresentação',
      monthlyIncome: 0,
      hasDebt: false,
    })
    .expect(201);
  await api().get('/v1/dashboard').set('Cookie', owner.cookie).expect(200);

  const payload = {
    title: 'Preparar apresentação',
    description: 'Tenho cinco dias para preparar uma apresentação de dez minutos.',
  };
  await api()
    .post('/v1/problems')
    .set('Cookie', owner.cookie)
    .set('Origin', 'https://invalid.example.test')
    .send(payload)
    .expect(403);
  await api()
    .post('/v1/problems')
    .set('Cookie', owner.cookie)
    .send({ ...payload, userId: peer.userId })
    .expect(400);
  await api()
    .post('/v1/problems')
    .set('Cookie', owner.cookie)
    .send({ ...payload, description: '    ' })
    .expect(400);
  const { body: problem } = await api()
    .post('/v1/problems')
    .set('Cookie', owner.cookie)
    .send(payload)
    .expect(201);
  const path = '/v1/problems/' + problem.id;

  await api().get(path).set('Cookie', peer.cookie).expect(404);
  await app.get(PrismaService).workspaceMember.create({
    data: { workspaceId: owner.workspaceId, userId: peer.userId, role: 'MEMBER' },
  });
  const switched = await api()
    .post('/v1/auth/workspace')
    .set('Cookie', peer.cookie)
    .send({ workspaceId: owner.workspaceId })
    .expect(200);
  const peerCookie = sessionCookie(switched);
  await api()
    .get('/v1/problems')
    .set('Cookie', peerCookie)
    .expect(200, { items: [], aiAvailable: false });
  await api().get(path).set('Cookie', peerCookie).expect(404);
  await api().patch(path).set('Cookie', peerCookie).send({ status: 'resolved' }).expect(404);
  await api().delete(path).set('Cookie', peerCookie).expect(404);
  const peerExport = await api().get('/v1/users/me/export').set('Cookie', peerCookie).expect(200);
  expect(peerExport.body.problems).toEqual([]);
  await app.get(PrismaService).workspaceMember.update({
    where: { workspaceId_userId: { workspaceId: owner.workspaceId, userId: peer.userId } },
    data: { role: 'VIEWER' },
  });
  await api().get('/v1/tasks').set('Cookie', peerCookie).expect(200);
  await api()
    .post('/v1/tasks')
    .set('Cookie', peerCookie)
    .send({ title: 'Escrita em espaço compartilhado' })
    .expect(403);

  await api()
    .post(path + '/notes')
    .set('Cookie', owner.cookie)
    .send({ message: 'Já revisei o roteiro.' })
    .expect(201);
  await api()
    .post(path + '/advice')
    .set('Cookie', owner.cookie)
    .expect(503);
  const { body: plan } = await api()
    .post(path + '/steps')
    .set('Cookie', owner.cookie)
    .send({ title: 'Ensaiar com cronômetro' })
    .expect(201);
  const step = path + '/steps/' + plan.steps[0].id;
  await api().patch(step).set('Cookie', owner.cookie).send({ status: 'done' }).expect(200);
  await api()
    .post(step + '/task')
    .set('Cookie', owner.cookie)
    .expect(409);
  await api().patch(step).set('Cookie', owner.cookie).send({ status: 'pending' }).expect(200);

  const { body: connected } = await api()
    .post(step + '/task')
    .set('Cookie', owner.cookie)
    .expect(201);
  const taskId = connected.steps[0].taskId;
  const repeated = await api()
    .post(step + '/task')
    .set('Cookie', owner.cookie)
    .expect(201);
  expect(repeated.body.steps[0].taskId).toBe(taskId);
  const { body: tasks } = await api().get('/v1/tasks').set('Cookie', owner.cookie).expect(200);
  expect(
    tasks.filter((task: { title: string }) => task.title === 'Ensaiar com cronômetro'),
  ).toHaveLength(1);
  await api()
    .patch('/v1/tasks/' + taskId)
    .set('Cookie', owner.cookie)
    .send({ status: 'DONE' })
    .expect(200);
  const { body: saved } = await api().get(path).set('Cookie', owner.cookie).expect(200);
  expect(saved.turns.map((turn: { message: string }) => turn.message)).toEqual([
    'Já revisei o roteiro.',
  ]);
  expect(saved.steps[0].task.status).toBe('DONE');

  await api().patch(path).set('Cookie', owner.cookie).send({ status: 'resolved' }).expect(200);
  await api()
    .post(path + '/notes')
    .set('Cookie', owner.cookie)
    .send({ message: 'Fechado' })
    .expect(409);
  await api().patch(path).set('Cookie', owner.cookie).send({ status: 'open' }).expect(200);
  const exported = await api().get('/v1/users/me/export').set('Cookie', owner.cookie).expect(200);
  expect(exported.body.problems[0].id).toBe(problem.id);
  expect(JSON.stringify(exported.body)).not.toContain('passwordHash');

  await api().delete(path).set('Cookie', owner.cookie).expect(200);
  await api().get(path).set('Cookie', owner.cookie).expect(404);
  const { body: remaining } = await api().get('/v1/tasks').set('Cookie', owner.cookie).expect(200);
  expect(remaining.some((task: { id: string }) => task.id === taskId)).toBe(true);
});

test('recuperação de senha de uso único revoga a sessão anterior', async () => {
  const account = await newAccount('Outra pessoa');
  const recovery = await api()
    .post('/v1/auth/forgot-password')
    .send({ email: account.email })
    .expect(200);
  const token = new URL(recovery.body.devResetUrl).searchParams.get('token');
  const replacement = 'senha-alterada-no-teste-456';
  const renewed = await api()
    .post('/v1/auth/reset-password')
    .send({ token, password: replacement })
    .expect(200);
  const newCookie = sessionCookie(renewed);
  await api().post('/v1/auth/reset-password').send({ token, password }).expect(400);
  await api().get('/v1/auth/session').set('Cookie', account.cookie).expect(401);
  await expect(app.get(AuthService).createSession(account.userId, account.workspaceId, 0)).rejects.toThrow('A credencial mudou');
  await api().get('/v1/auth/session').set('Cookie', newCookie).expect(200);
  await api().post('/v1/auth/login').send({ email: account.email, password }).expect(401);
  await api()
    .post('/v1/auth/login')
    .send({ email: account.email, password: replacement })
    .expect(200);
  await api()
    .post('/v1/users/me/delete')
    .set('Cookie', newCookie)
    .send({ confirmation: 'EXCLUIR', password: replacement })
    .expect(200);
  await api().get('/v1/auth/session').set('Cookie', newCookie).expect(401);
});

test('assinatura de teste expira e não pode ser iniciada de novo', async () => {
  const account = await newAccount('Teste de assinatura');
  await api().post('/v1/billing/trial').set('Cookie', account.cookie).expect(200);
  const current = await api().get('/v1/billing').set('Cookie', account.cookie).expect(200);
  expect(current.body.status).toBe('trialing');
  await app.get(PrismaService).workspace.update({
    where: { id: account.workspaceId },
    data: { trialEndsAt: new Date(Date.now() - 60_000) },
  });
  const expired = await api().get('/v1/billing').set('Cookie', account.cookie).expect(200);
  expect(expired.body.plan).toBe('FREE');
  expect(expired.body.trialUsed).toBe(true);
  await api().post('/v1/billing/trial').set('Cookie', account.cookie).expect(400);
});

test('webhook assinado registra uma transição de cobrança uma única vez', async () => {
  const user = await newAccount('Pessoa pagante');
  const eventId = 'evt_' + randomUUID();
  const subscriptionId = 'sub_' + randomUUID();
  const send = (id: string, type: string, object: object) => {
    const body = JSON.stringify({ id, type, data: { object } });
    const now = Math.floor(Date.now() / 1000);
    const signature = createHmac('sha256', webhookSecret)
      .update(now + '.' + body)
      .digest('hex');
    return api()
      .post('/v1/billing/webhook')
      .set('Stripe-Signature', 't=' + now + ',v1=' + signature)
      .set('Content-Type', 'application/json')
      .send(body);
  };
  const metadata = { workspaceId: user.workspaceId, plan: 'PRO' };
  const checkout = {
    metadata,
    payment_status: 'paid',
    subscription: subscriptionId,
    customer: 'customer_example',
  };
  await send(eventId, 'checkout.session.completed', checkout).expect(200, { received: true });
  await send(eventId, 'checkout.session.completed', checkout).expect(200, {
    received: true,
    duplicate: true,
  });
  await send('evt_' + randomUUID(), 'customer.subscription.deleted', {
    metadata,
    id: 'sub_old',
  }).expect(200);
  const active = await api().get('/v1/billing').set('Cookie', user.cookie).expect(200);
  expect(active.body.plan).toBe('PRO');
  expect(
    active.body.history.filter(
      (entry: { type: string }) => entry.type === 'checkout.session.completed',
    ),
  ).toHaveLength(1);
  await send('evt_' + randomUUID(), 'customer.subscription.deleted', {
    metadata,
    id: subscriptionId,
  }).expect(200);
  const ended = await api().get('/v1/billing').set('Cookie', user.cookie).expect(200);
  expect(ended.body.plan).toBe('FREE');
});
