import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const requestId = uuidv4();
    const timestamp = new Date().toISOString();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const errorBody =
        typeof body === 'object' && body !== null && 'code' in body
          ? body
          : {
              code: status === HttpStatus.BAD_REQUEST ? 'VALIDATION_ERROR' : 'ERROR',
              message:
                typeof body === 'string'
                  ? body
                  : (body as { message?: string | string[] }).message ?? 'Request failed',
              details: Array.isArray((body as { message?: string[] }).message)
                ? (body as { message: string[] }).message
                : [],
            };

      return response.status(status).json({
        success: false,
        error: {
          code: (errorBody as { code: string }).code,
          message: Array.isArray((errorBody as { message?: string | string[] }).message)
            ? (errorBody as { message: string[] }).message.join(', ')
            : String((errorBody as { message?: string }).message ?? 'Request failed'),
          details: (errorBody as { details?: unknown[] }).details ?? [],
        },
        meta: { requestId, timestamp },
      });
    }

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Something went wrong. Please try again later.',
        details: [],
      },
      meta: { requestId, timestamp },
    });
  }
}
