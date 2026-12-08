import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { ApiExceptionFilter } from '../common/filters/api-exception.filter';
import { RequestIdMiddleware } from '../common/middleware/request-id.middleware';

export function configureHttp(app: NestExpressApplication) {
  const config = app.get(ConfigService);
  const webUrl = new URL(config.get<string>('APP_PUBLIC_URL') ?? 'http://localhost:3000');
  const origins = new Set([webUrl.origin]);
  if (config.get('NODE_ENV') !== 'production') origins.add('http://localhost:3000');

  app.set('trust proxy', 1);
  app.setGlobalPrefix('v1');
  app.use(
    helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }),
  );
  app.use(cookieParser());
  app.use(RequestIdMiddleware);
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    const safeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const appleCallback = req.method === 'POST' && req.path === '/v1/auth/oauth/apple/callback';
    if (!safeMethod && req.headers.origin && !origins.has(req.headers.origin) && !appleCallback) {
      res.status(403).json({ statusCode: 403, message: 'Origem da solicitação não permitida.' });
      return;
    }
    next();
  });
  app.enableCors({
    origin: [...origins],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
}
