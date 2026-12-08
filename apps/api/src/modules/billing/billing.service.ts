import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import {
  PLAN_LIMITS,
  PLAN_PRICING,
  addDays,
  isPaidPlan,
  normalizePlan,
  priceFor,
  resolveRenewal,
  type BillingCycleId,
  type PaidPlan,
  type Plan,
} from '@resolvida/shared';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { isUUID } from 'class-validator';
import { PrismaService } from '../../common/prisma/prisma.module';
import type { SessionUser } from '../auth/current-user.decorator';
import { buildPriceCatalog, isStripeReady, lookupPrice } from './billing.pricing';
import type { CheckoutDto } from './billing.dto';

type StripeObject = Record<string, any>;

interface StripeEvent {
  id: string;
  type: string;
  data: { object: StripeObject };
}

const BILLING_ROLES = new Set(['OWNER', 'ADMIN']);

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private read(key: string): string | undefined {
    return this.config.get<string>(key);
  }

  private get catalog() {
    return buildPriceCatalog((key) => this.read(key));
  }

  private get stripeReady(): boolean {
    return isStripeReady(this.read('STRIPE_SECRET_KEY'), this.catalog);
  }

  private get mode(): 'stripe' | 'mock' | 'unavailable' {
    if (this.stripeReady) return 'stripe';
    return this.read('NODE_ENV') !== 'production' && !this.read('STRIPE_SECRET_KEY') ? 'mock' : 'unavailable';
  }

  private get webUrl(): string {
    return (this.read('APP_PUBLIC_URL') ?? 'http://localhost:3000').replace(/\/$/, '');
  }

  private assertCanManage(user: SessionUser) {
    if (!BILLING_ROLES.has(user.role)) {
      throw new ForbiddenException({
        message: 'Apenas o proprietário ou um administrador do workspace pode alterar o plano.',
        code: 'BILLING_FORBIDDEN',
      });
    }
  }

  async state(workspaceId: string, role = 'OWNER') {
    const [workspace, history] = await Promise.all([
      this.prisma.workspace.findUnique({ where: { id: workspaceId } }),
      this.prisma.billingEvent.findMany({
        where: { workspaceId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);
    if (!workspace) throw new BadRequestException('Workspace não encontrado.');
    return this.serialize(workspace, history, role);
  }

  private serialize(
    workspace: {
      plan: Plan;
      billingProvider: string | null;
      billingCycle: string | null;
      planRenewsAt: Date | null;
      trialEndsAt: Date | null;
      trialUsedAt: Date | null;
      cancelAtPeriodEnd: boolean;
    },
    history: Array<{
      id: string;
      type: string;
      provider: string;
      amount: unknown;
      currency: string;
      createdAt: Date;
    }>,
    role: string,
  ) {
    const now = new Date();
    const trialActive =
      workspace.billingProvider === 'trial' &&
      Boolean(workspace.trialEndsAt) &&
      workspace.trialEndsAt! > now;

    const status =
      workspace.plan === 'FREE'
        ? 'free'
        : workspace.cancelAtPeriodEnd
          ? 'canceling'
          : trialActive
            ? 'trialing'
            : 'active';

    return {
      plan: workspace.plan,
      planName: PLAN_PRICING[workspace.plan].name,
      provider: workspace.billingProvider,
      cycle: workspace.billingCycle,
      status,
      mode: this.mode,
      canManage: BILLING_ROLES.has(role),
      renewsAt: workspace.planRenewsAt,
      trialEndsAt: workspace.trialEndsAt,
      trialUsed: Boolean(workspace.trialUsedAt),
      trialDays: PLAN_PRICING.PRO.trialDays,
      cancelAtPeriodEnd: workspace.cancelAtPeriodEnd,
      limits: PLAN_LIMITS[workspace.plan],
      pricing: PLAN_PRICING,
      history: history.map((event) => ({
        id: event.id,
        type: event.type,
        provider: event.provider,
        amount: event.amount === null ? null : Number(event.amount),
        currency: event.currency,
        createdAt: event.createdAt,
      })),
    };
  }

  async checkout(user: SessionUser, dto: CheckoutDto) {
    this.assertCanManage(user);
    if (!isPaidPlan(dto.plan)) {
      throw new BadRequestException('Escolha um plano pago para continuar.');
    }
    const plan = dto.plan as PaidPlan;
    const cycle = dto.cycle as BillingCycleId;

    if (!this.stripeReady) {
      if (this.mode !== 'mock') throw new ServiceUnavailableException('A contratação está indisponível no momento.');
      await this.applyMockPlan(user, plan, cycle);
      return { mode: 'mock', url: `/assinar/sucesso?mock=1&plan=${plan}` };
    }

    const workspace = await this.prisma.workspace.findUniqueOrThrow({ where: { id: user.workspaceId } });
    if (workspace.billingProvider === 'stripe' && workspace.billingSubscriptionId) return this.portal(user);

    const priceId = this.read(`STRIPE_PRICE_${plan}_${cycle}`);
    if (!priceId) {
      throw new ServiceUnavailableException({
        message: `O preço ${plan} ${cycle} ainda não foi configurado no Stripe.`,
        code: 'BILLING_PRICE_MISSING',
      });
    }

    const session = await this.stripeRequest('/checkout/sessions', {
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: user.workspaceId,
      'metadata[workspaceId]': user.workspaceId,
      'metadata[plan]': plan,
      'metadata[cycle]': cycle,
      'subscription_data[metadata][workspaceId]': user.workspaceId,
      'subscription_data[metadata][plan]': plan,
      'subscription_data[metadata][cycle]': cycle,
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': 1,
      success_url: `${this.webUrl}/assinar/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${this.webUrl}/assinar/${plan.toLowerCase()}?cancelado=1`,
      allow_promotion_codes: 'true',
    });

    return { mode: 'stripe', url: session.url as string, id: session.id as string };
  }

  async startTrial(user: SessionUser) {
    this.assertCanManage(user);
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: user.workspaceId },
    });
    if (!workspace) throw new BadRequestException('Workspace não encontrado.');
    if (workspace.trialUsedAt) {
      throw new BadRequestException({
        message: 'O período de teste deste workspace já foi utilizado.',
        code: 'TRIAL_USED',
      });
    }
    if (workspace.plan !== 'FREE') {
      throw new BadRequestException({
        message: 'Você já tem um plano ativo. Gerencie a assinatura atual.',
        code: 'TRIAL_NOT_AVAILABLE',
      });
    }

    const now = new Date();
    const trialEndsAt = addDays(now, PLAN_PRICING.PRO.trialDays);
    const updated = await this.prisma.workspace.updateMany({
      where: { id: user.workspaceId, plan: 'FREE', trialUsedAt: null },
      data: {
        plan: 'PRO',
        billingProvider: 'trial',
        billingCycle: 'MONTHLY',
        trialUsedAt: now,
        trialEndsAt,
        planRenewsAt: trialEndsAt,
        cancelAtPeriodEnd: false,
      },
    });
    if (!updated.count) throw new BadRequestException('O período de teste já foi utilizado ou há um plano ativo.');
    await this.record(user.workspaceId, 'trial.started', {
      provider: 'trial',
      amount: 0,
      payload: { plan: 'PRO', trialEndsAt: trialEndsAt.toISOString() },
    });
    const state = await this.state(user.workspaceId, user.role);
    return { ...state, workspacePlan: state.plan };
  }

  async cancel(user: SessionUser) {
    this.assertCanManage(user);
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: user.workspaceId },
    });
    if (!workspace) throw new BadRequestException('Workspace não encontrado.');
    if (workspace.plan === 'FREE') {
      throw new BadRequestException({
        message: 'Você já está no plano Free.',
        code: 'ALREADY_FREE',
      });
    }

    const keepUntilRenewal = workspace.billingProvider === 'stripe';

    if (keepUntilRenewal) {
      await this.setStripeCancellation(workspace.billingSubscriptionId, true);
      await this.prisma.workspace.update({
        where: { id: user.workspaceId },
        data: { cancelAtPeriodEnd: true },
      });
      await this.record(user.workspaceId, 'subscription.cancel_scheduled', {
        provider: workspace.billingProvider ?? 'manual',
        amount: null,
        payload: { renewsAt: workspace.planRenewsAt?.toISOString() ?? null },
      });
    } else {
      await this.downgrade(user.workspaceId, 'subscription.cancelled');
    }

    return this.state(user.workspaceId, user.role);
  }

  async resume(user: SessionUser) {
    this.assertCanManage(user);
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: user.workspaceId },
    });
    if (!workspace) throw new BadRequestException('Workspace não encontrado.');
    if (workspace.plan === 'FREE' || !workspace.cancelAtPeriodEnd) {
      throw new BadRequestException({
        message: 'Não há cancelamento pendente para reverter.',
        code: 'NOTHING_TO_RESUME',
      });
    }
    if (workspace.billingProvider === 'stripe') {
      await this.setStripeCancellation(workspace.billingSubscriptionId, false);
    }
    await this.prisma.workspace.update({
      where: { id: user.workspaceId },
      data: { cancelAtPeriodEnd: false },
    });
    await this.record(user.workspaceId, 'subscription.resumed', {
      provider: workspace.billingProvider ?? 'manual',
      amount: null,
      payload: {},
    });
    return this.state(user.workspaceId, user.role);
  }

  async portal(user: SessionUser) {
    this.assertCanManage(user);
    if (!this.stripeReady) {
      if (this.mode !== 'mock') throw new ServiceUnavailableException('O portal de cobrança está indisponível.');
      return { mode: 'mock', url: '/perfil' };
    }
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: user.workspaceId },
    });
    if (!workspace?.billingCustomerId) {
      throw new BadRequestException({
        message: 'Ainda não há uma assinatura paga vinculada a este workspace.',
        code: 'NO_BILLING_CUSTOMER',
      });
    }
    const session = await this.stripeRequest('/billing_portal/sessions', {
      customer: workspace.billingCustomerId,
      return_url: `${this.webUrl}/perfil`,
    });
    return { mode: 'stripe', url: session.url as string };
  }

  private async applyMockPlan(user: SessionUser, plan: PaidPlan, cycle: BillingCycleId) {
    const now = new Date();
    await this.prisma.workspace.update({
      where: { id: user.workspaceId },
      data: {
        plan,
        billingProvider: 'mock',
        billingCycle: cycle,
        billingSubscriptionId: `mock_${randomUUID()}`,
        planRenewsAt: resolveRenewal(now, cycle),
        trialEndsAt: null,
        cancelAtPeriodEnd: false,
      },
    });
    await this.record(user.workspaceId, 'subscription.activated', {
      provider: 'mock',
      amount: priceFor(plan, cycle),
      payload: { plan, cycle, mock: true },
    });
  }

  private async downgrade(
    workspaceId: string,
    type: string,
    client: Prisma.TransactionClient = this.prisma,
    subscriptionId?: string,
  ) {
    const result = await client.workspace.updateMany({
      where: { id: workspaceId, ...(subscriptionId ? { billingSubscriptionId: subscriptionId } : {}) },
      data: {
        plan: 'FREE',
        billingProvider: null,
        billingCycle: null,
        planRenewsAt: null,
        trialEndsAt: null,
        cancelAtPeriodEnd: false,
        billingSubscriptionId: null,
      },
    });
    if (result.count) {
      await this.record(workspaceId, type, {
        provider: 'internal',
        amount: null,
        payload: { plan: 'FREE' },
      }, client);
    }
  }

  private async record(
    workspaceId: string,
    type: string,
    input: { provider: string; amount: number | null; payload: Prisma.InputJsonValue },
    client: Prisma.TransactionClient = this.prisma,
  ) {
    await client.billingEvent.create({
      data: {
        workspaceId,
        provider: input.provider,
        type,
        amount: input.amount,
        payload: input.payload,
      },
    });
    await client.auditEvent.create({
      data: {
        workspaceId,
        action: `billing.${type}`,
        resource: 'workspace',
        resourceId: workspaceId,
        metadata: input.payload,
      },
    });
  }

  private async setStripeCancellation(subscriptionId: string | null, cancel: boolean) {
    if (!subscriptionId || !this.read('STRIPE_SECRET_KEY')) {
      throw new ServiceUnavailableException('O provedor de cobrança está indisponível.');
    }
    await this.stripeRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      cancel_at_period_end: String(cancel),
    });
  }

  private async stripeRequest(path: string, params: Record<string, string | number>) {
    const body = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) body.set(key, String(value));
    const response = await fetch(`https://api.stripe.com/v1${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.read('STRIPE_SECRET_KEY')}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    const payload = (await response.json().catch(() => ({}))) as StripeObject & {
      error?: { message?: string };
    };
    if (!response.ok) {
      this.logger.error(`Stripe retornou status ${response.status}.`);
      throw new ServiceUnavailableException({
        message:
          'O provedor de pagamento não concluiu a operação. Tente novamente em instantes.',
        code: 'BILLING_PROVIDER_ERROR',
      });
    }
    return payload;
  }

  verifyWebhook(rawBody: Buffer | undefined, signature: string | undefined): StripeEvent {
    const secret = this.read('STRIPE_WEBHOOK_SECRET');
    if (!secret) {
      throw new ServiceUnavailableException('Webhook de cobrança não configurado.');
    }
    if (!rawBody || !signature) {
      throw new BadRequestException('Assinatura do webhook ausente.');
    }

    const parts = signature.split(',').reduce<Record<string, string[]>>((acc, part) => {
      const [key, value] = part.split('=');
      if (key && value) acc[key] = [...(acc[key] ?? []), value];
      return acc;
    }, {});
    const timestamp = parts.t?.[0];
    const signatures = parts.v1 ?? [];
    if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) {
      throw new BadRequestException('Assinatura do webhook inválida.');
    }
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
      throw new BadRequestException('Webhook expirado.');
    }

    const expected = createHmac('sha256', secret)
      .update(`${timestamp}.${rawBody.toString('utf8')}`)
      .digest('hex');
    const expectedBuffer = Buffer.from(expected, 'utf8');
    const valid = signatures.some((candidate) => {
      const candidateBuffer = Buffer.from(candidate, 'utf8');
      return (
        candidateBuffer.length === expectedBuffer.length &&
        timingSafeEqual(candidateBuffer, expectedBuffer)
      );
    });
    if (!valid) throw new BadRequestException('Assinatura do webhook não confere.');

    try {
      const event = JSON.parse(rawBody.toString('utf8')) as StripeEvent | null;
      if (!event || typeof event.id !== 'string' || typeof event.type !== 'string' ||
        !event.data?.object || typeof event.data.object !== 'object' || Array.isArray(event.data.object)) {
        throw new Error('invalid webhook shape');
      }
      return event;
    } catch {
      throw new BadRequestException('Payload do webhook inválido.');
    }
  }

  async handleWebhook(rawBody: Buffer | undefined, signature: string | undefined) {
    const event = this.verifyWebhook(rawBody, signature);
    const object = event.data.object;
    const workspaceId = await this.resolveWorkspaceId(object);
    if (!workspaceId || !isUUID(workspaceId)) return { received: true };
    const eventKey = { provider: 'stripe', externalId: event.id };
    try {
      await this.prisma.$transaction(async (tx) => {
        const workspace = await tx.workspace.findUnique({
          where: { id: workspaceId, deletedAt: null },
          select: { id: true },
        });
        if (!workspace) return;
        await tx.billingEvent.create({
          data: {
            ...eventKey,
            workspaceId,
            type: event.type,
            amount: typeof object.amount_paid === 'number' ? object.amount_paid / 100 : null,
            currency: typeof object.currency === 'string' ? object.currency.toUpperCase() : 'BRL',
          },
        });
        switch (event.type) {
          case 'checkout.session.completed':
          case 'checkout.session.async_payment_succeeded':
            await this.onCheckoutCompleted(tx, workspaceId, object);
            break;
          case 'customer.subscription.created':
          case 'customer.subscription.updated':
            await this.onSubscriptionChanged(tx, workspaceId, object);
            break;
          case 'customer.subscription.deleted':
            if (typeof object.id === 'string') {
              await this.downgrade(workspaceId, 'subscription.deleted', tx, object.id);
            }
            break;
        }
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002' &&
        await this.prisma.billingEvent.findUnique({ where: { provider_externalId: eventKey } })) {
        return { received: true, duplicate: true };
      }
      throw error;
    }
    return { received: true };
  }

  private async onCheckoutCompleted(tx: Prisma.TransactionClient, workspaceId: string, session: StripeObject) {
    if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') return;
    const plan = normalizePlan(session.metadata?.plan);
    if (!isPaidPlan(plan) || typeof session.subscription !== 'string') return;
    const cycle = session.metadata?.cycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY';
    await tx.workspace.updateMany({
      where: { id: workspaceId, billingSubscriptionId: null },
      data: {
        plan,
        billingProvider: 'stripe',
        billingCycle: cycle,
        billingCustomerId: session.customer ?? undefined,
        billingSubscriptionId: session.subscription,
        trialEndsAt: null,
        cancelAtPeriodEnd: false,
      },
    });
  }

  private async onSubscriptionChanged(tx: Prisma.TransactionClient, workspaceId: string, subscription: StripeObject) {
    if (typeof subscription.id !== 'string') return;
    const status = String(subscription.status ?? '');
    if (['canceled', 'unpaid', 'incomplete_expired'].includes(status)) {
      await this.downgrade(workspaceId, `subscription.${status}`, tx, subscription.id);
      return;
    }

    const priceId = subscription.items?.data?.[0]?.price?.id as string | undefined;
    const price = lookupPrice(this.catalog, priceId);
    const plan = price?.plan ?? normalizePlan(subscription.metadata?.plan);
    const cycle = price?.cycle ?? (subscription.metadata?.cycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY');
    if (!['active', 'trialing', 'past_due'].includes(status) || !isPaidPlan(plan)) return;
    const periodEnd = subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end;
    const renewsAt = typeof periodEnd === 'number' ? new Date(periodEnd * 1000) : undefined;

    await tx.workspace.updateMany({
      where: { id: workspaceId, OR: [{ billingSubscriptionId: null }, { billingSubscriptionId: subscription.id }] },
      data: {
        plan,
        billingProvider: 'stripe',
        billingCycle: cycle,
        billingCustomerId: subscription.customer ?? undefined,
        billingSubscriptionId: subscription.id,
        planRenewsAt: renewsAt,
        trialEndsAt: null,
        cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
      },
    });
  }

  private async findBySubscription(object: StripeObject): Promise<string | undefined> {
    const subscriptionId =
      typeof object.id === 'string' && String(object.object ?? '').includes('subscription')
        ? object.id
        : typeof object.subscription === 'string'
          ? object.subscription
          : undefined;
    if (!subscriptionId && !object.customer) return undefined;
    const workspace = await this.prisma.workspace.findFirst({
      where: {
        ...(subscriptionId ? { billingSubscriptionId: subscriptionId } : {}),
        ...(!subscriptionId && object.customer ? { billingCustomerId: String(object.customer) } : {}),
      },
      select: { id: true },
    });
    return workspace?.id;
  }

  private async resolveWorkspaceId(object: StripeObject): Promise<string | null> {
    const direct = object.metadata?.workspaceId ?? object.client_reference_id ??
      object.parent?.subscription_details?.metadata?.workspaceId ?? object.subscription_metadata?.workspaceId;
    if (typeof direct === 'string') return direct;
    return (await this.findBySubscription(object)) ?? null;
  }
}
