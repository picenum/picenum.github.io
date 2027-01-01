import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Settings,
  Save,
  Sun,
  Pause,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Focus,
  ChevronDown,
  ChevronUp,
  Hammer,
  Check,
  X,
  Trash2,
  FolderOpen,
  MapPlus,
  Map,
} from 'lucide-react'
import { mount } from '../rendering/scene'
import { view } from '../input/camera'
import { balance, linear, resources, specs, types, type Kind } from '../data/game'
import { terrain, base, bank, limit, clamp } from '../world/terrain'
import { economy } from '../simulation/economy'
import { services } from '../simulation/services'
import {
  useGame,
  set,
  choose,
  cancel,
  shortcut,
  persist,
  confirmBuild,
  demolish,
  plan,
  toggleRemoval,
  clock,
  type Quality,
} from './store'
import { Emblem, Icon } from './Art'
import { it } from './it'
function Button({
  label,
  click,
  children,
}: {
  label: string
  click: () => void
  children: ReactNode
}) {
  return (
    <button title={label} aria-label={label} onClick={click}>
      {children}
    </button>
  )
}
function Cost({ kind, count = 1 }: { kind: Kind; count?: number }) {
  const { cost } = specs[kind]
  return (
    <span className="cost">
      {resources
        .filter((k) => cost[k])
        .map((k) => (
          <span key={k}>
            <Icon id={k} />
            {cost[k] * count}
          </span>
        ))}
    </span>
  )
}
function Minimap({ world }: { world: ReturnType<typeof useGame.getState>['world'] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(160, 160)
    for (let y = 0; y < 160; y++)
      for (let x = 0; x < 160; x++) {
        const wx = ((x / 159) * 2 - 1) * limit,
          wz = ((y / 159) * 2 - 1) * limit
        const h = base(wx, wz),
          river = bank(wx, wz) < 0.5
        const i = (y * 160 + x) * 4
        image.data[i] = river ? 39 : Math.min(190, 108 + Math.max(0, h - 4) * 5)
        image.data[i + 1] = river ? 147 : Math.min(177, 130 + Math.max(0, h - 4) * 2)
        image.data[i + 2] = river ? 175 : 82
        image.data[i + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
    for (const b of world.buildings) {
      ctx.fillStyle = b.kind === 'road' ? '#f0d7a4' : '#b24829'
      ctx.fillRect(
        (b.x / limit + 1) * 80,
        (b.z / limit + 1) * 80,
        b.kind === 'road' ? 1.5 : 3,
        b.kind === 'road' ? 1.5 : 3,
      )
    }
    ctx.strokeStyle = '#ffe2a5'
    ctx.strokeRect(0.5, 0.5, 159, 159)
  }, [world.buildings])
  return (
    <div className="minimap frame">
      <div>
        ASCVLVM{' '}
        <button onClick={() => view.reset()} aria-label={it.reset}>
          <Focus />
        </button>
      </div>
      <canvas
        ref={canvas}
        width={160}
        height={160}
        aria-label="Minimappa"
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          view.target.x = clamp((((e.clientX - r.left) / r.width) * 2 - 1) * limit, -limit, limit)
          view.target.z = clamp((((e.clientY - r.top) / r.height) * 2 - 1) * limit, -limit, limit)
          view.dirty = true
        }}
      />
      <small>3 × 3 km · N ↑</small>
    </div>
  )
}
function Controls({ onMap }: { onMap: () => void }) {
  return (
    <aside>
      <Button label="Mappa" click={onMap}>
        <Map />
      </Button>
      <button
        className="compass"
        aria-label={it.north}
        title={it.north}
        onClick={() => view.rotate(-view.angle)}
      >
        <svg viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="37" fill="#33271d" stroke="#f1cc85" strokeWidth="2" />
          <circle cx="40" cy="40" r="33" fill="#f3dcab" stroke="#ad7738" strokeWidth="2" />
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${i * 11.25} 40 40)`}
              stroke="#835d35"
              strokeWidth={i % 4 ? 1 : 2}
              d={i % 4 ? 'M40 9V12' : 'M40 8V15'}
            />
          ))}
          <path fill="#976831" d="M40 14L45 35L66 40L45 45L40 66L35 45L14 40L35 35Z" />
          <path
            fill="#ffeec5"
            d="M40 14L40 40L35 35M66 40L40 40L45 35M40 66L40 40L45 45M14 40L40 40L35 45"
          />
          <g style={{ transformOrigin: 'center', transform: 'rotate(var(--angle))' }}>
            <path d="M40 17L47 40H33Z" fill="#b72716" />
            <path d="M40 17L40 40H33Z" fill="#ec5635" />
            <path d="M40 63L47 40H33Z" fill="#352c23" />
            <circle cx="40" cy="40" r="4" fill="#ecc379" stroke="#322517" />
            <text
              x="40"
              y="15"
              fontSize="13"
              fontFamily="Cinzel"
              fontWeight="800"
              textAnchor="middle"
              fill="#492712"
              stroke="#f6dfb1"
              strokeWidth="3"
              paintOrder="stroke"
            >
              N
            </text>
          </g>
        </svg>
      </button>
      <div className="frame nav">
        <Button label={it.in} click={() => view.zoom(0.8)}>
          <Plus />
        </Button>
        <Button label={it.out} click={() => view.zoom(1.25)}>
          <Minus />
        </Button>
        <Button label={it.reset} click={() => view.reset()}>
          <Focus />
        </Button>
      </div>
      <div className="frame nav">
        <Button label={it.left} click={() => view.rotate(-Math.PI / 6)}>
          <RotateCcw />
        </Button>
        <Button label={it.right} click={() => view.rotate(Math.PI / 6)}>
          <RotateCw />
        </Button>
      </div>
    </aside>
  )
}
function Panel() {
  const s = useGame(),
    { world: w, panel, selected: b } = s
  if ((!panel && !b) || s.removing) return null

  const service = services(w.buildings, w.people, w.stock.grain)
  const { linked, active, free, served, beds, happiness, routes, full, food } = service
  const { cap, delta } = economy(active, w.people)
  const advice = !w.stock.grain
    ? it.shortage
    : ![...active].some((b) => b.kind === 'field')
      ? it.noField
      : !full.size
        ? it.noGranary
        : !routes.size
          ? it.noMarket
          : food.size < service.total
            ? it.noServing
            : delta.grain < 0
              ? it.deficit
              : it.supplied
  return (
    <section className="panel frame">
      <div className="heading">
        <h2>{b ? it[b.kind] : panel === 'menu' ? it.settings : it.city}</h2>
        <Button label={it.close} click={cancel}>
          <X />
        </Button>
      </div>
      {b ? (
        <>
          <p>{it.details[b.kind]}</p>
          <p>
            {b.kind === 'wall'
              ? it.wallState
              : b.kind === 'field' && !linked.has(b)
                ? it.needFarm
                : b.kind === 'well'
                  ? it.active
                  : !linked.has(b)
                    ? it.offline
                    : !active.has(b)
                      ? it.labor
                      : it.linked}
            {specs[b.kind].jobs > 0 && ` · ${it.jobs} ${specs[b.kind].jobs}`}
          </p>
          {b.kind === 'granary' && <p>{full.has(b) ? it.supplied : it.noGranary}</p>}
          {b.kind === 'market' && (
            <p>
              {routes.has(b)
                ? it.routeLength + ' · ' + routes.get(b)!.length + ' ' + it.cells
                : it.noMarket}
            </p>
          )}
          {b.kind === 'market' && (
            <p>
              {it.coverage} · {service.customers.get(b)?.length ?? 0}/{balance.marketHomes}
            </p>
          )}
          {b.kind === 'house' && (
            <>
              <p>
                {served.has(b) ? it.wet : it.dry} · {food.has(b) ? it.supplied : it.noFood}
              </p>
              <p>
                {it.level} {service.homes.find((h) => h.building === b)?.level ?? 0}/3
              </p>
            </>
          )}
          <button className="action red" onClick={demolish}>
            <Trash2 />
            {it.demolish}
          </button>
        </>
      ) : panel === 'menu' ? (
        <>
          {(['save', 'load', 'fresh'] as const).map((a, i) => (
            <button key={a} className="action" onClick={() => persist(a)}>
              {[<Save />, <FolderOpen />, <MapPlus />][i]}
              {it[a]}
            </button>
          ))}
          <label>
            {it.graphics}
            <select value={s.quality} onChange={(e) => set({ quality: e.target.value as Quality })}>
              {(['auto', 'low', 'medium', 'high'] as const).map((q) => (
                <option key={q} value={q}>
                  {it[q]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {it.shadows}
            <input
              type="checkbox"
              disabled={s.quality === 'low'}
              checked={s.quality !== 'low' && s.shadows}
              onChange={(e) => set({ shadows: e.target.checked })}
            />
          </label>
          <h3>{it.help}</h3>
          <p>{it.instructions}</p>
          <p>{it.guide}</p>
          <h3>{it.services}</h3>
          <div className="row">
            {it.happiness} <b>{happiness}%</b>
          </div>
          <div className="row">
            {it.roadCoverage}{' '}
            <b>
              {service.coverage.road}/{service.total}
            </b>
          </div>
          <div className="row">
            {it.waterCoverage}{' '}
            <b>
              {service.coverage.water}/{service.total}
            </b>
          </div>
          <div className="row">
            {it.coverage}{' '}
            <b>
              {service.coverage.food}/{service.total}
            </b>
          </div>
          <small>
            {terrain.provisional
              ? it.provisional
              : 'Terreno Copernicus GLO-30 · fiumi OpenStreetMap'}
          </small>
          <a className="source" href="/licenses/terrain.txt" target="_blank" rel="noreferrer">
            Fonti e licenze geografiche
          </a>
        </>
      ) : (
        <>
          <h3>{w.streak === balance.targetDays ? it.done : it.goal}</h3>
          <p>{it.goalText}</p>
          <div className="row">
            <b>
              {w.people} / {balance.target} {it.residents}
            </b>
            <b>
              {w.streak} / {balance.targetDays} {it.goalDays}
            </b>
          </div>
          <h3>{it.supply}</h3>
          <p className={advice === it.supplied ? '' : 'bad'}>{advice}</p>
          <p>
            {it.people} {w.people} / {beds} · {it.beds}
          </p>
          <p>
            {it.workers} · {free}
          </p>
          <h3>{it.daily}</h3>
          <small>{it.income}</small>
          {resources.map((k) => (
            <div className="row" key={k}>
              <Icon id={k} />
              {it[k]}{' '}
              <b>
                {w.stock[k]}
                {k !== 'gold' && ' / ' + cap[k]}
              </b>{' '}
              <strong>
                {delta[k] >= 0 ? '+' : ''}
                {delta[k]}
              </strong>
            </div>
          ))}
          <p>{it.guide}</p>
          <h3>{it.services}</h3>
          <div className="row">
            {it.happiness} <b>{happiness}%</b>
          </div>
          <div className="row">
            {it.roadCoverage}{' '}
            <b>
              {service.coverage.road}/{service.total}
            </b>
          </div>
          <div className="row">
            {it.waterCoverage}{' '}
            <b>
              {service.coverage.water}/{service.total}
            </b>
          </div>
          <div className="row">
            {it.coverage}{' '}
            <b>
              {service.coverage.food}/{service.total}
            </b>
          </div>
        </>
      )}
    </section>
  )
}
export function App() {
  const s = useGame(),
    { world: w, tool, speed, point } = s
  const canvas = useRef<HTMLCanvasElement>(null)
  const [mapOpen, setMapOpen] = useState(false)
  useEffect(() => {
    if (!canvas.current!.getContext('webgl2', { alpha: true, antialias: true })) {
      set({ message: it.noGL })
      return
    }
    mount(canvas.current!)
    clock()
  }, [])
  const { route, fresh, issue } = plan(s)
  function toggle(panel: 'menu' | 'city') {
    cancel()
    set({ panel: s.panel === panel ? null : panel })
  }
  return (
    <>
      <canvas ref={canvas} aria-label={it.city} />
      <header>
        <div className="brand frame">
          <Emblem />
          <h1>PICENUM</h1>
        </div>
        <button className="stock frame" onClick={() => toggle('city')}>
          {[...resources, 'people' as const].map((k) => (
            <span title={it[k]} aria-label={it[k]} key={k}>
              <Icon id={k} />
              {k === 'people' ? w.people : w.stock[k].toLocaleString('it-IT')}
            </span>
          ))}
        </button>
        <div className="time frame">
          <span>
            <Sun fill="#ffcd55" />
            {it.day} {w.day}
          </span>
          {[0, 1, 2, 4].map((v) => (
            <button
              key={v}
              title={v ? v + '×' : it.pause}
              aria-pressed={speed === v}
              onClick={() => set({ speed: v })}
            >
              {v ? v + '×' : <Pause fill="currentColor" />}
            </button>
          ))}
        </div>
        <div className="actions frame">
          <Button label={it.save} click={() => persist('save')}>
            <Save />
          </Button>
          <Button label={it.menu} click={() => toggle('menu')}>
            <Settings />
          </Button>
        </div>
      </header>
      <Controls onMap={() => setMapOpen(!mapOpen)} />
      {mapOpen && <Minimap world={w} />}
      {!s.panel && !s.selected && !tool && !s.removing && (
        <button className="objective frame" onClick={() => toggle('city')}>
          <span>{w.streak === balance.targetDays ? it.done : it.goal}</span>
          <strong>
            {w.people}/{balance.target} · {w.streak}/{balance.targetDays} {it.goalDays}
          </strong>
        </button>
      )}
      <footer>
        {s.removing && (
          <div className="preview frame">
            <div>
              <strong>
                {it.remove}
                {s.selected ? ' · ' + it[s.selected.kind] : ''}
              </strong>
              <small>{s.selected ? it.noRefund : it.pickRemoval}</small>
            </div>
            <Button label={it.cancel} click={cancel}>
              <X />
            </Button>
            <button
              className="red"
              disabled={!s.selected}
              aria-label={it.confirm}
              onClick={demolish}
            >
              <Trash2 />
            </button>
          </div>
        )}
        {tool && (
          <div className="preview frame">
            <div>
              <strong>
                {it[tool]}
                {route && route.length > 1
                  ? ' · ' + fresh?.length + ' ' + it.pieces
                  : ' · ' + s.turn * 45 + '°'}
              </strong>
              <Cost kind={tool} count={fresh?.length ?? 1} />
              <small className={issue ? 'bad' : ''}>
                {issue
                  ? it[issue]
                  : linear(tool)
                    ? !point
                      ? it.line
                      : route && route.length > 1
                        ? it.path
                        : it.piece
                    : point
                      ? it.details[tool]
                      : it.select}
              </small>
            </div>
            {(!route || route.length < 2) && (
              <Button label={it.rotate} click={() => shortcut('r')}>
                <RotateCw />
              </Button>
            )}
            <Button label={it.cancel} click={cancel}>
              <X />
            </Button>
            <button
              className="green"
              disabled={!point || !!issue}
              onClick={confirmBuild}
              aria-label={it.confirm}
            >
              <Check />
            </button>
          </div>
        )}
        {!tool && !s.removing && (
          <div className="tools">
            <button
              className="handle frame"
              aria-expanded={s.open}
              onClick={() => set({ open: !s.open })}
            >
              <Hammer />
              {it.construction}
              {s.open ? <ChevronDown /> : <ChevronUp />}
            </button>
            <button className="handle frame" onClick={toggleRemoval}>
              <Trash2 />
              {it.remove}
            </button>
          </div>
        )}
        {s.open && !s.removing && (
          <nav className="frame">
            {[...types]
              .sort(
                (a, b) =>
                  Number(b === 'wall' || b === 'road' || b === 'market') -
                  Number(a === 'wall' || a === 'road' || a === 'market'),
              )
              .map((k) => (
                <button
                  key={k}
                  className="tile"
                  aria-pressed={tool === k}
                  onClick={() => choose(k)}
                  title={it.details[k]}
                >
                  {s.icons[types.indexOf(k)] && (
                    <img alt="" draggable="false" src={s.icons[types.indexOf(k)]} />
                  )}
                  <span>{it[k]}</span>
                </button>
              ))}
          </nav>
        )}
      </footer>
      <Panel />
      {s.message && <output className="frame">{s.message}</output>}
    </>
  )
}
