import apiClient from './client';

export const searchApi = {
  search: (params: { q: string; type?: string; page?: number; limit?: number }) =>
    apiClient.get('/search', { params }).then((r) => r.data),

  getSuggestions: (q: string) =>
    apiClient.get<string[]>('/search/suggestions', { params: { q } }).then((r) => r.data),

  getTrending: () =>
    apiClient.get<string[]>('/search/trending').then((r) => r.data),

  getRecent: () =>
    apiClient.get<string[]>('/search/recent').then((r) => r.data),

  clearHistory: () =>
    apiClient.delete('/search/history').then((r) => r.data),
};
