import { useEffect, useRef, type ReactNode } from 'react'
import {
  Settings,
  Save,
  Shovel,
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
import { price } from '../simulation/construction'
import { mount } from '../rendering/scene'
import { view } from '../input/camera'
import { amenities, bedsPerLevel, balance, linear, goods, empty, specs, types } from '../data/game'
import { terrain } from '../world/terrain'
import { Advisor } from './Advisor'
import { address } from '../simulation/economy'
import { services } from '../simulation/services'
import {
  useGame,
  set,
  choose,
  cancel,
  shortcut,
  persist,
  confirmBuild,
  resumeConstruction,
  demolish,
  plan,
  toggleRemoval,
  toggleWork,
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
function Cost({ amount }: { amount: number }) {
  return (
    <span className="cost">
      <Icon id="gold" />
      {amount}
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
  if ((!panel && !b) || s.removing) return null

  const service = services(w)
  const { linked, active, routes } = service
  const level = b ? (service.levels.get(b) ?? 0) : 0
  const next = amenities[level]
  const items = b ? (w.inventory[address(b)] ?? empty()) : empty()
  const issue = b ? service.blocked.get(b) : null
  return (
    <section key={panel} className="panel frame">
      <div className="heading">
        <h2>
          {b
            ? b.support === 'base'
              ? it.foundation
              : it[b.kind]
            : panel === 'menu'
              ? it.settings
              : it.treasury}
        </h2>
        <Button label={it.close} click={cancel}>
          <X />
        </Button>
      </div>
      {b ? (
        <>
          {b.support === 'base' ? (
            <>
              <p>
                {it.foundationFor} {it[b.kind]} · {b.turn * 45}°
              </p>
              <button className="action" onClick={resumeConstruction}>
                {it.complete} <Cost amount={specs[b.kind].cost} />
              </button>
            </>
          ) : (
            <>
              {b.kind !== 'house' && <p>{it.details[b.kind]}</p>}
              {b.support === 'built' && <small>{it.supported}</small>}
              {b.kind !== 'house' && (
                <p>
                  {b.paused
                    ? it.suspended
                    : b.kind === 'wall'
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
                  {specs[b.kind].jobs > 0 &&
                    ` · ${it.jobs} ${active.has(b) ? specs[b.kind].jobs : 0}/${specs[b.kind].jobs}`}
                </p>
              )}
              {issue && <p className="bad">{it[issue]}</p>}
              {(b.kind === 'granary' || b.kind === 'store') && (
                <>
                  <h3>
                    {it.stored} · {Object.values(items).reduce((a, c) => a + c, 0)}/
                    {specs[b.kind].capacity}
                  </h3>
                  {goods
                    .filter((g) => (b.kind === 'granary') === (g === 'grain'))
                    .map((g) => (
                      <div className="row" key={g}>
                        <Icon id={g} />
                        {it[g]}
                        <b>{items[g]}</b>
                      </div>
                    ))}
                  {Object.values(items).some((n) => n > 0) && <small>{it.stockLoss}</small>}
                </>
              )}
              {routes.has(b) && (
                <p>
                  {it.journey} · {routes.get(b)!.length} {it.cells}
                </p>
              )}
              {b.kind === 'baths' && routes.has(b) && (
                <p>
                  {it.heating} · {balance.bathFuel} {it.wood.toLowerCase()}
                </p>
              )}
              {(b.kind === 'market' || b.kind === 'shop' || b.kind === 'baths') && (
                <p>
                  {it.coverage} · {service.customers.get(b)?.length ?? 0}/
                  {b.kind === 'baths' ? balance.bathHomes : balance.marketHomes}
                </p>
              )}
              {specs[b.kind].jobs > 0 && (
                <button className="action" onClick={toggleWork}>
                  {b.paused ? it.resumeWork : it.pauseWork}
                </button>
              )}
              {b.kind === 'house' && (
                <>
                  <h3>{it.homeNames[level]}</h3>
                  <div className="row total">
                    {it.level} {level}/{amenities.length}{' '}
                    <b>
                      {level * bedsPerLevel} {it.beds.toLowerCase()}
                    </b>
                  </div>
                  <div className="amenities">
                    {amenities.map((kind, i) => (
                      <span key={i} className={service.providers[kind].has(b) ? 'ready' : ''}>
                        {service.providers[kind].has(b) ? <Check size={15} /> : <X size={15} />}{' '}
                        {it.needs[i]}
                      </span>
                    ))}
                  </div>
                  {next ? (
                    <>
                      <h3>{it.nextLevel}</h3>
                      <small>{it.nextSteps[level]}</small>
                      <button className="action" onClick={() => choose(next)}>
                        {it.build} · {it[next]} <Cost amount={specs[next].cost} />
                      </button>
                    </>
                  ) : (
                    <p>{it.fulfilled}</p>
                  )}
                </>
              )}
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
          <button
            className="action"
            onClick={() => {
              cancel()
              view.target.set(-44, 0, 39)
              view.angle = 0.34
              view.radius = 56
              view.dirty = true
            }}
          >
            {it.hill}
          </button>
          <h3>{it.help}</h3>
          <p>{it.instructions}</p>
          <p>{it.guide}</p>
          <p>{it.toolsHelp}</p>
          <p>{it.slopeHelp}</p>
          <p>{it.woodHelp}</p>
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
        <Advisor />
      )}
    </section>
  )
}
export function App() {
  const s = useGame(),
    { world: w, tool, point } = s
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvas.current!.getContext('webgl2', { alpha: true, antialias: true })) {
      set({ message: it.noGL })
      return
    }
    mount(canvas.current!)
    clock()
  }, [])
  const { b: draft, route, fresh, issue } = plan(s)
  function toggle(panel: 'menu' | 'budget' | 'town') {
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
        <div className="stock frame">
          <button aria-label={it.treasury} title={it.budget} onClick={() => toggle('budget')}>
            <Icon id="gold" />
            <span aria-label={it.gold}>{w.stock.gold.toLocaleString('it-IT')}</span>
            <span className="currency">{it.gold}</span>
          </button>
          <button aria-label={it.people} title={it.town} onClick={() => toggle('town')}>
            <Icon id="people" />
            <span>{w.people.toLocaleString('it-IT')}</span>
            <span className="currency">{it.people}</span>
          </button>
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
        {s.removing && (
          <div className="preview frame">
            <div>
              <strong>
                {it.remove}
                {s.selected
                  ? ' · ' + (s.selected.support === 'base' ? it.foundation : it[s.selected.kind])
                  : s.tree !== null
                    ? ' · ' + it.tree
                    : ''}
              </strong>
              <small>
                {s.selected
                  ? s.selected.kind === 'granary' || s.selected.kind === 'store'
                    ? it.stockLoss
                    : it.noRefund
                  : s.tree !== null
                    ? it.clearTree
                    : it.pickRemoval}
              </small>
            </div>
            <Button label={it.cancel} click={cancel}>
              <X />
            </Button>
            <button
              className="red"
              disabled={!s.selected && s.tree === null}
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
                {draft?.support === 'base' ? it.foundation : it[tool]}
                {route && route.length > 1
                  ? ' · ' + fresh?.length + ' ' + it.pieces
                  : ' · ' + (draft?.turn ?? s.turn) * 45 + '°'}
              </strong>
              <Cost amount={draft ? price(draft) * (fresh?.length ?? 1) : specs[tool].cost} />
              <small className={issue ? 'bad' : ''}>
                {issue
                  ? it[issue]
                  : draft?.support === 'base'
                    ? it.prepare +
                      ' ' +
                      it[tool].toLowerCase() +
                      ' · ' +
                      specs[tool].cost +
                      ' ' +
                      it.gold.toLowerCase()
                    : draft?.support === 'built'
                      ? it.complete
                      : linear(tool)
                        ? !point
                          ? it.line
                          : route && route.length > 1
                            ? it.path
                            : it.piece
                        : point
                          ? tool === 'baths'
                            ? it.bathPlan
                            : it.details[tool]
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
              <Shovel />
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
