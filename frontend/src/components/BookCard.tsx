import type { Book, ShelfEntry } from '../types'
import ShelfSelector from './ShelfSelector'

interface BookCardProps {
  book: Book
  shelfEntry?: ShelfEntry
}

export default function BookCard({ book, shelfEntry }: BookCardProps) {
  const coverSrc = book.coverId
    ? `https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`
    : null

  return (
    <article className="book-card">
      <div className="book-cover">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={`Cover of ${book.title}`}
            loading="lazy"
            onError={e => {
              const img = e.currentTarget
              img.style.display = 'none'
              img.nextElementSibling?.removeAttribute('hidden')
            }}
          />
        ) : null}
        <div className="cover-placeholder" hidden={!!coverSrc}>
          <span>{book.title.charAt(0)}</span>
        </div>
      </div>
      <div className="book-info">
        <h3 className="book-title">{book.title}</h3>
        {book.authors.length > 0 && (
          <p className="book-authors">{book.authors.join(', ')}</p>
        )}
        {book.firstPublished && (
          <p className="book-year">{book.firstPublished}</p>
        )}
        <ShelfSelector book={book} shelfEntry={shelfEntry} />
      </div>
    </article>
  )
}
