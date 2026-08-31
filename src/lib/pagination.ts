export type CursorPage<T> = {
  items: T[];
  nextCursor: string | null;
};

export function toCursorPage<T extends { id: string }>(items: T[], take: number): CursorPage<T> {
  const hasMore = items.length > take;
  const pageItems = hasMore ? items.slice(0, take) : items;
  return {
    items: pageItems,
    nextCursor: hasMore ? pageItems[pageItems.length - 1]?.id ?? null : null
  };
}
