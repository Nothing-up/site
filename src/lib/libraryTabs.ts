// The Library's tabs, one list for the Library islands and pages.
// Wings (/library), Sources, Held out, Discoveries (/library/discoveries), and Museum (/library/museum).
import type { NavTab } from '@/components/TabNav';

export type LibraryTab = 'wings' | 'sources' | 'held-out' | 'discoveries' | 'museum';

export const libraryTabs = (on: LibraryTab | null): NavTab[] => ([
  { key: 'wings', label: 'Wings', href: '/library', active: on === 'wings' },
  { key: 'sources', label: 'Sources', href: '/library/sources', active: on === 'sources' },
  { key: 'held-out', label: 'Held out', href: '/library/held-out', active: on === 'held-out' },
  { key: 'discoveries', label: 'Discoveries', href: '/library/discoveries', title: 'What our fleet found and the field on two axes', active: on === 'discoveries' },
  { key: 'museum', label: 'Museum', href: '/library/museum', title: 'UNESCO Memory of the World exhibits and lenders', active: on === 'museum' },
] satisfies NavTab[]).map((t) => ({ ...t, page: true })); // each opens a page of its own, so they are links, not tabs
