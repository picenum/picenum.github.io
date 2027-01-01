import { type World } from '../simulation/world'
import { terrain } from '../world/terrain'
import { empty, policy, specs, balance, types, goods, type Inventory } from '../data/game'
export async function slot(
  world?: World,
  key: 'manual' | 'automatic' = 'manual',
): Promise<World | undefined> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('picenum', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('city')
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('city', world ? 'readwrite' : 'readonly')
      const store = tx.objectStore('city')
      const request = world ? store.put(world, key) : store.get(key)
      tx.oncomplete = () => {
        const saved: World | undefined = world ?? request.result
        if (!world && saved?.format === 4 && saved.inventory && saved.policy?.orders) {
          for (const [id, items] of Object.entries(saved.inventory))
            saved.inventory[Number(id)] = { ...empty(), ...items }
          saved.policy.orders = { ...policy().orders, ...saved.policy.orders }
          saved.orders = {}
          saved.monuments = {}
          saved.format = 5
        }
        if (!world && saved?.format === 5 && saved.inventory && saved.policy?.orders) {
          for (const items of Object.values(saved.inventory)) {
            items.pigs = 0
            items.wool = 0
            items.cloth = 0
          }
          saved.policy.orders = { ...policy().orders, ...saved.policy.orders }
          saved.garrisons = {}
          saved.orders = {}
          // Keep the original footprint of older squares instead of overwriting adjacent lots.
          for (const b of saved.buildings ?? []) if (b.kind === 'plaza') b.legacy = true
          saved.format = 6
        }
        resolve(saved)
      }
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

function validInventory(items: Inventory) {
  return goods.every((g) => Number.isSafeInteger(items?.[g]) && items[g] >= 0)
}
export function compatible(w: World) {
  return (
    w.format === 6 &&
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
        (b.paused === undefined ||
          (typeof b.paused === 'boolean' && specs[b.kind].jobs > 0 && b.support !== 'base')) &&
        (b.support === undefined || b.support === 'base' || b.support === 'built') &&
        b.turn >= 0 &&
        b.turn < 8 &&
        [b.x, b.z, b.turn].every(Number.isInteger),
    ) &&
    [w.stock?.gold, w.people].every((n) => Number.isSafeInteger(n) && n >= 0) &&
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
