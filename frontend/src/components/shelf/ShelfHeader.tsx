import React from 'react';
import { BookOpen, HardDrive, BookMarked, CheckCircle2 } from 'lucide-react';

interface ShelfHeaderProps {
  total: number;
  readingCount: number;
  completedCount: number;
  viewMode: 'bookshelf' | 'grid';
  onViewModeChange: (mode: 'bookshelf' | 'grid') => void;
  onOpenBackup: () => void;
}

export const ShelfHeader: React.FC<ShelfHeaderProps> = ({
  total,
  readingCount,
  completedCount,
  viewMode,
  onViewModeChange,
  onOpenBackup,
}) => (
  <div className="sh-header">
    <div>
      <h1 className="sh-title">My Reading Shelf</h1>
      <div className="sh-stats">
        <span className="sh-stat">
          <BookMarked size={14} /> {total} saved
        </span>
        <span aria-hidden="true">•</span>
        <span className="sh-stat">
          <BookOpen size={14} color="#2563eb" /> {readingCount} reading
        </span>
        <span aria-hidden="true">•</span>
        <span className="sh-stat">
          <CheckCircle2 size={14} color="#059669" /> {completedCount} finished
        </span>
      </div>
    </div>

    <div className="sh-header-actions">
      {/* Chrome Storage & Backup Button */}
      <button
        type="button"
        onClick={onOpenBackup}
        className="sh-backup-btn"
        title="Manage Chrome local storage and export/restore backup"
        aria-haspopup="dialog"
      >
        <HardDrive size={15} />
        <span>Storage &amp; Backup</span>
      </button>

      {/* View Mode Toggle: BookShelf vs Grid */}
      <div className="sh-toggle" role="group" aria-label="Shelf view mode">
        <div className={`sh-toggle-thumb${viewMode === 'bookshelf' ? '' : ' is-grid'}`} aria-hidden="true" />
        <button
          type="button"
          aria-pressed={viewMode === 'bookshelf'}
          onClick={() => onViewModeChange('bookshelf')}
          className={`sh-toggle-btn${viewMode === 'bookshelf' ? ' is-active' : ''}`}
        >
          Bookshelf
        </button>
        <button
          type="button"
          aria-pressed={viewMode === 'grid'}
          onClick={() => onViewModeChange('grid')}
          className={`sh-toggle-btn${viewMode === 'grid' ? ' is-active' : ''}`}
        >
          Grid
        </button>
      </div>
    </div>
  </div>
);
