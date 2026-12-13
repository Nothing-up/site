// So Much for Subtlety, the market of Masaq' Reach: three views — the language-model money flow, the chip
// trade by type and creator, and the open-and-closed model catalogue. The volunteer idle-GPU donation tab
// (#gpu) was retired on 30 November 2026: builders train their own models through Ends of Invention's backend
// on Vast.ai so every run meets the charter's provenance and verification standards.

import { crumbCls } from '@/lib/ui';
import { TabNav } from '../TabNav';
import { useAddressTab } from '@/lib/use-address-tab';
import ChipFlow from './ChipFlow';
import MarketFlow from './MarketFlow';
import ModelMarket from './ModelMarket';
import '@/styles/market.css';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Marketplace() {
  const [tab, pick] = useAddressTab<'flow' | 'models' | 'chips'>(['flow', 'chips', 'models'], 'flow', {
    aliases: {
      gpu: 'flow',
      'gpu-market': 'flow',
      offer: 'flow',
      'model-market-list': 'models',
      open: 'models',
      closed: 'models',
      'chip-money': 'chips',
      'chip-flow': 'chips',
    },
  });

  return (
    <div className="section active" id="market">
      <h1>
        <a className={crumbCls('back')} href="/orbitals/masaq">← Masaq&apos; Reach</a>{' '}
        So Much for Subtlety{' '}
        <span className="q">three views: the language-model money market, the chip trade by type and creator, and the open-and-closed catalogue.</span>
      </h1>

      <TabNav
        id="marketnav"
        className="subnav markettabs"
        ariaLabel="the market's three views"
        items={[
          { key: 'flow', label: 'Language model market', active: tab === 'flow', onClick: () => pick('flow') },
          { key: 'chips', label: 'Chip money', title: 'the accelerator trade by type and creator', active: tab === 'chips', onClick: () => pick('chips') },
          { key: 'models', label: 'Open and closed', active: tab === 'models', onClick: () => pick('models') },
        ]}
      />

      {tab === 'flow' ? <MarketFlow /> : null}
      {tab === 'chips' ? <ChipFlow /> : null}
      {tab === 'models' ? <ModelMarket /> : null}

      <p className="note labnote">
        <b>Sovereign Australian Compute &amp; Cohort 1 Founders:</b> Builders train audited open-weight models through
        The Factory (<a href="/factory">/factory</a>) with signed Model Passports and verified
        readings. Majority Australian-owned data centres can onboard idle GPU racks or sponsor Cohort 1 at{' '}
        <a href="/partners/compute">/partners/compute</a>, and Australian university teams &amp; lecturers can apply at{' '}
        <a href="/universities">/universities</a>.
      </p>
    </div>
  );
}

export default withErrorBoundary(Marketplace, 'Marketplace');
