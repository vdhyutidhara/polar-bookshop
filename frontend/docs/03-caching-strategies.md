# 03 — Caching Strategies

Workbox provides several caching strategies. Choosing the right one depends on how fresh the data needs to be vs how important offline availability is.

## The three strategies in Shelf

### 1. Cache First — cover images

```ts
registerRoute(
  ({ url }) => url.hostname === 'covers.openlibrary.org',
  new CacheFirst({ cacheName: 'ol-covers', plugins: [...] })
)
```

**Flow**: Check cache → if hit, return it. Only go to network if not cached.

**Why here**: Cover images are identified by a stable numeric ID (e.g. `covers.openlibrary.org/b/id/8739161-M.jpg`). The content never changes for a given ID. Serving from cache saves a network round-trip on every render of `MyShelf` and works fully offline after the first visit.

```
Request → Cache? YES → Return cached image (fast, no network)
                 NO  → Fetch → Store → Return
```

### 2. Network First — search results

```ts
registerRoute(
  ({ url }) => url.hostname === 'openlibrary.org' && url.pathname === '/search.json',
  new NetworkFirst({ cacheName: 'ol-search', networkTimeoutSeconds: 5, plugins: [...] })
)
```

**Flow**: Try network → if response in 5s, cache it and return. If network fails or times out, fall back to cached response.

**Why here**: Search results change as Open Library adds new books. You want fresh data when online, but stale data is better than nothing when offline.

```
Request → Network (timeout: 5s)
            SUCCESS → Cache → Return fresh result
            FAIL/TIMEOUT → Cache? YES → Return stale result
                                   NO  → Network error
```

### 3. Stale While Revalidate (SWR) — not used directly, but worth knowing

**Flow**: Return cached response immediately (fast), AND simultaneously fetch from network to update the cache for next time.

**Best for**: Resources that update occasionally where you prefer speed over absolute freshness. Example: a user's profile avatar.

```
Request → Cache (immediate response) + Network (background update)
```

## Decision table

| Resource | Changes? | Offline critical? | Strategy |
|---|---|---|---|
| App JS/CSS/HTML | Only on deploy | Yes | Precache (Cache First) |
| Book cover images | Never (ID-stable) | Nice to have | Cache First |
| Search API results | Yes (new books) | Nice to have | Network First |
| User shelf data | User-controlled | Yes | IndexedDB (not SW cache) |

## `ExpirationPlugin` — the safety valve

Without limits, caches grow forever. `ExpirationPlugin` evicts entries when:
- **`maxEntries`** is exceeded (oldest entries removed first)
- **`maxAgeSeconds`** is exceeded (entries older than N seconds removed)

```ts
new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 })
```

This means Shelf keeps up to 200 cover images for 30 days, then evicts old ones.

## Service worker cache vs `Cache-Control` headers

These are separate systems:

| | SW Cache (Cache Storage API) | HTTP Cache (browser built-in) |
|---|---|---|
| Controlled by | Your service worker JavaScript | Server response headers |
| Works offline | Yes — survives network loss | No — needs a network response |
| Survives page reload | Yes | Yes |
| Scope | Per origin | Per URL |

When a SW uses `CacheFirst`, it never even reaches the HTTP cache — the response comes from `caches.match()` directly. When using `NetworkFirst`, if the network response arrives, it's stored in the SW cache (and may also populate the HTTP cache if headers allow).

## Further reading
- [Workbox strategies](https://developer.chrome.com/docs/workbox/caching-strategies-overview/)
- [Jake Archibald: Offline cookbook](https://jakearchibald.com/2014/offline-cookbook/)
