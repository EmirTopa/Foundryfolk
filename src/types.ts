export type Point = { x: number; y: number }
export type Resource = 'wood' | 'stone' | 'iron' | 'planks'
export type Kind = 'stockpile' | 'cabin' | 'sawmill' | 'warehouse'
export type Tool = 'select' | 'harvest' | 'mine' | Kind
export type Tile = {
  terrain: 'grass' | 'water' | 'dirt'
  resource?: Resource
  amount?: number
  marked?: boolean
}
export type Building = Point & {
  kind: Kind
  progress: number
  queue: number
  production: number
  paid?: boolean
}
export type Job = Point & {
  type: 'harvest' | 'haul' | 'build' | 'produce'
  work?: number
  load?: number
}
export type Settler = Point & {
  name: string
  activity: string
  path: Point[]
  carry?: { resource: Resource; amount: number }
  job?: Job
}
export type Game = {
  seed: number
  tiles: Tile[]
  settlers: Settler[]
  buildings: Building[]
  inventory: Record<Resource, number>
  produced: number
  won: boolean
  tick: number
}
export type Selection = Point | Settler | Building | null
export const kinds: Kind[] = ['stockpile', 'cabin', 'sawmill', 'warehouse']
export const costs: Record<Kind, Partial<Record<Resource, number>>> = {
  stockpile: {},
  cabin: { wood: 6 },
  sawmill: { wood: 8, stone: 4 },
  warehouse: { planks: 8, stone: 6 },
}
