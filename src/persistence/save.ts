import { type World } from '../simulation/world'
import { terrain } from '../world/terrain'
import { specs, balance, types, goods, type Inventory } from '../data/game'
export async function slot(world?: World): Promise<World | undefined> {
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
      const request = world ? store.put(world, 'manual') : store.get('manual')
      tx.oncomplete = () => resolve(world ?? request.result)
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
    w.format === 4 &&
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
