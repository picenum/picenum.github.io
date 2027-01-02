import { validMemorials } from '../simulation/funerals'
import { validCensus } from '../simulation/life'
import { type World } from '../simulation/world'
import { terrain } from '../world/terrain'
import { specs, balance, types, goods, type Inventory } from '../data/game'
import { format } from '../data/version'
export { slot } from './slot'
function validInventory(items: Inventory) {
  return goods.every((g) => Number.isSafeInteger(items?.[g]) && items[g] >= 0)
}
export function compatible(w: World) {
  return (
    w.format === format &&
    !!w.dispatch &&
    Object.values(w.dispatch).every(
      (m) =>
        typeof m?.route === 'string' &&
        Number.isFinite(m.start) &&
        m.start >= 0 &&
        m.start <= (w.cycle * balance.stepMs) / 1000,
    ) &&
    validCensus(w.census, w.cycle) &&
    !!w.garrisons &&
    Object.values(w.garrisons).every((n) => Number.isInteger(n) && n >= 0 && n <= 16) &&
    !!w.monuments &&
    Object.values(w.monuments).every((v) => typeof v === 'boolean') &&
    !!w.orders &&
    Object.values(w.orders).every(
      (o) =>
        Number.isFinite(o?.start) &&
        Array.isArray(o.path) &&
        o.path.length > 0 &&
        o.path.length <= 80 &&
        o.path.every((p) => Number.isInteger(p?.x) && Number.isInteger(p?.z)),
    ) &&
    Number.isSafeInteger(w.cycle) &&
    w.cycle >= 0 &&
    Number.isSafeInteger(w.lastLoss) &&
    w.lastLoss >= 0 &&
    Number.isInteger(w.lastTheft) &&
    w.lastTheft >= 0 &&
    w.lastTheft <= 12 &&
    !!w.districts &&
    Object.values(w.districts).every(
      (h) =>
        Number.isInteger(h?.level) &&
        h.level >= 0 &&
        h.level <= 6 &&
        [h.prestige, h.crime].every((v) => Number.isInteger(v) && v >= 0 && v <= 100),
    ) &&
    (w.incursion === null ||
      (Number.isInteger(w.incursion?.start) &&
        w.incursion.start <= w.cycle &&
        w.incursion.start >= 0 &&
        Number.isInteger(w.incursion.target) &&
        (w.incursion.retreat === undefined ||
          (Number.isInteger(w.incursion.retreat) &&
            w.incursion.retreat >= w.incursion.start &&
            w.incursion.retreat <= w.cycle)) &&
        Array.isArray(w.incursion.path) &&
        w.incursion.path.length >= 2 &&
        w.incursion.path.length <= 55 &&
        w.incursion.path.every((p) => Number.isInteger(p?.x) && Number.isInteger(p?.z)))) &&
    !!w.conditions &&
    Object.values(w.conditions).every((c) =>
      [c?.fire, c?.wear, c?.illness].every((v) => Number.isInteger(v) && v >= 0 && v <= 100),
    ) &&
    w.terrain?.id === terrain.id &&
    w.terrain.version === terrain.version &&
    w.terrain.seed === terrain.seed &&
    Array.isArray(w.buildings) &&
    w.buildings.every(
      (b) =>
        types.includes(b.kind) &&
        (b.deck === undefined || Number.isFinite(b.deck)) &&
        (b.kind === 'terrace'
          ? b.turn === 0 &&
            [b.extent?.w ?? 1, b.extent?.d ?? 1].every(
              (v) => Number.isInteger(v) && v >= 1 && v <= 12,
            )
          : !b.extent) &&
        (!b.paving ||
          (b.kind === 'plaza' &&
            Array.isArray(b.paving) &&
            b.paving.length === 9 &&
            b.paving.every(
              (r, i) =>
                r?.kind === 'road' && r.x === b.x + Math.floor(i / 3) && r.z === b.z + (i % 3),
            ))) &&
        (!b.span ||
          (b.kind === 'road' &&
            Number.isFinite(b.span.deck) &&
            [b.span.index, b.span.id, b.span.length].every(Number.isInteger) &&
            b.span.index >= 0 &&
            b.span.index < b.span.length &&
            b.span.length <= 14)) &&
        (b.paused === undefined || (typeof b.paused === 'boolean' && specs[b.kind].jobs > 0)) &&
        b.turn >= 0 &&
        b.turn < 8 &&
        [b.x, b.z, b.turn].every(Number.isInteger),
    ) &&
    validMemorials(w) &&
    [w.stock?.gold].every((n) => Number.isSafeInteger(n) && n >= 0) &&
    Number.isFinite(w.elapsed) &&
    w.elapsed >= 0 &&
    w.elapsed < balance.stepMs &&
    !!w.inventory &&
    Object.values(w.inventory).every(validInventory) &&
    !!w.cleared &&
    Object.values(w.cleared).every((n) => Number.isInteger(n) && n >= 0) &&
    [w.policy?.tax, w.policy?.wage].every((n) => [0, 1, 2].includes(n)) &&
    goods.every((g) => {
      const order = w.policy.orders?.[g]
      return (
        order &&
        ['buy', 'keep', 'sell'].includes(order.mode) &&
        Number.isSafeInteger(order.limit) &&
        order.limit >= 0
      )
    })
  )
}
