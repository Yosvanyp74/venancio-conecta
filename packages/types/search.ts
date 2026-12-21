import type { Business } from './business';
import type { Event, Job } from './content';
import type { Listing } from './catalog';

export interface SearchResults {
  results: {
    listings?: { data: Listing[]; total: number };
    businesses?: { data: Business[]; total: number };
    events?: { data: Event[]; total: number };
    jobs?: { data: Job[]; total: number };
  };
  total: number;
}
