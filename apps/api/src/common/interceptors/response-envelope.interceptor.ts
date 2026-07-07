import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        if (data === undefined || data === null) {
          return data;
        }
        if (data instanceof StreamableFile) {
          return data;
        }
        return {
          success: true,
          data,
          meta: {
            requestId: uuidv4(),
            timestamp: new Date().toISOString(),
          },
        };
      }),
    );
  }
}
