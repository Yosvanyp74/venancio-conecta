interface CategoryNode {
  id: string;
  parentId: string | null;
}

/** La categoría y todas las que cuelgan de ella (hijas, nietas…). */
export function withDescendants(categories: CategoryNode[], id: string): string[] {
  const ids = [id];
  // `ids` crece mientras se recorre; el includes evita ciclos si los datos estuvieran mal.
  for (const current of ids) {
    for (const c of categories) {
      if (c.parentId === current && !ids.includes(c.id)) ids.push(c.id);
    }
  }
  return ids;
}
