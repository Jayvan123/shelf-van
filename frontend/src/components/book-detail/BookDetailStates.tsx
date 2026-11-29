import React from 'react';
import { Link } from 'react-router-dom';

export const BookDetailSkeleton: React.FC = () => (
  <div className="bd-container">
    <div className="bd-hero">
      <div className="skeleton-shimmer bd-skel-cover" />
      <div className="bd-skel-info">
        <div className="skeleton-shimmer bd-skel-title" />
        <div className="skeleton-shimmer bd-skel-author" />
        <div className="skeleton-shimmer bd-skel-meta" />
        <div className="skeleton-shimmer bd-skel-btn" />
      </div>
    </div>
  </div>
);

export const BookDetailError: React.FC<{ error: unknown }> = ({ error }) => (
  <div className="bd-container-error">
    <p className="bd-error-text">
      {error instanceof Error ? error.message : 'Unable to load book details.'}
    </p>
    <Link to="/shelf" className="bd-error-link">
      Return to My Shelf
    </Link>
  </div>
);
