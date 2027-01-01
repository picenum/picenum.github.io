import { useState } from 'react'
import {
  address,
  balance,
  foodGood,
  goods,
  prices,
  tiers,
  type Building,
  type Good,
  type Order,
} from '../data/game'
import { services } from '../simulation/services'
import { updatePolicy, useGame, set, addCaravan, removeCaravan } from './store'
import { it } from './it'
import { Icon } from './Art'

const tabs = ['budget', 'town', 'trade', 'caravans'] as const
const signed = (value: number) => (value > 0 ? '+' + value : String(value))
export function Advisor() {
  const w = useGame((s) => s.world)
  const tab = useGame((s) => s.panel)
  const r = services(w)
  const { policy } = w
  const { orders } = policy
  const income = r.stock.gold - w.stock.gold
  const advice =
    r.food.size < r.demand.bread
      ? it.noServing
      : r.next.bread < r.total.bread
        ? it.deficit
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
              {r.population} / {r.beds}
            </b>
          </div>
          {tiers.map((tier) => (
            <div key={tier} className="row">
              {it[tier]}
              <b>{r.counts[tier]}</b>
            </div>
          ))}
          <div className="row">
            {it.settlements}
            <b>{r.settlements}</b>
          </div>
          <h3>{it.workforce}</h3>
          {tiers.map((tier) => (
            <div key={tier} className="row">
              {it[tier]}{' '}
              <b>
                {r.jobsByTier[tier]} {it.jobs.toLowerCase()} · {r.free[tier]}{' '}
                {it.workers.toLowerCase()}
              </b>
            </div>
          ))}
          <small>{it.workersLocal}</small>
          <h3>{it.services}</h3>
          {(
            [
              ['road', 'roadCoverage'],
              ['water', 'waterCoverage'],
              ['food', 'coverage'],
              ['furniture', 'furnitureCoverage'],
            ] as const
          ).map(([k, label]) => (
            <div key={k} className="row">
              {it[label]}
              <b>
                {r.coverage[k]} / {k === 'furniture' ? r.artisans.length : r.houses.length}
              </b>
            </div>
          ))}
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
                  {it.production} {r.production[g]} · {it.consumption} {r.consumption[g]}
                  {(g === 'bread' || g === 'furniture') &&
                    ` / ${r.demand[g]} ${it.demand.toLowerCase()}`}
                </small>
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
                      : foodGood(g)
                        ? it.noGranaryRoute
                        : it.noStoreRoute}
                  </small>
                )}
              </div>
            )
          })}
        </>
      )}
      {tab === 'caravans' && <Caravans />}
    </>
  )
}

const postName = (b: Building) => `${it.depotLabel} (${b.x}, ${b.z})`
function Caravans() {
  const w = useGame((s) => s.world)
  const report = services(w)
  const posts = w.buildings.filter((b) => b.kind === 'depot')
  const [departure, depart] = useState('')
  const [arrival, arrive] = useState('')
  const [good, cargo] = useState<Good>('bread')
  const [amount, load] = useState(balance.caravanCapacity)
  const [reserve, keep] = useState(4)
  const find = (value: string) => posts.find((b) => String(address(b)) === value)
  const from = find(departure),
    to = find(arrival)
  const sameNetwork = from && to && report.area(from) && report.area(from) === report.area(to)
  const duplicate =
    from &&
    to &&
    w.caravans.some((r) => r.from === address(from) && r.to === address(to) && r.good === good)
  return (
    <>
      <p>{it.caravanHelp}</p>
      {posts.length < 2 ? (
        <p>{it.caravanSetup}</p>
      ) : (
        <form
          className="caravan-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (from && to && from !== to && !sameNetwork && !duplicate)
              addCaravan({ from: address(from), to: address(to), good, amount, reserve })
          }}
        >
          {(
            [
              [it.from, departure, depart],
              [it.to, arrival, arrive],
            ] as const
          ).map(([label, value, update]) => (
            <label key={label}>
              {label}
              <select value={value} onChange={(event) => update(event.target.value)}>
                <option value="">{it.selectDepot}</option>
                {posts.map((post) => (
                  <option key={address(post)} value={address(post)}>
                    {postName(post)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            {it.cargo}
            <select value={good} onChange={(event) => cargo(event.target.value as Good)}>
              {goods.map((g) => (
                <option key={g} value={g}>
                  {it[g]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {it.amount}
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max={balance.caravanCapacity}
              value={amount}
              onChange={(event) =>
                load(
                  Math.max(
                    1,
                    Math.min(balance.caravanCapacity, Math.floor(Number(event.target.value) || 1)),
                  ),
                )
              }
            />
          </label>
          <label>
            {it.reserve}
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max="9999"
              value={reserve}
              onChange={(event) =>
                keep(Math.max(0, Math.min(9999, Math.floor(Number(event.target.value) || 0))))
              }
            />
          </label>
          {sameNetwork && <small className="bad">{it.separateRoads}</small>}
          {duplicate && <small className="bad">{it.duplicateRoute}</small>}
          <button
            className="action"
            disabled={!from || !to || from === to || !!sameNetwork || !!duplicate}
          >
            {it.createRoute}
          </button>
        </form>
      )}
      {w.caravans.length > 0 && <h3>{it.deliveries}</h3>}
      {w.caravans.map((route) => {
        const origin = posts.find((b) => address(b) === route.from)
        const target = posts.find((b) => address(b) === route.to)
        if (!origin || !target) return null
        const moved = report.shipments.get(route) ?? 0
        const active = report.active.has(origin) && report.active.has(target)
        return (
          <div key={`${route.from}/${route.to}/${route.good}`} className="good">
            <b>
              {postName(origin)} → {postName(target)}
            </b>
            <div className="row">
              <Icon id={route.good} />
              {it[route.good]}
              <b>
                {moved} / {route.amount}
              </b>
            </div>
            <small>
              {it.reserve} · {route.reserve}
            </small>
            {!moved && (
              <small className="bad">
                {!active
                  ? it.inactiveRoute
                  : report.area(origin) === report.area(target)
                    ? it.separateRoads
                    : it.noShipment}
              </small>
            )}
            <button className="action" onClick={() => removeCaravan(route)}>
              {it.deleteRoute}
            </button>
          </div>
        )
      })}
    </>
  )
}
