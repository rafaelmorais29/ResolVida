import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Não foi possível concluir agora. Tente novamente.';
    let error = 'Internal Server Error';
    let extras: Record<string, unknown> = {};

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const payload = body as {
          message?: string | string[];
          error?: string;
          statusCode?: number;
          [key: string]: unknown;
        };
        message = payload.message ?? message;
        error = payload.error ?? exception.name;
        extras = Object.fromEntries(
          Object.entries(payload).filter(
            ([key]) => !['message', 'error', 'statusCode'].includes(key),
          ),
        );
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'Este registro já existe.';
        error = 'Conflict';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Registro não encontrado.';
        error = 'Not Found';
      } else if (exception.code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Referência inválida entre registros.';
        error = 'Bad Request';
      }
    }

    if (status >= 500) {
      const route = request.route?.path ?? request.path;
      const cause = exception instanceof Prisma.PrismaClientKnownRequestError
        ? exception.code : exception instanceof Error ? exception.name : 'UnknownError';
      this.logger.error(`${request.method} ${route} — ${cause} (${request.requestId ?? 'sem ID'})`);
    }

    response.status(status).json({
      statusCode: status,
      message,
      error,
      ...extras,
      requestId: request.requestId,
      path: request.path,
      timestamp: new Date().toISOString(),
    });
  }
}
