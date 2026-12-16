import { createRoot } from 'react-dom/client'
import { UI } from './UI'
import { camera, clampCamera, screen, tile, zoom, bounds } from './camera'
import { draw, building } from './render'
import {
  createGame,
  step,
  place,
  canPlace,
  designate,
  cancel,
  enqueue,
} from './sim'
import { inside, tileIndex } from './world'
import { encode, decode, slot } from './save'
import {
  kinds,
  type Tool,
  type Selection,
  type Point,
  type Building,
} from './types'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const ctx = canvas.getContext('2d')!
const hint = document.getElementById('hint')!
const root = createRoot(document.getElementById('hud')!)
const seed = 139
let game = createGame(seed),
  started = false,
  speed = 1,
  resume = 1
let selection: Selection = null,
  tool: Tool = 'select',
  message = '',
  hasSave = false
let mouse: Point | null = null,
  drag: Point | null = null,
  pan: Point | null = null
let timer = 0,
  elapsed = 0
const keys = new Set<string>()
try {
  hasSave = !!localStorage.getItem(slot)
} catch {
  /* private browsing */
}
function refresh() {
  root.render(
    <UI
      {...{ game, selection, tool, speed, started, hasSave, message, act }}
    />,
  )
}
function tell(text: string) {
  message = text
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    message = ''
    refresh()
  }, 2700)
}
function act(action: string, value?: unknown) {
  switch (action) {
    case 'new':
    case 'continue':
      try {
        game =
          action === 'new'
            ? createGame(seed)
            : decode(localStorage.getItem(slot) ?? '')
      } catch {
        tell('This save could not be read.')
        break
      }
      started = true
      break
    case 'save':
      try {
        localStorage.setItem(slot, encode(game))
        hasSave = true
        tell('Settlement saved')
      } catch {
        tell('Save failed. Check browser storage.')
      }
      break
    case 'speed':
      speed = Number(value)
      if (speed) resume = speed
      break
    case 'tool':
      tool = value as Tool
      selection = null
      drag = null
      break
    case 'select':
      selection = value as Selection
      tool = 'select'
      if (selection) {
        camera.x = selection.x + 0.5
        camera.y = selection.y + 0.5
        clampCamera()
      }
      break
    case 'cancel':
      cancel(game, value as Building)
      selection = null
      break
    case 'enqueue':
      if (selection && 'kind' in selection)
        enqueue(game, selection, Number(value))
  }
  refresh()
}
function interact(p: Point) {
  const here = (q: Point) => q.x === p.x && q.y === p.y
  if (tool === 'harvest' || tool === 'mine') {
    const r = bounds(drag ?? p, p)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        if (inside({ x, y })) designate(game, { x, y }, tool)
      }
    if (!game.buildings.some((b) => b.kind === 'stockpile'))
      tell('Place a stockpile to start hauling')
  } else if (inside(p)) {
    if (tool === 'select') {
      const targets = [
        ...game.buildings.filter(here),
        ...game.settlers.filter(here),
      ]
      const current = targets.findIndex((t) => t === selection)
      selection = targets[(current + 1) % targets.length] ?? p
    } else if (canPlace(game, p)) {
      place(game, p, tool)
      selection = game.buildings.find(here) ?? null
      if (selection) tool = 'select'
      else tell('Cannot build here')
    } else tell('Choose clear, reachable land')
  }
  refresh()
}
function resize() {
  canvas.width = innerWidth
  canvas.height = innerHeight
  clampCamera()
}
resize()
window.addEventListener('resize', resize)
window.addEventListener('keydown', (e) => {
  if (!started) return
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) act('speed', speed ? 0 : resume)
  }
  if (e.code === 'Escape') act('tool', 'select')
  keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  pan = drag = mouse = null
})
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  if (!started) return
  mouse = { x: e.clientX, y: e.clientY }
  if (e.button === 2) {
    act('tool', 'select')
    return
  }
  canvas.setPointerCapture(e.pointerId)
  if (e.button === 1) {
    e.preventDefault()
    pan = mouse
  }
  if (e.button === 0) drag = tile(mouse)
}
canvas.onpointermove = (e) => {
  mouse = { x: e.clientX, y: e.clientY }
  if (pan) {
    camera.x += (pan.x - mouse.x) / camera.size
    camera.y += (pan.y - mouse.y) / camera.size
    pan = mouse
    clampCamera()
  }
}
canvas.onpointerleave = () => {
  mouse = null
}
canvas.onpointercancel = () => {
  pan = drag = null
}
canvas.onpointerup = (e) => {
  if (e.button === 0 && drag) interact(tile({ x: e.clientX, y: e.clientY }))
  pan = drag = null
}
canvas.onwheel = (e) => {
  e.preventDefault()
  if (started) zoom({ x: e.clientX, y: e.clientY }, -Math.sign(e.deltaY))
}
function outline(p: Point, color: string, w = 1, h = 1) {
  const { x, y } = screen(p),
    s = camera.size
  ctx.fillStyle = color + '24'
  ctx.fillRect(x, y, w * s, h * s)
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, w * s - 2, h * s - 2)
}
function overlay() {
  hint.hidden = true
  if (selection) outline(selection, '#ffdf82')
  if (!mouse || pan || !started) return
  const p = tile(mouse)
  if (!inside(p)) return
  const t = game.tiles[tileIndex(p)]
  let label = ''
  if (tool === 'harvest' || tool === 'mine') {
    const r = bounds(drag ?? p, p)
    outline(r, '#ffe2a1', r.w, r.h)
    label = tool === 'harvest' ? 'Drag over trees' : 'Drag over stone or iron'
  } else if (tool !== 'select' && kinds.includes(tool)) {
    const ok = canPlace(game, p)
    const { x, y } = screen(p)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(camera.size / 48, camera.size / 48)
    ctx.globalAlpha = 0.8
    building(ctx, tool, 1, 0, 0)
    ctx.restore()
    outline(p, ok ? '#c6ff91' : '#ff7252')
    label = ok ? 'Place ' + tool : 'Blocked'
  } else {
    const here = (q: Point) => q.x === p.x && q.y === p.y
    const b = game.buildings.find(here),
      s = game.settlers.find(here)
    label = b
      ? b.kind
      : s
        ? s.name
        : t.resource
          ? {
              wood: 'Tree',
              stone: 'Stone',
              iron: 'Iron ore',
              planks: 'Planks',
            }[t.resource] +
            ' · ' +
            t.amount
          : ''
  }
  if (label) {
    hint.hidden = false
    hint.textContent = label
    hint.style.left =
      Math.max(0, Math.min(mouse.x + 18, innerWidth - hint.offsetWidth - 6)) +
      'px'
    hint.style.top = Math.min(mouse.y + 20, innerHeight - 36) + 'px'
  }
}
let last = performance.now(),
  paint = 0,
  updated = 0,
  animation = 0
function frame(now: number) {
  const dt = Math.min(now - last, 250)
  last = now
  if (started) {
    const move = (dt * 0.55) / camera.size
    camera.x += move * (Number(keys.has('KeyD')) - Number(keys.has('KeyA')))
    camera.y += move * (Number(keys.has('KeyS')) - Number(keys.has('KeyW')))
    clampCamera()
    elapsed += dt * speed
    while (elapsed >= 100) {
      step(game)
      elapsed -= 100
    }
    if (now - updated >= 150) {
      refresh()
      updated = now
    }
  }
  animation += dt * speed
  if (now - paint >= 30 || keys.size || pan) {
    draw(ctx, game, camera, animation)
    overlay()
    paint = now
  }
  requestAnimationFrame(frame)
}
refresh()
requestAnimationFrame(frame)
