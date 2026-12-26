/**
 * Purpose-built offline JS sandbox receipt card (`js.eval` / `browser.js`).
 * Rendered synchronously inside ToolCard.
 */

export function JsEvalBody({ args, res, bad }: { args: Record<string, unknown>; res: Record<string, unknown>; bad: boolean }) {
  const code = String(args?.code || res.code || '');
  const out = String(bad ? res.error : res.result ?? res.output ?? res.text ?? '(no output)');
  return (
    <div className="tc-js">
      <div className="tc-js-top">
        <span className="tc-js-badge">offline sandbox</span>
      </div>
      {code ? <pre className="tc-js-code">{code}</pre> : null}
      <div className={`tc-js-out${bad ? ' is-bad' : ''}`}>
        <span className="tc-js-arrow" aria-hidden="true">→</span>
        <pre>{out}</pre>
      </div>
    </div>
  );
}
