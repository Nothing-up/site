// Australian Compute Market (/market):
// Australia-first, low-text market hub:
//   1. Above-the-fold Australian KPI strip
//   2. Tab 1 (default): Australia & Plan — 3-step sovereign compute plan, full Open AU DC Efficiency Registry, AU demand
//   3. Tab 2: Models — Australia-first open & closed catalogue with search & contrast-safe filters
//   4. Tab 3: Global Context — condensed enterprise spend & silicon benchmarks with collapsed sources

import { useEffect, useState } from 'react';
import { AU_DATACENTRES, registryWeightedTflopsPerW } from '@nothingup/games/masaq-risk/sim/auDatacentres';
import { TabNav } from '../TabNav';
import { useAddressTab } from '@/lib/use-address-tab';
import AustraliaMarket from './AustraliaMarket';
import GlobalMarket from './GlobalMarket';
import ModelMarket from './ModelMarket';
import '@/styles/market.css';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

type MarketTab = 'australia' | 'models' | 'global';

const SOVEREIGN_COUNT = AU_DATACENTRES.filter((d) => d.ownership !== 'foreign_us_cloud_act').length;
const WEIGHTED_TFW = registryWeightedTflopsPerW().toFixed(2);

function Marketplace() {
  const [tab, pick] = useAddressTab<MarketTab>(['australia', 'models', 'global'], 'australia', {
    aliases: {
      au: 'australia',
      plan: 'australia',
      registry: 'australia',
      gpu: 'australia',
      'gpu-market': 'australia',
      offer: 'australia',
      'model-market-list': 'models',
      open: 'models',
      closed: 'models',
      model: 'models',
      startups: 'models',
      commercials: 'models',
      flow: 'global',
      chips: 'global',
      'chip-money': 'global',
      'chip-flow': 'global',
    },
  });

  const [modelsScope, setModelsScope] = useState<'au' | 'all'>('au');

  useEffect(() => {
    try {
      const country = new URLSearchParams(window.location.search).get('country')?.toLowerCase();
      if (country === 'au') {
        setModelsScope('au');
      } else if (country && country !== 'au') {
        setModelsScope('all');
      }
    } catch {
      // ignore outside browser
    }
  }, []);

  const openAuModels = () => {
    setModelsScope('au');
    pick('models');
  };

  return (
    <div className="section active mk-page" id="market">
      <header className="mk-hero">
        <h1>Australian Compute Market</h1>
        <p className="mk-lead">
          Sovereign capacity, clean-grid efficiency, and our plan to grow from small open models like{' '}
          <a href="/models/ned-kelly">Ned Kelly</a> and <a href="/models/hargrave">Hargrave</a> (built in our{' '}
          <a href="/factory">100M–7B Factory</a>) to 5+ Australian 30B open models.
        </p>

        <div className="mk-kpis" aria-label="Australian compute headline figures">
          <div className="mk-kpi">
            <b>~85%</b>
            <span>Foreign cloud share</span>
            <small>1.6 GW AU footprint · 0.05 GW sovereign</small>
          </div>
          <div className="mk-kpi">
            <b>{SOVEREIGN_COUNT} campuses</b>
            <span>AU sovereign registry</span>
            <small>{WEIGHTED_TFW} TF/W (TFLOP/s per watt) avg</small>
          </div>
          <div className="mk-kpi">
            <b>0 → 5+</b>
            <span>AU 30B open models</span>
            <small>Open-source sweet spot · 0 AU models today</small>
          </div>
          <div className="mk-kpi">
            <b>A$100k → A$2M+</b>
            <span>Sovereign GPU pools</span>
            <small>Cohort 1 → National Reconstruction Fund (NRF) scale-up</small>
          </div>
        </div>
      </header>

      <TabNav
        id="marketnav"
        className="subnav markettabs"
        ariaLabel="Australian compute market views"
        items={[
          { key: 'australia', label: 'Australia & Plan', active: tab === 'australia', onClick: () => pick('australia') },
          { key: 'models', label: 'Models', active: tab === 'models', onClick: () => pick('models') },
          { key: 'global', label: 'Global Context', active: tab === 'global', onClick: () => pick('global') },
        ]}
      />

      {tab === 'australia' ? <AustraliaMarket onOpenAuModels={openAuModels} /> : null}
      {tab === 'models' ? <ModelMarket initialScope={modelsScope} /> : null}
      {tab === 'global' ? <GlobalMarket /> : null}
    </div>
  );
}

export default withErrorBoundary(Marketplace, 'Marketplace');
