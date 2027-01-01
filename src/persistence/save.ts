import { type World } from '../simulation/world'
import { terrain } from '../world/terrain'
import { types, resources } from '../data/game'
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
export function compatible(w: World) {
  return (
    w.format === 2 &&
    Number.isInteger(w.streak) &&
    w.streak >= 0 &&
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
    [...resources.map((k) => w.stock[k]), w.day, w.elapsed, w.people].every(
      (n) => Number.isFinite(n) && n >= 0,
    )
  )
}

// Prior roads encoded the two diagonals separately from building quarter turns.
export function upgrade(w: World) {
  if (w.format !== 1) return w
  return {
    ...w,
    format: 2,
    streak: 0,
    buildings: w.buildings.map((b) => ({ ...b, turn: b.kind === 'road' ? b.turn : b.turn * 2 })),
  }
}
