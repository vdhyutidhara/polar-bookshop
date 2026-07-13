import { useMemo } from 'react'
import BookCard from '../components/BookCard'
import { useShelf } from '../hooks/useShelf'
import type { ShelfEntry, ShelfName } from '../types'
import { SHELF_LABELS } from '../types'

const SHELF_ORDER: ShelfName[] = ['reading', 'want-to-read', 'read']

export default function MyShelf() {
  const { entries } = useShelf()

  const grouped = useMemo(() => {
    const groups: Record<ShelfName, ShelfEntry[]> = {
      'want-to-read': [],
      reading: [],
      read: [],
    }
    entries.forEach(e => groups[e.shelf].push(e))
    return groups
  }, [entries])

  if (entries.length === 0) {
    return (
      <div className="page my-shelf-page">
        <h1>My Shelf</h1>
        <p className="hint">Your shelf is empty. Search for books and add them here.</p>
      </div>
    )
  }

  return (
    <div className="page my-shelf-page">
      <h1>My Shelf</h1>
      {SHELF_ORDER.map(shelf => {
        const shelfEntries = grouped[shelf]
        if (shelfEntries.length === 0) return null
        return (
          <section key={shelf} className="shelf-section">
            <h2>{SHELF_LABELS[shelf]} <span className="count">({shelfEntries.length})</span></h2>
            <ul className="book-grid">
              {shelfEntries.map(entry => (
                <li key={entry.bookKey}>
                  <BookCard book={entry.book} shelfEntry={entry} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
