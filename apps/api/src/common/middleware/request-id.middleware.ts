import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export function RequestIdMiddleware(req: Request & { requestId?: string }, res: Response, next: NextFunction) {
  const incoming = req.header('x-request-id');
  req.requestId = incoming && incoming.length <= 120 ? incoming : randomUUID();
  res.setHeader('x-request-id', req.requestId);
  next();
}
