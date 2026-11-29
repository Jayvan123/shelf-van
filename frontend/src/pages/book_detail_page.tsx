import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useBookDetail, useSubjectBooks } from '../api/hooks.ts';
import { useShelfStore } from '../store/useShelfStore.ts';
import type { ReadingStatus } from '../types/index.ts';
import { FALLBACK_RECS, getDeterministicStats, type RecItem } from '../components/book-detail/book-detail-data.ts';
import { BookDetailSkeleton, BookDetailError } from '../components/book-detail/BookDetailStates.tsx';
import { BookDetailHero } from '../components/book-detail/BookDetailHero.tsx';
import { BookDetailTabs, type BookDetailTab } from '../components/book-detail/BookDetailTabs.tsx';
import { BookSummaryPanel } from '../components/book-detail/BookSummaryPanel.tsx';
import { BookMetadataPanel } from '../components/book-detail/BookMetadataPanel.tsx';
import { BookPromoCard } from '../components/book-detail/BookPromoCard.tsx';
import { BookRecommendations } from '../components/book-detail/BookRecommendations.tsx';

export const BookDetailPage: React.FC = () => {
  const { key } = useParams<{ key: string }>();

  const { data: book, isLoading, isError, error } = useBookDetail(key);
  const { addOrUpdateBook, getBook, removeBook } = useShelfStore();

  const [activeTab, setActiveTab] = useState<BookDetailTab>('summary');
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);

  const shelfEntry = key ? getBook(key) : undefined;
  const [selectedStatus, setSelectedStatus] = useState<ReadingStatus>(
    shelfEntry?.status || 'want_to_read'
  );

  // Recommendations query based on primary genre
  const primarySubject = book?.subjects?.[0]?.toLowerCase().replace(/\s+/g, '_') || 'romance';
  const { data: recData } = useSubjectBooks(primarySubject, 1);

  // Combine recommendations
  const recommendations: RecItem[] = React.useMemo(() => {
    const list: RecItem[] = [];
    if (recData?.books) {
      for (const b of recData.books) {
        if (b.key !== key) {
          const stats = getDeterministicStats(b.key);
          list.push({
            key: b.key,
            title: b.title,
            author: b.authors[0] || 'Unknown Author',
            description: `${b.title} by ${b.authors[0] || 'Author'}. Explore this trending title on ShelfVan.`,
            coverUrl: b.coverUrl,
            parts: stats.parts,
            rating: stats.rating,
          });
        }
      }
    }
    // Fill with fallback items
    for (const fb of FALLBACK_RECS) {
      if (fb.key !== key && !list.some((item) => item.key === fb.key)) {
        list.push(fb);
      }
    }
    return list;
  }, [recData, key]);

  if (isLoading) {
    return <BookDetailSkeleton />;
  }

  if (isError || !book) {
    return <BookDetailError error={error} />;
  }

  const stats = getDeterministicStats(book.key, book.pageCount);

  const handleToggleShelf = () => {
    if (shelfEntry) {
      removeBook(book.key);
    } else {
      addOrUpdateBook(book, selectedStatus);
    }
  };

  const handleStatusSelect = (status: ReadingStatus) => {
    setSelectedStatus(status);
    addOrUpdateBook(book, status);
    setShowStatusMenu(false);
  };

  const rawDesc = book.description || 'No detailed synopsis available for this title yet. Read or preview this book using the links above.';
  const descriptionText = rawDesc
    .replace(/-{5,}/g, '')
    .replace(/\[\d+\]:.*$/gm, '')
    .trim();

  return (
    <div className="bd-container">
      <BookDetailHero
        book={book}
        inShelf={Boolean(shelfEntry)}
        selectedStatus={selectedStatus}
        showStatusMenu={showStatusMenu}
        onToggleShelf={handleToggleShelf}
        onToggleStatusMenu={() => setShowStatusMenu(!showStatusMenu)}
        onStatusSelect={handleStatusSelect}
      />

      <BookDetailTabs activeTab={activeTab} onChange={setActiveTab} />

      <div className="bd-main">
        <div className="bd-main-left">
          {activeTab === 'summary' ? (
            <BookSummaryPanel
              book={book}
              readingTime={stats.readingTime}
              primarySubject={primarySubject}
              descriptionText={descriptionText}
              isDescExpanded={isDescExpanded}
              onToggleDesc={() => setIsDescExpanded(!isDescExpanded)}
            />
          ) : (
            <BookMetadataPanel book={book} />
          )}
        </div>

        <BookPromoCard />
      </div>

      <BookRecommendations recommendations={recommendations} />
    </div>
  );
};
