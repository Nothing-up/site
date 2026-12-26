/**
 * Purpose-built arXiv search & paper receipt card.
 * Rendered synchronously inside ToolCard for public MCP responses.
 */

import { safeHref } from '@/lib/format';

const clip = (v: unknown, n = 48): string => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length <= n ? s : `${s.slice(0, n - 1)}…`;
};

function parsePayload(res: Record<string, unknown>): Record<string, unknown> {
  if (!res || typeof res !== 'object') return {};
  if (typeof res.output === 'string') {
    const s = res.output.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
        if (Array.isArray(parsed)) return { items: parsed };
      } catch { /* fall back to res */ }
    }
  }
  if (typeof res.text === 'string' && Object.keys(res).every((k) => k === 'text' || k === 'server')) {
    const s = res.text.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
        if (Array.isArray(parsed)) return { items: parsed };
      } catch { /* fall back to res */ }
    }
  }
  return res;
}

interface ArxivPaperItem {
  id?: string;
  title?: string;
  authors?: string[] | string;
  published?: string;
  categories?: string[];
  abstract?: string;
  summary?: string;
  url?: string;
  pdf_url?: string;
  ar5iv_url?: string;
}

function ArxivPaperCard({ p, isSearch, onAsk }: { p: ArxivPaperItem; isSearch: boolean; onAsk?: (q: string) => void }) {
  const id = String(p.id || '').replace(/^arxiv:/i, '');
  const authors = Array.isArray(p.authors) ? p.authors.join(', ') : String(p.authors || '');
  const cats = Array.isArray(p.categories) ? p.categories : [];
  const text = String(p.abstract || p.summary || '');
  const absUrl = p.url || (id ? `https://arxiv.org/abs/${id}` : '');
  const pdfUrl = p.pdf_url || (id ? `https://arxiv.org/pdf/${id}` : '');
  const ar5ivUrl = p.ar5iv_url || (id ? `https://ar5iv.labs.arxiv.org/html/${id}` : '');

  return (
    <div className="tc-arxiv-card">
      <div className="tc-arxiv-head">
        <div className="tc-arxiv-title">
          {absUrl ? (
            <a href={safeHref(absUrl)} target="_blank" rel="noopener noreferrer">{p.title || id || 'arXiv paper'}</a>
          ) : (
            <b>{p.title || id || 'arXiv paper'}</b>
          )}
        </div>
        {p.published ? <span className="tc-arxiv-date">{String(p.published).slice(0, 10)}</span> : null}
      </div>
      {authors ? <div className="tc-arxiv-authors">{authors}</div> : null}
      {cats.length ? (
        <div className="tc-arxiv-cats">
          {cats.slice(0, 5).map((cat) => (
            <span key={cat} className="tc-arxiv-cat">{cat}</span>
          ))}
          {id ? <span className="tc-arxiv-id">arXiv:{id}</span> : null}
        </div>
      ) : null}
      {text ? <p className="tc-arxiv-abstract">{text}</p> : null}
      <div className="tc-arxiv-links">
        {absUrl ? <a href={safeHref(absUrl)} target="_blank" rel="noopener noreferrer" className="tc-arxiv-link">arXiv ↗</a> : null}
        {pdfUrl ? <a href={safeHref(pdfUrl)} target="_blank" rel="noopener noreferrer" className="tc-arxiv-link">PDF ↗</a> : null}
        {ar5ivUrl ? <a href={safeHref(ar5ivUrl)} target="_blank" rel="noopener noreferrer" className="tc-arxiv-link">ar5iv ↗</a> : null}
        {isSearch && id && onAsk ? (
          <button
            type="button"
            className="tc-chip tc-chip-cta"
            onClick={() => onAsk(`Get the abstract for arXiv:${id}`)}
          >
            Full abstract
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function ArxivPaperBody({ name, res, onAsk }: { name: string; res: Record<string, unknown>; onAsk?: (q: string) => void }) {
  const data = parsePayload(res);
  const papers = Array.isArray(data.papers) ? (data.papers as ArxivPaperItem[]) : null;
  if (papers) {
    if (!papers.length) return <p className="tc-summary">No matching papers returned from arXiv.</p>;
    return (
      <div className="tc-arxiv-list">
        {papers.map((p, i) => (
          <ArxivPaperCard key={p.id || i} p={p} isSearch={name === 'arxiv.search_papers'} onAsk={onAsk} />
        ))}
      </div>
    );
  }
  if (data.title || data.id || data.abstract || data.summary) {
    return (
      <div className="tc-arxiv-list">
        <ArxivPaperCard p={data as ArxivPaperItem} isSearch={false} onAsk={onAsk} />
      </div>
    );
  }
  return <p className="tc-summary">{typeof res.output === 'string' ? clip(res.output, 320) : 'No paper metadata returned.'}</p>;
}
