import type { Game } from './types'

export const slot = 'foundryfolk.save'
export function encode(game: Game) {
  return JSON.stringify({ version: 1, game })
}
export function decode(raw: string): Game {
  const { version, game: g } = JSON.parse(raw)
  if (
    version !== 1 ||
    g?.tiles?.length !== 4096 ||
    g.settlers?.length !== 3 ||
    !Array.isArray(g.buildings) ||
    !g.inventory ||
    !Number.isInteger(g.tick)
  )
    throw Error('Incompatible settlement')
  return g
}
