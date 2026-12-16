import type { Point, Tile } from './types'
import { inside, tileIndex, worldSize } from './world'

const distance = (a: Point, b: Point) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const pointAt = (index: number) => ({
  x: index % worldSize,
  y: Math.floor(index / worldSize),
})

export function findPath(
  tiles: Tile[],
  start: Point,
  goal: Point,
): Point[] | null {
  if (!inside(start) || !inside(goal)) return null

  const from = tileIndex(start)
  const to = tileIndex(goal)
  if (tiles[from].terrain === 'water' || tiles[to].terrain === 'water')
    return null
  if (from === to) return []
  const previous = new Int16Array(tiles.length).fill(-1)
  const costs = new Int16Array(tiles.length).fill(32767)
  // Search from the destination so disconnected outcrops fail without scanning the mainland.
  const open = new Set([to])
  costs[to] = 0

  while (open.size) {
    let current = -1
    let best = Infinity
    for (const index of open) {
      const remaining = distance(pointAt(index), start)
      // Prefer nodes closer to the settler when estimated path lengths tie.
      const score = (costs[index] + remaining) * (tiles.length + 1) + remaining
      if (score < best) {
        best = score
        current = index
      }
    }
    if (current === from) {
      const path: Point[] = []
      for (let index = from; index !== to; index = previous[index])
        path.push(pointAt(previous[index]))
      return path
    }
    open.delete(current)
    const { x, y } = pointAt(current)
    for (const next of [
      { x: x + 1, y },
      { x, y: y + 1 },
      { x: x - 1, y },
      { x, y: y - 1 },
    ]) {
      if (!inside(next)) continue
      const index = tileIndex(next)
      const cost = costs[current] + 1
      if (tiles[index].terrain === 'water' || cost >= costs[index]) continue
      costs[index] = cost
      previous[index] = current
      open.add(index)
    }
  }
  return null
}
