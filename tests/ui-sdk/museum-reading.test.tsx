// Every museum exhibit can be read in the Kindle pane and sent to a Kindle (23 December 2026).
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MuseumReader from '@/components/islands/MuseumReader';
import MuseumKindle from '@/components/islands/MuseumKindle';
import { openEpub } from '@/lib/epub';
import { crc32, esc, makeEpub } from '@/lib/epubMake';
import { bookChapters, bookOf, epubName, guide, isClosed, readingEpub, type ReadingExhibit } from '@/lib/museumReading';
import museum from '@/data/museum.json';
import readings from '@/data/museum-readings.json';

const bell: ReadingExhibit = {
  key: 'test-bells', title: 'Bells & <Chimes>', register: 'international', inscribed: 2025, dates: 'c. 433 BCE', medium: 'bronze bells',
  languages: ['Chinese'], label: 'Sixty-five bells.', significance: 'The largest set.', conservation: 'digitised', access: 'open', note: 'Dates ours.',
  sources: [{ label: 'The register', href: 'https://example.org/?a=1&b=2' }],
};
const lenders = [{ name: 'A Museum', city: 'Wuhan', country_name: 'China', about: 'It holds the bells.' }];
const wings = [{ name: 'The Chinese Wing', description: 'Bells and bones.' }];

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); history.replaceState(null, '', '/'); });

describe('the guide', () => {
  it('says only what the placard says, with its sources', () => {
    const said = guide(bell, lenders, wings).blocks.map((b) => b.text).join('\n');
    for (const x of [bell.label, bell.significance, bell.note, 'A Museum, Wuhan, China. It holds the bells.', 'inscribed in 2025', 'The Chinese Wing', 'The register']) expect(said).toContain(x);
  });
  it('is not offered for an exhibit closed by its community', () => {
    expect(isClosed('closed at the community’s request')).toBe(true);
    expect(isClosed('open')).toBe(false);
  });
});

describe('the epub', () => {
  it('has a correct checksum and escapes text', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(esc('a & <b>\u0001"')).toBe('a &amp; &lt;b&gt;&quot;');
  });
  it('opens in the site’s own reader, chapter by chapter', async () => {
    const bytes = readingEpub(bell, [guide(bell, lenders, wings), { title: 'Two', blocks: [{ kind: 'p', text: 'x < y & z' }] }], null);
    vi.stubGlobal('fetch', async () => new Response(bytes));
    const book = await openEpub('made.epub');
    expect(book.pages.map((p) => p.title)).toEqual(['Bells & <Chimes>', 'About this exhibit', 'Two']);
    expect((await book.page('c2.xhtml')).textContent).toContain('Sixty-five bells.');
    expect((await book.page('c3.xhtml')).textContent).toContain('x < y & z');
  });
  it('is a sound zip with its mimetype first, by another program’s reading', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'epub-')), 'a.epub');
    writeFileSync(file, makeEpub({ id: 'x', title: 'T', author: 'A', chapters: [{ title: 'é', body: '<p>é</p>' }] }));
    expect(execFileSync('unzip', ['-tq', file]).toString()).toContain('No errors');
    expect(execFileSync('unzip', ['-Z1', file]).toString().split('\n')[0]).toBe('mimetype');
  });
  it('names the file plainly', () => expect(epubName('Mandela: Case No. 253/1963 (é)')).toBe('Mandela-Case-No-253-1963-e.epub'));
});

describe('the Library’s text', () => {
  it('keeps to the book’s body and its own chapters', () => {
    const text = 'LICENCE\n\nCHAPTER I\n\nOne.\n\nCHAPTER II\n\nTwo.\n\nEND NOTE';
    const got = bookChapters({ text, chapters: [{ title: 'Chapter I', at: 9 }, { title: 'Chapter II', at: 26 }], body: [9, text.indexOf('END NOTE')], rights: '' });
    expect(got.map((c) => c.title)).toEqual(['Chapter I', 'Chapter II']);
    expect(got.map((c) => c.blocks.map((b) => b.text))).toEqual([['One.'], ['Two.']]);
  });
  it('loses nothing when a long text has to be cut', () => {
    const paras = Array.from({ length: 4000 }, (_, i) => `Paragraph number ${i} of a long text with no chapters.`);
    const got = bookChapters({ text: paras.join('\n\n'), chapters: [], body: null, rights: '' });
    expect(got.length).toBeGreaterThan(1);
    expect(got.flatMap((c) => c.blocks.map((b) => b.text))).toEqual(paras);
  });
  it('is only named for exhibits that hang in the museum', () => {
    for (const [key, r] of Object.entries(readings as Record<string, { id: string; title: string; author: string; kind: string; about: string }>)) {
      expect(Object.keys(museum.exhibits)).toContain(key);
      expect(['text', 'companion']).toContain(r.kind);
      expect(r.id && r.title && r.author && r.about).toBeTruthy();
    }
  });
});

describe('the reader', () => {
  it('opens the guide at once for an exhibit with no text', () => {
    render(<MuseumReader exhibit={bell} lenders={lenders} wings={wings} back="/b" />);
    expect(screen.getByText('Sixty-five bells.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Send Bells .* to a Kindle/ })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Turn the chapter' })).toBeNull();
  });
  it('keeps the guide open and says so when the Library cannot send the text', async () => {
    const [key] = Object.keys(readings);
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 503 }));
    render(<MuseumReader exhibit={{ ...bell, key }} lenders={lenders} wings={wings} back="/b" />);
    await waitFor(() => expect(screen.getByText(/the Library answered 503/)).toBeTruthy());
    expect(screen.getByText('Sixty-five bells.')).toBeTruthy();
    expect(bookOf(key)).toBeTruthy();
  });
  it('makes the file and offers it to a Kindle', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }));
    render(<MuseumKindle e={bell} lenders={lenders} wings={wings} />);
    fireEvent.click(screen.getByRole('button', { name: /Send Bells/ }));
    const link = await screen.findByRole('link', { name: /Download the epub/ });
    expect(link.getAttribute('download')).toBe('Bells-Chimes.epub');
  });
});
