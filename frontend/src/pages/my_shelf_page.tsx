import React, { useState } from 'react';
import { useShelfStore } from '../store/useShelfStore.ts';
import { StorageBackupModal } from '../components/StorageBackupModal.tsx';
import { ShelfHeader } from '../components/shelf/ShelfHeader.tsx';
import { ShelfFilters } from '../components/shelf/ShelfFilters.tsx';
import { ShelfBookshelfView } from '../components/shelf/ShelfBookshelfView.tsx';
import { ShelfGridView } from '../components/shelf/ShelfGridView.tsx';
import { ShelfBookModal } from '../components/shelf/ShelfBookModal.tsx';
import { BOOKS_PER_SHELF, type ShelfFilter } from '../components/shelf/shelf_constants.ts';
import type { ReadingStatus, ShelfBook } from '../types/index.ts';

export const MyShelfPage: React.FC = () => {
  const { books, removeBook, updateStatus } = useShelfStore();
  const [filter, setFilter] = useState<ShelfFilter>('all');
  const [viewMode, setViewMode] = useState<'bookshelf' | 'grid'>('bookshelf');
  const [shelfStyle, setShelfStyle] = useState<'modern' | 'wood'>('modern');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [activeBookModal, setActiveBookModal] = useState<ShelfBook | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const filteredBooks = books.filter((b) => {
    if (filter === 'all') return true;
    return b.status === filter;
  });

  const getCount = (statusId: ShelfFilter) => {
    if (statusId === 'all') return books.length;
    return books.filter((b) => b.status === statusId).length;
  };

  const readingCount = books.filter((b) => b.status === 'reading').length;
  const completedCount = books.filter((b) => b.status === 'completed').length;

  // Chunk books across shelves
  const shelves: ShelfBook[][] = [];
  for (let i = 0; i < filteredBooks.length; i += BOOKS_PER_SHELF) {
    shelves.push(filteredBooks.slice(i, i + BOOKS_PER_SHELF));
  }
  while (shelves.length < 2) {
    shelves.push([]);
  }

  const handleModalStatus = (key: string, status: ReadingStatus) => {
    updateStatus(key, status);
    setActiveBookModal((current) => (current ? { ...current, status } : current));
  };

  const handleModalRemove = (key: string) => {
    removeBook(key);
    setActiveBookModal(null);
  };

  return (
    <div className="sh-page">
      <ShelfHeader
        total={books.length}
        readingCount={readingCount}
        completedCount={completedCount}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenBackup={() => setIsBackupOpen(true)}
      />

      <ShelfFilters
        filter={filter}
        onFilterChange={setFilter}
        getCount={getCount}
        showThemeToggle={viewMode === 'bookshelf'}
        shelfStyle={shelfStyle}
        onShelfStyleChange={setShelfStyle}
      />

      {viewMode === 'bookshelf' && (
        <ShelfBookshelfView
          shelves={shelves}
          isEmpty={filteredBooks.length === 0}
          filter={filter}
          shelfStyle={shelfStyle}
          hoveredKey={hoveredKey}
          onHover={setHoveredKey}
          onOpenModal={setActiveBookModal}
          onUpdateStatus={updateStatus}
          onRemove={removeBook}
        />
      )}

      {viewMode === 'grid' && (
        <ShelfGridView books={filteredBooks} filter={filter} onUpdateStatus={updateStatus} onRemove={removeBook} />
      )}

      {/* Mobile / Tap Book Quick Action Modal */}
      {activeBookModal && (
        <ShelfBookModal
          book={activeBookModal}
          onClose={() => setActiveBookModal(null)}
          onUpdateStatus={handleModalStatus}
          onRemove={handleModalRemove}
        />
      )}

      {/* Chrome Storage & Library Backup Modal */}
      <StorageBackupModal isOpen={isBackupOpen} onClose={() => setIsBackupOpen(false)} />
    </div>
  );
};
