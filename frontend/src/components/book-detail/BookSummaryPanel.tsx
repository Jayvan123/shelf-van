import React from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';
import type { BookDetail } from '../../types/index.ts';

interface BookSummaryPanelProps {
  book: BookDetail;
  readingTime: string;
  primarySubject: string;
  descriptionText: string;
  isDescExpanded: boolean;
  onToggleDesc: () => void;
}

export const BookSummaryPanel: React.FC<BookSummaryPanelProps> = ({
  book,
  readingTime,
  primarySubject,
  descriptionText,
  isDescExpanded,
  onToggleDesc,
}) => {
  const shouldTruncate = descriptionText.length > 220;

  return (
    <div>
      {/* Meta details line with icons */}
      <div className="bd-meta-line">
        <BookOpen size={16} className="bd-muted-icon" />
        <span>
          <strong className="bd-strong">Complete</strong> • First published {book.firstPublishYear || book.publishDate || '2024'} • {readingTime}
        </span>
      </div>

      {/* Genres line */}
      <div className="bd-genres-line">
        <span className="bd-muted-icon">&#9432;</span>
        <span>
          {book.subjects && book.subjects.length > 0
            ? book.subjects.slice(0, 3).join(' • ')
            : 'Fiction • General • Bestseller'}
        </span>
      </div>

      {/* Tags Row */}
      <div className="bd-tags">
        <span className="bd-tags-label">Tags</span>
        {(book.subjects && book.subjects.length > 0
          ? book.subjects.slice(0, 7)
          : ['novel', 'trending', 'drama', 'fiction', 'romance']
        ).map((tag) => (
          <span key={tag} className="bd-tag">
            {tag.toLowerCase()}
          </span>
        ))}
      </div>

      {/* Synopsis / Description with Read More toggle */}
      <div className="bd-synopsis">
        <p className="bd-synopsis-text">
          {shouldTruncate && !isDescExpanded
            ? `${descriptionText.slice(0, 220)}...`
            : descriptionText}
        </p>

        {shouldTruncate && (
          <button onClick={onToggleDesc} className="bd-readmore">
            {isDescExpanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>

      {/* Ranking banner */}
      <div className="bd-rank">
        <div className="bd-rank-left">
          <strong className="bd-rank-num">#1</strong>
          <span className="bd-rank-chip">{primarySubject.replace(/_/g, ' ')}</span>
        </div>
        <ChevronRight size={16} color="#71717a" />
      </div>
    </div>
  );
};
