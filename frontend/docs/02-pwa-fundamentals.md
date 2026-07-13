# 02 — PWA Fundamentals

## What is a Progressive Web App?

A PWA is a web app that uses modern browser APIs to behave like a native app:

- **Installable** — appears on the home screen / taskbar
- **Works offline** — loads without a network connection
- **Fast** — assets cached locally, no round-trip on repeat visits
- **Secure** — requires HTTPS (or localhost for dev)

The key technologies are the **Web App Manifest** and the **Service Worker**.

## Web App Manifest (`public/manifest.webmanifest`)

A JSON file that tells the browser how to present your app when installed:

```json
{
  "name": "Shelf — Personal Book Tracker",
  "short_name": "Shelf",
  "display": "standalone",
  "start_url": "/",
  "theme_color": "#e94560",
  "icons": [...]
}
```

- `display: "standalone"` — the app opens without browser chrome (no address bar), just like a native app
- `theme_color` — colors the browser's status bar and task switcher on Android
- Icons must include at least 192×192 and 512×512 for Chrome to consider the app installable

## Installability criteria (Chrome)

Chrome shows the install prompt when ALL of these are true:
1. The page is served over HTTPS (or `localhost`)
2. A valid manifest is linked with `<link rel="manifest">`
3. A service worker is registered with a `fetch` event listener
4. The icons include a 192×192 PNG

Test in DevTools → Application → Manifest to see if criteria are met.

## Service Worker lifecycle

A service worker is a JavaScript file that runs in a **background thread**, separate from your page. It acts as a programmable proxy between the browser and the network.

```
Install → Activate → Fetch (intercepts network requests)
```

1. **Install**: The SW downloads and caches precache assets. It waits here until the old SW is gone.
2. **Activate**: The new SW takes control. Old caches are cleaned up here.
3. **Fetch**: Every network request from your page passes through the SW. It decides: serve from cache, fetch from network, or both.

## `registerType: 'autoUpdate'` vs `'prompt'`

In `vite.config.ts`:
```ts
VitePWA({ registerType: 'autoUpdate' })
```

| `autoUpdate` | `prompt` |
|---|---|
| New SW activates immediately when detected | User sees "Update available" toast |
| Old tabs get the new version on next reload | Users control when to update |
| Simpler code | Better UX for apps where version mismatches matter |

For Shelf, `autoUpdate` is fine — there's no server state that could conflict between versions.

## `virtual:pwa-register` in `src/main.tsx`

`vite-plugin-pwa` generates a virtual module that wraps the raw `navigator.serviceWorker.register()` call:

```ts
import { registerSW } from 'virtual:pwa-register'
const updateSW = registerSW({
  onOfflineReady() { /* app is cached */ }
})
```

The plugin handles the awkward SW registration timing (waiting for `load` event, checking for updates, etc.).

## Precaching vs runtime caching

**Precaching** (done by Workbox in `sw.ts`): At install time, the SW fetches and stores a specific list of assets — your JS, CSS, HTML. This list is the **precache manifest**, which `vite-plugin-pwa` auto-generates from the Vite build output. These assets are served from cache on every load, making the app shell load instantly.

**Runtime caching** (also in `sw.ts`): For resources not known at build time (Open Library search results, cover images), the SW intercepts `fetch` events at runtime and caches responses based on your strategy.

## Testing the full PWA

Service workers only fully activate on production builds. To test:

```bash
npm run build
npm run preview   # serves dist/ on localhost:4173
```

Then in Chrome DevTools → Application:
- **Service Workers** — confirm status is "activated and running"
- **Manifest** — check for errors
- **Cache Storage** — see what Workbox has cached
- **IndexedDB** — see your shelf and sync queue data

## Further reading
- [web.dev: Progressive Web Apps](https://web.dev/progressive-web-apps/)
- [MDN: Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Workbox documentation](https://developer.chrome.com/docs/workbox/)
