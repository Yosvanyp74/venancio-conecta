/**
 * Página de un listado donde unos pocos elementos van siempre delante y el resto sigue su orden.
 * `find` y `count` reciben el filtro ya completo.
 */
export async function pinnedPage<T>(options: {
  pinnedIds: string[];
  where: object;
  skip: number;
  take: number;
  find: (where: object, skip: number, take: number) => Promise<T[]>;
  count: (where: object) => Promise<number>;
}): Promise<T[]> {
  const { pinnedIds, where, skip, take, find, count } = options;
  if (!pinnedIds.length) return find(where, skip, take);

  const pinnedWhere = { AND: [where, { id: { in: pinnedIds } }] };
  const pinned = await count(pinnedWhere);
  const first = skip < pinned ? await find(pinnedWhere, skip, take) : [];
  if (first.length === take) return first;
  const rest = await find({ AND: [where, { id: { notIn: pinnedIds } }] }, Math.max(0, skip - pinned), take - first.length);
  return [...first, ...rest];
}
