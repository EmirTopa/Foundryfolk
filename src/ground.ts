import type { Game } from './types'

// Static ground chunks are painted only as the camera reaches them.
const chunks = new Map<number, HTMLCanvasElement>()
let current: Game | undefined
function noise(x: number, y: number) {
  const n = Math.sin(x * 39.21 + y * 91.14) * 24573.291
  return n - Math.floor(n)
}
function chunk(game: Game, left: number, top: number) {
  const key = left + 64 * top
  const cached = chunks.get(key)
  if (cached) return cached
  const bitmap = document.createElement('canvas')
  bitmap.width = bitmap.height = 384
  const c = bitmap.getContext('2d')!
  function box(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ground = (x: number, y: number) =>
    game.tiles[Math.min(63, Math.max(0, y)) * 64 + Math.min(63, Math.max(0, x))]
      .terrain
  for (let y = top; y < top + 8; y++)
    for (let x = left; x < left + 8; x++) {
      const a = (x - left) * 48,
        b = (y - top) * 48,
        t = ground(x, y)
      const water = t === 'water',
        dirt = t === 'dirt'
      for (let i = 0; i < 48; i += 4)
        for (let j = 0; j < 48; j += 4) {
          const u = x * 48 + i,
            v = y * 48 + j
          const tint =
            Math.sin(u / 61 + Math.sin(v / 24)) +
            Math.cos(v / 47 - u / 88) +
            0.55 * Math.sin(v / 12 + u / 21) +
            noise(u, v) * 0.65
          const palette = water
            ? ['#417978', '#487f80', '#508887', '#578f8a', '#5d958e']
            : dirt
              ? ['#ae8656', '#b58c59', '#bb945f', '#c19c6a', '#c8a475']
              : ['#668c4e', '#719750', '#7b9e50', '#84a752', '#8dae57']
          box(
            palette[Math.max(0, Math.min(4, Math.floor(tint + 2)))],
            a + i,
            b + j,
            4,
            4,
          )
        }
      for (let j = 0; j < 18; j++) {
        const u = a + Math.floor(noise(x + j, y) * 43),
          v = b + 3 + Math.floor(noise(y - j, x) * 43)
        if (water || dirt) {
          box(water ? '#95c6ac80' : '#936a4566', u, v, (j % 5) + 2, 1)
          continue
        }
        box('#517b415e', u, v, 4, 2)
        if (j % 3 === 0) {
          box('#517a3c', u, v - 2, 2, 3)
          box('#587f3f', u + 3, v - 3, 1, 4)
          box('#b4c963', u + 1, v - 3, 1, 3)
          box('#a7bf59', u + 2, v - 1, 2, 2)
          if (noise(x, y + j) > 0.94)
            box(j % 2 ? '#ffe9b1' : '#f4c458', u, v - 4, 3, 2)
        } else box('#a6bc5eaa', u + 1, v - 1, 3, 1)
      }
      if (water)
        for (let side = 0; side < 4; side++) {
          const dx = [0, 1, 0, -1][side],
            dy = [-1, 0, 1, 0][side]
          if (ground(x + dx, y + dy) === 'water') continue
          c.save()
          c.translate(a + 24, b + 24)
          c.rotate((side * Math.PI) / 2)
          for (let k = -24; k < 24; k += 4) {
            const depth = Math.floor(noise(x + k, y) * 5)
            box('#88b6a0', k, -24, 4, depth + 9)
            box('#c6d3a3', k, -24, 4, depth + 5)
            box('#987546', k, -24, 4, depth + 3)
            box('#d1ad70', k, -24, 4, depth + 1)
          }
          c.restore()
        }
    }
  chunks.set(key, bitmap)
  return bitmap
}
export function groundLayer(
  c: CanvasRenderingContext2D,
  g: Game,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  if (current !== g) {
    chunks.clear()
    current = g
  }
  for (let y = y0 - (y0 % 8); y <= y1; y += 8)
    for (let x = x0 - (x0 % 8); x <= x1; x += 8)
      c.drawImage(chunk(g, x, y), x * 48, y * 48)
}
