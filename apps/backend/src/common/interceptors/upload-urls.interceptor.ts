import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { map, Observable } from 'rxjs';
import { toPublicUploads, toStoredUploads } from '../utils/upload-urls';

/** Entrada: guarda solo la ruta de las subidas. Salida: dirección completa según el cliente (o `APP_URL`). */
@Injectable()
export class UploadUrlsInterceptor implements NestInterceptor {
  constructor(private readonly config: ConfigService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const req = context.switchToHttp().getRequest<Request>();
    const host = req.get('host') ?? 'localhost';
    const appUrl = this.config.get<string>('APP_URL')?.replace(/\/+$/, '');
    const baseUrl = appUrl || `${req.protocol}://${host}`;
    const ownHosts = [host, baseUrl.replace(/^https?:\/\//i, '')].map((h) => h.toLowerCase());

    // Los interceptores corren antes que los pipes: el DTO ya recibe la ruta corta.
    if (req.body) req.body = toStoredUploads(req.body, ownHosts);
    return next.handle().pipe(map((data) => toPublicUploads(data, baseUrl, ownHosts)));
  }
}
