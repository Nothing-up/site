// The header's ways in (10 December): the same nav Tabs.astro draws for `level="nav"`, from the same classes and items
// (lib/nav.ts via Header.astro), with each link a NavLink, so the console's model can take a person to a page by name
// ("open the leaderboard") instead of only reading the page it is on. The layout's re-light script still finds the
// links by #mainnav a[data-nav] and data-match.
import { NavLink } from '@/components/ui/nav-link';
import { tabCls, tabsCls } from '@/lib/ui';
import type { TabItem } from '@/lib/nav';

export default function MainNav({ items, id, className = '', ariaLabel }: { items: TabItem[]; id?: string; className?: string; ariaLabel?: string }) {
  return (
    <nav className={tabsCls('nav', className)} data-orientation="horizontal" data-level="nav" data-variant="default" id={id} aria-label={ariaLabel}>
      {items.map((t) => (
        <NavLink
          key={t.key}
          className={tabCls('')}
          aria-current={t.active ? 'page' : undefined}
          data-state={t.active ? 'active' : 'inactive'}
          href={t.href ?? '/'}
          title={t.title}
          data-nav={t.key}
          {...(t.data ?? {})}
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
