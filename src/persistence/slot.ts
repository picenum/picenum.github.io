import type { World } from '../simulation/world'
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
        resolve(saved)
      }
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
