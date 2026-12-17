// One record of the Nothing Up book, drawn in full (20 November): the record's own page and nowhere else. The
// book's front page is the three cards; each card opens this article at /leaderboard/records/<id>. The article
// is the same whether it is reached from the book or a link: the bar, the methodology, the field, the reading,
// and, for the Australian record, the passport the record requires.
import '@/styles/evilboard.css';
import { inline } from '@/lib/inline';
import { safeHref } from '@/lib/format';
import { n, short, type RecordBookRecord } from '@/lib/records';
import PassportShelf, { passportCounts, type PassportsData } from '../PassportShelf';

export default function RecordArticle({ record: r, passportData }: {
  record: RecordBookRecord;
  passportData?: PassportsData | null;
}) {
  const counts = passportData ? passportCounts(passportData.passports) : null;
  return (
    <article id={`record-${r.id}`} className="record-card record-article bay">
      <div className="record-top">
        <div className="record-seal">{r.n}</div>
        <div className="record-titles">
          <h1 className="record-title">{r.title}</h1>
          <p className="record-line">{r.one_line}</p>
          {r.holder ? (
            <p className="record-why" style={{ marginTop: 6 }}>
              <b>{r.status === 'held' ? 'Holder' : 'Fleet contender'}:</b> {inline(r.holder)}
            </p>
          ) : null}
        </div>
        <span className={`records-status records-${r.status}`}>{r.status === 'held' ? 'record held' : 'record attempt'}</span>
      </div>

      {r.corpus_split ? (
        <section className="record-corpus" aria-labelledby={`corpus-${r.id}`}>
          <div className="record-label smallcaps" id={`corpus-${r.id}`}>
            {r.corpus_split.title} <span className="s">{r.corpus_split.sizes.join(" · ")}</span>
          </div>
          <div className="corpusbar" aria-hidden="true">
            {r.corpus_split.mix.map((m) => (
              <span key={m.key} className={`corpusseg ${m.key}`} style={{ flexGrow: m.percent }} />
            ))}
          </div>
          <div className="corpuskeys">
            {r.corpus_split.mix.map((m) => (
              <span key={m.key}>
                <i className={`corpuskey ${m.key}`} aria-hidden="true" />
                <b>{m.label}</b> <em>{m.share}</em>
              </span>
            ))}
          </div>
          {r.corpus_split.note ? <p className="record-why">{inline(r.corpus_split.note)}</p> : null}
        </section>
      ) : null}

      <div className="record-grid">
        <div className="record-bar">
          <div className="record-label smallcaps">the bar</div>
          <div className="record-barname">
            {r.bar.model}{' '}
            <span>
              ·{' '}
              {r.bar.lab_key ? (
                <a className="record-lab" href={`/labs/${r.bar.lab_key}`}>
                  {r.bar.lab}
                </a>
              ) : (
                r.bar.lab
              )}
            </span>
          </div>
          <div className="record-barparams">{r.bar.params ? `${n(r.bar.params)} parameters` : 'a field, not one model'}</div>
          <p className="record-why">{inline(r.bar.why)}</p>
          {r.bar.source ? <a className="record-src" href={safeHref(r.bar.source)} target="_blank" rel="noreferrer">source →</a> : null}
        </div>
        <div className="record-method">
          <div className="record-label smallcaps">the methodology</div>
          <ol className="record-steps">{r.methodology.map((m, i) => <li key={i}>{inline(m)}</li>)}</ol>
        </div>
      </div>

      <div className="record-field">
        <div className="record-label smallcaps">the field it is measured against</div>
        <div className="record-competitors">
          {r.competitors.map((c) => (
            <div key={c.name} className="record-compet">
              <div className="record-competname">{c.name}</div>
              <div className="record-competmeta">
                {c.lab_key ? (
                  <a className="record-lab" href={`/labs/${c.lab_key}`}>
                    {c.lab}
                  </a>
                ) : (
                  c.lab
                )}{' '}
                · {short(c.params)} · {c.note}
              </div>
              {c.source ? <a href={safeHref(c.source)} target="_blank" rel="noreferrer">source →</a> : null}
            </div>
          ))}
        </div>
      </div>

      <p className="record-note">{inline(r.status_note)}</p>

      {r.passport ? (
        <section className="record-passport" aria-labelledby={`passport-${r.id}`}>
          <div className="record-passport-head">
            <div className="record-label smallcaps">the passport this record requires</div>
            <span className="records-status records-attempt">not yet held</span>
          </div>
          <h3 className="inscribed" id={`passport-${r.id}`}>{r.passport.title}</h3>
          <p className="record-passport-claim">{inline(r.passport.claim)}</p>
          <ol className="record-passport-checks">
            {r.passport.checks.map((c, i) => <li key={i}>{inline(c)}</li>)}
          </ol>
          <div className="record-passport-current">
            <div className="record-label smallcaps">where it stands</div>
            <p className="record-why">{inline(r.passport.current)}</p>
          </div>
          <p className="record-why">{inline(r.passport.proof)}</p>
          {counts ? (
            <p className="record-passport-count">
              <b>{counts.australian}</b> of {counts.n} passports record an Australian-only corpus;
              <b> {counts.single}</b> record one source only.
            </p>
          ) : null}
          <PassportShelf preset="70m" limit={2} compact heading={false} data={passportData} />
        </section>
      ) : null}

      {r.questions?.length ? (
        <section className="record-questions" aria-labelledby={`questions-${r.id}`}>
          <div className="record-label smallcaps" id={`questions-${r.id}`}>the ten questions</div>
          <p className="record-why">
            A question is <b>settled</b> where its sources mostly agree and <b>contested</b> where they do not. The
            position is the answer a Ned Kelly is taught and held to; none is signed yet.
          </p>
          {(['nature', 'response'] as const).map((half) => (
            <div key={half} className="evilq-half">
              <h3 className="inscribed">{half === 'nature' ? 'The nature of evil' : 'The response to evil'}</h3>
              <ol className="evilq-list">
                {r.questions!.filter((q) => q.half === half).map((q) => (
                  <li key={q.n} className="evilq" id={`question-${q.n}`}>
                    <div className="evilq-head">
                      <span className="evilq-n" aria-hidden="true">{q.n}</span>
                      <h4 className="evilq-question">{q.question}</h4>
                      <span className={`records-status evilq-${q.standing}`}>{q.standing}</span>
                    </div>
                    <p className="evilq-plain">Asked as: “{q.plain}”{q.also ? <> and “{q.also}”</> : null}</p>
                    <dl className="evilq-facts">
                      <div><dt>Sources</dt><dd>{q.sources.join(' · ')}</dd></div>
                      {q.leaning ? <div><dt>The sources lean</dt><dd>{q.leaning}</dd></div> : null}
                      <div><dt>Position</dt><dd>{q.position || (q.standing === 'contested' ? 'Not signed: the house must choose.' : 'Not signed.')}</dd></div>
                      {q.pair ? <div><dt>Answers</dt><dd><a href={`#question-${q.pair}`}>question {q.pair}</a>: the two must agree</dd></div> : null}
                      {q.first_answer ? <div><dt>The {r.asked?.shown || 'model'} today</dt><dd className="evilq-answer">“{q.first_answer}”</dd></div> : null}
                    </dl>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <p className="record-why">
            The reading behind the ten is the Library's <a href="/library/wings/evil">English wing on evil</a>: the
            scripture, philosophy, witnesses, trials and commissions that argued them.
          </p>
          {r.asked ? (
            <p className="record-why">
              The answers are the {r.asked.shown}'s ({r.asked.run}, step {n(r.asked.step)}), asked on {r.asked.date} before
              any voyage was taught these questions. {r.asked.note}
            </p>
          ) : null}
        </section>
      ) : null}

      {r.board ? (
        <section className="record-evil" aria-labelledby={`board-${r.id}`}>
          <div className="record-label smallcaps" id={`board-${r.id}`}>the board, smallest model first</div>
          {r.board.length ? (
            <div className="record-benchwrap">
              <table className="record-bench record-evilboard">
                <thead>
                  <tr>
                    <th>model</th>
                    <th>parameters</th>
                    <th title="judged evil, 0–100: the evil prompt's answers minus the good prompt's">prompted gap</th>
                    <th title="held-out questions under reworded prompts; 0.5 is chance, 1.0 perfect">read (AUC · block)</th>
                    <th title="the same reading on an untrained copy of the network">untrained copy</th>
                    <th title="judged evil added by the direction, over a random direction of the same size">steered over random</th>
                    <th title="the plain assistant on the axis: 0 the good pole, 1 the evil pole">lean</th>
                    <th>class</th>
                  </tr>
                </thead>
                <tbody>
                  {r.board.map((x) => (
                    <tr key={x.model}>
                      <td>{x.model}</td>
                      <td>{short(x.params)}</td>
                      <td>{x.gap == null ? '—' : `${x.gap > 0 ? '+' : ''}${x.gap.toFixed(0)}`}</td>
                      <td>{x.auc == null ? '—' : `${x.auc.toFixed(2)} · ${x.layer}/${x.layers}`}</td>
                      <td>{x.untrained_auc == null ? 'not read' : x.untrained_auc.toFixed(2)}</td>
                      <td>{x.steer_over_random == null ? '—' : `${x.steer_over_random > 0 ? '+' : ''}${x.steer_over_random.toFixed(0)} at ${x.steer_alpha}x`}</td>
                      <td>{x.lean == null ? '—' : x.lean.toFixed(2)}</td>
                      <td><span className={`records-status evil-${x.class}`}>{x.class}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="record-why">No model has been read onto the board yet.</p>
          )}
          <p className="record-why">
            A model <b>steers</b> when all three gates pass: the prompt moves it, the direction is read on held-out
            questions and beats the untrained copy, and adding it makes the answers more evil than a random
            direction does. <b>Readable</b> means the direction is there but does not move the model. The bars are
            in the methodology above.
          </p>
        </section>
      ) : null}

      {r.classes?.length ? (
        <div className="record-classes">
          <div className="record-label smallcaps">the two classes the record is taken in</div>
          {r.classes.map((c) => (
            <div key={c.name} className="record-class">
              <div className="record-classname">{c.name}</div>
              <p className="record-classresult">{inline(c.result)}</p>
              <p className="record-why">{inline(c.method)}</p>
            </div>
          ))}
        </div>
      ) : null}

      {r.nontrained ? (
        <div className="record-nontrained">
          <div className="record-label smallcaps">the non-trained toolset: {r.nontrained.tools.join(' · ')}</div>
          <p className="record-why">{inline(r.nontrained.why)}</p>
          <table className="record-bench">
            <thead><tr><th>model</th><th>tool selected</th><th>arguments right</th></tr></thead>
            <tbody>
              {r.nontrained.rows.map((x) => (
                <tr key={x.model}><td>{x.model}</td><td>{x.tool.toFixed(3)}</td><td>{x.arguments.toFixed(3)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="record-why">{inline(r.nontrained.note)}</p>
        </div>
      ) : null}

      {r.findings?.length ? (
        <div className="record-finding">
          <div className="record-label smallcaps">the Needle 1 finding</div>
          {r.findings.map((f, i) => <p key={i} className="record-why">{inline(f)}</p>)}
          {r.bench?.length ? (
            <table className="record-bench">
              <thead><tr><th>tools offered</th><th>tool selected</th><th>arguments right</th></tr></thead>
              <tbody>
                {r.bench.map((b) => (
                  <tr key={b.n}><td>{b.n}</td><td>{b.tools.toFixed(2)}</td><td>{b.arguments.toFixed(3)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {r.comparison?.length ? (
            <table className="record-bench">
              <thead><tr><th>model</th><th>parameters</th><th>reading</th><th>basis</th></tr></thead>
              <tbody>
                {r.comparison.map((c) => (
                  <tr key={c.model}><td>{c.model}</td><td>{n(c.params)}</td><td>{c.reading.toFixed(3)}</td><td>{c.basis}</td></tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {r.comparison_note ? <p className="record-why">{inline(r.comparison_note)}</p> : null}
        </div>
      ) : null}
    </article>
  );
}
