import { useState } from 'react'
import SearchBar from '../components/SearchBar'
import BookCard from '../components/BookCard'
import { useBooks } from '../hooks/useBooks'
import { useShelf } from '../hooks/useShelf'

export default function Search() {
  const [query, setQuery] = useState('')
  const { books, isLoading, error, search } = useBooks()
  const { getEntryForBook } = useShelf()

  const handleChange = (value: string) => {
    setQuery(value)
    search(value)
  }

  return (
    <div className="page search-page">
      <h1>Find Books</h1>
      <SearchBar value={query} onChange={handleChange} />
      {isLoading && <p className="status" aria-live="polite">Searching…</p>}
      {error && <p className="status error" role="alert">{error}</p>}
      {!isLoading && !error && books.length === 0 && query.trim() && (
        <p className="status">No results for "{query}"</p>
      )}
      {!query.trim() && (
        <p className="hint">Type a title, author, or keyword to start.</p>
      )}
      <ul className="book-grid">
        {books.map(book => (
          <li key={book.key}>
            <BookCard book={book} shelfEntry={getEntryForBook(book.key)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
