import React from 'react';

export type BookDetailTab = 'summary' | 'parts';

interface BookDetailTabsProps {
  activeTab: BookDetailTab;
  onChange: (tab: BookDetailTab) => void;
}

export const BookDetailTabs: React.FC<BookDetailTabsProps> = ({ activeTab, onChange }) => (
  <div className="bd-tabs">
    <button
      onClick={() => onChange('summary')}
      className={activeTab === 'summary' ? 'bd-tab is-active' : 'bd-tab'}
    >
      Summary
    </button>
    <button
      onClick={() => onChange('parts')}
      className={activeTab === 'parts' ? 'bd-tab is-active' : 'bd-tab'}
    >
      Details
    </button>
  </div>
);
