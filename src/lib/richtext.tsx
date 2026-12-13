// The chat's answer, formatted (11 November, Justin: "can you add formatting"): a whitelist renderer
// (never `dangerouslySetInnerHTML`) over `lib/richtextParse.ts`. Preserves fenced code blocks with copy buttons,
// shields inline backtick tags, wires safe internal/external links, and renders headings, blockquotes, lists and tables.

import { Fragment, memo, useState, type ReactNode } from 'react';
import { safeHref } from './format';
import {
  BLOCKISH,
  HEADINGS,
  LONG_CELL,
  TABLE,
  foldMarkdown,
  splitCodeFences,
  textLen,
  tightenLists,
  tokenize,
  unshield,
  type El,
  type RichNode,
} from './richtextParse';

export { splitCodeFences, tightenLists } from './richtextParse';

function SafeLink({ href, children }: { href: string; children: ReactNode }) {
  const safe = safeHref(href);
  if (safe === '#' && href.trim() !== '#') return <span>{children}</span>;
  const external = /^https?:\/\//i.test(safe);
  return (
    <a
      className="rt-link"
      href={safe}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = (): void => {
    const done = (): void => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    };
    const fallback = (): void => {
      const t = document.createElement('textarea');
      t.value = code;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (ok) done();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(done, fallback);
    else fallback();
  };
  return (
    <div className="rt-codeblock">
      <div className="rt-codehead">
        <span className="rt-codelang">{lang || 'code'}</span>
        <button type="button" className="rt-codecopy" onClick={copy} aria-label="Copy code">
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="rt-pre"><code>{code}</code></pre>
    </div>
  );
}

/** Inline markdown & bare URLs that survive the tree walk: **bold**, *italic*, `code`, URLs, and line breaks. */
function inline(text: string, key: string, inLink = false): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*((?:[^*\n]|\*(?!\*))+?)\*\*|(?<![\w*])\*([^*\s][^*\n]*?)\*(?![\w*])|`([^`\n]+)`|https?:\/\/[^\s<>()]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  const plain = (s: string): void => {
    const clean = unshield(s);
    const parts = clean.split(/\n+/);
    parts.forEach((p, i) => {
      if (i) out.push(<br key={`${key}.b${n++}`} />);
      if (p) out.push(p);
    });
  };
  while ((m = re.exec(text))) {
    plain(text.slice(last, m.index));
    last = re.lastIndex;
    if (m[2] !== undefined) out.push(<strong key={`${key}.s${n++}`}>{unshield(m[2])}</strong>);
    else if (m[3] !== undefined) out.push(<em key={`${key}.e${n++}`}>{unshield(m[3])}</em>);
    else if (m[4] !== undefined) out.push(<code className="rt-code" key={`${key}.c${n++}`}>{unshield(m[4])}</code>);
    else if (!inLink) {
      const rawUrl = m[0];
      const trail = /[.,;:!?]+$/.exec(rawUrl)?.[0] || '';
      const cleanUrl = trail ? rawUrl.slice(0, -trail.length) : rawUrl;
      out.push(<SafeLink key={`${key}.u${n++}`} href={cleanUrl}>{cleanUrl}</SafeLink>);
      if (trail) out.push(trail);
    } else {
      plain(m[0]);
    }
  }
  plain(text.slice(last));
  return out;
}

function renderNodes(nodes: RichNode[], key: string, inLink = false): ReactNode[] {
  return nodes.map((node, i) => {
    const k = `${key}.${i}`;
    if (typeof node === 'string') return <span key={k}>{inline(node, k, inLink)}</span>;
    return renderEl(node, k, inLink);
  });
}

function renderEl(el: El, key: string, inLink = false): ReactNode {
  const inList = el.tag === 'ul' || el.tag === 'ol' || el.tag === 'li' || (TABLE.has(el.tag) && el.tag !== 'th' && el.tag !== 'td');
  const nextInLink = inLink || (el.tag === 'a' && !!el.href);
  const kids = renderNodes(
    inList ? el.kids.filter((k) => typeof k !== 'string' || k.trim() !== '') : el.kids,
    key,
    nextInLink,
  );
  const level = HEADINGS[el.tag];
  if (level) {
    return <div key={key} className="rt-h" data-l={level}>{kids}</div>;
  }
  switch (el.tag) {
    case 'a': return el.href && !inLink ? <SafeLink key={key} href={el.href}>{kids}</SafeLink> : <span key={key}>{kids}</span>;
    case 'strong': return <strong key={key}>{kids}</strong>;
    case 'b': return <b key={key}>{kids}</b>;
    case 'em': return <em key={key}>{kids}</em>;
    case 'i': return <i key={key}>{kids}</i>;
    case 'code': return <code className="rt-code" key={key}>{kids}</code>;
    case 'pre': return <pre className="rt-pre" key={key}>{kids}</pre>;
    case 'br': return <br key={key} />;
    case 'p': return <p className="rt-p" key={key}>{kids}</p>;
    case 'div': return <div className="rt-div" key={key}>{kids}</div>;
    case 'span': return <span key={key}>{kids}</span>;
    case 'blockquote': return <blockquote className="rt-bq" key={key}>{kids}</blockquote>;
    case 'ul': return <ul className="rt-list" key={key}>{kids}</ul>;
    case 'ol': return <ol className="rt-list" key={key}>{kids}</ol>;
    case 'li': return <li key={key}>{kids}</li>;
    case 'hr': return <hr className="rt-hr" key={key} />;
    case 'table': return <div className="rt-tablewrap" key={key}><table className="rt-table">{kids}</table></div>;
    case 'thead': return <thead key={key}>{kids}</thead>;
    case 'tbody': return <tbody key={key}>{kids}</tbody>;
    case 'tr': return <tr key={key}>{kids}</tr>;
    case 'th': return <th key={key}>{kids}</th>;
    case 'td': return <td key={key} data-long={textLen(el) > LONG_CELL ? '' : undefined}>{kids}</td>;
    default: return <span key={key}>{kids}</span>;
  }
}

function RichText({ text }: { text: string }) {
  const clean = (text || '').replace(/\r\n?/g, '\n').trim();
  if (!clean) return null;
  const segments = splitCodeFences(clean);
  return (
    <>
      {segments.map((seg, sIdx) => {
        if (seg.kind === 'code') {
          return <CodeBlock key={`c${sIdx}`} lang={seg.lang} code={seg.code} />;
        }
        const src = tightenLists(seg.text.trim());
        if (!src) return null;
        const blocks = src.split(/\n[ \t]*\n\s*/);
        return (
          <Fragment key={`p${sIdx}`}>
            {blocks.map((block, i) => {
              const raw = block.trim();
              if (!raw) return null;
              const folded = foldMarkdown(raw);
              const key = `r${sIdx}.${i}`;
              const nodes = renderNodes(tokenize(folded), key);
              return BLOCKISH.test(folded)
                ? <Fragment key={key}>{nodes}</Fragment>
                : <p className="rt-p" key={key}>{nodes}</p>;
            })}
          </Fragment>
        );
      })}
    </>
  );
}

export default memo(RichText);
