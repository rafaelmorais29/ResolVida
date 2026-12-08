import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import type { PrismaService } from '../../common/prisma/prisma.module';
import { BillingService } from './billing.service';

const SECRET = 'whsec_test_secret';

function buildService(secret: string | undefined) {
  const config = new ConfigService(secret ? { STRIPE_WEBHOOK_SECRET: secret } : {});
  return new BillingService({} as PrismaService, config);
}

function sign(payload: string, secret = SECRET, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
  return `t=${timestamp},v1=${digest}`;
}

describe('BillingService.verifyWebhook', () => {
  const event = {
    id: 'evt_test_1',
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_test_1' } },
  };
  const payload = JSON.stringify(event);

  it('recusa quando o segredo do webhook não está configurado', () => {
    const service = buildService(undefined);
    expect(() => service.verifyWebhook(Buffer.from(payload), sign(payload))).toThrow(
      ServiceUnavailableException,
    );
  });

  it('recusa quando a assinatura está ausente', () => {
    const service = buildService(SECRET);
    expect(() => service.verifyWebhook(Buffer.from(payload), undefined)).toThrow(
      BadRequestException,
    );
  });

  it('aceita uma assinatura HMAC válida e devolve o evento', () => {
    const service = buildService(SECRET);
    const verified = service.verifyWebhook(Buffer.from(payload), sign(payload));
    expect(verified).toEqual(event);
  });

  it('recusa uma assinatura que não confere', () => {
    const service = buildService(SECRET);
    const invalid = sign(payload, 'whsec_outro_segredo');
    expect(() => service.verifyWebhook(Buffer.from(payload), invalid)).toThrow(
      /não confere/,
    );
  });

  it('recusa payload alterado depois da assinatura', () => {
    const service = buildService(SECRET);
    const signature = sign(payload);
    const tampered = JSON.stringify({ ...event, id: 'evt_test_2' });
    expect(() => service.verifyWebhook(Buffer.from(tampered), signature)).toThrow(
      BadRequestException,
    );
  });

  it('recusa um webhook com timestamp expirado', () => {
    const service = buildService(SECRET);
    const oldTimestamp = Math.floor(Date.now() / 1000) - 3600;
    expect(() =>
      service.verifyWebhook(Buffer.from(payload), sign(payload, SECRET, oldTimestamp)),
    ).toThrow(/expirado/);
  });

  it('recusa JSON inválido mesmo com assinatura correta', () => {
    const service = buildService(SECRET);
    const broken = '{ not-json';
    expect(() => service.verifyWebhook(Buffer.from(broken), sign(broken))).toThrow(
      /Payload do webhook inválido/,
    );
  });

  it('aceita quando há múltiplas assinaturas v1 e uma delas confere', () => {
    const service = buildService(SECRET);
    const valid = sign(payload);
    const combined = valid.replace('v1=', 'v1=deadbeef,v1=');
    const verified = service.verifyWebhook(Buffer.from(payload), combined);
    expect(verified.id).toBe('evt_test_1');
  });
});
