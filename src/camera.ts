import type { Point } from './types'
export const camera = { x: 32.5, y: 32.5, size: 48 }
export function clampCamera() {
  const bound = (v: number, width: number) => {
    const edge = Math.min(32, width / 2 / camera.size)
    return Math.max(edge, Math.min(64 - edge, v))
  }
  camera.x = bound(camera.x, innerWidth)
  camera.y = bound(camera.y, innerHeight)
}
export function screen(p: Point) {
  return {
    x: Math.round(innerWidth / 2 + (p.x - camera.x) * camera.size),
    y: Math.round(innerHeight / 2 + (p.y - camera.y) * camera.size),
  }
}
export function tile(p: Point) {
  return {
    x: Math.floor(camera.x + (p.x - innerWidth / 2) / camera.size),
    y: Math.floor(camera.y + (p.y - innerHeight / 2) / camera.size),
  }
}
export function zoom(p: Point, direction: number) {
  const old = camera.size
  camera.size = Math.min(88, Math.max(24, old + 8 * direction))
  camera.x += (p.x - innerWidth / 2) * (1 / old - 1 / camera.size)
  camera.y += (p.y - innerHeight / 2) * (1 / old - 1 / camera.size)
  clampCamera()
}
export function bounds(a: Point, b: Point) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x) + 1,
    h: Math.abs(a.y - b.y) + 1,
  }
}
