import type { Business } from './business';
import type { Event, Job } from './content';
import type { Listing } from './catalog';
import type { Product } from './marketplace';

/** Qué se busca. `goods` = catálogo de los negocios + anuncios que no son servicios. */
export type SearchEntity = 'all' | 'products' | 'listings' | 'goods' | 'services' | 'businesses' | 'events' | 'jobs';

/** Un producto encontrado, con el negocio que lo vende. */
export interface ProductHit extends Product {
  business: Pick<Business, 'id' | 'name' | 'slug' | 'logo' | 'acceptsOrders'>;
}

export interface SearchResults {
  results: {
    products?: { data: ProductHit[]; total: number };
    listings?: { data: Listing[]; total: number };
    businesses?: { data: Business[]; total: number };
    events?: { data: Event[]; total: number };
    jobs?: { data: Job[]; total: number };
  };
  total: number;
}
