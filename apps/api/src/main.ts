import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureHttp } from './config/http';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
    logger: ['error', 'warn', 'log'],
  });
  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? 4000);
  configureHttp(app);
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('ResolVida API')
    .setDescription(
      'A API do Sistema Operacional da Vida Pessoal. Multi-tenant por workspace, com Life Graph e Life Intelligence Engine.',
    )
    .setVersion('0.1.0')
    .addCookieAuth('resolvida_session')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'ResolVida API',
  });

  await app.listen(port, '0.0.0.0');
  // eslint-disable-next-line no-console
  console.log(`ResolVida API listening on http://localhost:${port} — docs at /docs`);
}

void bootstrap();
