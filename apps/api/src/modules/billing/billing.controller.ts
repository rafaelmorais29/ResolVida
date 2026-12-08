import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Public, type SessionUser } from '../auth/current-user.decorator';
import { BillingService } from './billing.service';
import { CheckoutDto } from './billing.dto';

@ApiTags('Billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  @ApiOperation({ summary: 'Estado da assinatura, limites e histórico do workspace' })
  state(@CurrentUser() user: SessionUser) {
    return this.billing.state(user.workspaceId, user.role);
  }

  @Post('checkout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cria uma sessão de checkout (Stripe) ou aplica upgrade local' })
  checkout(@CurrentUser() user: SessionUser, @Body() dto: CheckoutDto) {
    return this.billing.checkout(user, dto);
  }

  @Post('trial')
  @HttpCode(200)
  @ApiOperation({ summary: 'Inicia o teste gratuito do Pro (14 dias, uma vez por workspace)' })
  trial(@CurrentUser() user: SessionUser) {
    return this.billing.startTrial(user);
  }

  @Post('cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancela a assinatura no fim do período ou imediatamente (mock/trial)' })
  cancel(@CurrentUser() user: SessionUser) {
    return this.billing.cancel(user);
  }

  @Post('resume')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reverte um cancelamento agendado' })
  resume(@CurrentUser() user: SessionUser) {
    return this.billing.resume(user);
  }

  @Post('portal')
  @HttpCode(200)
  @ApiOperation({ summary: 'Abre o portal de cobrança do provedor' })
  portal(@CurrentUser() user: SessionUser) {
    return this.billing.portal(user);
  }

  @Public()
  @Post('webhook')
  @HttpCode(200)
  @ApiOperation({ summary: 'Webhook do provedor de cobrança (assinatura HMAC verificada)' })
  webhook(
    @Req() request: Request & { rawBody?: Buffer },
    @Headers('stripe-signature') signature: string | undefined,
    @Body() _body: unknown,
  ) {
    return this.billing.handleWebhook(request.rawBody, signature);
  }
}
