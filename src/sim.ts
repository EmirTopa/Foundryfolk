import { findPath } from './pathfinding'
import {
  costs,
  type Building,
  type Game,
  type Job,
  type Kind,
  type Point,
  type Settler,
  type Tool,
} from './types'
import { clearing, generateWorld, inside, tileIndex, worldSize } from './world'

export const ticksPerSecond = 10
const moveEveryTicks = 3
const harvestTicks = 12
const productionTicks = 18
const constructionTicks: Record<Kind, number> = {
  stockpile: 0,
  cabin: 30,
  sawmill: 46,
  warehouse: 38,
}
const resources = ['wood', 'stone', 'iron', 'planks'] as const
const sameTile = (a: Point, b: Point) => a.x === b.x && a.y === b.y
const completed = (building: Building) => building.progress >= 1
const storage = (building: Building) =>
  completed(building) &&
  (building.kind === 'stockpile' || building.kind === 'warehouse')
const distance = (a: Point, b: Point) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

export function createGame(seed: number): Game {
  return {
    seed,
    tiles: generateWorld(seed),
    settlers: ['Ada', 'Rowan', 'Milo'].map((name, index) => ({
      x: clearing.x + index - 1,
      y: clearing.y,
      name,
      activity: 'Idle',
      path: [],
    })),
    buildings: [],
    inventory: { wood: 0, stone: 0, iron: 0, planks: 0 },
    produced: 0,
    won: false,
    tick: 0,
  }
}

export function capacity(game: Game): number {
  return game.buildings.reduce(
    (total, building) =>
      total +
      (storage(building) ? (building.kind === 'warehouse' ? 160 : 80) : 0),
    0,
  )
}

function availableSpace(game: Game): number {
  // Reserve space for committed deliveries, the sawmill batch, and refunds.
  let space = capacity(game)
  for (const resource of resources) space -= game.inventory[resource]
  for (const settler of game.settlers) {
    space -= (settler.carry?.amount ?? 0) + (settler.job?.load ?? 0)
  }
  for (const building of game.buildings) {
    if (building.paid && !completed(building)) {
      for (const resource of resources)
        space -= costs[building.kind][resource] ?? 0
    }
    if (building.production > 0) space -= 2
  }
  return space
}

export function canPlace(game: Game, point: Point): boolean {
  if (!inside(point)) return false
  const tile = game.tiles[tileIndex(point)]
  return (
    tile.terrain !== 'water' &&
    !tile.resource &&
    !game.buildings.some((building) => sameTile(building, point))
  )
}

export function place(game: Game, point: Point, kind: Kind): void {
  if (!canPlace(game, point)) return
  game.buildings.push({
    x: point.x,
    y: point.y,
    kind,
    progress: kind === 'stockpile' ? 1 : 0,
    queue: 0,
    production: 0,
  })
}

function clearJob(settler: Settler): void {
  delete settler.job
  settler.path = []
  settler.activity = 'Idle'
}

export function cancel(game: Game, building: Building): void {
  const index = game.buildings.indexOf(building)
  if (index < 0 || completed(building)) return
  if (building.paid) {
    for (const resource of resources)
      game.inventory[resource] += costs[building.kind][resource] ?? 0
  }
  game.buildings.splice(index, 1)
  for (const settler of game.settlers) {
    if (settler.job?.type === 'build' && sameTile(settler.job, building))
      clearJob(settler)
  }
}

export function designate(game: Game, point: Point, tool: Tool): void {
  if (!inside(point)) return
  const tile = game.tiles[tileIndex(point)]
  if (tool === 'harvest' && tile.resource === 'wood') tile.marked = true
  if (
    tool === 'mine' &&
    (tile.resource === 'stone' || tile.resource === 'iron')
  )
    tile.marked = true
}

export function enqueue(game: Game, building: Building, amount: number): void {
  if (
    !game.buildings.includes(building) ||
    building.kind !== 'sawmill' ||
    !completed(building) ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  )
    return
  const queue = building.queue + Math.ceil(amount / 2) * 2
  if (Number.isSafeInteger(queue)) building.queue = queue
}

function nearest<T extends Point>(candidates: T[], settler: Settler): T[] {
  return candidates.sort((a, b) => distance(a, settler) - distance(b, settler))
}

function assign(
  game: Game,
  settler: Settler,
  job: Job,
  path?: Point[],
): boolean {
  const route = path ?? findPath(game.tiles, settler, job)
  if (!route) return false
  settler.job = job
  settler.path = route
  return true
}

function storageRoute(game: Game, settler: Settler) {
  for (const building of nearest(game.buildings.filter(storage), settler)) {
    const path = findPath(game.tiles, settler, building)
    if (path) return { building, path }
  }
}

function claimWork(game: Game, settler: Settler): void {
  if (settler.carry) {
    const route = storageRoute(game, settler)
    if (route) {
      assign(
        game,
        settler,
        { type: 'haul', x: route.building.x, y: route.building.y },
        route.path,
      )
    } else {
      settler.activity = 'Waiting for storage'
    }
    return
  }

  const claimed = (point: Point) =>
    game.settlers.some(
      (worker) =>
        worker.job && worker.job.type !== 'haul' && sameTile(worker.job, point),
    )

  for (const building of nearest(
    game.buildings.filter((item) => !completed(item)),
    settler,
  )) {
    const cost = costs[building.kind]
    const affordable =
      building.paid ||
      resources.every(
        (resource) => game.inventory[resource] >= (cost[resource] ?? 0),
      )
    if (!affordable || claimed(building)) continue
    if (!assign(game, settler, { type: 'build', x: building.x, y: building.y }))
      continue
    if (!building.paid) {
      for (const resource of resources)
        game.inventory[resource] -= cost[resource] ?? 0
      building.paid = true
    }
    return
  }

  const space = availableSpace(game)
  for (const building of nearest(
    game.buildings.filter(
      (item) => completed(item) && item.kind === 'sawmill' && item.queue >= 2,
    ),
    settler,
  )) {
    if (
      claimed(building) ||
      (building.production === 0 && (space < 1 || game.inventory.wood < 1))
    )
      continue
    if (
      assign(game, settler, { type: 'produce', x: building.x, y: building.y })
    ) {
      if (building.production === 0) {
        game.inventory.wood--
        building.production = 1 / productionTicks
      }
      return
    }
  }

  if (space <= 0 || game.tick % 5 !== 1 || !game.buildings.some(storage)) return
  const candidates: (Point & { load: number })[] = []
  game.tiles.forEach((tile, index) => {
    if (!tile.marked || !tile.resource || !tile.amount) return
    const point = { x: index % worldSize, y: Math.floor(index / worldSize) }
    if (!claimed(point))
      candidates.push({ ...point, load: Math.min(tile.amount, space) })
  })
  if (!candidates.length || !storageRoute(game, settler)) return
  for (const point of nearest(candidates, settler)) {
    if (assign(game, settler, { ...point, type: 'harvest' })) return
  }
}

function doWork(game: Game, settler: Settler): void {
  const job = settler.job
  if (!job) return
  const tile = game.tiles[tileIndex(job)]
  if (job.type === 'harvest') {
    settler.activity = tile.resource === 'wood' ? 'Chopping' : 'Mining'
    job.work = (job.work ?? 0) + 1
    if (job.work < harvestTicks) return
    if (tile.resource && tile.amount && job.load) {
      const amount = Math.min(tile.amount, job.load)
      settler.carry = { resource: tile.resource, amount }
      tile.amount -= amount
      if (tile.amount === 0) {
        delete tile.resource
        delete tile.amount
        delete tile.marked
      }
    }
    clearJob(settler)
    return
  }

  const building = game.buildings.find((item) => sameTile(item, job))
  if (!building) {
    clearJob(settler)
    return
  }
  switch (job.type) {
    case 'haul':
      if (settler.carry && storage(building)) {
        game.inventory[settler.carry.resource] += settler.carry.amount
        delete settler.carry
      }
      clearJob(settler)
      break
    case 'build': {
      settler.activity = 'Building'
      const duration = constructionTicks[building.kind]
      building.progress = Math.min(
        1,
        (Math.round(building.progress * duration) + 1) / duration,
      )
      if (completed(building)) {
        delete building.paid
        clearJob(settler)
      }
      break
    }
    case 'produce':
      settler.activity = 'Sawing'
      building.production = Math.min(
        1,
        (Math.round(building.production * productionTicks) + 1) /
          productionTicks,
      )
      if (building.production >= 1) {
        game.inventory.planks += 2
        game.produced += 2
        building.queue -= 2
        building.production = 0
        clearJob(settler)
      }
      break
  }
}

export function step(game: Game): void {
  game.tick++
  for (const settler of game.settlers) {
    if (!settler.job) claimWork(game, settler)
    if (settler.path.length) {
      settler.activity = settler.carry ? 'Hauling' : 'Walking'
      if (game.tick % moveEveryTicks !== 0) continue
      const next = settler.path.shift()!
      settler.x = next.x
      settler.y = next.y
    }
    if (!settler.path.length) doWork(game, settler)
  }
  if (!game.won && game.produced >= 20) {
    const buildings = game.buildings.filter(completed)
    game.won =
      buildings.some((item) => item.kind === 'stockpile') &&
      buildings.some((item) => item.kind === 'sawmill') &&
      buildings.filter((item) => item.kind === 'cabin').length >= 2
  }
}
