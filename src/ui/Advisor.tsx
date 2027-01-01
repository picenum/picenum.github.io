import { goods, prices, type Order } from '../data/game'
import { services } from '../simulation/services'
import { updatePolicy, useGame, set } from './store'
import { it } from './it'
import { Icon } from './Art'

const tabs = ['budget', 'town', 'trade'] as const
const signed = (value: number) => (value > 0 ? '+' + value : String(value))
export function Advisor() {
  const w = useGame((s) => s.world)
  const tab = useGame((s) => s.panel)
  const r = services(w)
  const { policy } = w
  const { orders } = policy
  const income = r.stock.gold - w.stock.gold
  const advice =
    !r.active.size || (!r.growers.size && !r.trade.grain && !r.total.grain)
      ? it.noField
      : ![...r.active].some((b) => b.kind === 'granary')
        ? it.noGranary
        : ![...r.active].some((b) => b.kind === 'market')
          ? it.noMarket
          : r.next.grain < r.total.grain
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
              {w.people} / {r.beds}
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
                      : g === 'grain'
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
