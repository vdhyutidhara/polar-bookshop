/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { CacheFirst, NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { BackgroundSyncPlugin } from 'workbox-background-sync'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

clientsClaim()

// Precache all assets emitted by Vite (JS chunks, CSS, HTML, icons)
precacheAndRoute(self.__WB_MANIFEST)

// Cover images are keyed by a stable numeric ID — they never change content.
// Cache-First means the SW serves from cache on every visit after the first,
// with zero network cost.
registerRoute(
  ({ url }) => url.hostname === 'covers.openlibrary.org',
  new CacheFirst({
    cacheName: 'ol-covers',
    plugins: [
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 }),
    ],
  })
)

// Search results should be fresh when online. Network-First tries the network
// first with a 5-second timeout, then falls back to the cached response.
registerRoute(
  ({ url }) => url.hostname === 'openlibrary.org' && url.pathname === '/search.json',
  new NetworkFirst({
    cacheName: 'ol-search',
    networkTimeoutSeconds: 5,
    plugins: [
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 24 * 60 * 60 }),
    ],
  })
)

// BackgroundSyncPlugin is wired up for when a backend API is added.
// It queues failed HTTP requests in the browser's sync store and replays them
// when connectivity is restored via the Web Background Sync API.
// For the current local-only app, the IDB sync queue in useSync.ts handles this.
export const _shelfSyncPlugin = new BackgroundSyncPlugin('shelf-mutations', {
  maxRetentionTime: 7 * 24 * 60,
})
