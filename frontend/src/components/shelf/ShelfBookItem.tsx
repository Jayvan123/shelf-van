import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Eye, BookOpen } from 'lucide-react';
import { resolveCoverUrl } from '../../api/client.ts';
import type { ReadingStatus, ShelfBook } from '../../types/index.ts';

interface ShelfBookItemProps {
  book: ShelfBook;
  isHovered: boolean;
  onHover: (key: string | null) => void;
  onOpenModal: (book: ShelfBook) => void;
  onUpdateStatus: (key: string, status: ReadingStatus) => void;
  onRemove: (key: string) => void;
}

const RIBBON_CLASS: Record<string, string> = {
  reading: ' sh-ribbon--reading',
  completed: ' sh-ribbon--completed',
};

export const ShelfBookItem: React.FC<ShelfBookItemProps> = ({
  book,
  isHovered,
  onHover,
  onOpenModal,
  onUpdateStatus,
  onRemove,
}) => {
  const coverSrc = resolveCoverUrl(book.coverUrl);

  return (
    <div
      onMouseEnter={() => onHover(book.key)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onOpenModal(book)}
      className={`sh-book${isHovered ? ' is-hovered' : ''}`}
    >
      {/* Status Ribbon */}
      <div className={`sh-ribbon${RIBBON_CLASS[book.status] ?? ''}`}>
        {book.status === 'reading' ? 'Reading' : book.status === 'completed' ? 'Done' : 'Saved'}
      </div>

      {/* 3D Realistic Book Cover on Shelf */}
      <Link
        to={`/book/${book.key}`}
        onClick={(e) => {
          // On small screens, allow modal to handle tap
          if (window.innerWidth < 768) {
            e.preventDefault();
            onOpenModal(book);
          }
        }}
        className="sh-cover"
        title={book.title}
      >
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={book.title}
            loading="lazy"
            className="sh-cover-img"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="sh-cover-fallback">
            <BookOpen size={28} className="sh-cover-fallback-icon" />
            <span className="sh-cover-fallback-title">{book.title}</span>
          </div>
        )}

        {/* Spine Shadow on Left Edge */}
        <div className="sh-spine" />
      </Link>

      {/* Interactive Hover Actions Card (Desktop) */}
      {isHovered && (
        <div className="sh-popover show-md-flex fade-in" onClick={(e) => e.stopPropagation()}>
          <p className="sh-popover-title">{book.title}</p>

          <div className="sh-popover-actions">
            {book.isReadable && (
              <Link to={`/read/${book.key}`} className="sh-popover-read">
                <Eye size={11} /> Read
              </Link>
            )}

            <select
              value={book.status}
              onChange={(e) => onUpdateStatus(book.key, e.target.value as ReadingStatus)}
              className="sh-popover-select"
            >
              <option value="want_to_read">To Read</option>
              <option value="reading">Reading</option>
              <option value="completed">Done</option>
            </select>

            <button onClick={() => onRemove(book.key)} className="sh-popover-remove" title="Remove from shelf">
              <Trash2 size={11} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
