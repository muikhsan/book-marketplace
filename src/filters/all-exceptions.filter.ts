import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorLogService } from '../error-log/error-log.service';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private errorLogService: ErrorLogService) {}

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message: typeof message === 'string' ? message : (message as any).message || message,
    };

    // Log error to database
    await this.errorLogService.logError({
      endpoint: request.url,
      method: request.method,
      statusCode: status,
      errorMessage: typeof message === 'string' ? message : JSON.stringify(message),
      errorStack: exception instanceof Error ? exception.stack : undefined,
      requestBody: request.body,
      requestQuery: request.query,
      userId: (request as any).user?.userId,
      ipAddress: request.ip,
    });

    response.status(status).json(errorResponse);
  }
}
