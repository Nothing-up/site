// Settings on the internet-facing deployment (/settings and /settings/browser): only what belongs in the visitor's
// browser (PLaMo translation) and a signpost to /muse for member identity, post-training consent, and memory.
// Kept separate from Settings.tsx so none of the local operator islands (Performance, Vast, Cost, Store, Constraints)
// are imported into the public bundle.

import BrowserModels from './BrowserModels';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';

function InternetSettings() {
  return (
    <div {...sectionProps('settings')}>
      <h1>
        Settings{' '}
        <span className={pillCls('accent')}>internet</span>{' '}
        <span className="q">
          what runs in this browser on the public site: client-side translation models and a link to your Muse account.
          Server, store, and training controls exist only on a local deployment.
        </span>
      </h1>

      <BrowserModels />

      <section className={cardCls(false, 'panel')}>
        <h2>
          Your account and memory{' '}
          <span className="note">member key, post-training consent, and what the harness remembers</span>
        </h2>
        <p className="s">
          On the internet-facing site there is no password login or operator dashboard. Your once-shown member key,
          post-training consent toggle, and full memory store live on{' '}
          <a href="/muse">The Muse <span className="dirarrow" aria-hidden="true">→</span></a>.
        </p>
      </section>
    </div>
  );
}

export default withErrorBoundary(InternetSettings, 'InternetSettings');
