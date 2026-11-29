import React from 'react';
import type { BookDetail } from '../../types/index.ts';

export const BookMetadataPanel: React.FC<{ book: BookDetail }> = ({ book }) => (
  <div className="bd-details-wrap">
    <div className="bd-details-grid">
      <div>
        <span className="bd-detail-label">Publisher</span>
        <p className="bd-detail-value">{book.publishers?.[0] || 'ShelfVan Editions'}</p>
      </div>
      <div>
        <span className="bd-detail-label">Length</span>
        <p className="bd-detail-value">
          {book.pageCount ? `${book.pageCount} pages` : 'Standard Edition'}
        </p>
      </div>
      <div>
        <span className="bd-detail-label">Provider</span>
        <p className="bd-detail-value">
          {book.provider === 'googlebooks' ? 'Google Books' : 'Open Library'}
        </p>
      </div>
      <div>
        <span className="bd-detail-label">ISBN</span>
        <p className="bd-detail-value">{book.isbn?.[0] || 'N/A'}</p>
      </div>
    </div>
  </div>
);
