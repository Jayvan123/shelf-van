import React, { useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, X } from 'lucide-react';
import { useBookSearch } from '../api/hooks.ts';
import { resolveCoverUrl } from '../api/client.ts';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

const MIN_CHARS = 2;
const MAX_SUGGESTIONS = 6;

/** Search pill with debounced, keyboard-navigable autocomplete (ARIA combobox). */
export const SearchInput: React.FC<SearchInputProps> = ({ value, onChange, onClear }) => {
  const navigate = useNavigate();
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const debounced = useDebouncedValue(value.trim(), 300);
  const enabled = open && debounced.length >= MIN_CHARS;
  const { data, isFetching } = useBookSearch(enabled ? debounced : '', 1, 'all');
  const suggestions = enabled ? (data?.books ?? []).slice(0, MAX_SUGGESTIONS) : [];
  const showList = enabled && (suggestions.length > 0 || isFetching);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') return close();
    if (!suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault(); // open the highlighted book instead of submitting the form
      navigate(`/book/${suggestions[active].key}`);
      close();
    }
  };

  return (
    <div
      ref={wrapRef}
      style={{ position: 'relative', width: '100%' }}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) close();
      }}
    >
      <div
        className="pill-field"
        style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: '#f4f4f5',
          borderRadius: '9999px',
          padding: '0 16px',
          height: '40px',
          border: '1px solid #e4e4e7',
          transition: 'border-color 0.15s ease, background-color 0.15s ease',
        }}
      >
        <SearchIcon size={16} color="#71717a" style={{ marginRight: '10px', flexShrink: 0 }} />
        <input
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label="Search books, authors or ISBN"
          placeholder="Search books, authors, ISBN..."
          autoComplete="off"
          spellCheck={false}
          maxLength={200}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: '0.88rem', width: '100%', color: '#18181b' }}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onClear();
              close();
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}
            aria-label="Clear search"
            title="Clear search"
          >
            <X size={15} color="#71717a" />
          </button>
        )}
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Search suggestions"
          style={{
            position: 'absolute',
            top: '46px',
            left: 0,
            right: 0,
            margin: 0,
            padding: '6px',
            listStyle: 'none',
            background: '#ffffff',
            border: '1px solid #e4e4e7',
            borderRadius: '14px',
            boxShadow: '0 12px 32px rgba(0,0,0,0.14)',
            zIndex: 60,
          }}
        >
          {suggestions.length === 0 && (
            <li role="status" aria-live="polite" style={{ padding: '10px 12px', fontSize: '0.82rem', color: '#71717a' }}>
              Searching…
            </li>
          )}
          {suggestions.map((b, i) => {
            const cover = resolveCoverUrl(b.coverUrl);
            return (
              <li
                key={b.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  navigate(`/book/${b.key}`);
                  close();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 8px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  background: i === active ? '#f4f4f5' : 'transparent',
                }}
              >
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    width={28}
                    height={40}
                    loading="lazy"
                    style={{ objectFit: 'cover', borderRadius: '3px', flexShrink: 0, background: '#e4e4e7' }}
                  />
                ) : (
                  <span style={{ width: 28, height: 40, borderRadius: 3, background: '#e4e4e7', flexShrink: 0 }} />
                )}
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#18181b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.title}
                  </span>
                  <span style={{ display: 'block', fontSize: '0.76rem', color: '#71717a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.authors[0] || 'Unknown author'}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
