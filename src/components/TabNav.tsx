// The one row of tabs for the client islands (UI.md, "Navigation": the tab standard). A tab is a link when it
// names a page or an address (`href`) and a button when it switches a panel in place; either way the row is a
// `tablist` of `tab`s with `aria-selected` and a roving tabindex, and the keyboard (arrows, Home, End) is
// lib/tabs.ts's `installTabKeys`, installed once by the layout. Tabs.astro draws the same row for static pages.
//
// `level="tab"` (the default) is a page's own tabs under its title, pinned at the top of the page's scrolling pane;
// `level="sub"` is a second row under a tab, in the pill look and not pinned. Two levels, no more.
// A click that changes the panel in place opens the new panel at its start (scrollTabStart).
import { useRef, type ReactNode } from 'react';
import { tabCls, tabsCls, type TabLevel } from '@/lib/ui';
import { scrollTabStart } from '@/lib/tabs';
import '@/styles/page-tabs.css';

export interface NavTab {
  key: string;
  label: ReactNode;
  href?: string;
  active: boolean;
  title?: string;
  hidden?: boolean;
  /** The link opens another page. A row of nothing else is drawn as plain links (`aria-current`), since a screen reader
   *  is told a `tab` swaps a panel in place, and these do not (23 December, the Library audit's finding 10). */
  page?: boolean;
  /** Switches in place. With an `href` too, the link is the address and this is the island's routing for it. */
  onClick?: () => void;
  data?: Record<string, string>;
}

interface Props {
  items: NavTab[];
  level?: Exclude<TabLevel, 'nav'>;
  id?: string;
  /** Layout only (a margin): the look is the level's. */
  className?: string;
  ariaLabel?: string;
}

export function TabNav({ items, level = 'tab', id, className = 'subnav', ariaLabel }: Props) {
  const row = useRef<HTMLElement>(null);
  const cls = tabCls('');
  // a row with no tab open (an address none of them names) still has to be reachable from the keyboard
  const shown = items.filter((t) => !t.hidden);
  const entry = shown.some((t) => t.active) ? null : shown[0]?.key;
  const pages = shown.length > 0 && shown.every((t) => t.page && t.href && !t.onClick);
  if (pages) {
    return (
      <nav ref={row} className={tabsCls(level, `${className} pagetabs`)} data-orientation="horizontal" data-level={level} data-variant={level === 'tab' ? 'line' : 'default'} id={id} aria-label={ariaLabel}>
        {shown.map((t) => (
          <a key={t.key} className={cls} href={t.href} title={t.title} aria-current={t.active ? 'page' : undefined} data-state={t.active ? 'active' : 'inactive'} data-nav={t.key} {...(t.data ?? {})}>{t.label}</a>
        ))}
      </nav>
    );
  }
  const open = (t: NavTab) => (e: { preventDefault: () => void }): void => {
    if (!t.onClick) return;
    if (t.href) e.preventDefault();
    t.onClick();
    requestAnimationFrame(() => scrollTabStart(row.current));
  };
  return (
    <nav
      ref={row}
      className={tabsCls(level, className)}
      data-orientation="horizontal"
      data-level={level}
      data-variant={level === 'tab' ? 'line' : 'default'}
      id={id}
      aria-label={ariaLabel}
      role="tablist"
    >
      {items.map((t) => {
        const common = {
          role: 'tab',
          'aria-selected': t.active,
          tabIndex: t.active || t.key === entry ? 0 : -1,
          'data-state': t.active ? 'active' : 'inactive',
          'data-nav': t.key,
          title: t.title,
          hidden: t.hidden,
          ...(t.data ?? {}),
        } as const;
        return t.href ? (
          <a key={t.key} className={cls} href={t.href} onClick={t.onClick ? open(t) : undefined} {...common}>{t.label}</a>
        ) : (
          <button key={t.key} type="button" className={`${cls} bg-transparent [font-family:inherit]`} onClick={open(t)} {...common}>{t.label}</button>
        );
      })}
    </nav>
  );
}
