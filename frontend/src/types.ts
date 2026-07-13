export type ShelfName = 'want-to-read' | 'reading' | 'read'

export const SHELF_LABELS: Record<ShelfName, string> = {
  'want-to-read': 'Want to Read',
  reading: 'Reading',
  read: 'Read',
}

export interface Book {
  key: string
  title: string
  authors: string[]
  coverId: number | null
  firstPublished: number | null
}

export interface ShelfEntry {
  bookKey: string
  shelf: ShelfName
  addedAt: number
  book: Book
}

export interface SyncQueueItem {
  id?: number
  operation: 'add' | 'move' | 'remove'
  payload: {
    bookKey: string
    shelf?: ShelfName
    addedAt?: number
    book?: Book
  }
  queuedAt: number
}
