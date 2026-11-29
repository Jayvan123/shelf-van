import React from 'react';
import { STATUS_TABS, type ShelfFilter } from './shelf_constants.ts';

interface ShelfFiltersProps {
  filter: ShelfFilter;
  onFilterChange: (filter: ShelfFilter) => void;
  getCount: (filter: ShelfFilter) => number;
  showThemeToggle: boolean;
  shelfStyle: 'modern' | 'wood';
  onShelfStyleChange: (style: 'modern' | 'wood') => void;
}

export const ShelfFilters: React.FC<ShelfFiltersProps> = ({
  filter,
  onFilterChange,
  getCount,
  showThemeToggle,
  shelfStyle,
  onShelfStyleChange,
}) => (
  <div className="sh-filters">
    <div className="sh-tabs hide-scrollbar">
      {STATUS_TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onFilterChange(tab.id)}
          className={`sh-tab${filter === tab.id ? ' is-active' : ''}`}
        >
          <span>{tab.label}</span>
          <span className="sh-tab-count">{getCount(tab.id)}</span>
        </button>
      ))}
    </div>

    {/* Shelf Theme Toggle when in Bookshelf Mode */}
    {showThemeToggle && (
      <div className="sh-theme">
        <span>Theme:</span>
        <button
          onClick={() => onShelfStyleChange('modern')}
          className={`sh-theme-btn${shelfStyle === 'modern' ? ' is-active' : ''}`}
        >
          Modern
        </button>
        <button
          onClick={() => onShelfStyleChange('wood')}
          className={`sh-theme-btn${shelfStyle === 'wood' ? ' is-active is-wood' : ''}`}
        >
          Classic Wood
        </button>
      </div>
    )}
  </div>
);
