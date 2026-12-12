import { createContext, useContext, useState, type ReactNode } from 'react';

const markets = [
  { country: 'India', locale: 'en-IN', zone: 'Asia/Kolkata', city: 'New Delhi' },
  { country: 'United Arab Emirates', locale: 'en-AE', zone: 'Asia/Dubai', city: 'Dubai' },
  { country: 'United Kingdom', locale: 'en-GB', zone: 'Europe/London', city: 'London' },
  { country: 'United States', locale: 'en-US', zone: 'America/New_York', city: 'New York' },
  { country: 'Germany', locale: 'en-DE', zone: 'Europe/Berlin', city: 'Berlin' },
  { country: 'Singapore', locale: 'en-SG', zone: 'Asia/Singapore', city: 'Singapore' },
];

const storageKey = 'gem.trade-market';
const MarketContext = createContext({ market: markets[0], setCountry: (_country: string) => {} });

export function TradeRegionProvider({ children }: { children: ReactNode }) {
  const [market, setMarket] = useState(() => {
    try {
      const country = localStorage.getItem(storageKey);
      return markets.find((item) => item.country === country) || markets[0];
    } catch {
      return markets[0];
    }
  });

  function setCountry(country: string) {
    const selected = markets.find((item) => item.country === country);
    if (!selected) return;
    setMarket(selected);
    try { localStorage.setItem(storageKey, country); } catch { /* Preferences still work for this visit. */ }
  }

  return <MarketContext.Provider value={{ market, setCountry }}>{children}</MarketContext.Provider>;
}

export function useTradeRegion() {
  return useContext(MarketContext).market;
}

export function TradeRegionControls() {
  const { market, setCountry } = useContext(MarketContext);
  return (
    <div className="gem-region-controls">
      <label>Country
        <select aria-label="Country for auction times" value={market.country} onChange={(event) => setCountry(event.target.value)}>
          {markets.map(({ country }) => <option key={country}>{country}</option>)}
        </select>
      </label>
      <span className="gem-language" lang="en" title="Interface language: English">EN<span className="sr-only"> English interface</span></span>
      <label>Currency
        <select aria-label="Listing currency" defaultValue="INR">
          <option value="INR">INR</option>
          <option value="USD" disabled>USD unavailable</option>
          <option value="EUR" disabled>EUR unavailable</option>
        </select>
      </label>
    </div>
  );
}
