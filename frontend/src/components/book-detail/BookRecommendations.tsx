import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, List } from 'lucide-react';
import { resolveCoverUrl } from '../../api/client.ts';
import type { RecItem } from './book-detail-data.ts';

export const BookRecommendations: React.FC<{ recommendations: RecItem[] }> = ({ recommendations }) => {
  const recScrollRef = useRef<HTMLDivElement>(null);

  const scrollRecs = (offset: number) => {
    if (recScrollRef.current) {
      recScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <section className="bd-recs">
      <h2 className="bd-recs-title">You may also like</h2>

      <div className="bd-recs-carousel">
        <div ref={recScrollRef} className="bd-recs-grid hide-scrollbar">
          {recommendations.map((item) => {
            const itemCover = resolveCoverUrl(item.coverUrl);

            return (
              <Link key={item.key} to={`/book/${item.key}`} className="bd-rec-card">
                <div className="bd-rec-thumb">
                  {itemCover ? (
                    <img
                      src={itemCover}
                      alt={item.title}
                      loading="lazy"
                      className="bd-rec-thumb-img"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="bd-rec-thumb-fallback">{item.title}</div>
                  )}
                </div>

                <div className="bd-rec-body">
                  <h4 className="bd-rec-title" title={item.title}>
                    {item.title}
                  </h4>
                  <p className="bd-rec-desc">{item.description}</p>
                  <div className="bd-rec-parts">
                    <List size={12} />
                    <span>{item.parts}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollRecs(340)}
          className="bd-recs-next"
          title="Next books"
        >
          <ChevronRight size={18} color="#18181b" />
        </button>
      </div>
    </section>
  );
};
