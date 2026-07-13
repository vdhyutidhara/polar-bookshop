import { useState, useEffect, useCallback } from 'react'
import type { Book } from '../types'
import { getCachedSearch, setCachedSearch } from '../db'

interface UseBooksReturn {
  books: Book[]
  isLoading: boolean
  error: string | null
  search: (query: string) => void
}

function mapResponseDoc(doc: Record<string, unknown>): Book {
  const authors = Array.isArray(doc.author_name)
    ? (doc.author_name as string[]).slice(0, 2)
    : []
  return {
    key: doc.key as string,
    title: (doc.title as string) ?? 'Unknown Title',
    authors,
    coverId: typeof doc.cover_i === 'number' ? doc.cover_i : null,
    firstPublished: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : null,
  }
}

export function useBooks(): UseBooksReturn {
  const [books, setBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const search = useCallback((q: string) => {
    setQuery(q)
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setBooks([])
      setError(null)
      return
    }

    const timer = setTimeout(async () => {
      setIsLoading(true)
      setError(null)

      if (!navigator.onLine) {
        const cached = await getCachedSearch(query)
        if (cached) {
          setBooks(cached)
        } else {
          setError('Offline — no cached results for this search.')
          setBooks([])
        }
        setIsLoading(false)
        return
      }

      try {
        const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&fields=key,title,author_name,cover_i,first_publish_year&limit=20`
        const res = await fetch(url)
        if (!res.ok) throw new Error(`Open Library responded with ${res.status}`)
        const data = await res.json() as { docs: Record<string, unknown>[] }
        const results = (data.docs ?? []).map(mapResponseDoc)
        setBooks(results)
        await setCachedSearch(query, results)
      } catch (err) {
        const cached = await getCachedSearch(query)
        if (cached) {
          setBooks(cached)
          setError('Showing cached results — network error.')
        } else {
          setBooks([])
          setError('Search failed. Check your connection.')
        }
      } finally {
        setIsLoading(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query])

  return { books, isLoading, error, search }
}
