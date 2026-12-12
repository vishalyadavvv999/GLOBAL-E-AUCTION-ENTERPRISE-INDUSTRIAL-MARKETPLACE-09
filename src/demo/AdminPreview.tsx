import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BarChart3, BadgeCheck, FolderTree, Globe, LayoutDashboard, MessageSquare, Settings, Store, Users } from 'lucide-react';

export const groups = [
  { label: 'Dashboard', items: [{ id: 'overview', label: 'Marketplace Overview', icon: LayoutDashboard }] },
  { label: 'User Management', items: [{ id: 'accounts', label: 'Buyers & Sellers', icon: Users }, { id: 'verification', label: 'Company Verification', icon: BadgeCheck }] },
  { label: 'Marketplace Management', items: [{ id: 'products', label: 'Products & Listings', icon: Store }, { id: 'categories', label: 'Categories', icon: FolderTree }, { id: 'enquiries', label: 'Enquiries & RFQ', icon: MessageSquare }] },
  { label: 'Website & Settings', items: [{ id: 'content', label: 'Website Content', icon: Globe }, { id: 'reports', label: 'Reports', icon: BarChart3 }, { id: 'settings', label: 'Settings', icon: Settings }] },
];

const accounts = [['Sample Buyer 01', 'Buyer', 'Active'], ['Sample Seller 01', 'Seller', 'Active'], ['Sample Seller 02', 'Seller', 'Pending']];
const products = [['Steel plate offcuts', 'Sample Seller 01', 'Published'], ['CNC turning centre', 'Sample Seller 02', 'Pending review'], ['Dry-type transformer', 'Sample Seller 01', 'Published']];
const enquiries = [['Steel offcuts enquiry', 'Sample Buyer 01', 'New'], ['Machinery quotation request', 'Sample Buyer 01', 'Awaiting reply']];
const categories = [['Metal Scrap', 'Materials', 'Active'], ['Industrial Machinery', 'Equipment', 'Active'], ['Electrical Equipment', 'Equipment', 'Active']];

const views = {
  accounts: { title: 'Registered accounts', columns: ['Account', 'Role', 'Status'], rows: accounts },
  verification: { title: 'Company reviews', columns: ['Company', 'Account', 'Status'], rows: [['Sample Company A', 'Sample Seller 01', 'Verified'], ['Sample Company B', 'Sample Seller 02', 'Pending review']] },
  products: { title: 'Product listings', columns: ['Product', 'Seller', 'Status'], rows: products },
  categories: { title: 'Industrial categories', columns: ['Category', 'Group', 'Status'], rows: categories },
  enquiries: { title: 'Business enquiries', columns: ['Subject', 'Buyer', 'Status'], rows: enquiries },
  content: { title: 'Website content', columns: ['Item', 'Placement', 'Status'], rows: [['Industrial manufacturing banner', 'Homepage', 'Published'], ['About the marketplace', 'About Us', 'Published'], ['Business information', 'Footer', 'Draft']] },
  reports: { title: 'Sample report totals', columns: ['Report', 'Period', 'Records'], rows: [['Account registrations', 'All sample records', String(accounts.length)], ['Product listings', 'All sample records', String(products.length)], ['Business enquiries', 'All sample records', String(enquiries.length)]] },
  settings: { title: 'Demo settings', columns: ['Setting', 'Scope', 'Status'], rows: [['Marketplace access', 'Demo', 'Free'], ['Accounts and permissions', 'Demo', 'Unavailable'], ['EMD, payments and monetisation', 'Demo', 'Disabled']] },
};

type TableData = { title: string; columns: string[]; rows: string[][] };

function PreviewTable({ title, columns, rows }: TableData) {
  return <section className="min-w-0 rounded-xl border border-slate-200 bg-white">
    <h2 className="px-4 py-3 text-base font-semibold">{title}</h2>
    <div className="overflow-x-auto">
      <table aria-label={title} className="w-full border-collapse text-left text-sm">
        <thead className="bg-slate-100 text-slate-700"><tr>{columns.map(column => <th key={column} scope="col" className="px-3 py-2 font-semibold sm:px-4">{column}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row[0]} className="border-t border-slate-100">{row.map((value, index) =>
          <td key={columns[index]} className="px-3 py-3 break-words sm:px-4">{value}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </section>;
}

export function AdminPreview() {
  const { pathname } = useLocation();
  const active = groups.flatMap(group => group.items).find(item => pathname === `/admin-demo/${item.id}`) ?? groups[0].items[0];
  const summary = [['Registered Accounts', accounts.length], ['Product Listings', products.length], ['Business Enquiries', enquiries.length], ['Active Categories', categories.length]] as const;

  return <div className="min-h-screen bg-slate-50 text-[#172b43]">
    <header className="flex flex-wrap items-center justify-between gap-3 bg-[#10243a] px-4 py-4 text-white sm:px-6">
      <p className="font-semibold">GLOBAL E-MARKETPLACE <span className="ml-2 text-sm font-normal text-slate-300">Admin Panel Preview</span></p>
      <a className="rounded-md px-2 py-1 text-sm underline underline-offset-4" href="https://global-e-marketplace-management-dem.vercel.app/">Back to marketplace demo</a>
    </header>
    <p role="note" className="border-b border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950 sm:px-6">
      <strong>Read-only management demo.</strong> All records are fictional. Sign-in, approvals, edits, uploads, messages and publishing are unavailable.
    </p>
    <div className="mx-auto grid max-w-screen-2xl lg:grid-cols-[16rem_minmax(0,1fr)]">
      <nav aria-label="Admin preview sections" className="grid grid-cols-2 content-start gap-4 border-b border-slate-200 bg-white p-4 lg:grid-cols-1 lg:border-r lg:border-b-0">
        {groups.map(group => <div key={group.label} className="min-w-0">
          <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">{group.label}</h2>
          {group.items.map(({ id, label, icon: Icon }) => <Link key={id} to={id === 'overview' ? '/admin-demo' : `/admin-demo/${id}`}
            aria-current={active.id === id ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-sm ${active.id === id ? 'bg-blue-100 font-semibold text-blue-950' : 'hover:bg-slate-100'}`}>
            <Icon aria-hidden="true" size={16} className="shrink-0" /> {label}
          </Link>)}
        </div>)}
      </nav>
      <main className="min-w-0 space-y-5 p-4 sm:p-6">
        <h1 className="text-2xl font-bold">{active.label}</h1>
        {active.id === 'overview' ? <>
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">{summary.map(([label, count]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><dt className="text-sm text-slate-700">{label}</dt><dd className="mt-2 text-2xl font-bold">{count}</dd></div>
          ))}</dl>
          <div className="grid gap-4 xl:grid-cols-2">
            <PreviewTable {...views.accounts} title="Recent registrations" />
            <PreviewTable {...views.products} title="Recent product listings" />
            <PreviewTable {...views.enquiries} title="Latest business enquiries" />
            <PreviewTable {...views.verification} title="Pending company approvals" rows={views.verification.rows.filter(row => row[2] === 'Pending review')} />
          </div>
        </> : <PreviewTable {...views[active.id as keyof typeof views]} />}
      </main>
    </div>
  </div>;
}
