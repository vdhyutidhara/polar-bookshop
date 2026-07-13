# 06 — Local-First Design

## What is local-first software?

Local-first software stores **all user data on the local device first**. The network is used for sync, not as the source of truth. The defining properties (from the Ink & Switch research group's 2019 paper):

1. **Fast** — all reads and writes touch local storage (microseconds, not milliseconds)
2. **Works offline** — full functionality without a network connection
3. **Not trapped in a single device** — sync to other devices when online
4. **Collaboration** — multiple users can work simultaneously (the hard part)
5. **Long-lived** — data outlives any particular cloud service
6. **Privacy and security** — your data lives on your device

Shelf implements principles 1, 2, and 5. Principles 3 and 4 require a sync backend and conflict resolution.

## Optimistic UI

In a traditional server-first app:
```
User action → API request → Wait → Update UI
```

If the network is slow, the UI is frozen. If the user is offline, the action fails.

In Shelf (local-first):
```
User action → Write to IDB (immediate) → Update UI instantly → Queue for sync
```

The UI responds immediately. The sync happens asynchronously. This is called **optimistic UI** — you assume the write will succeed and update the state without waiting for confirmation.

Look at `src/hooks/useShelf.ts`:

```ts
const addToShelf = async (book: Book, shelf: ShelfName) => {
  const entry = { bookKey: book.key, shelf, addedAt: Date.now(), book }
  await upsertShelfEntry(entry)          // write to IDB
  await enqueueSync({ ... })            // queue for later sync
  setEntries(prev => [...prev, entry])   // update React state immediately
}
```

The user sees the book added to their shelf instantly. The sync queue handles the rest.

## Denormalization for offline reads

In a relational database you'd store books and shelf entries in separate tables, then `JOIN` them:

```sql
SELECT books.title, shelf_entries.shelf
FROM shelf_entries
JOIN books ON books.key = shelf_entries.bookKey
```

IndexedDB has no joins. A `getAll` from one store gives you data from that store only.

Shelf stores the full `Book` object inside each `ShelfEntry`:

```ts
interface ShelfEntry {
  bookKey: string
  shelf: ShelfName
  addedAt: number
  book: Book    // denormalized — full book data copied here
}
```

This means `MyShelf.tsx` reads everything it needs in a single `getShelfEntries()` call — no secondary lookups, no network calls. The page renders fully offline.

The trade-off: if a book's metadata changed on Open Library, your local copy would be stale until you re-add the book. For a personal tracker, this is acceptable.

## Conflict resolution

Shelf is single-user, single-device. There are no conflicts because only one actor writes to the database.

If you add multi-device sync, you need a conflict resolution strategy. The simplest is **last-write-wins (LWW)**: the write with the most recent timestamp wins. This is what Shelf's `addedAt` timestamp enables.

LWW fails when two devices write simultaneously (the same millisecond) or when clocks are skewed. More robust approaches:

- **CRDTs** (Conflict-free Replicated Data Types): data structures designed so concurrent writes can always be merged without conflicts. Libraries: [Automerge](https://automerge.org/), [Yjs](https://yjs.dev/)
- **Operational Transformation (OT)**: transforms operations so they can be applied in any order. Used by Google Docs.

## How this connects to AI Engineering

Local-first principles are increasingly relevant in AI:

- **On-device inference**: running an LLM locally (Ollama, llama.cpp) means inference works offline and data never leaves the device — local-first for AI
- **Embedding stores**: vector databases like ChromaDB can run locally; your embeddings are your data, and the same "local is the source of truth" principle applies
- **Offline-capable AI assistants**: a PWA with a local embedding index can provide semantic search without a network call

The same pattern in Shelf — write locally, sync later — applies to an AI app that generates embeddings from user notes and syncs them to a cloud search index.

## Further reading
- [Ink & Switch: Local-first software](https://www.inkandswitch.com/local-first/) (the foundational paper)
- [Automerge CRDT library](https://automerge.org/)
- [Martin Kleppmann: Designing Data-Intensive Applications](https://dataintensive.net/) (ch. 5–9 on replication and consistency)
