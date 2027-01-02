import { classes } from '../simulation/neighborhood'
import { stage } from '../simulation/life'
import { key, storageFor, danger, cultureServices, goods, prices, type Order } from '../data/game'
import { services } from '../simulation/services'
import { view } from '../input/camera'
import { updatePolicy, useGame, set } from './store'
import { it, citizenName } from './it'
import { Icon } from './Art'

const tabs = ['budget', 'town', 'trade'] as const
const signed = (value: number) => (value > 0 ? '+' + value : String(value))
export function Advisor() {
  const w = useGame((s) => s.world)
  const tab = useGame((s) => s.panel)
  const r = services(w)
  const { policy } = w
  const { orders } = policy
  const risks = r.houses.filter(
    (h) =>
      !r.emergencies.has(h) && Math.max(...Object.values(w.conditions[key(h.x, h.z)] ?? {})) >= 70,
  )
  const income = r.stock.gold - w.stock.gold
  const advice =
    !r.active.size ||
    (!r.food.size && !r.growers.size && !r.total.grain && !r.total.pork && !r.total.olives)
      ? it.noField
      : ![...r.active].some((b) => b.kind === 'granary')
        ? it.noGranary
        : ![...r.active].some((b) => b.kind === 'market')
          ? it.noMarket
          : r.next.grain + r.next.olives + r.next.pork <
              r.total.grain + r.total.olives + r.total.pork
            ? it.deficit
            : r.food.size < r.houses.length
              ? it.noServing
              : it.supplied
  return (
    <>
      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => set({ panel: t })}>
            {it[t]}
          </button>
        ))}
      </div>
      {tab === 'budget' && (
        <>
          <div className="row total">
            <Icon id="gold" />
            {it.gold}
            <b>{w.stock.gold.toLocaleString('it-IT')}</b>
          </div>
          <small>{it.estimate}</small>
          {(
            [
              ['taxes', r.taxes],
              ['wages', -r.paid],
              ['loss', -r.loss],
              ['theft', -r.theft],
              ['sales', r.sales],
              ['purchases', -r.purchases],
              ['net', income],
            ] as const
          ).map(([label, n]) => (
            <div key={label} className={'row ' + (label === 'net' ? 'total' : '')}>
              {it[label]}
              <b className={n < 0 ? 'bad' : ''}>{signed(n)}</b>
            </div>
          ))}
          {r.paid < r.wages && <small className="bad">{it.noFunds}</small>}
          {(['tax', 'wage'] as const).map((field) => (
            <label key={field}>
              {field === 'tax' ? it.taxes : it.wages}
              <select
                value={policy[field]}
                onChange={(e) => updatePolicy({ [field]: Number(e.target.value) })}
              >
                {(field === 'tax' ? it.taxRates : it.rates).map((text, i) => (
                  <option value={i} key={i}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <small>{it.fiscalHelp}</small>
        </>
      )}
      {tab === 'town' && (
        <>
          <div className="row">
            <Icon id="people" />
            {it.housing}
            <b>
              {w.census.people.length} / {r.beds}
            </b>
          </div>
          <div className="row">
            {it.workersUsed}
            <b>{r.jobs}</b>
          </div>
          <div className="row">
            {it.workers}
            <b>{r.free}</b>
          </div>
          <div className="row total">
            {it.happiness}
            <b>{r.happiness}%</b>
          </div>
          <p>
            {it.children} {w.census.people.filter((p) => stage(p, w.cycle) === 'child').length} ·{' '}
            {it.adults} {w.census.people.filter((p) => stage(p, w.cycle) === 'adult').length} ·{' '}
            {it.elders} {w.census.people.filter((p) => stage(p, w.cycle) === 'elder').length}
          </p>
          <small>
            {it.weddings} {w.census.weddings} · {it.births} {w.census.births} · {it.deaths}{' '}
            {w.census.deaths}
          </small>
          <small>
            {it.interred} {w.census.deaths - w.waiting.length} · {it.pending}{' '}
            {w.waiting.length - r.funerals.size}
          </small>
          {w.waiting.length > 0 && r.funerals.size === 0 && <small>{it.noGraves}</small>}
          {[...r.funerals].map(([site, rite]) => (
            <button
              className="action"
              key={rite.dead.id}
              onClick={() => {
                view.target.set(site.x + 1.5, 0, site.z + 1.5)
                view.dirty = true
                set({ selected: site, panel: null })
              }}
            >
              {it.funeral} {citizenName(rite.dead.id)}
            </button>
          ))}
          <small>{it.populationHelp}</small>
          <h3>{it.classes}</h3>
          {classes.map((c, i) => (
            <div className="row" key={c}>
              {it[c]}
              <b>{r.society.counts[i]}</b>
            </div>
          ))}
          <small>{it.classHelp}</small>
          <small>
            {it.rents} · {r.rents} {it.gold}
          </small>
          <h3>{it.safety}</h3>
          <p>
            {it.crime} · {r.society.crime}% · {it.theft} · {w.lastTheft} {it.gold}
          </p>
          <small>{it.crimeHelp}</small>
          {r.houses
            .filter((h) => (w.districts[key(h.x, h.z)]?.crime ?? 0) >= 70)
            .map((h) => (
              <button
                key={key(h.x, h.z)}
                className="action"
                onClick={() => {
                  view.target.set(h.x + 1, 0, h.z + 1)
                  view.radius = 9
                  view.dirty = true
                  set({ selected: h, panel: null })
                }}
              >
                {it.crime} · {w.districts[key(h.x, h.z)].crime}% · {it.visit}
              </button>
            ))}
          {r.emergencies.size > 0 && (
            <strong className="bad">
              {it.alerts} · {r.emergencies.size}
            </strong>
          )}
          {[...r.emergencies, ...risks.map((h) => [h, null] as const)].map(([h, issue]) => (
            <button
              className="action"
              key={h.x + ',' + h.z}
              onClick={() => {
                view.target.set(h.x + 1, 0, h.z + 1)
                view.radius = 13
                view.dirty = true
                set({ selected: h, panel: null })
              }}
            >
              {issue ? it.crisis[issue] : it.risks} · {it.visit}
            </button>
          ))}
          <p>
            {it.defense} · {r.guarded.size}/{r.houses.length} · {it.raid}{' '}
            {danger.raidPeriod - (w.cycle % danger.raidPeriod)}
          </p>
          <small>{it.raidHelp}</small>
          <small>
            {it.loss} · {w.lastLoss} {it.gold}
          </small>
          <p>
            {it.watch} {r.safe.size} · {it.engineers} {r.maintained.size} · {it.unwell} {r.sick}
          </p>
          <small>{it.prevention}</small>
          <h3>{it.services}</h3>
          {(
            [
              ['road', 'roadCoverage'],
              ['water', 'waterCoverage'],
              ['food', 'coverage'],
              ['furniture', 'furnitureCoverage'],
              ['baths', 'bathCoverage'],
            ] as const
          ).map(([k, label]) => (
            <div key={k} className="row">
              {it[label]}
              <b>
                {r.coverage[k]} / {r.houses.length}
              </b>
            </div>
          ))}
          <h3>
            {it.culture} · {r.cultureScore}%
          </h3>
          {cultureServices.map((k) => (
            <div key={k} className="row">
              {it.cultureNeeds[k]}
              <b>
                {r.culture[k].size} / {r.houses.length}
              </b>
            </div>
          ))}
          <small>{it.cultureHelp}</small>
          <small className={advice === it.supplied ? '' : 'bad'}>{advice}</small>
          <p>{it.economyHelp}</p>
        </>
      )}
      {tab === 'trade' && (
        <>
          <p className={r.exchanges.length ? '' : 'bad'}>
            {r.exchanges.length ? it.routeOpen : it.routeClosed}
          </p>
          <small>{it.tradeHelp}</small>
          {goods.map((g) => {
            const order = orders[g],
              price = prices[g]
            const edit = (change: Partial<Order>) =>
              updatePolicy({ orders: { ...orders, [g]: { ...order, ...change } } })
            return (
              <div key={g} className="good">
                <div className="row">
                  <Icon id={g} />
                  {it[g]}
                  <b title={it.stored}>{r.total[g]}</b>
                  <strong title={it.change}>{signed(r.next[g] - r.total[g])}</strong>
                </div>
                <small>
                  {it.buyPrice} {price.buy} · {it.sellPrice} {price.sell} · {it.quota} {price.quota}
                </small>
                <div className="order">
                  <select
                    aria-label={it.trade + ' · ' + it[g]}
                    value={order.mode}
                    onChange={(e) => edit({ mode: e.target.value as Order['mode'] })}
                  >
                    {(['keep', 'buy', 'sell'] as const).map((m) => (
                      <option key={m} value={m}>
                        {it[m]}
                      </option>
                    ))}
                  </select>
                  {order.mode !== 'keep' && (
                    <input
                      aria-label={it.limit + ' · ' + it[g]}
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="9999"
                      value={order.limit}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        edit({
                          limit: Math.min(
                            9999,
                            Math.max(0, Math.floor(Number(e.target.value) || 0)),
                          ),
                        })
                      }
                    />
                  )}
                </div>
                {order.mode !== 'keep' && r.exchanges.length > 0 && (
                  <small>
                    {r.available.has(g)
                      ? it.forecast + ' · ' + signed(r.trade[g])
                      : storageFor(g) === 'granary'
                        ? it.noGranaryRoute
                        : it.noStoreRoute}
                  </small>
                )}
              </div>
            )
          })}
        </>
      )}
    </>
  )
}
