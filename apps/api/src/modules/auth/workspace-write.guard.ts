import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { SessionUser } from './current-user.decorator';

@Injectable()
export class WorkspaceWriteGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request & { user: SessionUser }>();
    if (!['GET', 'HEAD'].includes(request.method) && request.user.role === 'VIEWER') {
      throw new ForbiddenException('Seu acesso ao workspace é de leitura.');
    }
    return true;
  }
}
