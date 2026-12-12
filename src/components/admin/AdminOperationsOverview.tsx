import { useState } from 'react';
import {
  Activity, ArrowRight, BadgeCheck, Building2, ClipboardCheck, FileText, Gavel,
  Inbox, Layers3, Package, Store, Users, type LucideIcon,
} from 'lucide-react';
import type { ActivityLog } from '../../types';
import type { AdminActivityDay, AdminOverviewResponse, AdminOverviewStats } from '../../services/adminService';
import { ROLE_LABELS } from '../../utils/rbac';
import type { SidebarNavItem } from '../layout/DashboardLayout';

const counters: { key: keyof AdminOverviewStats; label: string; icon: LucideIcon; module?: string }[] = [
  { key: 'buyersCount', label: 'Buyer accounts', icon: Users, module: 'users' },
  { key: 'sellersCount', label: 'Seller accounts', icon: Store, module: 'users' },
  { key: 'registeredCompanies', label: 'Registered companies', icon: Building2, module: 'users' },
  { key: 'verifiedCompanies', label: 'Verified companies', icon: BadgeCheck, module: 'verifications' },
  { key: 'publishedActiveProducts', label: 'Active products', icon: Package, module: 'marketplace_ads' },
  { key: 'pendingProductApprovals', label: 'Products awaiting review', icon: ClipboardCheck, module: 'marketplace_ads' },
  { key: 'pendingVerifications', label: 'Pending KYC reviews', icon: FileText, module: 'verifications' },
  { key: 'businessInquiriesCount', label: 'Business enquiries', icon: Inbox, module: 'contact_inquiries' },
  { key: 'totalQuotations', label: 'Quotations', icon: Layers3, module: 'enquiries_hub' },
  { key: 'liveAuctionWindows', label: 'Live auctions', icon: Gavel, module: 'products' },
  { key: 'upcomingAuctionWindows', label: 'Upcoming auctions', icon: Gavel, module: 'products' },
];

const tasks = [
  { key: 'pendingProductApprovals', label: 'Product approvals', module: 'marketplace_ads' },
  { key: 'pendingVerifications', label: 'Company verification', module: 'verifications' },
  { key: 'pendingUserApprovals', label: 'Account approvals', module: 'users' },
  { key: 'pendingAuctionApprovals', label: 'Auction approvals', module: 'approvals' },
  { key: 'unreviewedBusinessEnquiries', label: 'New business enquiries', module: 'contact_inquiries' },
] as const;

const series = [
  { key: 'registrations', label: 'Registrations', description: 'New buyer and seller accounts' },
  { key: 'listings', label: 'Listings', description: 'Current product records by creation date' },
  { key: 'enquiries', label: 'Enquiries', description: 'Product and business enquiries received' },
  { key: 'auctions', label: 'Auctions', description: 'Live and completed auctions by scheduled start date' },
] as const;

const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const number = new Intl.NumberFormat('en-IN');

function ActivityChart({ days }: { days: AdminActivityDay[] }) {
  const [metric, setMetric] = useState<(typeof series)[number]>(series[0]);
  const [range, setRange] = useState(30);
  const [selected, setSelected] = useState(-1);
  const currentDays = days.slice(-range);
  const step = Math.ceil(range / 30);
  const bars = currentDays.filter((_, index) => index % step === 0).map((day, index) => {
    const block = currentDays.slice(index * step, (index + 1) * step);
    const start = dateLabel.format(new Date(day.date));
    const end = dateLabel.format(new Date(block[block.length - 1].date));
    return { date: day.date, label: start === end ? start : `${start} to ${end}`, value: block.reduce((sum, row) => sum + row[metric.key], 0) };
  });
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  const total = bars.reduce((sum, bar) => sum + bar.value, 0);
  return (
    <section className="adm-panel adm-chart-panel" aria-labelledby="adm-chart-heading">
      <div className="adm-panel-heading">
        <div><h2 id="adm-chart-heading">Marketplace activity</h2><p>{metric.description}</p></div>
        <label className="adm-range"><span className="sr-only">Activity date range</span>
          <select value={range} onChange={(event) => { setRange(Number(event.target.value)); setSelected(-1); }}>
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </label>
      </div>
      <div className="adm-series" role="group" aria-label="Activity metric">
        {series.map((item) => <button key={item.key} type="button" aria-pressed={metric.key === item.key}
          onClick={() => { setMetric(item); setSelected(-1); }}>{item.label}</button>)}
      </div>
      <div className="adm-chart-total"><strong>{number.format(total)}</strong><span>{metric.label.toLowerCase()} in this period</span></div>
      <div className="adm-chart">
        {bars.map((bar, index) => <button key={bar.date} type="button" aria-label={`${bar.label}: ${bar.value} ${metric.label.toLowerCase()}`}
          title={`${bar.label} · ${bar.value}`} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <span style={{ height: `${bar.value / max * 100}%` }} />
        </button>)}
      </div>
      <div className="adm-chart-axis">
        <span>{bars[0]?.label}</span><span>{bars[bars.length - 1]?.label}</span>
      </div>
      <p className="adm-chart-readout" aria-live="polite">
        {bars[selected] ? `${bars[selected].label} · ${bars[selected].value} ${metric.label.toLowerCase()}` : 'Dates shown in UTC'}
      </p>
    </section>
  );
}

export function AdminOperationsOverview({ overview, failed, activities, navItems, onNavigate, onRetry }: {
  overview: AdminOverviewResponse | null;
  failed: boolean;
  activities: ActivityLog[] | null | undefined;
  navItems: SidebarNavItem[];
  onNavigate: (id: string) => void;
  onRetry: () => void;
}) {
  const allowed = new Set(navItems.map((item) => item.id));
  if (!overview) return failed
    ? <section className="adm-panel adm-empty-state" role="status"><h2>Overview unavailable</h2><p>The server did not return dashboard metrics.</p><button className="adm-link" type="button" onClick={onRetry}>Retry overview</button></section>
    : <div className="adm-loading" role="status"><span className="sr-only">Loading operations overview</span>
        <div className="adm-kpis" aria-hidden="true">{counters.map(({key}) => <div className="adm-skeleton" key={key} />)}</div>
        <div className="adm-skeleton adm-chart-skeleton" aria-hidden="true" />
      </div>;

  const { stats } = overview;
  const visibleTasks = tasks.filter((task) => allowed.has(task.module));

  return (
    <div className="adm-overview">
      <section className="adm-kpis" aria-label="Marketplace totals">
        {counters.map(({ key, label, icon: Icon, module }) => {
          const content = <>
            <span className="adm-kpi-label"><span className="adm-kpi-icon"><Icon size={16} aria-hidden="true" /></span>{label}</span>
            <span className="adm-kpi-value">{number.format(stats[key])}</span>
          </>;
          return module && allowed.has(module)
            ? <button className="adm-kpi" key={key} type="button" onClick={() => onNavigate(module)}>{content}</button>
            : <div className="adm-kpi" key={key}>{content}</div>;
        })}
      </section>

      <div className="adm-insights">
        <ActivityChart days={overview.activitySeries} />
        <section className="adm-panel adm-queue" aria-labelledby="adm-queue-heading">
          <div className="adm-panel-heading"><div><h2 id="adm-queue-heading">Review queue</h2><p>Items requiring staff action</p></div><ClipboardCheck size={20} aria-hidden="true" /></div>
          {visibleTasks.length > 0 ? <ul>{visibleTasks.map(({ key, label, module }) => (
            <li key={key}><button type="button" onClick={() => onNavigate(module)}>
              <span>{label}</span><strong>{number.format(stats[key])}</strong><ArrowRight size={15} aria-hidden="true" />
            </button></li>
          ))}</ul> : <p className="adm-empty">No review queues are available for this role.</p>}
        </section>
      </div>

      {activities !== undefined && <section className="adm-panel" aria-labelledby="adm-recent-heading">
        <div className="adm-panel-heading">
          <div><h2 id="adm-recent-heading">Recent activity</h2><p>Latest administrative actions</p></div>
          {allowed.has('activity_logs') && <button type="button" className="adm-link" onClick={() => onNavigate('activity_logs')}>Open activity log</button>}
        </div>
        {activities === null ? <p className="adm-empty">Recent activity is unavailable.</p>
          : activities.length === 0 ? <p className="adm-empty">No recent administrative activity.</p>
          : <ul className="adm-activity-list">{activities.map((entry) => <li key={entry.id}>
              <Activity size={16} aria-hidden="true" /><span><strong>{entry.action.replace(/_/g, ' ').toLowerCase()}</strong><small>{entry.actorName.includes('@') ? (entry.actorRole === 'system' ? 'System' : ROLE_LABELS[entry.actorRole]) : entry.actorName}</small></span>
              <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
            </li>)}</ul>}
      </section>}
    </div>
  );
}
