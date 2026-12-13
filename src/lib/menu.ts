// Keyboard movement in a menu (the WAI-ARIA menu button pattern): which item a key focuses.

const moves: Record<string, (current: number, count: number) => number> = {
  ArrowDown: (current, count) => (current + 1) % count,
  ArrowUp: (current, count) => (current - 1 + count) % count,
  Home: () => 0,
  End: (_current, count) => count - 1,
};

/** The item `key` moves to from item `current` of `count`, wrapping, or undefined for other keys. */
export function menuMove(key: string, current: number, count: number): number | undefined {
  return moves[key]?.(current, count);
}
