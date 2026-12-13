// The Library's tabs, one list for the Library island and the pages (9 December, the audit's item 10).
// 12 December: the Library opens on its wings (/library), each wing on its rooms, each room on its books. What the
// ships read, the working lists and the languages are one tab, "The lab" (/library/lab), kept as it was.
import type { NavTab } from '@/components/TabNav';

export type LibraryTab = 'wings' | 'books' | 'sources' | 'held-out';

export const libraryTabs = (on: LibraryTab | null): NavTab[] => [
  { key: 'wings', label: 'Wings', href: '/library', active: on === 'wings' },
  { key: 'sources', label: 'Sources', href: '/library/sources', active: on === 'sources' },
  { key: 'books', label: 'The lab', href: '/library/lab', title: 'What the ships read, the working lists and the languages', active: on === 'books' },
  { key: 'held-out', label: 'Held out', href: '/library/held-out', active: on === 'held-out' },
];
