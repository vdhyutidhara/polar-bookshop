# 07 — Open Library API

## What is Open Library?

[Open Library](https://openlibrary.org/) is a project by the Internet Archive with over 20 million catalog records. It provides a free, no-auth-required REST API for searching books and fetching metadata.

## Search endpoint

```
GET https://openlibrary.org/search.json?q=dune&fields=key,title,author_name,cover_i,first_publish_year&limit=20
```

**Query parameters:**

| Param | Description |
|---|---|
| `q` | Full-text search query |
| `fields` | Comma-separated list of fields to return |
| `limit` | Max number of results (default 100, we use 20) |
| `author` | Filter by author name |
| `title` | Filter by title only |

## Why `fields` matters

Without `fields`, each result object has ~40 keys including ratings, subject headings, publisher history, and other metadata you don't need. With `fields`:

- Without: ~80 KB for 20 results
- With `fields=key,title,author_name,cover_i,first_publish_year`: ~8 KB

This is a **projection** — you're asking the server to return only the columns you need, like `SELECT key, title FROM books` vs `SELECT *`.

## Response shape

```json
{
  "numFound": 1234,
  "start": 0,
  "docs": [
    {
      "key": "/works/OL45804W",
      "title": "Dune",
      "author_name": ["Frank Herbert"],
      "cover_i": 8739161,
      "first_publish_year": 1965
    }
  ]
}
```

Note that `author_name` is an array — a book can have multiple authors. In `useBooks.ts`, we take the first two: `doc.author_name.slice(0, 2)`.

## Cover image URL

```
https://covers.openlibrary.org/b/id/{cover_i}-{size}.jpg
```

Available sizes: `-S` (small), `-M` (medium ~180×), `-L` (large ~400×)

```ts
const coverSrc = book.coverId
  ? `https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`
  : null
```

Note: `cover_i` can be `null` for books without a cover image. Always handle this case.

Also, a valid `cover_i` doesn't guarantee the image exists — the cover server may 404. That's why `BookCard.tsx` has an `onError` handler:

```tsx
onError={e => {
  e.currentTarget.style.display = 'none'
  e.currentTarget.nextElementSibling?.removeAttribute('hidden')
}}
```

## `encodeURIComponent` — why it matters

```ts
const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}`
```

A query like `"Harry Potter & the Chamber"` contains `&` and spaces, which are special characters in URLs. Without encoding:
- `&` would be interpreted as a second query parameter separator
- Spaces would be invalid (should be `%20` or `+`)

`encodeURIComponent` converts special characters to percent-encoded equivalents: `Harry%20Potter%20%26%20the%20Chamber`.

## CORS — why this works from the browser

Cross-Origin Resource Sharing (CORS) is a browser security policy. By default, browsers block JavaScript from fetching URLs on a different domain than the page.

Open Library sets `Access-Control-Allow-Origin: *` on their API responses, explicitly allowing any origin to read the response. You can verify this in DevTools → Network → click the request → Response Headers.

For APIs that don't allow CORS (most private APIs), you need a backend proxy — a server on your same origin that forwards the request.

## Rate limiting

Open Library asks that you use a `User-Agent` header identifying your app and avoid hammering the API. The 400ms debounce in `useBooks.ts` naturally limits requests while the user types. For a production app, add:

```ts
headers: { 'User-Agent': 'Shelf/1.0 (your@email.com)' }
```

## Works vs Editions

Open Library distinguishes:
- **Work**: The abstract book (e.g. "Dune" by Frank Herbert — `/works/OL45804W`)
- **Edition**: A specific printing (e.g. the 1990 Ace paperback — `/books/OL7353617M`)

The Search API returns works by default. This is what we use — a work key is stable across all editions and is the right key to use as a shelf identifier.

## Further reading
- [Open Library API docs](https://openlibrary.org/developers/api)
- [MDN: encodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent)
- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
