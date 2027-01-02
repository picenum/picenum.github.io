import { terraceHeight, rules } from '../simulation/construction'
import { classes, rank } from '../simulation/neighborhood'
import { raider } from '../simulation/raid'
import { seconds } from '../simulation/march'
import { years, sexOf } from '../simulation/life'
import { activity, residents, thought, ritual, festival } from '../simulation/citizens'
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
import {
  danger,
  storageFor,
  categories,
  categoryNames,
  civic,
  cultureServices,
  amenities,
  bedsPerLevel,
  balance,
  linear,
  goods,
  empty,
  specs,
  types,
} from '../data/game'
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
  demolish,
  plan,
  beginMarch,
  recall,
  commandRoute,
  toggleRemoval,
  intervene,
  toggleWork,
  clock,
  autosave,
  type Quality,
} from './store'
import { Emblem, Icon } from './Art'
import { it, citizenName } from './it'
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
  if (s.citizen !== null) {
    const person = residents(w).find((p) => p.id === s.citizen)
    const task = person && activity(person, seconds(w))
    const id = s.citizen
    const citizen = w.census.people.find((p) => p.id === id)
    const age = citizen ? years(citizen, w.cycle) : 0
    const children = w.census.people.filter((p) => p.parents?.includes(id))
    return (
      <section className="panel frame">
        <div className="heading">
          <h2>{citizenName(id)}</h2>
          <Button label={it.close} click={cancel}>
            <X />
          </Button>
        </div>
        {!person && <p>{it.gone}</p>}
        {person && citizen && (
          <>
            <small>
              {age} {age === 1 ? it.year : it.years} · {it.identity[sexOf(id)][person.age]}
              {' · ' + it[classes[rank(w.districts[citizen.home])]]}
              {person.job && ' · ' + it.workAt + ' · ' + it[person.job.kind]}
            </small>
            {citizen.spouse !== undefined && (
              <p>
                {it.spouse} · {citizenName(citizen.spouse)}
              </p>
            )}
            {citizen.parents && (
              <p>
                {it.parents} · {citizen.parents.map(citizenName).join(', ')}
              </p>
            )}
            {children.length > 0 && (
              <p>
                {it.offspring} · {children.map((p) => citizenName(p.id)).join(', ')}
              </p>
            )}
            {person.haul ? (
              <p>{it.hauling}</p>
            ) : (
              task && (
                <p>
                  {it.activities[task.purpose]}{' '}
                  {task.purpose === 'funeral' &&
                    person.mourning !== undefined &&
                    citizenName(person.mourning)}
                  {task.purpose === 'talk' &&
                    task.partner !== undefined &&
                    citizenName(task.partner)}
                </p>
              )
            )}
            <p className="citizen">«{it.thoughts[thought(w, id, person.home)]}»</p>
            <button
              className="action"
              onClick={() => {
                view.target.set(person.home.x + 1, 0, person.home.z + 1)
                view.radius = 10
                view.dirty = true
                set({ selected: person.home, citizen: null })
              }}
            >
              {it.visit}
            </button>
          </>
        )}
      </section>
    )
  }
  if ((!panel && !b) || s.removing) return null

  const service = services(w)
  const { linked, active, routes } = service
  const level = b ? (service.levels.get(b) ?? 0) : 0
  const district = b ? w.districts[address(b)] : undefined
  const condition = b ? w.conditions[address(b)] : undefined
  const next =
    level < amenities.length
      ? amenities[level]
      : cultureServices.find((k) => b && !service.culture[k].has(b))
  const items = b ? (w.inventory[address(b)] ?? empty()) : empty()

  const issue = b ? service.blocked.get(b) : null
  return (
    <section key={panel} className="panel frame">
      <div className="heading">
        <h2>
          {b
            ? it[b.span ? 'bridge' : b.gate ? 'gate' : b.kind]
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
          {b.kind !== 'house' && <p>{it.details[b.span ? 'bridge' : b.gate ? 'gate' : b.kind]}</p>}
          {b.kind !== 'terrace' && b.deck !== undefined && <small>{it.onDeck}</small>}
          {b.kind !== 'house' && (
            <p>
              {b.paused
                ? it.suspended
                : b.kind === 'terrace'
                  ? it.onDeck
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
          {b.kind === 'terrace' &&
            (['house', 'wall', 'terrace'] as const).map((tool) => (
              <button key={tool} className="action" onClick={() => choose(tool)}>
                {it.build} · {it[tool]}
                <Cost amount={specs[tool].cost} />
              </button>
            ))}
          {(b.kind in civic ||
            ['forum', 'plaza', 'watch', 'engineers', 'tower', 'fort', 'tavern'].includes(
              b.kind,
            )) && (
            <p>
              {it.reached} · {service.customers.get(b)?.length ?? 0}
            </p>
          )}
          {b.kind === 'necropolis' && (
            <>
              <p>
                {it.interred} · {w.burials[address(b)]?.length ?? 0}/{specs.necropolis.capacity}
              </p>
              {service.funerals.has(b) && (
                <p>
                  {it.funeral} {citizenName(service.funerals.get(b)!.dead.id)}
                </p>
              )}
              {w.burials[address(b)]?.map((m) => (
                <div key={m.id}>
                  {citizenName(m.id)} · {m.age} {it.years}
                </div>
              ))}
            </>
          )}
          {b.kind === 'forum' && active.has(b) && (
            <p>
              {it.bonus} · {service.bonus}
            </p>
          )}
          {service.performances.has(b) && (
            <p>
              {seconds(w) % festival >= 44 &&
              seconds(w) % festival < 57 &&
              residents(w).some((p) =>
                p.legs.some((l) => l.target === b && l.purpose === 'perform'),
              )
                ? it.onStage
                : it.scheduled}
            </p>
          )}
          {b.kind === 'temple' && service.active.has(b) && ritual(seconds(w)) && (
            <p>{it.offering}</p>
          )}
          {issue === 'needsActors' && (
            <button className="action" onClick={() => choose('actors')}>
              {it.build} · {it.actors}
              <Cost amount={specs.actors.cost} />
            </button>
          )}
          {issue && <p className="bad">{it[issue]}</p>}
          {(b.kind === 'granary' || b.kind === 'store') && (
            <>
              <h3>
                {it.stored} · {Object.values(items).reduce((a, c) => a + c, 0)}/
                {specs[b.kind].capacity}
              </h3>
              {goods
                .filter((g) => b.kind === storageFor(g))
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
          {service.visitors.has(b) && <p>{it.merchant}</p>}
          {service.training.has(b) && <p>{it.training}</p>}
          {b.kind === 'fort' && (
            <>
              <p>
                {it.enlisted} · {service.garrisons[address(b)]}/16
              </p>
              {[...service.training.values()].some((t) => t.fort === b) && (
                <small>{it.training}</small>
              )}
              {w.orders[address(b)] && (
                <button className="action" onClick={recall}>
                  {it.recall}
                </button>
              )}
            </>
          )}
          {b.kind === 'fort' && (
            <button
              className="action"
              disabled={!service.regiments.has(b) || !service.access(b).length}
              onClick={beginMarch}
            >
              {it.march}
            </button>
          )}
          {b.kind === 'plaza' && w.monuments[address(b)] && <p>{it.installed}</p>}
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
              {b.kind === 'shop' ? it.furniture : it.coverage} ·{' '}
              {service.customers.get(b)?.length ?? 0}/
              {b.kind === 'baths' ? balance.bathHomes : balance.marketHomes}
            </p>
          )}
          {b.kind === 'shop' && (
            <p>
              {it.cloth} · {service.clothSales.get(b)?.length ?? 0}/{balance.marketHomes}
            </p>
          )}
          {specs[b.kind].jobs > 0 && (
            <button className="action" onClick={toggleWork}>
              {b.paused ? it.resumeWork : it.pauseWork}
            </button>
          )}
          {b.kind === 'house' && (
            <>
              <h3>
                {it.homeNames[level]} · {it[classes[rank(district)]]}
              </h3>
              {service.emergencies.has(b) && (
                <p className="bad">{it.crisis[service.emergencies.get(b)!]}</p>
              )}
              <small>
                {it.standing} {district?.prestige ?? 0} · {it.crime} {district?.crime ?? 0}%
              </small>
              <small>
                {it.fire} {condition?.fire ?? 0}% · {it.wear} {condition?.wear ?? 0}% · {it.illness}{' '}
                {condition?.illness ?? 0}%
              </small>
              <small>
                {it.protectedBy}{' '}
                {[
                  service.safe.has(b) && it.watch,
                  service.maintained.has(b) && it.engineers,
                  service.guarded.has(b) && it.defense,
                ]
                  .filter(Boolean)
                  .join(' · ') || it.none}
              </small>
              {condition && condition.fire !== 100 && Math.max(...Object.values(condition)) > 0 && (
                <button
                  className="action"
                  disabled={w.stock.gold < danger.repair}
                  onClick={intervene}
                >
                  {it.intervene} <Cost amount={danger.repair} />
                </button>
              )}
              <div className="row total">
                {it.level} {level}/{amenities.length + 1}{' '}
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
                {cultureServices.map((k) => (
                  <span key={k} className={service.culture[k].has(b) ? 'ready' : ''}>
                    {service.culture[k].has(b) ? <Check /> : <X />}
                    {it.cultureNeeds[k]}
                  </span>
                ))}
              </div>
              {service.emergencies.has(b) ? (
                <small>
                  {condition?.fire === 100
                    ? [...service.brigade.missions.values()].some((m) => m.house === b)
                      ? it.mission
                      : it.fireHelp
                    : it.recover}
                </small>
              ) : next ? (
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
          <label>
            {it.miniature}
            <input
              type="checkbox"
              checked={s.miniature && s.quality !== 'low'}
              disabled={s.quality === 'low'}
              onChange={(e) => set({ miniature: e.target.checked })}
            />
          </label>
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
    const stopClock = clock()
    const stopAutosave = autosave()
    return () => {
      stopClock()
      stopAutosave()
    }
  }, [])
  const { b: draft, route, fresh, issue } = plan(s)

  const raid = w.incursion
  const emergencies = services(w).emergencies.size
  const risks = Object.values(w.conditions).filter(
    (c) => Math.max(c.wear, c.illness, c.fire) >= 70,
  ).length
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
            <span>{w.census.people.length.toLocaleString('it-IT')}</span>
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
      {raid &&
        !tool &&
        !s.commander &&
        !s.panel &&
        !s.removing &&
        !s.selected &&
        s.citizen === null && (
          <button
            className="frame dangerNotice"
            onClick={() => {
              const p = raider(raid, seconds(w))
              view.target.set(p.x + 0.5, 0, p.z + 0.5)
              view.radius = 9
              view.dirty = true
            }}
          >
            {raid.stopped ? it.repelled : raid.retreat !== undefined ? it.retreat : it.senones} · ⌖
          </button>
        )}
      {!raid &&
        !!risks &&
        !s.commander &&
        !tool &&
        !s.panel &&
        !s.selected &&
        s.citizen === null &&
        !s.removing && (
          <button className="frame dangerNotice" onClick={() => toggle('town')}>
            {emergencies ? it.alerts : it.risks} · {emergencies || risks}
          </button>
        )}
      <footer>
        {s.commander && (
          <div className="preview frame">
            <div>
              <strong>
                {it.regiment} · {services(w).garrisons[address(s.commander)]}/16
              </strong>
              <small>
                {!services(w).regiments.has(s.commander)
                  ? it.needsWeapons
                  : !point
                    ? it.destination
                    : commandRoute(s).length
                      ? it.deploy
                      : it.noPath}
              </small>
            </div>
            <Button label={it.cancel} click={cancel}>
              <X />
            </Button>
            <button
              className="green"
              disabled={!commandRoute(s).length}
              aria-label={it.confirm}
              onClick={confirmBuild}
            >
              <Check />
            </button>
          </div>
        )}
        {s.removing && (
          <div className="preview frame">
            <div>
              <strong>
                {it.remove}
                {s.selected
                  ? ' · ' +
                    it[s.selected.span ? 'bridge' : s.selected.gate ? 'gate' : s.selected.kind]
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
                {it[tool]}
                {draft?.extent
                  ? ' · ' + draft.extent.w + ' × ' + draft.extent.d
                  : route && route.length > 1
                    ? ' · ' + fresh?.length + ' ' + it.pieces
                    : ' · ' + (draft?.turn ?? s.turn) * 45 + '°'}
              </strong>
              <Cost amount={draft ? price(draft) * (fresh?.length || 1) : specs[tool].cost} />
              <small className={issue ? 'bad' : ''}>
                {issue
                  ? it[issue]
                  : tool === 'terrace'
                    ? draft && point
                      ? terraceHeight(w.buildings, draft).toFixed(1).replace('.', ',') +
                        ' / ' +
                        rules.terraceMeters +
                        ' m'
                      : it.details.terrace
                    : draft?.deck !== undefined && !linear(tool)
                      ? it.onDeck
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
                          : tool === 'tower' ||
                              tool === 'plaza' ||
                              tool === 'bridge' ||
                              tool === 'gate'
                            ? it.details[tool]
                            : it.select}
              </small>
            </div>
            {tool !== 'terrace' &&
              tool !== 'tower' &&
              tool !== 'plaza' &&
              (tool === 'bridge' || !route || route.length < 2) && (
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
        {!s.commander && !tool && !s.removing && (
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
        {!s.commander && s.open && !s.removing && !tool && (
          <div className="catalog frame">
            <div className="categories" aria-label={it.catalog} role="group">
              {categoryNames.map((name) => (
                <button
                  key={name}
                  aria-pressed={name === s.category}
                  onClick={() => {
                    cancel()
                    set({ category: name })
                  }}
                >
                  {it.categories[name]}
                </button>
              ))}
            </div>
            <nav key={s.category} aria-label={it.categories[s.category]}>
              {categories[s.category].map((k) => (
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
          </div>
        )}
      </footer>
      <Panel />
      {s.message && <output className="frame">{s.message}</output>}
    </>
  )
}
