import React from 'react';
import { Trash2, ChevronDown } from 'lucide-react';
import { BookCard } from '../BookCard.tsx';
import { ShelfEmptyState } from './ShelfEmptyState.tsx';
import type { ShelfFilter } from './shelf_constants.ts';
import type { ReadingStatus, ShelfBook } from '../../types/index.ts';

interface ShelfGridViewProps {
  books: ShelfBook[];
  filter: ShelfFilter;
  onUpdateStatus: (key: string, status: ReadingStatus) => void;
  onRemove: (key: string) => void;
}

export const ShelfGridView: React.FC<ShelfGridViewProps> = ({ books, filter, onUpdateStatus, onRemove }) => (
  <div className="fade-in">
    {books.length === 0 ? (
      <ShelfEmptyState variant="grid" filter={filter} />
    ) : (
      <div>
        <div className="sh-grid">
          {books.map((book) => (
            <BookCard
              key={book.key}
              book={book}
              footer={
                <div className="sh-grid-footer">
                  <div className="sh-grid-select-wrap">
                    <select
                      value={book.status}
                      onChange={(e) => onUpdateStatus(book.key, e.target.value as ReadingStatus)}
                      className="sh-grid-select"
                    >
                      <option value="want_to_read">Want to Read</option>
                      <option value="reading">Reading</option>
                      <option value="completed">Completed</option>
                    </select>
                    <ChevronDown size={13} className="sh-grid-chevron" />
                  </div>

                  <button onClick={() => onRemove(book.key)} className="sh-grid-remove" title="Remove from shelf">
                    <Trash2 size={14} />
                  </button>
                </div>
              }
            />
          ))}
        </div>
      </div>
    )}
  </div>
);
