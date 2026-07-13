import { useState, useEffect, useCallback } from 'react'
import type { Book, ShelfEntry, ShelfName } from '../types'
import {
  getShelfEntries,
  upsertShelfEntry,
  removeShelfEntry,
  enqueueSync,
} from '../db'

interface UseShelfReturn {
  entries: ShelfEntry[]
  addToShelf: (book: Book, shelf: ShelfName) => Promise<void>
  moveToShelf: (bookKey: string, shelf: ShelfName) => Promise<void>
  removeFromShelf: (bookKey: string) => Promise<void>
  getEntryForBook: (bookKey: string) => ShelfEntry | undefined
}

export function useShelf(): UseShelfReturn {
  const [entries, setEntries] = useState<ShelfEntry[]>([])

  useEffect(() => {
    getShelfEntries().then(setEntries)
  }, [])

  const addToShelf = useCallback(async (book: Book, shelf: ShelfName) => {
    const entry: ShelfEntry = { bookKey: book.key, shelf, addedAt: Date.now(), book }
    await upsertShelfEntry(entry)
    await enqueueSync({ operation: 'add', payload: { bookKey: book.key, shelf, addedAt: entry.addedAt, book }, queuedAt: Date.now() })
    setEntries(prev => {
      const without = prev.filter(e => e.bookKey !== book.key)
      return [...without, entry]
    })
  }, [])

  const moveToShelf = useCallback(async (bookKey: string, newShelf: ShelfName) => {
    const existing = entries.find(e => e.bookKey === bookKey)
    if (!existing) return
    const entry: ShelfEntry = { ...existing, shelf: newShelf }
    await upsertShelfEntry(entry)
    await enqueueSync({ operation: 'move', payload: { bookKey, shelf: newShelf }, queuedAt: Date.now() })
    setEntries(prev => prev.map(e => e.bookKey === bookKey ? entry : e))
  }, [entries])

  const removeFromShelf = useCallback(async (bookKey: string) => {
    await removeShelfEntry(bookKey)
    await enqueueSync({ operation: 'remove', payload: { bookKey }, queuedAt: Date.now() })
    setEntries(prev => prev.filter(e => e.bookKey !== bookKey))
  }, [])

  const getEntryForBook = useCallback(
    (bookKey: string) => entries.find(e => e.bookKey === bookKey),
    [entries]
  )

  return { entries, addToShelf, moveToShelf, removeFromShelf, getEntryForBook }
}
