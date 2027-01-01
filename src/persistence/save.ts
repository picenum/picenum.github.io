import { type World } from '../simulation/world'
import { terrain } from '../world/terrain'
import { address, balance, types, goods, tiers, residence, type Inventory } from '../data/game'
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
    w.terrain?.id === terrain.id &&
    w.terrain.version === terrain.version &&
    w.terrain.seed === terrain.seed &&
    Array.isArray(w.buildings) &&
    w.buildings.every(
      (b) =>
        types.includes(b.kind) &&
        b.turn >= 0 &&
        b.turn < 8 &&
        [b.x, b.z, b.turn].every(Number.isInteger),
    ) &&
    Number.isSafeInteger(w.stock?.gold) &&
    w.stock.gold >= 0 &&
    !!w.households &&
    Object.entries(w.households).every(
      ([id, home]) =>
        home &&
        tiers.includes(home.tier) &&
        Number.isSafeInteger(home.people) &&
        home.people >= 0 &&
        home.people <= residence[home.tier] &&
        w.buildings.some((b) => b.kind === 'house' && String(address(b)) === id),
    ) &&
    Array.isArray(w.caravans) &&
    w.caravans.every(
      (r) =>
        r &&
        r.from !== r.to &&
        goods.includes(r.good) &&
        Number.isInteger(r.amount) &&
        r.amount >= 1 &&
        r.amount <= balance.caravanCapacity &&
        Number.isSafeInteger(r.reserve) &&
        r.reserve >= 0 &&
        [r.from, r.to].every((id) =>
          w.buildings.some((b) => b.kind === 'depot' && address(b) === id),
        ),
    ) &&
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
