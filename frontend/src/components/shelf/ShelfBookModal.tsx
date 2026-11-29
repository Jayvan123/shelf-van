import React from 'react';
import { Link } from 'react-router-dom';
import type { ReadingStatus, ShelfBook } from '../../types/index.ts';

interface ShelfBookModalProps {
  book: ShelfBook;
  onClose: () => void;
  onUpdateStatus: (key: string, status: ReadingStatus) => void;
  onRemove: (key: string) => void;
}

const STATUS_OPTIONS = [
  { id: 'want_to_read', label: 'Want to Read' },
  { id: 'reading', label: 'Reading' },
  { id: 'completed', label: 'Completed' },
] as const;

/** Mobile / tap quick-action modal. `book` is a local snapshot; the parent mirrors status updates into it. */
export const ShelfBookModal: React.FC<ShelfBookModalProps> = ({ book, onClose, onUpdateStatus, onRemove }) => (
  <div className="sh-modal-backdrop" onClick={onClose}>
    <div className="sh-modal fade-in" onClick={(e) => e.stopPropagation()}>
      <div>
        <h3 className="sh-modal-title">{book.title}</h3>
        <p className="sh-modal-authors">{book.authors.join(', ')}</p>
      </div>

      <div className="sh-modal-field">
        <label className="sh-modal-label">Reading Status</label>
        <div className="sh-modal-statuses">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st.id}
              onClick={() => onUpdateStatus(book.key, st.id)}
              className={`sh-modal-status${book.status === st.id ? ' is-active' : ''}`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sh-modal-actions">
        <Link to={`/book/${book.key}`} onClick={onClose} className="sh-modal-link">
          View Details
        </Link>
        {book.isReadable && (
          <Link to={`/read/${book.key}`} onClick={onClose} className="sh-modal-link sh-modal-link--primary">
            Read Book
          </Link>
        )}
      </div>

      <button onClick={() => onRemove(book.key)} className="sh-modal-remove">
        Remove from My Shelf
      </button>
    </div>
  </div>
);
