export type Direction = 'left' | 'right' | 'up' | 'down'

export function moveFocus(
  index: number,
  count: number,
  direction: Direction,
): number {
  if (count <= 0) return 0
  const delta = direction === 'left' || direction === 'up' ? -1 : 1
  return (index + delta + count) % count
}
