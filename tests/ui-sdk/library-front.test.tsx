// The Library's front page, wing page and tabs after the 23 December audit: the server's HTML carries the wings, a failed
// read keeps the page and can be asked again, and the search opens a room.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  it('sends the words to the chosen room, and offers no empty room', () => {
    vi.stubGlobal('fetch', vi.fn(async () => answer(copy.tree)));
    render(<LibraryHome initial={copy} />);
    const form = screen.getByRole('search', { name: 'Search the Library' });
    expect(form.getAttribute('action')).toBe('/library/english/literature');
    expect(screen.getByLabelText('Title or author').getAttribute('name')).toBe('q');
    const pick = screen.getByLabelText('In this room') as HTMLSelectElement;
    fireEvent.change(pick, { target: { value: 'knowledge/history' } });
    expect(form.getAttribute('action')).toBe('/library/knowledge/history');
    const stocked = copy.tree.wings.flatMap((w) => w.rooms).filter((r) => r.documents).length;
    expect(pick.options).toHaveLength(stocked);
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
