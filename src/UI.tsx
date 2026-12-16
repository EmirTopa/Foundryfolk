import { useEffect, useRef, type ReactNode } from 'react'
import {
  costs,
  kinds,
  type Game,
  type Selection,
  type Tool,
  type Settler,
  type Building,
  type Resource,
  type Kind,
} from './types'
import { capacity } from './sim'
import { inside, tileIndex } from './world'
import { portrait } from './render'
import './ui.css'

type Props = {
  game: Game
  selection: Selection
  tool: Tool
  speed: number
  started: boolean
  hasSave: boolean
  message: string
  act: (action: string, value?: any) => void
}
const names: Record<Tool, string> = {
  select: 'Inspect',
  harvest: 'Harvest',
  mine: 'Mine',
  stockpile: 'Stockpile',
  cabin: 'Cabin',
  sawmill: 'Sawmill',
  warehouse: 'Warehouse',
}
const resources: Resource[] = ['wood', 'stone', 'iron', 'planks']
const paths: Record<string, ReactNode> = {
  wood: (
    <>
      <path fill="#865130" d="M5 13 20 5l5 8L10 23z" />
      <path fill="#bc8450" d="m5 13 4-2 5 8-4 4z" />
      <path fill="none" d="m8 14 3 5m3-9 5 8m-2-10 5 7" />
    </>
  ),
  stone: (
    <>
      <path fill="#829291" d="m3 19 3-9 8-5 8 4 4 10-6 5-13-1z" />
      <path fill="#abb6aa" d="m6 10 8-5 3 8-7 4z" />
      <path fill="none" d="m17 13 5-4m-5 4 3 11" />
    </>
  ),
  iron: (
    <>
      <path fill="#617b81" d="m3 19 5-12 11-1 7 11-5 7-15-1z" />
      <path fill="#c58b62" d="m8 7 5 1 2 6-8 4zm10 5 5 3-3 6-5-4z" />
      <path fill="none" d="m13 8 6-2 3 6" />
    </>
  ),
  planks: (
    <>
      <path fill="#a36938" d="m3 15 17-9 6 4-17 11-6-3z" />
      <path fill="#d59b59" d="m3 12 17-9 6 4-17 11-6-3z" />
      <path fill="none" d="m8 13 13-7m-12 12v3" />
    </>
  ),
  select: <path fill="#e4d7b4" d="m7 3 17 15-9-1-3 9-5-2 4-9-6 1z" />,
  harvest: (
    <>
      <path fill="#98623a" d="m14 18 1 7h5l-2-9z" />
      <path fill="#59804b" d="m3 17 4-8 5 1 3-7 7 4 1 6 4 4-5 4H8z" />
      <path fill="none" d="m7 14 5-4 4 2m1-6 3 4" />
    </>
  ),
  mine: (
    <>
      <path fill="#996537" d="m6 25-3-3L19 5l3 3z" />
      <path fill="#9aa49a" d="m9 5 7-3 8 5 3 8-8-7z" />
    </>
  ),
  stockpile: (
    <>
      <path fill="#785033" d="m3 15 12-7 12 6-12 9-12-4z" />
      <path fill="#bb8952" d="m5 12 11-6 10 6-12 7z" />
      <path fill="none" d="m8 14 12-6m-7 9 12-6" />
    </>
  ),
  cabin: (
    <>
      <path fill="#a4703d" d="M6 12 16 7l9 5v11l-10 4-9-5z" />
      <path fill="#704730" d="m2 12 10-10 10 2 6 9-13 5z" />
      <path fill="#af7841" d="m2 12 10-10 7 11-4 5z" />
      <path fill="#493426" d="m10 18 4 1v7l-4-2z" />
    </>
  ),
  sawmill: (
    <>
      <path fill="#98643b" d="m3 15 13-7 11 6v9l-13 4-11-5z" />
      <path fill="#73543a" d="m2 11 13-9 13 8-13 8z" />
      <path fill="#a6aa97" d="m12 20 2-3 3 1 1 3-3 3-3-1z" />
      <path fill="none" d="m6 19 4 2m10-4 5-2" />
    </>
  ),
  warehouse: (
    <>
      <path fill="#9c6b40" d="m3 13 13-7 11 6v11l-14 4-10-5z" />
      <path fill="#78533b" d="m2 11 13-9 13 8-14 8z" />
      <path fill="#5e402c" d="m7 17 5 2v7l-5-3z" />
      <path fill="none" d="m17 19 7-3m-7 6 7-3" />
    </>
  ),
}
function Icon({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 30 30"
      stroke="#33291f"
      strokeWidth="1.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {paths[name]}
    </svg>
  )
}
function Face({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, 48, 48)
      portrait(ctx, index)
    }
  }, [index])
  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      className="ff-face"
      aria-hidden="true"
    />
  )
}
function tip(text: string) {
  return { 'data-tip': text, title: text }
}
function Cost({ kind }: { kind: Kind }) {
  const entries = Object.entries(costs[kind])
  return (
    <span className="ff-cost">
      {entries.length
        ? entries.map(([r, n]) => (
            <span key={r}>
              <Icon name={r} size={17} />
              {n}
            </span>
          ))
        : 'Free'}
    </span>
  )
}
export function UI({
  game,
  selection,
  tool,
  speed,
  started,
  hasSave,
  message,
  act,
}: Props) {
  const selected =
    selection && 'name' in selection ? (selection as Settler) : null
  const building =
    selection && 'kind' in selection ? (selection as Building) : null
  const goals = [
    {
      label: 'Stockpile',
      n: Math.min(
        1,
        game.buildings.filter((b) => b.kind === 'stockpile' && b.progress >= 1)
          .length,
      ),
      max: 1,
    },
    {
      label: 'Cabins',
      n: Math.min(
        2,
        game.buildings.filter((b) => b.kind === 'cabin' && b.progress >= 1)
          .length * 2,
      ),
      max: 2,
    },
    {
      label: 'Sawmill',
      n: Math.min(
        1,
        game.buildings.filter((b) => b.kind === 'sawmill' && b.progress >= 1)
          .length,
      ),
      max: 1,
    },
    { label: 'Planks produced', n: Math.min(20, game.produced), max: 20 },
  ]
  const cap = capacity(game)
  const full =
    cap > 0 &&
    Object.values(game.inventory).reduce((sum, n) => sum + n, 0) >= cap
  const queued = game.buildings.some((b) => b.queue > 0)
  const tile =
    selection && !selected && !building && inside(selection)
      ? game.tiles[tileIndex(selection)]
      : null
  const housing =
    game.buildings.filter((b) => b.kind === 'cabin' && b.progress >= 1).length *
    2
  return (
    <div className="ff-ui">
      {!started ? (
        <div className="ff-title-shade">
          <section className="ff-title-panel">
            <div className="ff-emblem">
              <Icon name="sawmill" size={47} />
            </div>
            <div className="ff-kicker">SETTLEMENT FIELDWORK</div>
            <h1>Foundryfolk</h1>
            <div className="ff-title-rule" />
            <p>From a woodland clearing to a thriving workshop.</p>
            <div className="ff-title-actions">
              <button className="ff-primary" onClick={() => act('new')}>
                New game <span>›</span>
              </button>
              <button disabled={!hasSave} onClick={() => act('continue')}>
                Continue
              </button>
            </div>
            {message && <p role="status">{message}</p>}
            <small>LOCAL SETTLEMENT · SINGLE PLAYER</small>
          </section>
        </div>
      ) : (
        <>
          <header className="ff-top ff-panel">
            <div className="ff-brand">
              <Icon name="sawmill" size={31} />
              <strong>Foundryfolk</strong>
            </div>
            <div className="ff-resources">
              {resources.map((r) => (
                <div
                  key={r}
                  className="ff-resource"
                  {...tip(
                    r === 'iron' ? 'Iron ore' : r[0].toUpperCase() + r.slice(1),
                  )}
                >
                  <Icon name={r} size={30} />
                  <b>{game.inventory[r]}</b>
                  <span>{r === 'iron' ? 'Iron' : r}</span>
                </div>
              ))}
            </div>
            <div className="ff-time" aria-label="Simulation speed">
              {[0, 1, 2].map((s) => (
                <button
                  key={s}
                  className={speed === s ? 'active' : ''}
                  aria-pressed={speed === s}
                  aria-label={
                    s === 0
                      ? 'Pause'
                      : s === 1
                        ? 'Normal speed'
                        : 'Double speed'
                  }
                  {...tip(
                    s === 0
                      ? 'Pause (Space)'
                      : s === 1
                        ? 'Normal speed'
                        : 'Double speed',
                  )}
                  onClick={() => act('speed', s)}
                >
                  {s === 0 ? 'Ⅱ' : s === 1 ? '▶' : '▶▶'}
                </button>
              ))}
            </div>
            <button
              className="ff-save"
              onClick={() => act('save')}
              {...tip('Save to local browser storage')}
            >
              Save
            </button>
          </header>
          <aside className="ff-objective ff-panel">
            <div className="ff-kicker">FIELD JOURNAL</div>
            <h2>{game.won ? 'Settlement established' : 'First settlement'}</h2>
            <div className="ff-goals">
              {goals.map((g) => (
                <div key={g.label}>
                  <i className={g.n === g.max ? 'done' : ''}>
                    {g.n === g.max ? '✓' : ''}
                  </i>
                  <span>{g.label}</span>
                  <b>
                    {g.n}/{g.max}
                  </b>
                </div>
              ))}
            </div>
            <p className="ff-guide">
              {full
                ? 'Storage full. Place another free stockpile.'
                : game.won
                  ? 'Keep building your settlement.'
                  : goals[0].n === 0
                    ? 'Place a stockpile, then mark trees to gather wood.'
                    : goals[1].n < 2
                      ? 'Gather wood and build two cabins.'
                      : goals[2].n === 0
                        ? 'Mine stone and build a sawmill.'
                        : queued
                          ? game.inventory.wood
                            ? 'Settlers will process the queued wood.'
                            : 'Harvest trees to supply the sawmill.'
                          : 'Select the sawmill and queue planks.'}
            </p>
          </aside>
          <aside className="ff-settlers ff-panel">
            <div className="ff-kicker">SETTLERS</div>
            {game.settlers.map((s, i) => (
              <button
                key={s.name}
                className={
                  'ff-settler ' + (selected?.name === s.name ? 'active' : '')
                }
                onClick={() => act('select', s)}
                {...tip('Inspect ' + s.name)}
              >
                <Face index={i} />
                <span>
                  <strong>{s.name}</strong>
                  <small>{s.activity}</small>
                </span>
              </button>
            ))}
          </aside>
          <div className="ff-bottom">
            <section className="ff-toolbar ff-panel">
              <div className="ff-toolgroup">
                <div className="ff-kicker">ORDERS</div>
                <div className="ff-tools">
                  {(['select', 'harvest', 'mine'] as Tool[]).map((t) => (
                    <button
                      key={t}
                      className={tool === t ? 'active' : ''}
                      aria-pressed={tool === t}
                      {...tip(
                        t === 'select'
                          ? 'Click an object to inspect'
                          : t === 'harvest'
                            ? 'Drag over trees to mark for harvesting'
                            : 'Drag over stone or iron deposits to mark for mining',
                      )}
                      onClick={() => act('tool', t)}
                    >
                      <Icon name={t} />
                      <span>{names[t]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="ff-toolgroup">
                <div className="ff-kicker">BUILD</div>
                <div className="ff-tools">
                  {kinds.map((t) => (
                    <button
                      key={t}
                      className={tool === t ? 'active' : ''}
                      aria-pressed={tool === t}
                      {...tip('Place a ' + names[t].toLowerCase())}
                      onClick={() => act('tool', t)}
                    >
                      <Icon name={t} />
                      <span>{names[t]}</span>
                      <Cost kind={t} />
                    </button>
                  ))}
                </div>
              </div>
            </section>
            {selection && (
              <section className="ff-inspect ff-panel">
                <div className="ff-kicker">INSPECT</div>
                {selected ? (
                  <>
                    <h2>{selected.name}</h2>
                    <p>{selected.activity}</p>
                    {selected.carry && (
                      <p>
                        Carrying {selected.carry.amount}{' '}
                        {selected.carry.resource}
                      </p>
                    )}
                  </>
                ) : building ? (
                  <>
                    <h2>{names[building.kind]}</h2>
                    {building.progress < 1 ? (
                      <>
                        <div className="ff-progress">
                          <i style={{ width: building.progress * 100 + '%' }} />
                        </div>
                        <p>
                          {building.paid
                            ? `Construction ${Math.round(building.progress * 100)}%`
                            : Object.entries(costs[building.kind]).every(
                                  ([r, n]) =>
                                    game.inventory[r as Resource] >= n,
                                )
                              ? 'Waiting for a builder'
                              : 'Waiting for materials'}
                        </p>
                        <Cost kind={building.kind} />
                        <button onClick={() => act('cancel', building)}>
                          Cancel construction
                        </button>
                      </>
                    ) : building.kind === 'sawmill' ? (
                      <>
                        <div className="ff-progress">
                          <i
                            style={{ width: building.production * 100 + '%' }}
                          />
                        </div>
                        <p>{building.queue} planks queued</p>
                        <button onClick={() => act('enqueue', 2)}>
                          Queue 2 planks
                        </button>{' '}
                        <button onClick={() => act('enqueue', 20)}>
                          Queue 20
                        </button>
                        <small>1 wood → 2 planks</small>
                      </>
                    ) : (
                      <p>
                        {building.kind === 'stockpile'
                          ? 'Resource storage'
                          : building.kind === 'cabin'
                            ? 'Housing capacity: 2 settlers'
                            : 'Expanded resource storage'}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h2>
                      {tile
                        ? tile.terrain[0].toUpperCase() + tile.terrain.slice(1)
                        : 'Terrain'}
                    </h2>
                    <p>
                      Tile {(selection as { x: number }).x},{' '}
                      {(selection as { y: number }).y}
                    </p>
                    {tile?.resource && (
                      <p>
                        {tile.resource === 'wood'
                          ? 'Tree'
                          : tile.resource === 'iron'
                            ? 'Iron ore'
                            : 'Stone'}{' '}
                        · {tile.amount} remaining
                        {tile.marked ? ' · Marked' : ''}
                      </p>
                    )}
                  </>
                )}
              </section>
            )}
          </div>
          <footer className="ff-hints">
            <span>
              {message ||
                (tool === 'harvest' || tool === 'mine'
                  ? 'Drag over resources to designate work.'
                  : tool !== 'select'
                    ? 'Click to place · Right click to cancel'
                    : 'WASD move · Middle drag pan · Wheel zoom')}
            </span>
            <span>
              Housing {housing} beds · Storage{' '}
              {Object.values(game.inventory).reduce((a, b) => a + b, 0)}/{cap}
            </span>
          </footer>
        </>
      )}
    </div>
  )
}
