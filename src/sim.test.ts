import { describe, expect, it } from 'vitest'
import { findPath } from './pathfinding'
import { decode, encode } from './save'
import {
  cancel,
  capacity,
  createGame,
  designate,
  enqueue,
  place,
  step,
} from './sim'
import { type Game, type Point, type Tile } from './types'
import { clearing, tileIndex, worldSize } from './world'

function advance(game: Game, ticks: number): void {
  for (let index = 0; index < ticks; index++) step(game)
}

const stockpile = { x: 32, y: 31 }
const firstCabin = { x: 30, y: 32 }
const secondCabin = { x: 32, y: 33 }
const sawmill = { x: 35, y: 32 }

describe('world and paths', () => {
  it('creates different seeded worlds with usable nearby resources and open building land', () => {
    for (const seed of [1, 42, 2026]) {
      const game = createGame(seed)
      expect(game.tiles).toHaveLength(64 * 64)
      expect(game).toEqual(createGame(seed))
      expect(game.tiles).not.toEqual(createGame(seed + 1).tiles)
      expect(game.tiles[tileIndex(clearing)].resource).toBeUndefined()
      for (const [point, resource] of [
        [{ x: 25, y: 30 }, 'wood'],
        [{ x: 37, y: 30 }, 'stone'],
        [{ x: 40, y: 28 }, 'iron'],
      ] as const) {
        expect(game.tiles[tileIndex(point)].resource).toBe(resource)
        expect(findPath(game.tiles, clearing, point)).not.toBeNull()
      }
    }
  })

  it('takes a shortest path around water and returns null for isolated destinations', () => {
    const tiles = Array.from(
      { length: worldSize ** 2 },
      (): Tile => ({ terrain: 'grass' }),
    )
    tiles[tileIndex({ x: 2, y: 1 })].terrain = 'water'
    const start = { x: 1, y: 1 }
    const end = { x: 3, y: 1 }
    const path = findPath(tiles, start, end)
    expect(path).toHaveLength(4)
    expect(path?.at(-1)).toEqual(end)
    expect(
      path?.every((point) => tiles[tileIndex(point)].terrain !== 'water'),
    ).toBe(true)
    for (const point of [
      { x: 3, y: 0 },
      { x: 4, y: 1 },
      { x: 3, y: 2 },
    ]) {
      tiles[tileIndex(point)].terrain = 'water'
    }
    expect(findPath(tiles, start, end)).toBeNull()
    expect(findPath(tiles, start, start)).toEqual([])
  })
})

describe('settlement simulation', () => {
  it('claims a harvest once, hauls the full yield and clears the deposit', () => {
    const game = createGame(42)
    const tree = { x: 25, y: 30 }
    place(game, stockpile, 'stockpile')
    designate(game, tree, 'mine')
    expect(game.tiles[tileIndex(tree)].marked).toBeUndefined()
    designate(game, tree, 'harvest')
    step(game)
    expect(
      game.settlers.filter((settler) => settler.job?.type === 'harvest'),
    ).toHaveLength(1)
    advance(game, 40)
    expect(
      game.settlers.some((settler) => settler.carry?.resource === 'wood'),
    ).toBe(true)
    expect(game.inventory.wood).toBe(0)
    advance(game, 50)
    expect(game.inventory.wood).toBe(6)
    expect(game.tiles[tileIndex(tree)].resource).toBeUndefined()
    expect(game.settlers.every((settler) => !settler.carry)).toBe(true)
  })

  it('uses remaining capacity without losing material or overfilling the stockpile', () => {
    const game = createGame(42)
    const tree = { x: 25, y: 30 }
    place(game, stockpile, 'stockpile')
    game.inventory.stone = capacity(game) - 1
    designate(game, tree, 'harvest')
    advance(game, 100)
    expect(game.inventory.wood).toBe(1)
    expect(game.tiles[tileIndex(tree)].amount).toBe(5)
    expect(game.tiles[tileIndex(tree)].marked).toBe(true)
  })

  it('skips an unreachable marked deposit and continues to nearby work', () => {
    const game = createGame(42)
    const isolated = { x: 35, y: 32 }
    game.tiles[tileIndex(isolated)] = {
      terrain: 'grass',
      amount: 8,
      resource: 'wood',
    }
    for (const point of [
      { x: 34, y: 32 },
      { x: 36, y: 32 },
      { x: 35, y: 31 },
      { x: 35, y: 33 },
    ]) {
      game.tiles[tileIndex(point)] = { terrain: 'water' }
    }
    place(game, stockpile, 'stockpile')
    designate(game, isolated, 'harvest')
    designate(game, { x: 25, y: 30 }, 'harvest')
    advance(game, 100)
    expect(game.tiles[tileIndex(isolated)].amount).toBe(8)
    expect(game.inventory.wood).toBe(6)
    expect(game.settlers.every((settler) => !settler.job)).toBe(true)
  })

  it('waits for materials, refunds cancellation once, and preserves completed buildings', () => {
    const game = createGame(42)
    place(game, stockpile, 'stockpile')
    place(game, firstCabin, 'cabin')
    const planned = game.buildings[1]
    advance(game, 20)
    expect(planned.progress).toBe(0)
    expect(game.inventory.wood).toBe(0)
    game.inventory.wood = 6
    advance(game, 8)
    expect(planned.progress).toBeGreaterThan(0)
    expect(game.inventory.wood).toBe(0)
    cancel(game, planned)
    cancel(game, planned)
    expect(game.inventory.wood).toBe(6)
    expect(game.settlers.every((settler) => !settler.job)).toBe(true)
    place(game, firstCabin, 'cabin')
    advance(game, 80)
    const cabin = game.buildings[1]
    expect(cabin.progress).toBe(1)
    expect(game.inventory.wood).toBe(0)
    cancel(game, cabin)
    expect(game.buildings).toContain(cabin)
  })

  it('finishes the objective through gathering and processing and can expand afterward', () => {
    const game = createGame(42)
    place(game, stockpile, 'stockpile')
    place(game, firstCabin, 'cabin')
    place(game, secondCabin, 'cabin')
    place(game, sawmill, 'sawmill')
    const mill = game.buildings[3]
    enqueue(game, mill, 20)
    expect(mill.queue).toBe(0)
    const designation = (points: Point[], tool: 'harvest' | 'mine') => {
      for (const point of points) designate(game, point, tool)
    }
    designation(
      [
        { x: 25, y: 30 },
        { x: 26, y: 29 },
        { x: 32, y: 27 },
        { x: 33, y: 27 },
        { x: 38, y: 35 },
        { x: 39, y: 34 },
      ],
      'harvest',
    )
    designation(
      [
        { x: 37, y: 30 },
        { x: 38, y: 30 },
        { x: 38, y: 31 },
      ],
      'mine',
    )
    advance(game, 400)
    expect(mill.progress).toBe(1)
    expect(game.inventory).toEqual({ wood: 16, stone: 8, iron: 0, planks: 0 })
    enqueue(game, mill, 20)
    advance(game, 205)
    expect(game.produced).toBe(20)
    expect(game.inventory).toEqual({ wood: 6, stone: 8, iron: 0, planks: 20 })
    expect(mill.queue).toBe(0)
    expect(game.won).toBe(true)
    place(game, { x: 30, y: 33 }, 'warehouse')
    advance(game, 60)
    expect(game.buildings.at(-1)?.progress).toBe(1)
    expect(capacity(game)).toBe(240)
    expect(game.inventory).toEqual({ wood: 6, stone: 2, iron: 0, planks: 12 })
    expect(game.won).toBe(true)
  })

  it('resumes active paths, paid construction and production after serialisation', () => {
    const game = createGame(42)
    place(game, stockpile, 'stockpile')
    game.inventory.wood = 30
    game.inventory.stone = 10
    place(game, sawmill, 'sawmill')
    advance(game, 80)
    enqueue(game, game.buildings[1], 4)
    place(game, firstCabin, 'cabin')
    designate(game, { x: 25, y: 30 }, 'harvest')
    advance(game, 4)
    expect(game.settlers.map((settler) => settler.job?.type)).toContain(
      'harvest',
    )
    expect(game.buildings[2].paid).toBe(true)
    expect(game.buildings[1].production).toBeGreaterThan(0)
    const restored = decode(encode(game))
    advance(game, 100)
    advance(restored, 100)
    expect(restored).toEqual(game)
  })
})

it('resumes a queued mill without spending wood while storage is full', () => {
  const game = createGame(139)
  place(game, stockpile, 'stockpile')
  place(game, sawmill, 'sawmill')
  game.inventory.wood = 8
  game.inventory.stone = 4
  advance(game, 80)
  game.inventory.wood = 80
  const mill = game.buildings[1]
  enqueue(game, mill, 2)
  advance(game, 60)
  expect(game.inventory.wood).toBe(80)
  expect(mill.queue).toBe(2)
  place(game, { x: 30, y: 33 }, 'stockpile')
  advance(game, 60)
  expect(game.inventory.wood).toBe(79)
  expect(game.inventory.planks).toBe(2)
  expect(mill.queue).toBe(0)
})
