/**
 * Kanban ordering (ADR-0050): sparse integers, lowest first. A dropped card
 * takes the midpoint of its new neighbours, or steps 1000 past the end, so a
 * move is a single PATCH. When neighbours are adjacent integers there is no
 * room left; the card then takes the upper neighbour's position and the order
 * between the two falls back to newest first — harmless for a sales board.
 */
export const POSITION_STEP = 1000;

export const positionBetween = (before?: number, after?: number): number => {
  if (before === undefined && after === undefined) return 0;
  if (before === undefined) return (after as number) - POSITION_STEP;
  if (after === undefined) return before + POSITION_STEP;
  const mid = Math.floor((before + after) / 2);
  return mid === before ? after : mid;
};

/** Moves `id` into `target` at `index` (the list without it). Pure. */
export function moveCard<T extends { id: string; position: number }>(
  target: readonly T[],
  card: T,
  index: number,
): { list: T[]; position: number } {
  const without = target.filter((c) => c.id !== card.id);
  const at = Math.max(0, Math.min(index, without.length));
  const position = positionBetween(without[at - 1]?.position, without[at]?.position);
  const list = [...without.slice(0, at), { ...card, position }, ...without.slice(at)];
  return { list, position };
}
