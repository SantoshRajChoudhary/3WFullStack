import { Search, X } from 'lucide-react';

export default function SearchBar({
  value,
  onChange,
  onClear,
  onSubmit,
  placeholder = 'Search promotions, users, posts...',
}) {
  function handleFormSubmit(event) {
    event.preventDefault();
    if (onSubmit) onSubmit(value);
  }

  return (
    <form className="search-bar" onSubmit={handleFormSubmit} role="search">
      <div className="search-input-box">
        <input
          type="text"
          className="search-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Search posts"
        />
        {value && (
          <button
            type="button"
            className="search-clear"
            onClick={onClear}
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </div>
      <button type="submit" className="search-submit-btn" aria-label="Search">
        <Search size={17} />
      </button>
    </form>
  );
}
