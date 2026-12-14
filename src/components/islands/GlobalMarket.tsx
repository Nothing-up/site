import ChipFlow from './ChipFlow';
import MarketFlow from './MarketFlow';

export default function GlobalMarket() {
  return (
    <div className="mk-stack">
      <MarketFlow />
      <hr className="mk-rule" />
      <ChipFlow />
    </div>
  );
}
