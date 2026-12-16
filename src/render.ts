import { groundLayer } from './ground'
import type { Game, Resource } from './types'

type C = CanvasRenderingContext2D
const rect = (
  c: C,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
const hash = (x: number, y: number, n = 0) => {
  let v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453
  return v - Math.floor(v)
}
function tree(c: C, x: number, y: number, v: number) {
  c.save()
  c.translate(x + 24, y + 43)
  const scale = 1.08 + v * 0.26
  c.scale(scale, scale * 1.2)
  c.translate(-24, -43)
  rect(c, '#324c3299', 5, 36, 38, 7)
  rect(c, '#324c3255', 10, 34, 29, 11)
  rect(c, '#694c35', 20, 24, 9, 19)
  rect(c, '#a47a4c', 22, 28, 3, 13)
  if (v < 0.23) {
    for (let i = 0; i < 4; i++) {
      const yy = 8 + i * 6,
        ww = 12 + i * 7
      rect(c, '#31583b', 24 - ww / 2, yy, ww, 11)
      rect(c, '#44754a', 26 - ww / 2, yy + 1, ww - 4, 6)
      rect(c, '#72955a', 26 - ww / 2, yy + 2, ww - 8, 2)
    }
  } else {
    const lobes = [
      [10, 19, 17, 13],
      [25, 18, 15, 14],
      [14, 10, 19, 17],
      [22, 7, 13, 16],
      [7, 25, 15, 9],
      [27, 25, 13, 9],
    ]
    for (const [lx, ly, lw, lh] of lobes) {
      rect(c, '#31543a', lx - 2, ly + 2, lw + 4, lh)
      rect(c, '#477849', lx, ly, lw, lh)
      rect(c, '#5d8d55', lx + 2, ly + 1, lw - 4, lh - 4)
      rect(c, '#82a565', lx + 3, ly + 2, lw - 8, 2)
    }
    for (let i = 0; i < 12; i++) {
      const xx = 8 + Math.floor(hash(v * 100, i) * 30),
        yy = 10 + Math.floor(hash(i, v * 90) * 23)
      rect(c, i % 3 ? '#709b5b' : '#a3b875', xx, yy, 3 + (i % 3), 2)
    }
  }
  c.restore()
}
function rock(c: C, x: number, y: number, ore: boolean, v: number) {
  c.save()
  c.translate(x, y)
  rect(c, '#52694d', 5, 36, 38, 5)
  for (let i = 0; i < 3; i++) {
    const xx = 6 + i * 10 + ((v * 5) | 0),
      yy = 24 + ((hash(v * 10, i) * 7) | 0),
      w = 13 + ((hash(i, v * 20) * 5) | 0)
    rect(c, '#68766a', xx, yy, w, 13)
    rect(c, '#899688', xx + 2, yy - 4, w - 4, 13)
    rect(c, '#abb4a0', xx + 4, yy - 3, w - 8, 4)
    rect(c, '#5d6c61', xx + w - 4, yy + 5, 3, 6)
  }
  if (ore) {
    rect(c, '#b77d4d', 14, 28, 5, 4)
    rect(c, '#e1b574', 16, 27, 4, 2)
    rect(c, '#bf8956', 29, 25, 5, 5)
  }
  c.restore()
}
export function building(
  c: C,
  kind: string,
  progress: number,
  production: number,
  time: number,
) {
  if (kind === 'stockpile') {
    rect(c, '#9c8054', 5, 8, 38, 32)
    rect(c, '#c1a477', 7, 10, 34, 28)
    for (let i = 0; i < 4; i++) rect(c, '#9f8055', 8, 13 + i * 7, 32, 1)
    rect(c, '#765233', 11, 16, 12, 13)
    rect(c, '#ba8b54', 13, 17, 8, 9)
    rect(c, '#694a32', 25, 23, 12, 10)
    rect(c, '#c19559', 27, 24, 8, 7)
    return
  }
  rect(c, '#35483a', 3, 37, 43, 7)
  if (progress < 1) {
    rect(c, '#b59a70', 7, 16, 34, 23)
    rect(c, '#705438', 9, 19, 30, 3)
    rect(c, '#795c3b', 9, 19, 3, 20)
    rect(c, '#795c3b', 36, 19, 3, 20)
    rect(c, '#e3bf78', 13, 27, 22, 3)
    rect(c, '#273d30', 7, 43, 34, 3)
    rect(c, '#dfbd70', 8, 44, 32 * Math.max(0, progress), 2)
    return
  }
  const mill = kind === 'sawmill',
    warehouse = kind === 'warehouse'
  rect(c, '#71523d', 7, 20, 34, 20)
  rect(c, '#c6a479', 9, 21, 30, 17)
  for (let i = 0; i < 3; i++) rect(c, '#ae875e', 10, 25 + i * 5, 28, 1)
  rect(c, '#5b3b2d', 4, 17, 40, 6)
  rect(c, warehouse ? '#705242' : '#814c39', 7, 12, 34, 7)
  rect(c, warehouse ? '#94735b' : '#ae6950', 11, 8, 26, 7)
  rect(c, '#d08c62', 13, 9, 21, 2)
  rect(c, '#674631', 19, 27, 10, 13)
  rect(c, '#946942', 21, 29, 6, 11)
  rect(c, '#e2c282', 25, 34, 2, 2)
  for (const xx of [11, 32]) {
    rect(c, '#70533c', xx, 25, 6, 7)
    rect(c, '#f4d68b', xx + 1, 26, 4, 5)
    rect(c, '#ae875b', xx + 3, 26, 1, 5)
  }
  if (mill) {
    rect(c, '#554e3e', 33, 5, 6, 13)
    rect(c, '#b9966e', 34, 4, 4, 3)
    rect(c, '#7b5438', 2, 29, 8, 8)
    rect(c, '#d1a66c', 3, 30, 6, 5)
    if (production > 0) {
      const p = (time / 400) % 8
      rect(c, '#e0d6b3', 35 - p / 2, 1 - p, 3, 3)
    }
  }
}
function person(
  c: C,
  index: number,
  carry?: Resource,
  working = false,
  time = 0,
) {
  const coats = ['#bc7154', '#718ba0', '#c0a05b', '#a0778c'],
    skins = ['#e8b98d', '#b77958', '#d69a74', '#f1cba3'],
    hairs = ['#553d32', '#302e2a', '#9a6038', '#625040']
  const skin = skins[index % 4],
    hair = hairs[index % 4],
    swing = working && Math.floor(time / 300) % 2 === 0
  rect(c, '#354738', 15, 39, 19, 4)
  rect(c, '#493b32', 18, 32, 5, 8)
  rect(c, '#493b32', 27, 32, 5, 8)
  rect(c, coats[index % 4], 16, 23, 18, 12)
  rect(c, skin, 14, 25, 4, 8)
  rect(c, skin, 32, swing ? 20 : 25, 4, 8)
  rect(c, hair, 17, 11, 15, 13)
  rect(c, skin, 18, 14, 13, 11)
  rect(c, hair, 18, 10, 13, 5)
  if (index % 3 === 1) {
    rect(c, '#bd9961', 16, 10, 17, 3)
    rect(c, '#a47e4b', 19, 7, 11, 4)
  }
  if (index % 3 === 2) rect(c, hair, 17, 15, 3, 8)
  rect(c, '#493b32', 21, 18, 2, 2)
  rect(c, '#493b32', 27, 18, 2, 2)
  rect(c, '#b97666', 23, 22, 4, 1)
  if (carry) {
    rect(c, '#785538', 31, 26, 10, 9)
    rect(c, '#c39861', 32, 27, 8, 6)
  } else if (working) {
    rect(c, '#745031', 35, swing ? 16 : 25, 2, 12)
    rect(c, '#c4c6ad', 33, swing ? 15 : 24, 6, 3)
  }
}
export function portrait(c: C, index: number): void {
  c.save()
  rect(c, '#c3d1af', 0, 0, 48, 48)
  rect(c, '#a6bb94', 0, 35, 48, 13)
  c.translate(-12, -10)
  c.scale(1.5, 1.5)
  person(c, index)
  c.restore()
}
export function draw(
  c: C,
  g: Game,
  camera: { x: number; y: number; size: number },
  time: number,
): void {
  const s = camera.size,
    w = c.canvas.width,
    h = c.canvas.height,
    ox = w / 2 - camera.x * s,
    oy = h / 2 - camera.y * s
  c.imageSmoothingEnabled = false
  rect(c, '#1e342b', 0, 0, w, h)
  const x0 = Math.max(0, Math.floor(-ox / s) - 1),
    x1 = Math.min(63, Math.ceil((w - ox) / s) + 1),
    y0 = Math.max(0, Math.floor(-oy / s) - 1),
    y1 = Math.min(63, Math.ceil((h - oy) / s) + 1)
  c.save()
  c.translate(Math.round(ox), Math.round(oy))
  c.scale(s / 48, s / 48)
  groundLayer(c, g, x0, y0, x1, y1)
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = g.tiles[y * 64 + x]
      if (!t) continue
      const px = x * 48,
        py = y * 48
      if (t.resource === 'wood') tree(c, px, py, hash(x, y))
      else if (t.resource === 'stone' || t.resource === 'iron')
        rock(c, px, py, t.resource === 'iron', hash(x, y))
      if (t.marked) {
        rect(c, '#f3ce79', px + 4, py + 4, 12, 12)
        rect(c, '#705e3d', px + 7, py + 9, 6, 2)
        rect(c, '#705e3d', px + 9, py + 7, 2, 6)
      }
    }
    for (const b of g.buildings)
      if (Math.floor(b.y) === y) {
        c.save()
        c.translate(b.x * 48, b.y * 48)
        building(c, b.kind, b.progress, b.production, time)
        if (b.kind === 'stockpile') {
          const amounts = Object.values(g.inventory)
          amounts.forEach((count, i) => {
            for (let n = 0; n < Math.min(4, Math.ceil(count / 4)); n++) {
              const x = 7 + i * 9,
                y = 35 - n * 4
              rect(c, '#493423', x, y, 9, 5)
              rect(
                c,
                ['#b67337', '#a8b0a2', '#b86945', '#efb35e'][i],
                x + 1,
                y,
                7,
                3,
              )
              rect(c, '#ffecb589', x + 1, y, 3, 2)
            }
          })
        }
        c.restore()
      }
    g.settlers.forEach((p, i) => {
      if (Math.floor(p.y) === y) {
        c.save()
        const group = g.settlers.filter((s) => s.x === p.x && s.y === p.y)
        const offset = (group.indexOf(p) - (group.length - 1) / 2) * 17
        const onSite = g.buildings.some((b) => b.x === p.x && b.y === p.y)
        c.translate(
          p.x * 48 + offset + (onSite && group.length === 1 ? 16 : 0),
          p.y * 48 + (onSite ? 12 : 0),
        )
        person(c, i, p.carry?.resource, !!p.job && !p.path.length, time)
        c.restore()
      }
    })
  }
  c.restore()
}
