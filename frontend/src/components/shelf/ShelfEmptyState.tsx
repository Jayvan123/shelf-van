import React from 'react';
import { Link } from 'react-router-dom';
import { STATUS_TABS, type ShelfFilter } from './shelf_constants.ts';

interface ShelfEmptyStateProps {
  variant: 'bookshelf' | 'grid';
  filter: ShelfFilter;
}

export const ShelfEmptyState: React.FC<ShelfEmptyStateProps> = ({ variant, filter }) => {
  const label = STATUS_TABS.find((t) => t.id === filter)?.label;

  if (variant === 'bookshelf') {
    return (
      <div className="sh-empty-wrap">
        <div className="sh-empty-card">
          <p className="sh-empty-title">
            {filter === 'all' ? 'Your bookshelf is currently empty' : `No books currently marked as "${label}".`}
          </p>
          <p className="sh-empty-text">
            Explore Open Library's public catalogs and add books to place them on your shelves.
          </p>
          <Link to="/catalogs" className="sh-cta">
            Explore Catalogs &rarr;
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sh-grid-empty">
      <p className="sh-grid-empty-title">
        {filter === 'all' ? 'Your reading shelf is empty' : `No books currently marked as "${label}".`}
      </p>
      <p className="sh-grid-empty-text">Browse catalogs or search books to add them to your shelf.</p>
      <Link to="/catalogs" className="sh-cta">
        Explore Catalogs
      </Link>
    </div>
  );
};
