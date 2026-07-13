# 04 — Background Sync

## The problem

Imagine you're on the subway with no signal. You add a book to your shelf. What happens?

Without background sync, the app either:
- Shows an error and loses your change
- Silently fails after a spinner

With background sync, the change is saved locally and replayed when you're back online — even if you've closed the tab.

## Two approaches in Shelf

Shelf implements both approaches so you can compare them.

### Approach 1: IDB Sync Queue (`src/hooks/useSync.ts`)

This is the approach active in the current app (no backend required).

**How it works:**
1. `useShelf.ts` writes to IndexedDB immediately (optimistic UI — the change appears instantly)
2. `useShelf.ts` also appends a `SyncQueueItem` to the `sync-queue` IDB store
3. `useSync.ts` listens for `window.addEventListener('online', ...)`
4. When online, it reads all items from `sync-queue`, "sends" them to the backend (no-op now), and deletes them from the queue

```ts
// src/hooks/useSync.ts (simplified)
window.addEventListener('online', async () => {
  const items = await drainSyncQueue()
  for (const item of items) {
    await sendToBackend(item)   // your API call here
    await deleteSyncItem(item.id)
  }
})
```

**Limitation**: If the user closes the tab before coming online, the items stay in IndexedDB and will be replayed the next time they open the app and have connectivity. The sync doesn't happen in the background without an open tab.

### Approach 2: Web Background Sync API + Workbox (`src/sw.ts`)

This is wired up but inactive until a backend exists.

**How it works:**
1. When a `fetch()` to your API fails, `BackgroundSyncPlugin` saves the request to the browser's built-in sync store
2. The browser fires a `sync` event on the service worker when connectivity is restored — even if the tab is closed
3. The SW retries the original HTTP request

```ts
// src/sw.ts
const shelfSyncPlugin = new BackgroundSyncPlugin('shelf-mutations', {
  maxRetentionTime: 7 * 24 * 60,  // retry for up to 7 days
})
// Wire it up when you add a backend:
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/shelf'),
  new NetworkOnly({ plugins: [shelfSyncPlugin] }),
  'POST'
)
```

**Advantage**: True background sync — works even with the tab closed.

## Comparing the two

| | IDB Queue (`useSync.ts`) | Background Sync API |
|---|---|---|
| Backend required | No | Yes |
| Works with closed tab | No (replays on next open) | Yes (OS-level sync) |
| Browser support | All (uses `online` event) | Chrome/Edge only (no Safari) |
| Complexity | Low | Medium |
| Retry logic | Manual | Automatic (exponential backoff) |

For a personal app with no backend, the IDB approach is simpler and sufficient. For a production app, use the Background Sync API with a fallback to the IDB approach for Safari.

## Idempotency

Both approaches require your mutations to be **idempotent** — safe to replay multiple times. If a network failure occurs after your server processes the request but before it responds, the client will retry. Your API should handle duplicate `add` operations gracefully (e.g. upsert instead of insert).

## Checking the sync queue in DevTools

1. Open `http://localhost:4173` (production build)
2. Open DevTools → Application → IndexedDB → shelf-db → sync-queue
3. Add a book while offline (DevTools → Network → Offline)
4. You should see a row in `sync-queue`
5. Go back online — the row should disappear as `useSync.ts` processes it

## Further reading
- [MDN: Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)
- [Workbox: Background Sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync/)
- [web.dev: Periodic Background Sync](https://web.dev/articles/periodic-background-sync)
