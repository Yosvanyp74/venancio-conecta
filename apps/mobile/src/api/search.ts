import apiClient from './client';
import type { SearchEntity, SearchResults } from '@/types';

export const searchApi = {
  search: (params: { q: string; entity?: SearchEntity; page?: number; limit?: number }) =>
    apiClient.get<SearchResults>('/search', { params }).then((r) => r.data),

  getSuggestions: (q: string) =>
    apiClient.get<string[]>('/search/suggestions', { params: { q } }).then((r) => r.data),

  getTrending: () =>
    apiClient.get<string[]>('/search/trending').then((r) => r.data),
};
