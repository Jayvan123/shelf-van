import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, BookOpen, ExternalLink, Calendar, BookText, Building2 } from 'lucide-react';
import { resolveCoverUrl } from '../../api/client.ts';
import type { BookDetail, ReadingStatus } from '../../types/index.ts';

interface BookDetailHeroProps {
  book: BookDetail;
  inShelf: boolean;
  selectedStatus: ReadingStatus;
  showStatusMenu: boolean;
  onToggleShelf: () => void;
  onToggleStatusMenu: () => void;
  onStatusSelect: (status: ReadingStatus) => void;
}

export const BookDetailHero: React.FC<BookDetailHeroProps> = ({
  book,
  inShelf,
  selectedStatus,
  showStatusMenu,
  onToggleShelf,
  onToggleStatusMenu,
  onStatusSelect,
}) => {
  const coverSrc = resolveCoverUrl(book.coverUrl);
  const primaryAuthor = book.authors[0] || 'Unknown Author';
  const authorInitial = primaryAuthor.charAt(0).toUpperCase() || 'A';

  return (
    <div className="bd-hero">
      {/* Left Book Cover */}
      <div className="bd-cover-wrap">
        <div className="bd-cover">
          {coverSrc ? (
            <img src={coverSrc} alt={book.title} className="bd-cover-img" />
          ) : (
            <div className="bd-cover-fallback">
              <BookOpen size={36} className="bd-cover-fallback-icon" />
              <span className="bd-cover-fallback-title">{book.title}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Info & Actions */}
      <div className="bd-info">
        <h1 className="bd-title">{book.title}</h1>

        <div className="bd-author">
          <div className="bd-avatar">{authorInitial}</div>
          <span className="bd-author-name">{primaryAuthor}</span>
        </div>

        {/* Metadata Stats Bar (Pages • Published Year • Publisher) */}
        <div className="bd-stats">
          <span className="bd-stat">
            <BookText size={15} className="bd-stat-icon" />
            <strong className="bd-stat-value">
              {book.pageCount ? `${book.pageCount} pages` : 'Digital Scan'}
            </strong>
          </span>
          <span className="bd-stat">
            <Calendar size={15} className="bd-stat-icon" />
            <strong className="bd-stat-value">
              {book.firstPublishYear || book.publishDate || 'Public Domain'}
            </strong>
          </span>
          <span className="bd-stat">
            <Building2 size={15} className="bd-stat-icon" />
            <strong className="bd-stat-value">
              {book.publishers?.[0] || (book.provider === 'googlebooks' ? 'Google Books' : 'Open Library Archive')}
            </strong>
          </span>
        </div>

        {/* Action Row: [Start reading / Find Book]  (+) */}
        <div className="bd-actions">
          {book.isReadable || book.readerUrl ? (
            <Link to={`/read/${book.key}`} className="bd-btn-primary bd-btn-read">
              Start reading
            </Link>
          ) : book.previewUrl ? (
            <a
              href={book.previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bd-btn-primary bd-btn-preview"
            >
              <span>Preview Book</span>
              <ExternalLink size={14} />
            </a>
          ) : (
            <a
              href={`https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(book.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bd-btn-primary bd-btn-gutenberg"
            >
              <span>Find on Gutenberg</span>
              <ExternalLink size={14} />
            </a>
          )}

          {/* Quick Add (+) Circle Button */}
          <div className="bd-add-wrap">
            <button
              type="button"
              onClick={onToggleShelf}
              className={inShelf ? 'bd-add-btn is-active' : 'bd-add-btn'}
              title={inShelf ? 'In Shelf (Click to remove)' : 'Add to Shelf'}
            >
              {inShelf ? <Check size={20} /> : <Plus size={22} />}
            </button>
          </div>

          {/* Shelf Status Changer */}
          <div className="bd-status-wrap">
            <button onClick={onToggleStatusMenu} className="bd-status-btn">
              {inShelf ? (selectedStatus === 'reading' ? 'Reading' : selectedStatus === 'completed' ? 'Completed' : 'Want to Read') : 'Shelf status'} &or;
            </button>

            {showStatusMenu && (
              <div className="bd-status-menu">
                {(['want_to_read', 'reading', 'completed'] as ReadingStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => onStatusSelect(st)}
                    className={selectedStatus === st ? 'bd-status-item is-selected' : 'bd-status-item'}
                  >
                    {st === 'want_to_read' ? 'Want to Read' : st === 'reading' ? 'Currently Reading' : 'Completed'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
