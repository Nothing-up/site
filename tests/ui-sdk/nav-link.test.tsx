import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { NavLink } from '../../src/components/ui/nav-link';
import MainNav from '../../src/components/islands/MainNav';
import { pageAgent } from '../../src/lib/consoleAgent';

test('a NavLink stays a real link: its href, attributes and link role', () => {
  render(<NavLink href="/book" className="x" title="the book" data-nav="book" aria-current="page">Book</NavLink>);
  const a = screen.getByRole('link', { name: 'Book' });
  expect(a.tagName).toBe('A');
  expect(a.getAttribute('href')).toBe('/book');
  expect(a.className).toBe('x');
  expect(a.getAttribute('data-nav')).toBe('book');
  expect(a.getAttribute('aria-current')).toBe('page');
});

test("the header's ways in keep what the re-light script reads, and the console's model can press them", async () => {
  render(
    <MainNav
      id="mainnav"
      ariaLabel="Main"
      items={[
        { key: 'home', label: 'Home', href: '/', active: true, data: { 'data-match': '/,/purpose' } },
        { key: 'records', label: 'Leaderboard', href: '/leaderboard', active: false, data: { 'data-match': '/leaderboard' } },
      ]}
    />,
  );
  const links = document.querySelectorAll('#mainnav a[data-nav]');
  expect(links).toHaveLength(2);
  expect(links[0].getAttribute('data-match')).toBe('/,/purpose');
  expect(links[0].getAttribute('aria-current')).toBe('page');
  expect(links[1].getAttribute('data-state')).toBe('inactive');

  const clicked = vi.fn((e: Event) => e.preventDefault());
  links[1].addEventListener('click', clicked);
  const agent = pageAgent()!;
  const found = agent.snapshot().filter((c) => !c.offPage).map((c) => c.label);
  expect(found).toContain('Leaderboard');
  const result = await agent.act({ steps: [{ ref: 'Leaderboard', action: 'press' }] });
  expect(result.ok, JSON.stringify(result.error)).toBe(true);
  expect(clicked).toHaveBeenCalledOnce();
});
