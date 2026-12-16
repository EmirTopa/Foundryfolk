import type { Point, Tile } from './types'

export const worldSize = 64
export const clearing = { x: 32, y: 32 }

export function tileIndex({ x, y }: Point): number {
  return y * worldSize + x
}

export function inside({ x, y }: Point): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    x < worldSize &&
    y >= 0 &&
    y < worldSize
  )
}

function randomAt(seed: number, x: number, y: number): number {
  let n = seed ^ Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function noise(seed: number, x: number, y: number, size: number): number {
  const left = Math.floor(x / size)
  const top = Math.floor(y / size)
  const fx = x / size - left
  const fy = y / size - top
  const horizontal = fx * fx * (3 - 2 * fx)
  const vertical = fy * fy * (3 - 2 * fy)
  const a = randomAt(seed, left, top)
  const b = randomAt(seed, left + 1, top)
  const c = randomAt(seed, left, top + 1)
  const d = randomAt(seed, left + 1, top + 1)
  const north = a + (b - a) * horizontal
  const south = c + (d - c) * horizontal
  return north + (south - north) * vertical
}

const openingGroves = [
  [-9, -2],
  [-9, -3],
  [-8, -4],
  [-7, -3],
  [-5, -5],
  [-8, -5],
  [-9, -5],
  [-8, -3],
  [-7, -2],
  [-7, -4],
  [-6, -3],
  [-6, -5],
  [-5, -4],
  [-2, -5],
  [-1, -5],
  [0, -6],
  [3, -6],
  [4, -5],
  [-1, -6],
  [0, -5],
  [1, -5],
  [2, -6],
  [3, -5],
  [6, 4],
  [5, 4],
  [9, 3],
  [8, 4],
  [6, 5],
  [6, 3],
  [7, 2],
  [7, 4],
  [8, 3],
  [9, 4],
  [8, 5],
  [-8, 5],
  [-7, 4],
  [-6, 5],
]
const openingStone = [
  [5, -2],
  [6, -2],
  [6, -1],
  [7, -3],
  [-6, 3],
  [-5, 4],
]
const openingOre = [
  [8, -4],
  [9, -4],
  [9, -5],
]

export function generateWorld(seed: number): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < worldSize; y++) {
    for (let x = 0; x < worldSize; x++) {
      const dx = x - clearing.x
      const dy = y - clearing.y
      const opening = Math.abs(dx) <= 10 && Math.abs(dy) <= 6
      const openGround = (dx / 5.1) ** 2 + (dy / 3.6) ** 2 < 1
      const wetness =
        noise(seed + 19, x, y, 12) * 0.7 + noise(seed, x, y, 5) * 0.3
      const pond = ((dx + 11.5) / 3.7) ** 2 + ((dy - 6.5) / 3.2) ** 2
      if (pond + (wetness - 0.5) * 0.65 < 1 || (!opening && wetness > 0.69)) {
        tiles.push({ terrain: 'water' })
        continue
      }

      const dirt = noise(seed + 30, x, y, 7) > 0.66 || pond < 1.35
      const tile: Tile = { terrain: dirt ? 'dirt' : 'grass' }
      const texture = randomAt(seed + 58, x, y)
      if (!openGround) {
        const forest = noise(seed + 123, x, y, 9)
        const outcrop = noise(seed + 242, x, y, 8)
        if (!opening && outcrop > 0.78 && texture > 0.52) {
          tile.resource = outcrop > 0.85 ? 'iron' : 'stone'
          tile.amount = tile.resource === 'iron' ? 5 : 4
        } else if (forest > (opening ? 0.62 : 0.49) && texture > 0.53) {
          tile.resource = 'wood'
          tile.amount = 5 + Math.floor(texture * 3)
        }
      }
      tiles.push(tile)
    }
  }
  for (const [sites, resource, amount] of [
    [openingGroves, 'wood', 6],
    [openingStone, 'stone', 4],
    [openingOre, 'iron', 5],
  ] as const) {
    for (const [dx, dy] of sites) {
      const tile = tiles[tileIndex({ x: clearing.x + dx, y: clearing.y + dy })]
      if (tile.terrain !== 'water') Object.assign(tile, { resource, amount })
    }
  }
  return tiles
}
