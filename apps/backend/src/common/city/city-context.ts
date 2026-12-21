import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * Ciudad activa de la petición (multi-ciudad).
 * Los clientes la envían en la cabecera `X-City` (slug). Si no llega, los listados no se filtran
 * por ciudad y las creaciones usan la ciudad por defecto (ver CitiesService).
 */
interface CityStore {
  citySlug?: string;
}

const storage = new AsyncLocalStorage<CityStore>();

export const CITY_HEADER = 'x-city';

export function getRequestCitySlug(): string | undefined {
  return storage.getStore()?.citySlug;
}

@Injectable()
export class CityContextMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const raw = req.headers[CITY_HEADER];
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
    const citySlug = value && /^[a-z0-9-]{2,80}$/.test(value) ? value : undefined;
    storage.run({ citySlug }, () => next());
  }
}
