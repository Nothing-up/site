// The post-training data in the UI (18 November, Justin: "the library model needs to support all our content for
// post training so the UI can make it easy to navigate and check the post training data").
//
// A base version's post-training is a stage, and a stage is only checkable if it says what it reads: the corpus,
// its shelves, how many books each holds in the library, a sample of them — and, for the tool stages, the held-out
// set the reading uses. This page renders exactly that from /api/post_training (thorp/lifecycle.post_training_view),
// so "does the 300k actually train on the news tool?" is a question the page answers, not one you take on trust.
import { useState } from 'react';
import { useApi } from '@/lib/useApi';

interface Shelf {
  list: string;
  rows: number;
  sample: string[];
}
interface Stage {
  stage: string;
  corpus: string;
  enabled: boolean;
  books: number;
  language: Record<string, number>;
  nation: Record<string, number>;
  shelves: Shelf[];
}
interface Base {
  base: string;
  title: string | null;
  licence_track?: 'research' | 'commercial';
  status: string;
  stages: Stage[];
  tools_heldout: { file: string; items: number; calls: number; declines: number } | null;
}
interface View {
  size: string;
  class_id?: string;
  family: string;
  bases: Base[];
}

const CLASSES: readonly { id: string; label: string }[] = [
  { id: 'ned-kelly-400k', label: 'Ned Kelly 400k' },
  { id: 'ned-kelly-7m', label: 'Ned Kelly 7M' },
  { id: 'edith-cowan', label: 'Edith Cowan 70M' },
  { id: 'fred-emery', label: 'Fred Emery 500M' },
];

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function PostTraining() {
  const [size, setSize] = useState('edith-cowan');
  const [open, setOpen] = useState<string | null>(null);
  const { data: view, error } = useApi<View>(`/api/post_training?size=${size}`, 0);

  if (error) return <p className="pt-muted">The register did not answer: {error}</p>;
  if (!view) return <p className="pt-muted">Reading the register…</p>;

  return (
    <div className="pt">
      <div className="pt-sizes">
        {CLASSES.map((c) => (
          <button key={c.id} className={c.id === size ? 'pt-size on' : 'pt-size'} onClick={() => setSize(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      {view.bases.map((b) => (
        <section key={b.base} className="pt-base">
          <h2>
            {b.title ?? b.base}{' '}
            <span className="pt-status">
              {b.status}
              {b.licence_track ? ` · ${b.licence_track}` : ''}
            </span>
          </h2>
          <table className="pt-table">
            <thead>
              <tr>
                <th>stage</th>
                <th>corpus</th>
                <th className="num">books</th>
                <th>shelves</th>
                <th>sample</th>
              </tr>
            </thead>
            <tbody>
              {b.stages.map((st) => (
                <tr
                  key={st.stage}
                  className={open === `${b.base}:${st.stage}` ? 'pt-row open' : 'pt-row'}
                  onClick={() => setOpen(open === `${b.base}:${st.stage}` ? null : `${b.base}:${st.stage}`)}
                >
                  <td>
                    <b>{st.stage}</b>
                    {!st.enabled && <span className="pt-off">off</span>}
                  </td>
                  <td>
                    <code>{st.corpus}</code>
                  </td>
                  <td className="num">{st.books.toLocaleString()}</td>
                  <td>
                    {st.shelves.map((sh, i) => (
                      <div key={sh.list} className="pt-shelf">
                        {sh.list.replace(/^lists\//, '')} · {sh.rows.toLocaleString()}
                        {open === `${b.base}:${st.stage}` && sh.sample.length > 0 && (
                          <ul className="pt-sample">
                            {sh.sample.map((title) => (
                              <li key={title}>{title}</li>
                            ))}
                          </ul>
                        )}
                        {i === -1 && null}
                      </div>
                    ))}
                  </td>
                  <td className="pt-nations">
                    {Object.entries(st.nation)
                      .map(([k, v]) => `${k} ${v}`)
                      .join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {b.tools_heldout && (
            <p className="pt-heldout">
              tool reading: <code>{b.tools_heldout.file}</code> — {b.tools_heldout.items} items,{' '}
              {b.tools_heldout.calls} calls, {b.tools_heldout.declines} declines
            </p>
          )}
        </section>
      ))}
    </div>
  );
}

export default withErrorBoundary(PostTraining, 'PostTraining');
