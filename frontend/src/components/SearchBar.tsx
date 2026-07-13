interface SearchBarProps {
  value: string
  onChange: (value: string) => void
}

export default function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <div className="search-bar">
      <input
        type="search"
        placeholder="Search books by title, author, or ISBN…"
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label="Search books"
      />
    </div>
  )
}
