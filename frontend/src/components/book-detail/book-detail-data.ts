export interface RecItem {
  key: string;
  title: string;
  author: string;
  description: string;
  coverUrl?: string;
  parts: string;
  rating?: string;
}

export const FALLBACK_RECS: RecItem[] = [
  {
    key: 'gb_her_reborn',
    title: 'HER REBORN',
    author: 'Aria Thorne',
    description: 'MAJOR EDITING! WARNING: MATURITY AHEAD, BE MINDFUL. When a police officer wants justice for her adopted sister, dark secrets unravel...',
    coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=300&q=80',
    parts: '31 parts • Complete',
    rating: '4.9',
  },
  {
    key: 'gb_mafia_boss',
    title: "I Woke Up as the Mafia Boss's Rejected Wife",
    author: 'Elena Vance',
    description: 'I was just a normal college girl—reckless, loud, and a little bit of a troublemaker. But everything changed the moment I saved a mysterious stranger...',
    coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=300&q=80',
    parts: '36 parts • Complete',
    rating: '4.8',
  },
  {
    key: 'gb_villainess_trying',
    title: 'VILLAINESS IS JUST TRYING TO SURVIVE',
    author: 'K. M. Sterling',
    description: 'Reincarnated into the royal court as the doomed villainess, she has only one urgent goal: dodge the guillotine and live peacefully in the countryside...',
    coverUrl: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?auto=format&fit=crop&w=300&q=80',
    parts: '48 parts • Ongoing',
    rating: '4.7',
  },
  {
    key: 'gb_villainess_sister',
    title: 'THE SISTER OF THE TYRANT EMPEROR',
    author: 'MoonlightInk',
    description: 'To protect her imperial bloodline, she must tame the cruel emperor before the fated prophesy unfolds to steal his kingdom...',
    coverUrl: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=300&q=80',
    parts: '52 parts • Complete',
    rating: '4.9',
  },
  {
    key: 'OL45804W',
    title: 'THE GREAT GATSBY',
    author: 'F. Scott Fitzgerald',
    description: 'The story of the fabulously wealthy Jay Gatsby and his mysterious love for the beautiful Daisy Buchanan during the Roaring Twenties...',
    coverUrl: 'https://covers.openlibrary.org/b/id/8432047-M.jpg',
    parts: '9 parts • Complete',
    rating: '4.8',
  },
  {
    key: 'OL66554W',
    title: 'PRIDE AND PREJUDICE',
    author: 'Jane Austen',
    description: 'A turbulent, witty relationship between Elizabeth Bennet and the enigmatic Mr. Darcy in early 19th-century England...',
    coverUrl: 'https://covers.openlibrary.org/b/id/8231856-M.jpg',
    parts: '61 parts • Complete',
    rating: '4.9',
  },
  {
    key: 'OL7222246M',
    title: '1984',
    author: 'George Orwell',
    description: 'A dystopian masterpiece about Winston Smith, totalitarian surveillance, Big Brother, and the battle for the human mind...',
    coverUrl: 'https://covers.openlibrary.org/b/id/7222246-M.jpg',
    parts: '24 parts • Complete',
    rating: '4.8',
  },
  {
    key: 'OL9259256M',
    title: 'DUNE',
    author: 'Frank Herbert',
    description: 'Set on the desert planet Arrakis, young Paul Atreides navigates prophecy, spice melange, and galactic political betrayal...',
    coverUrl: 'https://covers.openlibrary.org/b/id/9259256-M.jpg',
    parts: '38 parts • Complete',
    rating: '4.9',
  },
];

export function getDeterministicStats(key: string, pageCount?: number) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) & 0xffffffff;
  }
  const abs = Math.abs(hash);
  const views = `${((abs % 450) + 50)}K`;
  const rating = `${((abs % 15) / 10 + 3.5).toFixed(1)}K`;
  const parts = pageCount ? `${Math.ceil(pageCount / 8)} parts` : `${(abs % 40) + 12} parts`;
  const readingTime = pageCount ? `${Math.ceil((pageCount * 1.5) / 60)}h ${Math.ceil((pageCount * 1.5) % 60)}m` : '5h 30m';
  return { views, rating, parts, readingTime };
}
