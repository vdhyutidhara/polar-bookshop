import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { Book, ShelfEntry, ShelfName, SyncQueueItem } from './types'

interface ShelfDB extends DBSchema {
  shelf: {
    key: string
    value: ShelfEntry
    indexes: { 'by-shelf': ShelfName }
  }
  'sync-queue': {
    key: number
    value: SyncQueueItem
  }
  'search-cache': {
    key: string
    value: { query: string; results: Book[]; cachedAt: number }
  }
}

let dbPromise: Promise<IDBPDatabase<ShelfDB>> | null = null

function getDB(): Promise<IDBPDatabase<ShelfDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ShelfDB>('shelf-db', 1, {
      upgrade(db) {
        const shelfStore = db.createObjectStore('shelf', { keyPath: 'bookKey' })
        shelfStore.createIndex('by-shelf', 'shelf')
        db.createObjectStore('sync-queue', { keyPath: 'id', autoIncrement: true })
        db.createObjectStore('search-cache', { keyPath: 'query' })
      },
    })
  }
  return dbPromise
}

export async function getShelfEntries(): Promise<ShelfEntry[]> {
  const db = await getDB()
  return db.getAll('shelf')
}

export async function upsertShelfEntry(entry: ShelfEntry): Promise<void> {
  const db = await getDB()
  await db.put('shelf', entry)
}

export async function removeShelfEntry(bookKey: string): Promise<void> {
  const db = await getDB()
  await db.delete('shelf', bookKey)
}

export async function enqueueSync(item: Omit<SyncQueueItem, 'id'>): Promise<void> {
  const db = await getDB()
  await db.add('sync-queue', item as SyncQueueItem)
}

export async function drainSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB()
  return db.getAll('sync-queue')
}

export async function deleteSyncItem(id: number): Promise<void> {
  const db = await getDB()
  await db.delete('sync-queue', id)
}

export async function getCachedSearch(query: string): Promise<Book[] | null> {
  const db = await getDB()
  const entry = await db.get('search-cache', query)
  if (!entry) return null
  const ttl = 24 * 60 * 60 * 1000
  if (Date.now() - entry.cachedAt > ttl) return null
  return entry.results
}

export async function setCachedSearch(query: string, results: Book[]): Promise<void> {
  const db = await getDB()
  await db.put('search-cache', { query, results, cachedAt: Date.now() })
}
