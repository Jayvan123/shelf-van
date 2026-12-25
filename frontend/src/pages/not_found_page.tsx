import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  // Give the tab a meaningful title and restore the previous one when leaving.
  useEffect(() => {
    const previous = document.title;
    document.title = 'Page not found';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <section className="status-page" role="alert">
      <h1>This page isn't on the shelf</h1>
      <p>The address may be mistyped, or the book was moved.</p>
      <div className="status-page__actions">
        <Link to="/" className="btn btn--primary">Back to Discover</Link>
        <Link to="/shelf" className="btn">Open My Shelf</Link>
        <Link to="/catalogs" className="btn">Browse Catalogs</Link>
      </div>
    </section>
  );
};
