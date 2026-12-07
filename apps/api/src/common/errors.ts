import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger, type ExceptionFilter } from '@nestjs/common';
import type { ApiError } from '@berea/shared';
import type { Request, Response } from 'express';

const CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'TOO_MANY_REQUESTS',
  502: 'UPSTREAM_ERROR',
};

/** Format d'erreur standardisé : { error: { code, message, details?, requestId } }. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('API');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request & { id?: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: ApiError['error'] = { code: 'INTERNAL_ERROR', message: 'Une erreur interne est survenue.' };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const r = exception.getResponse();
      const obj = typeof r === 'object' && r !== null ? (r as Record<string, unknown>) : {};
      body = {
        code: typeof obj.code === 'string' ? obj.code : (CODES[status] ?? 'ERROR'),
        message: typeof obj.message === 'string' ? obj.message : typeof r === 'string' ? r : exception.message,
        ...(obj.details !== undefined ? { details: obj.details } : {}),
      };
    } else {
      this.logger.error(`[${req.id}] ${exception instanceof Error ? exception.stack : String(exception)}`);
    }
    res.status(status).json({ error: { ...body, requestId: req.id } } satisfies ApiError);
  }
}
