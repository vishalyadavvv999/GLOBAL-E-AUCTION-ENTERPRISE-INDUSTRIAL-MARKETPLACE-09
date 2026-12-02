import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  FolderTree,
  Gavel,
  Globe,
  LayoutDashboard,
  Package,
  RefreshCw,
  Settings,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useMarketplace } from '../../context/MarketplaceContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import {
  downloadTextFile,
  exportSalesReportCSV,
  formatDateShort,
  formatINR,
  generateAuctionCatalogueText,
} from '../../utils/formatters';

type AdminTab =
  | 'overview'
  | 'users'
  | 'approvals'
  | 'products'
  | 'categories'
  | 'catalogues'
  | 'emd_payments'
  | 'reports'
  | 'notifications'
  | 'cms'
  | 'settings';

export const AdminDashboard: React.FC = () => {
  const {
    auctions,
    categories,
    users,
    emdRecords,
    transactions,
    notifications,
    siteBannerText,
    setSiteBannerText,
    approveAuctionLot,
    deleteAuctionLot,
    updateUserAccountStatus,
    addCategory,
    broadcastNotification,
    resetDemoState,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [newCatName, setNewCatName] = useState('');
  const [newCatHsn, setNewCatHsn] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [cmsInput, setCmsInput] = useState(siteBannerText);
  const [statusNotice, setStatusNotice] = useState('');

  const totalUsers = users.length;
  const buyersCount = users.filter((u) => u.role === 'buyer').length;
  const sellersCount = users.filter((u) => u.role === 'seller').length;
  const liveCount = auctions.filter((a) => a.status === 'live').length;
  const upcomingCount = auctions.filter((a) => a.status === 'upcoming').length;
  const completedCount = auctions.filter((a) => a.status === 'completed').length;
  const pendingApprovalLots = auctions.filter((a) => a.status === 'pending_approval');
  const pendingUsers = users.filter((u) => u.status === 'pending');

  const totalGmv = auctions.reduce((s, a) => s + a.currentBid, 0);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Admin Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'users',
      label: 'Users & KYC Approvals',
      icon: <Users className="h-4 w-4" />,
      badge: pendingUsers.length,
    },
    {
      id: 'approvals',
      label: 'Auction Approvals',
      icon: <ShieldAlert className="h-4 w-4" />,
      badge: pendingApprovalLots.length,
    },
    {
      id: 'products',
      label: 'Product Management',
      icon: <Package className="h-4 w-4" />,
      badge: auctions.length,
    },
    {
      id: 'categories',
      label: 'Category Management',
      icon: <FolderTree className="h-4 w-4" />,
      badge: categories.length,
    },
    { id: 'catalogues', label: 'Catalogue Management', icon: <FileText className="h-4 w-4" /> },
    { id: 'emd_payments', label: 'EMD & Payments', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
    { id: 'cms', label: 'Website CMS', icon: <Globe className="h-4 w-4" /> },
    { id: 'settings', label: 'System Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 3500);
  };

  return (
    <DashboardLayout
      portalTitle="Admin Operations"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as AdminTab)}
      primaryAction={
        <button
          type="button"
          onClick={() =>
            downloadTextFile(
              'global-e-auction-master-report.csv',
              exportSalesReportCSV(auctions),
              'text/csv;charset=utf-8'
            )
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 text-xs font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export MIS CSV</span>
        </button>
      }
    >
      <DemoBanner className="mb-6 rounded-md" />

      {statusNotice && (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>{statusNotice}</span>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total Users (Buyers / Sellers)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {totalUsers} <span className="text-sm font-normal text-slate-500">({buyersCount}B / {sellersCount}S)</span>
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total Auctions</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {auctions.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Live / Upcoming / Done</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#2563EB] tabular-nums">
                {liveCount} / {upcomingCount} / {completedCount}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Gross Sample Bid Volume</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                {formatINR(totalGmv)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Pending KYC Queue */}
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Pending Buyer &amp; Seller Approvals ({pendingUsers.length})
              </h2>
              {pendingUsers.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  All registered accounts have been reviewed.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {pendingUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {u.companyName}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {u.role.toUpperCase()} · GSTIN {u.gstin}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateUserAccountStatus(u.id, 'verified');
                          notify(`${u.companyName} marked verified.`);
                        }}
                        className="rounded bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Approve KYC
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Revenue & Sector Breakdown */}
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Sector Distribution (Top Active Categories)
              </h2>
              <div className="mt-4 space-y-3">
                {categories.slice(0, 5).map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">{cat.name}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {cat.lotCount} lots
                      </span>
                    </div>
                    <div className="h-2 w-full rounded bg-slate-100">
                      <div
                        className="h-full rounded bg-[#0F172A]"
                        style={{ width: `${Math.min(100, cat.lotCount * 4.5)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            User Management, Buyer &amp; Seller Approvals
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Company &amp; Contact</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">GSTIN</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <p className="text-xs font-semibold text-[#0F172A]">{u.companyName}</p>
                      <p className="text-xs text-slate-500">
                        {u.name} · {u.email}
                      </p>
                    </td>
                    <td className="py-3 text-xs font-medium capitalize text-slate-700">
                      {u.role}
                    </td>
                    <td className="py-3 font-mono text-xs text-slate-600">{u.gstin}</td>
                    <td className="py-3 text-xs font-medium capitalize">
                      <span
                        className={
                          u.status === 'verified'
                            ? 'text-emerald-700'
                            : u.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {u.status !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateUserAccountStatus(u.id, 'verified');
                              notify(`${u.companyName} approved.`);
                            }}
                            className="rounded bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white"
                          >
                            Approve
                          </button>
                        )}
                        {u.status !== 'suspended' && u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateUserAccountStatus(u.id, 'suspended');
                              notify(`${u.companyName} suspended.`);
                            }}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(activeTab === 'approvals' || activeTab === 'products') && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            {activeTab === 'approvals'
              ? 'Auction Approval Queue'
              : 'All Marketplace Products & Lots'}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Lot Code</th>
                  <th className="pb-3 font-medium">Title &amp; Seller</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Current Bid</th>
                  <th className="pb-3 text-right font-medium">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeTab === 'approvals' ? pendingApprovalLots : auctions).map((lot) => (
                  <tr key={lot.id}>
                    <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                      {lot.auctionCode}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-xs font-semibold text-[#0F172A]">{lot.title}</p>
                      <p className="text-xs text-slate-500">{lot.sellerName}</p>
                    </td>
                    <td className="py-3 text-xs capitalize text-slate-700">
                      {lot.status.replace('_', ' ')}
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatINR(lot.currentBid)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {lot.status !== 'live' && (
                          <button
                            type="button"
                            onClick={() => {
                              approveAuctionLot(lot.id, 'live');
                              notify(`${lot.auctionCode} set to Live.`);
                            }}
                            className="rounded bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white"
                          >
                            Set Live
                          </button>
                        )}
                        {lot.status === 'live' && (
                          <button
                            type="button"
                            onClick={() => {
                              approveAuctionLot(lot.id, 'completed');
                              notify(`${lot.auctionCode} marked Completed.`);
                            }}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            deleteAuctionLot(lot.id);
                            notify(`${lot.auctionCode} removed from demo catalog.`);
                          }}
                          className="inline-flex items-center rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                          aria-label="Delete lot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {activeTab === 'approvals' && pendingApprovalLots.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">
                No lots awaiting approval. Sellers can submit new requests from the Seller
                Portal.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
              Category Directory ({categories.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#0F172A]">{cat.name}</p>
                    <p className="text-xs text-slate-500">
                      HSN {cat.hsnChapter} · {cat.shortDesc}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                    {cat.lotCount} lots
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Add Category
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                addCategory({
                  name: newCatName.trim(),
                  slug: newCatName.trim().toLowerCase().replace(/\s+/g, '-'),
                  hsnChapter: newCatHsn || '8479',
                  shortDesc: newCatDesc || 'Specialized industrial asset category.',
                  motif: 'machinery',
                  featuredSubcategories: ['Industrial Lots'],
                });
                setNewCatName('');
                setNewCatHsn('');
                setNewCatDesc('');
                notify('New category added to marketplace.');
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  HSN Chapter
                </label>
                <input
                  type="text"
                  value={newCatHsn}
                  onChange={(e) => setNewCatHsn(e.target.value)}
                  placeholder="e.g. 7204"
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 p-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-[#0F172A] py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                Create Category
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'catalogues' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            Catalogue Management
          </h2>
          <div className="divide-y divide-slate-100">
            {auctions.map((lot) => (
              <div
                key={lot.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#0F172A]">
                    <span className="font-mono text-[#2563EB]">{lot.auctionCode}</span> ·{' '}
                    {lot.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {lot.sellerName} · {lot.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `${lot.auctionCode}-catalogue.txt`,
                      generateAuctionCatalogueText(lot)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'emd_payments' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
              EMD Records Ledger (Simulated)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 font-medium">Ref No</th>
                    <th className="pb-2.5 font-medium">Buyer Company</th>
                    <th className="pb-2.5 font-medium">Lot</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emdRecords.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 font-mono text-xs font-semibold">
                        {r.referenceNo}
                      </td>
                      <td className="py-3 text-xs">{r.companyName}</td>
                      <td className="py-3 font-mono text-xs text-[#2563EB]">
                        {r.auctionCode}
                      </td>
                      <td className="py-3 text-xs">{r.status}</td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatINR(r.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
              Settlement &amp; Invoice Payments (Simulated)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 font-medium">Invoice No</th>
                    <th className="pb-2.5 font-medium">Buyer</th>
                    <th className="pb-2.5 font-medium">Date</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 font-mono text-xs font-semibold">
                        {t.invoiceNo}
                      </td>
                      <td className="py-3 text-xs">{t.companyName}</td>
                      <td className="py-3 font-mono text-xs text-slate-500">
                        {formatDateShort(t.date)}
                      </td>
                      <td className="py-3 text-xs">{t.status}</td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatINR(t.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Enterprise Reports &amp; Revenue Analytics
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Cumulative sample GMV across {auctions.length} lots:{' '}
                <span className="font-mono font-semibold text-[#0F172A]">
                  {formatINR(totalGmv)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'global-e-auction-report.csv',
                  exportSalesReportCSV(auctions),
                  'text/csv;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-2 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              <span>Download CSV Report</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Broadcast System Notification
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!broadcastTitle.trim() || !broadcastBody.trim()) return;
                broadcastNotification(broadcastTitle.trim(), broadcastBody.trim());
                setBroadcastTitle('');
                setBroadcastBody('');
                notify('Notification broadcast to portals.');
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Message
                </label>
                <textarea
                  rows={3}
                  required
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 p-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-[#2563EB] py-2 text-xs font-semibold text-white"
              >
                Send Broadcast
              </button>
            </form>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 className="mb-3 font-display text-base font-bold text-[#0F172A]">
              Recent Platform Alerts ({notifications.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className="py-3">
                  <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'cms' && (
        <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Website Content Management (Demo Banner)
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Update the marketplace informational notice displayed across public and
            dashboard views.
          </p>
          <div className="mt-4 space-y-3">
            <textarea
              rows={2}
              value={cmsInput}
              onChange={(e) => setCmsInput(e.target.value)}
              className="w-full rounded-md border border-slate-300 p-3 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                setSiteBannerText(cmsInput);
                notify('Website notice updated.');
              }}
              className="rounded-md bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
            >
              Publish Notice
            </button>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-2xl space-y-6 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              System Settings &amp; Source Archive
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Manage demonstration state or export the full React + TypeScript project
              source code ZIP.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => {
                resetDemoState();
                notify('Sample marketplace state restored to defaults.');
              }}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reset Demo Data</span>
            </button>

            <a
              href="/api/export-zip"
              download="global-e-auction-source.zip"
              className="inline-flex items-center gap-2 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Gavel className="h-4 w-4" />
              <span>Download Full Source ZIP</span>
            </a>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
