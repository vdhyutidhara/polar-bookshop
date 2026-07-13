# 01 — Vite and Bundling

## What is a bundler?

A **module bundler** takes your many source files (TypeScript, CSS, images) and packages them into optimized files browsers can load efficiently. Without a bundler, the browser would need to fetch hundreds of separate files and parse raw TypeScript, which it can't do natively.

## Why Vite is different from Webpack

Traditional bundlers like Webpack **bundle everything first**, then serve it. On a large app this means waiting 10–30 seconds before you see anything in the browser.

Vite flips the model:

| Mode | What happens |
|---|---|
| **Development** (`vite dev`) | No bundling at all. Vite serves each file as-is over native ES Modules. The browser imports them directly. Changes are hot-patched in milliseconds. |
| **Production** (`vite build`) | Uses **Rollup** to bundle, minify, and tree-shake into optimized chunks. |

This is why `npm run dev` starts instantly — there is nothing to build.

## How Vite's dev server works

When you import `import { useState } from 'react'`, Vite:
1. Intercepts the bare module specifier `react`
2. Rewrites it to an actual URL: `/node_modules/.vite/deps/react.js`
3. Returns a pre-bundled version of just that package (only done once, cached)

Your own files (`src/App.tsx`) are transformed on demand — only when the browser requests them — using esbuild, which is 10–100× faster than TypeScript's own compiler.

## HMR (Hot Module Replacement)

When you save a file, Vite sends only the changed module over a WebSocket. React components re-render without losing state. This is possible because ES Modules are live bindings, not a snapshot — Vite can surgically swap one module in the graph.

## Production build with Rollup

`vite build` runs Rollup under the hood:

1. **Tree-shaking**: Dead code (unused exports) is removed. If you import `{ useEffect }` from React, unused React APIs don't ship.
2. **Minification**: Variable names are shortened, whitespace removed.
3. **Code splitting**: Rollup splits the output into multiple chunks so the browser can cache them independently.

## `manualChunks` in `vite.config.ts`

Look at this in `vite.config.ts`:

```ts
manualChunks(id) {
  if (id.includes('node_modules/react') || ...) return 'react-vendor'
  if (id.includes('node_modules/idb')) return 'idb-vendor'
}
```

**Why this matters for caching**: Each chunk gets a content hash in its filename (e.g. `react-vendor-DiLBUKeO.js`). If you change `BookCard.tsx`, only `index-[hash].js` changes — the React chunk hash stays the same, so users who have visited before don't re-download 74 KB of React. This is called **long-term caching**.

## What `type="module"` on the script tag means

In `index.html`:
```html
<script type="module" src="/src/main.tsx"></script>
```

`type="module"` tells the browser to treat this as an ES Module — it can `import` other modules. It also defers execution automatically (no `defer` attribute needed), and enables strict mode.

## Source maps

After `vite build`, the `dist/` folder contains minified code. Source maps (`.js.map` files) map minified positions back to your original TypeScript. DevTools uses them to show your original source when debugging a production build.

## Further reading
- [Vite guide](https://vite.dev/guide/)
- [Rollup docs on code splitting](https://rollupjs.org/tutorial/#code-splitting)
- [Jake Archibald: ES Modules in the browser](https://jakearchibald.com/2017/es-modules-in-browsers/)
