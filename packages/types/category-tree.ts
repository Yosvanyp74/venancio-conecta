import type { Category } from './catalog';

/** `GET /categories` devuelve principales y subcategorías en una sola lista; esto las ordena. */
export const rootCategories = (all: Category[] = []): Category[] => all.filter((c) => !c.parentId);

export const childCategories = (all: Category[] = [], parentId?: string | null): Category[] =>
  parentId ? all.filter((c) => c.parentId === parentId) : [];

/** Cada principal seguida de sus subcategorías, para selectores. */
export const groupedCategories = (all: Category[] = []): Category[] =>
  rootCategories(all).flatMap((root) => [root, ...childCategories(all, root.id)]);
