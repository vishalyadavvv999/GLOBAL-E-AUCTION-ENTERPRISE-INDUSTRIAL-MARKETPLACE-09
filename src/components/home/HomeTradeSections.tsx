import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CalendarClock, FileText, Globe2, Search } from 'lucide-react';
import { auctionService } from '../../services/auctionService';
import type { AuctionLot } from '../../types';

import { useTradeRegion } from '../layout/TradeRegion';

export function HomeAuctionSchedule({ title = 'Live & upcoming auctions', selected = [], limit = 2 }: {
  title?: string; selected?: string[]; limit?: number;
}) {
  const market = useTradeRegion();
  const dateFormat = new Intl.DateTimeFormat(market.locale, {
    dateStyle: 'medium', timeStyle: 'short', timeZone: market.zone,
  });
  const [lots, setLots] = useState<AuctionLot[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    auctionService.listBundle().then(
      ({ auctions }) => { if (current) setLots(auctions); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, []);

  const now = Date.now();
  return (
    <section className="gem-wrap gem-section" aria-labelledby="home-auction-schedule">
      <div className="gem-section-head">
        <h2 id="home-auction-schedule">{title}</h2>
        <Link className="gem-text-link" to="/auctions">Auction centre <ArrowRight size={16} /></Link>
      </div>
      <div className="gem-schedule-grid">
        {(['live', 'upcoming'] as const).map((status) => {
          const matching = (lots || []).filter((lot) => !lot.isDeleted && !lot.isSampleData &&
            lot.status === status && (!selected.length || selected.includes(lot.id)) && Date.parse(lot.closingDate) > now &&
            (status === 'live' ? Date.parse(lot.startDate) <= now : Date.parse(lot.startDate) > now))
            .sort((a, b) => selected.length ? selected.indexOf(a.id) - selected.indexOf(b.id) : Date.parse(status === 'live' ? a.closingDate : a.startDate) -
              Date.parse(status === 'live' ? b.closingDate : b.startDate)).slice(0, limit);
          return (
            <div className="gem-schedule-card" key={status}>
              <h3><CalendarClock size={19} />{status === 'live' ? 'Live bidding' : 'Upcoming calendar'}</h3>
              {matching.length ? <ul>{matching.map((lot) => (
                <li key={lot.id}>
                  <Link to={`/auction/${encodeURIComponent(lot.id)}`}>{lot.title}</Link>
                  <time dateTime={status === 'live' ? lot.closingDate : lot.startDate}>
                    {status === 'live' ? 'Closes' : 'Opens'} {dateFormat.format(new Date(status === 'live' ? lot.closingDate : lot.startDate))} ({market.city} time)
                  </time>
                </li>
              ))}</ul> : <p>{failed ? 'Auction schedule is temporarily unavailable.' :
                !lots ? 'Loading schedule…' : status === 'live' ? 'No auctions are currently live.' : 'No upcoming auctions are currently scheduled.'}</p>}
              <Link className="gem-text-link" to={status === 'live' ? '/live-auctions' : '/upcoming-auctions'}>
                {status === 'live' ? 'Live auctions' : 'Upcoming auctions'} <ArrowRight size={15} />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const steps = [
  { icon: Search, title: 'Find industrial stock', copy: 'Browse machinery and materials or post your buying requirements.', link: '/marketplace', action: 'Browse products' },
  { icon: BadgeCheck, title: 'Review the supplier', copy: 'Check the company profile and verification status before sharing commercial details.', link: '#verified-suppliers', action: 'See verified suppliers' },
  { icon: FileText, title: 'Request a written quote', copy: 'Confirm specifications, quantity, lead time and delivery terms directly with the supplier.', link: '#industrial-inventory', action: 'Choose a product' },
];

export function HomeTradeGuide({ requirementLink, requirementLabel, hasSuppliers = true, hasInventory = true, title = 'How it works' }: {
  requirementLink: string; requirementLabel: string; hasSuppliers?: boolean; hasInventory?: boolean; title?: string;
}) {
  return (
    <section className="gem-trade-guide" aria-labelledby="home-trade-guide">
      <div className="gem-wrap gem-section">
        <div className="gem-section-head"><h2 id="home-trade-guide">{title}</h2></div>
        <div className="gem-trade-steps">
          {steps.filter(({ link }) => (link !== '#verified-suppliers' || hasSuppliers) && (link !== '#industrial-inventory' || hasInventory)).map(({ icon: Icon, title, copy, link, action }) => (
            <div key={title}>
              <Icon size={24} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{copy}</p>
              {link.startsWith('#') ? <a className="gem-text-link" href={link}>{action} <ArrowRight size={15} /></a> :
                <Link className="gem-text-link" to={link}>{action} <ArrowRight size={15} /></Link>}
            </div>
          ))}
        </div>
        <div className="gem-trade-callout">
          <Globe2 size={28} aria-hidden="true" />
          <div>
            <h3>Sourcing from India for international projects</h3>
            <p>Share your destination and required quantity. Ask suppliers to confirm export capability, documentation and delivery terms in writing.</p>
          </div>
          <Link className="gem-button gem-button--navy" to={requirementLink}>{requirementLabel} <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
  );
}
