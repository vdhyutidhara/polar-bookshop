import type { Book, ShelfEntry, ShelfName } from '../types'
import { SHELF_LABELS } from '../types'
import { useShelf } from '../hooks/useShelf'

interface ShelfSelectorProps {
  book: Book
  shelfEntry?: ShelfEntry
}

const SHELF_ORDER: ShelfName[] = ['want-to-read', 'reading', 'read']

export default function ShelfSelector({ book, shelfEntry }: ShelfSelectorProps) {
  const { addToShelf, moveToShelf, removeFromShelf } = useShelf()

  const handleClick = async (shelf: ShelfName) => {
    if (!shelfEntry) {
      await addToShelf(book, shelf)
    } else if (shelfEntry.shelf === shelf) {
      await removeFromShelf(book.key)
    } else {
      await moveToShelf(book.key, shelf)
    }
  }

  return (
    <div className="shelf-selector" role="group" aria-label="Add to shelf">
      {SHELF_ORDER.map(shelf => (
        <button
          key={shelf}
          className={`shelf-btn${shelfEntry?.shelf === shelf ? ' active' : ''}`}
          onClick={() => handleClick(shelf)}
          aria-pressed={shelfEntry?.shelf === shelf}
        >
          {SHELF_LABELS[shelf]}
        </button>
      ))}
    </div>
  )
}
