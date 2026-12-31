import { useEffect, useRef, type ReactNode } from 'react'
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
} from 'lucide-react'
import { mount } from '../rendering/scene'
import { view } from '../input/camera'
import { resources, specs, types, type Kind } from '../data/game'
import { terrain } from '../world/terrain'
import { district } from '../simulation/population'
import { economy } from '../simulation/economy'
import { services } from '../simulation/services'
import { validate } from '../simulation/construction'
import {
  useGame,
  set,
  choose,
  cancel,
  shortcut,
  persist,
  confirmBuild,
  demolish,
  draft,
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
function Cost({ kind }: { kind: Kind }) {
  const { cost } = specs[kind]
  return (
    <span className="cost">
      {resources
        .filter((k) => cost[k])
        .map((k) => (
          <span key={k}>
            <Icon id={k} />
            {cost[k]}
          </span>
        ))}
    </span>
  )
}
function Controls() {
  return (
    <aside>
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
  if (!panel && !b) return null
  const { linked, active, free, served, beds } = district(w.buildings, w.people)
  const { cap, delta } = economy(active, w.people)
  const service = services(w.buildings, w.people, w.stock.grain)
  const happiness = service.total
    ? Math.round(
        (100 *
          (service.coverage.road * 0.25 +
            service.coverage.water * 0.3 +
            service.coverage.food * 0.2)) /
          service.total +
          Math.min(25, (w.stock.grain / w.people) * 5),
      )
    : 0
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
            {b.kind === 'well'
              ? it.active
              : !linked.has(b)
                ? it.offline
                : !active.has(b)
                  ? it.labor
                  : it.linked}
            {specs[b.kind].jobs > 0 && ` · ${it.jobs} ${specs[b.kind].jobs}`}
          </p>
          {b.kind === 'house' && (
            <>
              <p>{served.has(b) ? it.wet : it.dry}</p>
              <p>
                Livello del quartiere {service.homes.find((h) => h.building === b)?.level ?? 0}/3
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
          <h3>Servizi e quartieri</h3>
          <div className="row">
            Soddisfazione <b>{happiness}%</b>
          </div>
          <div className="row">
            Case collegate{' '}
            <b>
              {service.coverage.road}/{service.total}
            </b>
          </div>
          <div className="row">
            Case con acqua{' '}
            <b>
              {service.coverage.water}/{service.total}
            </b>
          </div>
          <div className="row">
            Case servite dal granaio{' '}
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
          <p>
            {it.people} {w.people} / {beds} · {it.beds}
          </p>
          <p>
            {it.workers} · {free}
          </p>
          <h3>{it.daily}</h3>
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
          <h3>Servizi e quartieri</h3>
          <div className="row">
            Soddisfazione <b>{happiness}%</b>
          </div>
          <div className="row">
            Case collegate{' '}
            <b>
              {service.coverage.road}/{service.total}
            </b>
          </div>
          <div className="row">
            Case con acqua{' '}
            <b>
              {service.coverage.water}/{service.total}
            </b>
          </div>
          <div className="row">
            Case servite dal granaio{' '}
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
  useEffect(() => {
    if (!canvas.current!.getContext('webgl2', { alpha: true, antialias: true })) {
      set({ message: it.noGL })
      return
    }
    mount(canvas.current!)
    clock()
  }, [])
  const b = draft(s)
  const issue = b && validate(w.buildings, w.stock, b)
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
      <Controls />
      <footer>
        {tool && (
          <div className="preview frame">
            <div>
              <strong>{it[tool]}</strong>
              <Cost kind={tool} />
              <small className={issue ? 'bad' : ''}>
                {issue ? it[issue] : point ? it.details[tool] : it.select}
              </small>
            </div>
            <Button label={it.rotate} click={() => shortcut('r')}>
              <RotateCw />
            </Button>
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
        {!tool && (
          <button
            className="handle frame"
            aria-expanded={s.open}
            onClick={() => set({ open: !s.open })}
          >
            <Hammer />
            {it.construction}
            {s.open ? <ChevronDown /> : <ChevronUp />}
          </button>
        )}
        {s.open && (
          <nav className="frame">
            {types.map((k, i) => (
              <button
                key={k}
                className="tile"
                aria-pressed={tool === k}
                onClick={() => choose(k)}
                title={it.details[k]}
              >
                {s.icons[i] && <img alt="" draggable="false" src={s.icons[i]} />}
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
