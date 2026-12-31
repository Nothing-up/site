// Settings › MCP › This site & rich results: the site's own three page tools for an AI agent built into the browser
// (WebMCP, lib/consoleAgent.ts), what that agent's changes may do, and whether tool results are drawn as cards.
import { PAGE_TOOLS } from '@/lib/consoleAgent';
import { savePrefs } from '@/lib/mcp';
import { cardCls, checkCls, pillCls, selectCls, tableCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';
import { useMcpServers } from './useMcp';

const WHAT: Record<string, string> = {
  'page.snapshot': 'Read the page’s controls and their values',
  'page.query': 'Find a control by name',
  'page.act': 'Change a control, as a click or typing would',
};

export function SiteTab() {
  const { prefs } = useMcpServers();
  const webmcp = typeof navigator !== 'undefined' && 'modelContext' in navigator;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <h2>This site as a server</h2>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" className={checkCls()} checked={prefs.siteAgents} onChange={(e) => savePrefs({ siteAgents: e.target.checked })} />
            Let AI agents in my browser use this site's tools
          </label>
        </div>
        <p className="s mt" style={{ lineHeight: 1.5, maxWidth: '78ch' }}>
          The site offers three tools that read and change its own controls, so a model can use a page as you would. The
          chat console's model always gets them. With this on, an AI agent built into your browser gets them too, through WebMCP.
        </p>
        <div className="mt" style={{ overflowX: 'auto' }}>
          <table className={tableCls.table} style={{ minWidth: 560 }}>
            <thead className={tableCls.head}>
              <tr className={tableCls.row}>
                <th className={tableCls.th} scope="col" style={{ width: '24%' }}>Tool</th>
                <th className={tableCls.th} scope="col">What it does</th>
              </tr>
            </thead>
            <tbody className={tableCls.body}>
              {PAGE_TOOLS.map((t) => (
                <tr key={t.function.name} className={tableCls.row}>
                  <th className={tableCls.td} scope="row" style={{ textAlign: 'left', fontWeight: 'normal' }}><code style={{ color: 'var(--accent)' }}>{t.function.name}</code></th>
                  <td className={tableCls.td}><span className="s">{WHAT[t.function.name] ?? t.function.description}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <label className="mt" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="s">When a browser agent wants to change something</span>
          <Select
            className={selectCls()}
            value={prefs.siteChanges}
            disabled={!prefs.siteAgents}
            onChange={(e) => savePrefs({ siteChanges: e.target.value as 'ask' | 'allow' | 'refuse' })}
            aria-label="When a browser agent wants to change something"
            data-agent-confirm="Change what browser agents may do on this site"
          >
            <option value="ask">Ask me each time</option>
            <option value="allow">Allow it</option>
            <option value="refuse">Refuse</option>
          </Select>
        </label>
        <p className="s mt">
          Controls the site marks as sensitive always ask, whatever this says. Your browser{' '}
          {webmcp ? <span className={pillCls('good')}>supports WebMCP</span> : <span className={pillCls('muted')}>doesn't support WebMCP yet</span>}
        </p>
      </section>

      <section className={cardCls(false, 'panel')}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <h2>Rich results</h2>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" className={checkCls()} checked={prefs.richResults} onChange={(e) => savePrefs({ richResults: e.target.checked })} />
            Show tool results as panels and games
          </label>
        </div>
        <p className="s mt" style={{ lineHeight: 1.5, maxWidth: '78ch' }}>
          Some of Nothing Up's own tools send back more than text: a live-check panel you can pin beside the chat, or an
          interactive strategy simulation. Turned off, they show as text. Apps from other MCP servers aren't shown yet.
        </p>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Where the old pieces went</h2>
        <p className="s mt" style={{ lineHeight: 1.6 }}>
          The chat console's MCP row is now Servers, with a short summary left in chat · the Test bench now lives at{' '}
          <a href="/settings/mcp/test">/settings/mcp/test</a> · the page tools for browser agents and rich results are on this page.
        </p>
      </section>
    </div>
  );
}
