import React from 'react';
import { ShelfBookItem } from './ShelfBookItem.tsx';
import { ShelfEmptyState } from './ShelfEmptyState.tsx';
import type { ShelfFilter } from './shelf_constants.ts';
import type { ReadingStatus, ShelfBook } from '../../types/index.ts';

interface ShelfBookshelfViewProps {
  shelves: ShelfBook[][];
  isEmpty: boolean;
  filter: ShelfFilter;
  shelfStyle: 'modern' | 'wood';
  hoveredKey: string | null;
  onHover: (key: string | null) => void;
  onOpenModal: (book: ShelfBook) => void;
  onUpdateStatus: (key: string, status: ReadingStatus) => void;
  onRemove: (key: string) => void;
}

const ShelfPlank: React.FC<{ shelfStyle: 'modern' | 'wood' }> = ({ shelfStyle }) => (
  <div className="sh-plank">
    {shelfStyle === 'modern' ? (
      <>
        {/* Modern Frosted Acrylic Ledge */}
        <div className="sh-plank-modern-1" />
        <div className="sh-plank-modern-2" />
        <div className="sh-plank-modern-3" />
      </>
    ) : (
      <>
        {/* Classic Warm Wood Plank */}
        <div className="sh-plank-wood-1" />
        <div className="sh-plank-wood-2" />
        <div className="sh-plank-wood-3" />
      </>
    )}
  </div>
);

export const ShelfBookshelfView: React.FC<ShelfBookshelfViewProps> = ({
  shelves,
  isEmpty,
  filter,
  shelfStyle,
  hoveredKey,
  onHover,
  onOpenModal,
  onUpdateStatus,
  onRemove,
}) => (
  <div className={`fade-in sh-case sh-case--${shelfStyle}`}>
    {isEmpty ? (
      <ShelfEmptyState variant="bookshelf" filter={filter} />
    ) : (
      shelves.map((shelf, shelfIdx) => (
        <div key={shelfIdx} className="sh-shelf">
          <div className="sh-books-row hide-scrollbar">
            {shelf.map((book) => (
              <ShelfBookItem
                key={book.key}
                book={book}
                isHovered={hoveredKey === book.key}
                onHover={onHover}
                onOpenModal={onOpenModal}
                onUpdateStatus={onUpdateStatus}
                onRemove={onRemove}
              />
            ))}
          </div>
          <ShelfPlank shelfStyle={shelfStyle} />
        </div>
      ))
    )}
  </div>
);
