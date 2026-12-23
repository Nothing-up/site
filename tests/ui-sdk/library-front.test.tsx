// The Library's front page, wing page and tabs after the 23 December audit: the server's HTML carries the wings, a failed
// read keeps the page and can be asked again, and the search opens a room.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import LibraryHome from '@/components/islands/LibraryHome';
import LibraryWingRooms from '@/components/islands/LibraryWingRooms';
import SettingsMenu from '@/components/islands/SettingsMenu';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import { oneWing, type TreeCopy } from '@/lib/libraryRooms';
import copyJson from '@/data/library/tree-counts.json';

const copy = copyJson as unknown as TreeCopy;
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('the Library as the server sends it', () => {
  it('names every wing and its licences without a script', () => {
    const html = renderToString(<LibraryHome initial={copy} />);
    for (const w of copy.tree.wings) expect(html).toContain(`href="/library/${w.key}"`);
    expect(html).not.toContain('Opening the Library');
    expect(html).toContain('A book here is any one item we hold');
    expect(html).toContain('is the language model that learns from these books');
  });

  it("draws a wing's page from a copy cut to that wing", () => {
    const html = renderToString(<LibraryWingRooms wingKey="irish" initial={oneWing(copy, 'irish')} />);
    const irish = copy.tree.wings.find((w) => w.key === 'irish')!;
    for (const r of irish.rooms) expect(html).toContain(`href="/library/irish/${r.key}"`);
    // every room that holds something has its licences in words, and an empty one has no table of noughts
    expect(html.match(/lr-lictable/g)).toHaveLength(irish.rooms.filter((r) => r.documents).length);
  });
});

describe('the front page when the live read fails', () => {
  it('keeps the dated figures and asks again', async () => {
    const fetch = vi.fn(async () => answer({ detail: 'Not Found' }, 404));
    vi.stubGlobal('fetch', fetch);
    render(<LibraryHome initial={copy} />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/could not be read just now.*figures below are from/s);
    expect(screen.getByRole('link', { name: 'English' })).toBeTruthy();
    fetch.mockImplementation(async () => answer(copy.tree));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});

describe('the footer', () => {
  const line = (library: TreeCopy['tree']['library']) =>
    renderToString(<LibraryHome initial={{ ...copy, tree: { ...copy.tree, library, unsorted: [] } }} />).replace(/<!-- -->/g, '');
  it('says nothing of a queue that is empty, and counts one that is not', () => {
    const none = line({ documents: 910067, placed_documents: 910067, awaiting_documents: 0 });
    expect(none).toContain('910,067 books are held, every one of them in a bookcase.');
    expect(none).not.toContain('waiting to be sorted');
    expect(line({ documents: 100, placed_documents: 88, awaiting_documents: 12 })).toContain('100 books are held; 88 are in a bookcase. 12 are waiting to be sorted into one.');
  });
});

describe('search from the front page', () => {
  it('queries /api/library/search across every wing and clears results cleanly', async () => {
    const fetch = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.includes('/api/library/tree')) return answer(copy.tree);
      if (s.includes('/api/library/search')) {
        return answer({
          q: 'dickens',
          total: 2,
          total_capped: false,
          offset: 0,
          limit: 50,
          books: [
            {
              id: 'pg-1400',
              title: 'Great Expectations',
              author: 'Charles Dickens',
              source: 'gutenberg',
              source_name: 'Project Gutenberg',
              licence: 'Public domain',
              licence_group: 'free',
              read: true,
              wing: { key: 'english', name: 'English' },
              room: { key: 'literature', name: 'Literature' },
            },
            {
              id: 'cat-99',
              title: 'Dickens Notes',
              author: '',
              source: 'notes',
              source_name: 'Library Notes',
              licence: 'Unrecorded',
              licence_group: 'unrecorded',
              read: false,
              wing: { key: 'knowledge', name: 'Knowledge' },
              room: { key: 'history', name: 'History' },
            },
          ],
        });
      }
      return answer({ detail: 'Not Found' }, 404);
    });
    vi.stubGlobal('fetch', fetch);
    history.replaceState(null, '', '/library');
    render(<LibraryHome initial={copy} />);
    const form = screen.getByRole('search', { name: 'Search the Library' });
    expect(form.getAttribute('action')).toBe('/library');
    expect(screen.queryByLabelText('In this room')).toBeNull();
    const input = screen.getByLabelText('Title or author') as HTMLInputElement;
    expect(input.getAttribute('name')).toBe('q');
    expect(input.getAttribute('placeholder')).toBe('Title or author across every wing');

    fireEvent.change(input, { target: { value: 'dickens' } });
    fireEvent.submit(form);

    const results = await screen.findByRole('region', { name: 'Search results' });
    await waitFor(() => expect(within(results).getByText('2 books')).toBeTruthy());
    const searchCall = fetch.mock.calls.find(([u]) => String(u).includes('/api/library/search'));
    expect(String(searchCall?.[0])).toBe('/api/library/search?q=dickens&limit=50&offset=0');

    const table = within(results).getByRole('table');
    expect(within(table).getByRole('link', { name: 'Great Expectations' }).getAttribute('href'))
      .toBe('/library/english/literature?book=pg-1400');
    expect(within(table).getByRole('link', { name: 'Read Great Expectations' }).getAttribute('href'))
      .toBe('/library/english/literature?book=pg-1400');
    expect(within(table).getByRole('link', { name: 'English · Literature' }).getAttribute('href'))
      .toBe('/library/english/literature');
    expect(within(table).getByRole('link', { name: 'Project Gutenberg' }).getAttribute('href'))
      .toBe('/library/sources/gutenberg');
    expect(within(table).getByRole('link', { name: 'Dickens Notes' }).getAttribute('href'))
      .toBe('/library/knowledge/history?q=Dickens%20Notes');
    expect(within(table).getByText('not recorded')).toBeTruthy();
    expect(within(table).getByText('not readable')).toBeTruthy();
    expect(location.search).toBe('?q=dickens');

    // Wing cards remain visible below the results
    expect(screen.getByRole('link', { name: 'English' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByRole('region', { name: 'Search results' })).toBeNull();
    expect(input.value).toBe('');
    expect(location.search).toBe('');
  });

  it('shows a plus sign and narrowing hint when total_capped is true', async () => {
    const fetch = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('/api/library/tree')) return answer(copy.tree);
      return answer({
        q: 'the',
        total: 1000,
        total_capped: true,
        offset: 0,
        limit: 50,
        books: [
          {
            id: 'pg-1',
            title: 'The Example',
            author: 'Anon',
            source: 'gutenberg',
            source_name: 'Project Gutenberg',
            licence: 'Public domain',
            licence_group: 'free',
            read: true,
            wing: { key: 'english', name: 'English' },
            room: { key: 'literature', name: 'Literature' },
          },
        ],
      });
    });
    vi.stubGlobal('fetch', fetch);
    history.replaceState(null, '', '/library');
    render(<LibraryHome initial={copy} />);
    fireEvent.change(screen.getByLabelText('Title or author'), { target: { value: 'the' } });
    fireEvent.submit(screen.getByRole('search', { name: 'Search the Library' }));

    const results = await screen.findByRole('region', { name: 'Search results' });
    await waitFor(() => expect(within(results).getByText('1,000+ books')).toBeTruthy());
    expect(within(results).getByText(/add another word to narrow it down/i)).toBeTruthy();
    expect(within(results).getByText('1–1 of 1,000+')).toBeTruthy();
  });

  it('displays 400 and 503 detail messages directly from the API', async () => {
    const detail400 = 'Search must contain at least one letter or digit.';
    const detail503 = 'Search took too long and was stopped. Try a more specific phrase.';
    const fetch = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.includes('/api/library/tree')) return answer(copy.tree);
      if (s.includes('q=%3F%3F%3F')) return answer({ detail: detail400 }, 400);
      return answer({ detail: detail503 }, 503);
    });
    vi.stubGlobal('fetch', fetch);
    history.replaceState(null, '', '/library');
    render(<LibraryHome initial={copy} />);
    const input = screen.getByLabelText('Title or author');
    const form = screen.getByRole('search', { name: 'Search the Library' });

    fireEvent.change(input, { target: { value: '???' } });
    fireEvent.submit(form);
    const alert400 = await screen.findByRole('alert');
    expect(alert400.textContent).toContain(detail400);
    expect(within(alert400).queryByRole('button', { name: 'Retry' })).toBeNull();

    fireEvent.change(input, { target: { value: 'broad' } });
    fireEvent.submit(form);
    await waitFor(() => {
      const alert503 = screen.getByRole('alert');
      expect(alert503.textContent).toContain(detail503);
      expect(within(alert503).getByRole('button', { name: 'Retry' })).toBeTruthy();
    });
  });

  it('renders cleanly on the server without window access and reads ?q= safely', () => {
    const html = renderToString(<LibraryHome initial={copy} />);
    expect(html).toContain('action="/library"');
    expect(html).toContain('placeholder="Title or author across every wing"');
    expect(html).not.toContain('In this room');
    expect(html).not.toContain('lr-find-results');
  });
});

describe('the Library sections', () => {
  it('are links to pages, not tabs', () => {
    render(<TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('sources')} />);
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getByRole('link', { name: 'Sources' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getAllByRole('link')).toHaveLength(5);
  });

  it('leave a row that switches in place as tabs', () => {
    render(<TabNav items={[{ key: 'a', label: 'A', active: true, onClick: () => {} }, { key: 'b', label: 'B', active: false, onClick: () => {} }]} />);
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});

describe('the sign-in link', () => {
  it('is the same on the server and at first draw, then carries the way back', async () => {
    history.replaceState(null, '', '/library?x=1');
    expect(renderToString(<SettingsMenu />)).toContain('href="/login"');
    render(<SettingsMenu />);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/login?next=%2Flibrary%3Fx%3D1'));
  });
});
