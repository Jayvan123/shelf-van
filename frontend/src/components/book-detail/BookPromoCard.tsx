import React from 'react';
import { Link } from 'react-router-dom';

export const BookPromoCard: React.FC = () => (
  <div className="bd-promo-col">
    <span className="bd-promo-label">Featured</span>
    <div className="bd-promo">
      <h3 className="bd-promo-title">
        Get lost.<br />Stay lost.
      </h3>
      <p className="bd-promo-text">No ads, infinite shelves, all providers connected.</p>
      <Link to="/catalogs" className="bd-promo-link">
        EXPLORE CATALOGS
      </Link>
    </div>
  </div>
);
