import { useEffect, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Building2, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { authService, type VerifiedSellerSummary } from '../../services/authService';
import '../../components/home/home-catalogue.css';

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<VerifiedSellerSummary[]>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    authService.listVerifiedSellers().then((records) => {
      if (active) setSuppliers(records.filter(({ status }) => status === 'verified'));
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const matches = suppliers?.filter((supplier) =>
    [supplier.companyName, supplier.city, supplier.state, ...supplier.categoriesHandled]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <section className="gem-home">
      <div className="gem-wrap gem-section">
        <div className="gem-section-head flex-wrap">
          <h1 className="text-3xl font-bold text-[#10243a]">Verified suppliers &amp; manufacturers</h1>
          <Link className="gem-text-link" to="/marketplace">Browse products</Link>
        </div>
        <div className="easy-form mb-6 max-w-lg">
          <label>Find a supplier
            <input type="search" placeholder="Company, city, state or category" value={query}
              onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        {error ? (
          <div role="alert">
            <p>The supplier directory is temporarily unavailable.</p>
            <button type="button" className="easy-btn mt-3" onClick={() => { setError(false); setAttempt(attempt + 1); }}>Try again</button>
          </div>
        ) : !matches ? <p role="status">Loading verified suppliers…</p>
          : matches.length === 0 ? <p role="status">{query.trim() ? 'No suppliers match your search.' : 'No verified suppliers are available yet.'}</p>
          : <div className="gem-supplier-grid">
            {matches.map((supplier) => (
              <Link className="gem-supplier-card" key={supplier.id} to={`/seller/${encodeURIComponent(supplier.id)}`}>
                <span className="gem-supplier-icon"><Building2 size={23} aria-hidden="true" /></span>
                <div className="min-w-0 break-words">
                  <h3>{supplier.companyName}</h3>
                  <span className="gem-supplier-location"><MapPin size={14} aria-hidden="true" />{[supplier.city, supplier.state].filter(Boolean).join(', ') || 'View company profile'}</span>
                  <span className="gem-supplier-verified"><BadgeCheck size={15} aria-hidden="true" /> Verified supplier</span>
                </div>
                <ArrowUpRight size={16} className="gem-supplier-arrow" aria-hidden="true" />
              </Link>
            ))}
          </div>}
      </div>
    </section>
  );
}
