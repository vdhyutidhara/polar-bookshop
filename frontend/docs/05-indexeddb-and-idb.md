# 05 — IndexedDB and the `idb` Library

## Why not `localStorage`?

`localStorage` seems simple:

```ts
localStorage.setItem('shelf', JSON.stringify(entries))
```

But it has serious limitations:

| | `localStorage` | IndexedDB |
|---|---|---|
| Size limit | ~5 MB | Hundreds of MB (quota-managed) |
| API | Synchronous | Asynchronous (non-blocking) |
| Data types | Strings only | Any structured data (objects, ArrayBuffers, Blobs) |
| Querying | None — you get/set by key | Indexes, ranges, cursors |
| Transactions | None | ACID transactions |
| Web Workers | Not available | Available |

Synchronous `localStorage` blocks the main thread — a large read/write can cause the UI to freeze or drop frames.

## IndexedDB concepts

**Database**: A named container with a version number. `shelf-db` at version `1`.

**Object store**: Like a table. Each store has a `keyPath` (primary key). Shelf has three:
- `shelf` — keyed on `bookKey` (string), has a `by-shelf` index
- `sync-queue` — auto-incrementing integer key
- `search-cache` — keyed on `query` (string)

**Index**: A secondary key on an object store. The `by-shelf` index on the `shelf` store lets you efficiently query all books in a specific shelf without scanning every record.

**Transaction**: All reads and writes happen inside a transaction. A transaction is either fully committed or fully rolled back — no partial writes. You specify the mode: `readonly` or `readwrite`.

**Cursor**: Used to iterate over a range of records. The `idb` library wraps this in convenient `getAll` / `getAllFromIndex` calls.

## The `idb` library

The raw IndexedDB API uses events and callbacks:

```ts
// Raw IndexedDB — verbose and error-prone
const request = indexedDB.open('shelf-db', 1)
request.onsuccess = (e) => {
  const db = e.target.result
  const tx = db.transaction('shelf', 'readwrite')
  const store = tx.objectStore('shelf')
  const addRequest = store.put(entry)
  addRequest.onsuccess = () => { /* ... */ }
  addRequest.onerror = () => { /* ... */ }
}
```

The `idb` library wraps this in a clean Promise-based API with TypeScript generics:

```ts
// With idb — clean and type-safe
const db = await openDB<ShelfDB>('shelf-db', 1, { upgrade(db) { ... } })
await db.put('shelf', entry)
const all = await db.getAll('shelf')
```

## Schema definition in `src/db.ts`

```ts
interface ShelfDB extends DBSchema {
  shelf: {
    key: string           // type of the keyPath value
    value: ShelfEntry     // type of objects stored
    indexes: { 'by-shelf': ShelfName }
  }
  'sync-queue': {
    key: number
    value: SyncQueueItem
  }
}
```

This `DBSchema` interface is only a TypeScript hint — it doesn't affect runtime behavior. It makes `db.get('shelf', bookKey)` return `ShelfEntry | undefined` instead of `unknown`, catching bugs at compile time.

## Schema versioning

The second argument to `openDB` is the **version number**. The `upgrade` callback runs only when the version increases:

```ts
openDB<ShelfDB>('shelf-db', 1, {
  upgrade(db, oldVersion, newVersion) {
    if (oldVersion < 1) {
      db.createObjectStore('shelf', { keyPath: 'bookKey' })
    }
    // Future: if (oldVersion < 2) { add new store here }
  }
})
```

This is the migration system — never delete and recreate stores, always check the old version and apply the delta.

## Why three stores instead of one

Shelf uses three separate object stores intentionally:

1. **`shelf`** — user data, never evict
2. **`sync-queue`** — write-ahead log of mutations pending sync, should be processed and deleted
3. **`search-cache`** — ephemeral search results with TTL, safe to clear without data loss

Separating them means you can implement TTL eviction for `search-cache` without any risk of accidentally touching shelf data.

## Further reading
- [MDN: IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [idb on GitHub](https://github.com/jakearchibald/idb)
- [web.dev: Storage for the web](https://web.dev/articles/storage-for-the-web)
