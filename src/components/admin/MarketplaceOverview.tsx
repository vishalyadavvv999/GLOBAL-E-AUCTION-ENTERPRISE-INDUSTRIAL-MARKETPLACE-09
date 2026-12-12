import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, FolderTree, Globe, MessageSquare, Package, Plus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../services/apiClient';
import './marketplace-overview.css';

type Row = { id: string; title: string; status: string; date: string };
type Overview = {
  totals: { accounts: number; listings: number; enquiries: number; categories: number };
  registrations: Row[] | null; listings: Row[] | null; enquiries: Row[] | null;
  pending: (Omit<Row, 'status'> & { kind: 'Account' | 'Listing' | 'Verification' })[];
};
const metrics = [
  { key: 'accounts', label: 'Registered Accounts', icon: Users },
  { key: 'listings', label: 'Product Listings', icon: Package },
  { key: 'enquiries', label: 'Business Enquiries', icon: MessageSquare },
  { key: 'categories', label: 'Active Categories', icon: FolderTree },
] as const;
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function Recent({ title, rows, open, statusLabel = 'Status' }: { title: string; rows?: Row[] | null; open?: (id: string) => void; statusLabel?: string }) {
  return <section className="mko-panel">
    <h2>{title}</h2>
    {rows?.length ? <table><thead><tr><th scope="col">Record</th><th scope="col">{statusLabel}</th><th scope="col">Date</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}>
        <th scope="row">{open ? <button type="button" onClick={() => open(row.id)}>{row.title}</button> : row.title}</th>
        <td><span className="mko-status">{row.status === 'both' ? 'Buyer + seller' : row.status}</span></td>
        <td>{Number.isFinite(Date.parse(row.date)) ? dateFormat.format(new Date(row.date)) : '—'}</td>
      </tr>)}</tbody></table> : <p className="mko-muted">{rows === null ? 'Departmental access required.' : rows ? 'No records to show.' : 'Loading records…'}</p>}
  </section>;
}

export function MarketplaceOverview({ canOpen, navigate }: { canOpen: (tab: string) => boolean; navigate: (tab: string, record?: string, pendingOnly?: boolean) => void }) {
  const [data, setData] = useState<Overview>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    void apiClient.get<Overview>('/admin/marketplace-overview', { signal: controller.signal }).then(
      ({ data }) => { if (!controller.signal.aborted) setData(data); },
      () => { if (!controller.signal.aborted) setError('Could not load marketplace data.'); },
    );
    return () => controller.abort();
  }, [attempt]);
  const review = canOpen('kyc_desk') ? 'kyc_desk' : canOpen('product_desk') ? 'product_desk' : '';
  const actions = [
    { title: 'Manage Users', tab: 'buyers', icon: Users },
    { title: 'Review Approvals', tab: review, icon: BadgeCheck },
    { title: 'Update Website', tab: 'cms', icon: Globe },
  ].filter(({ tab }) => tab && canOpen(tab));
  const openPending = (id: string) => {
    const row = data?.pending.find((item) => item.id === id);
    if (row) navigate(row.kind === 'Account' ? 'companies' : row.kind === 'Listing' ? 'product_desk' : 'kyc_desk', id);
  };
  return <div className="mko" aria-busy={!data && !error}>
    {error && <div role="alert" className="mko-panel">{error} <button className="mko-link" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>}
    <div className="mko-metrics">
      {metrics.map(({ key, label, icon: Icon }) => <article key={key}>
        <div><p>{label}</p><strong>{data ? data.totals[key].toLocaleString('en-IN') : '—'}</strong></div>
        <span><Icon size={20} aria-hidden="true" /></span>
      </article>)}
    </div>
    {(canOpen('product_desk') || actions.length > 0) && <section className="mko-panel mko-quick">
      <h2>Quick Actions</h2>
      <div>
        {canOpen('product_desk') && <Link to="/post-ad"><Plus size={17} /> Add Product <ArrowRight size={14} /></Link>}
        {actions.map(({ tab, title, icon: Icon }) => <button key={tab} type="button" onClick={() => navigate(tab, undefined, title === 'Review Approvals')}>
          <Icon size={17} /> {title} <ArrowRight size={14} />
        </button>)}
      </div>
    </section>}
    <div className="mko-tables">
      <Recent title="Recent Registrations" statusLabel="Role" rows={data?.registrations} open={canOpen('companies') ? (id) => navigate('companies', id) : undefined} />
      <Recent title="Recent Product Listings" rows={data?.listings} open={canOpen('product_desk') ? (id) => navigate('product_desk', id) : undefined} />
      <Recent title="Latest Business Enquiries" rows={data?.enquiries} open={canOpen('enquiries_hub') ? () => navigate('enquiries_hub') : undefined} />
      <Recent title="Pending Approvals" statusLabel="Type" rows={data?.pending.map(({ kind, ...row }) => ({ ...row, status: kind }))} open={openPending} />
    </div>
  </div>;
}
