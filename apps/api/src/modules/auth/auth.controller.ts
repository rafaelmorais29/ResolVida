import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { IsUUID } from 'class-validator';
import { randomBytes } from 'node:crypto';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto';
import { CurrentUser, Public, type SessionUser } from './current-user.decorator';
import { OAuthService } from './oauth.service';

class SwitchWorkspaceDto {
  @IsUUID()
  workspaceId!: string;
}

class DemoLoginDto {
  email?: string;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly oauth: OAuthService,
    private readonly config: ConfigService,
  ) {}

  private get webUrl() {
    return (this.config.get<string>('APP_PUBLIC_URL') ?? 'http://localhost:3000').replace(/\/$/, '');
  }

  private get secureCookies() {
    const configured = this.config.get<string>('COOKIE_SECURE');
    return configured === undefined ? this.config.get('NODE_ENV') === 'production' : configured === 'true';
  }

  @Public()
  @Get('providers')
  @ApiOperation({ summary: 'Lista provedores de autenticação disponíveis' })
  providers() {
    return {
      demo: this.auth.demoEnabled,
      password: true,
      providers: [
        { id: 'google', name: 'Google', enabled: this.oauth.isConfigured('google') },
        { id: 'apple', name: 'Apple', enabled: this.oauth.isConfigured('apple') },
        { id: 'microsoft', name: 'Microsoft', enabled: this.oauth.isConfigured('microsoft') },
      ],
    };
  }

  @Public()
  @Post('register')
  @Throttle({ short: { limit: 8, ttl: 60_000 } })
  @ApiOperation({ summary: 'Cria uma conta com e-mail e senha' })
  async register(@Res({ passthrough: true }) res: Response, @Body() dto: RegisterDto) {
    const session = await this.auth.register(dto);
    await this.auth.setSessionCookie(res, session);
    return {
      ok: true,
      user: session.user,
      onboardingCompleted: session.profileCompleted,
      next: session.profileCompleted ? '/hoje' : '/onboarding',
    };
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Entra com e-mail e senha' })
  async login(@Res({ passthrough: true }) res: Response, @Body() dto: LoginDto) {
    const session = await this.auth.loginWithPassword(dto);
    await this.auth.setSessionCookie(res, session);
    return {
      ok: true,
      user: session.user,
      onboardingCompleted: session.profileCompleted,
      next: session.profileCompleted ? '/hoje' : '/onboarding',
    };
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(200)
  @Throttle({ short: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Envia um link de recuperação de senha' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Redefine a senha com um token de recuperação' })
  async resetPassword(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: ResetPasswordDto,
  ) {
    const session = await this.auth.resetPassword(dto);
    await this.auth.setSessionCookie(res, session);
    return {
      ok: true,
      user: session.user,
      next: session.profileCompleted ? '/hoje' : '/onboarding',
    };
  }

  @Post('change-password')
  @HttpCode(200)
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Troca a senha da conta autenticada' })
  async changePassword(
    @CurrentUser() user: SessionUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.changePassword(user.userId, dto);
    const session = await this.auth.createSession(user.userId, user.workspaceId);
    await this.auth.setSessionCookie(res, session);
    return { ok: true };
  }

  @Public()
  @Get('oauth/:provider/start')
  @ApiOperation({ summary: 'Inicia o fluxo OAuth' })
  start(@Req() req: Request, @Res() res: Response) {
    const provider = String(req.params.provider ?? '');
    if (!this.oauth.isSupported(provider)) {
      return res.redirect(`${this.webUrl}/login?error=provider_unsupported`);
    }
    const state = randomBytes(24).toString('hex');
    const nonce = randomBytes(24).toString('hex');
    const cookieOptions = {
      httpOnly: true,
      secure: provider === 'apple' || this.secureCookies,
      sameSite: provider === 'apple' ? 'none' as const : 'lax' as const,
      path: '/',
      maxAge: 10 * 60 * 1000,
    };
    res.cookie(`resolvida_oauth_state_${provider}`, state, cookieOptions);
    res.cookie(`resolvida_oauth_nonce_${provider}`, nonce, cookieOptions);
    try {
      const url = this.oauth.buildAuthorizeUrl(provider, state, nonce);
      return res.redirect(url);
    } catch {
      return res.redirect(`${this.webUrl}/login?error=provider_not_configured`);
    }
  }

  @Public()
  @Get('oauth/:provider/callback')
  @ApiOperation({ summary: 'Callback OAuth (Google, Apple, Microsoft)' })
  async callbackGet(
    @Req() req: Request,
    @Res() res: Response,
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') providerError?: string,
  ) {
    return this.handleCallback(req, res, code, state, providerError);
  }

  @Public()
  @Post('oauth/:provider/callback')
  @HttpCode(302)
  async callbackPost(
    @Req() req: Request,
    @Res() res: Response,
    @Body() body: { code?: string; state?: string; error?: string; user?: string },
  ) {
    return this.handleCallback(req, res, body.code, body.state, body.error, body.user);
  }

  private async handleCallback(
    req: Request,
    res: Response,
    code?: string,
    state?: string,
    providerError?: string,
    appleUser?: string,
  ) {
    const provider = String(req.params.provider ?? '');
    if (!this.oauth.isSupported(provider)) {
      return res.redirect(`${this.webUrl}/login?error=provider_unsupported`);
    }
    const stateCookie = req.cookies?.[`resolvida_oauth_state_${provider}`] as string | undefined;
    const nonceCookie = req.cookies?.[`resolvida_oauth_nonce_${provider}`] as string | undefined;
    const clearOptions = {
      httpOnly: true,
      secure: provider === 'apple' || this.secureCookies,
      sameSite: provider === 'apple' ? 'none' as const : 'lax' as const,
      path: '/',
    };
    res.clearCookie(`resolvida_oauth_state_${provider}`, clearOptions);
    res.clearCookie(`resolvida_oauth_nonce_${provider}`, clearOptions);

    if (providerError || !code) {
      return res.redirect(`${this.webUrl}/login?error=access_denied`);
    }
    if (!state || !stateCookie || state !== stateCookie || !nonceCookie) {
      return res.redirect(`${this.webUrl}/login?error=invalid_state`);
    }

    try {
      let appleName: string | undefined;
      if (provider === 'apple' && appleUser) {
        try {
          const parsed = JSON.parse(appleUser) as { name?: { firstName?: string; lastName?: string } };
          appleName = [parsed.name?.firstName, parsed.name?.lastName].filter(Boolean).join(' ');
        } catch {
          appleName = undefined;
        }
      }
      const result = await this.oauth.exchangeAndAuthenticate(provider, code, nonceCookie, appleName);
      const session = await this.auth.createSession(result.user.id, result.workspace.id);
      await this.auth.setSessionCookie(res, session);
      return res.redirect(`${this.webUrl}${session.profileCompleted ? '/hoje' : '/onboarding'}`);
    } catch {
      return res.redirect(`${this.webUrl}/login?error=oauth_failed`);
    }
  }

  @Public()
  @Post('demo')
  @HttpCode(200)
  @ApiOperation({ summary: 'Entra na conta de demonstração' })
  async demo(@Res({ passthrough: true }) res: Response, @Body() _body: DemoLoginDto) {
    const session = await this.auth.loginDemo();
    await this.auth.setSessionCookie(res, session);
    return {
      ok: true,
      user: session.user,
      onboardingCompleted: session.profileCompleted,
      next: session.profileCompleted ? '/hoje' : '/onboarding',
    };
  }

  @Get('me')
  @ApiOperation({ summary: 'Perfil e workspaces da sessão ativa' })
  me(@CurrentUser() user: SessionUser) {
    return this.auth.getMe(user.userId);
  }

  @Post('workspace')
  @HttpCode(200)
  @ApiOperation({ summary: 'Troca o workspace ativo' })
  async switchWorkspace(
    @CurrentUser() user: SessionUser,
    @Body() body: SwitchWorkspaceDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.switchWorkspace(user.userId, body.workspaceId);
    await this.auth.setSessionCookie(res, session);
    return { ok: true, user: session.user, onboardingCompleted: session.profileCompleted };
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Encerra a sessão' })
  logout(@Res({ passthrough: true }) res: Response) {
    this.auth.clearSessionCookie(res);
    return { ok: true };
  }

  @Get('session')
  @ApiOperation({ summary: 'Valida e devolve a sessão ativa' })
  session(@CurrentUser() user: SessionUser) {
    return user;
  }
}
