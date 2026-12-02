import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Gavel,
  LayoutDashboard,
  Receipt,
  UserCheck,
  UserCog,
  XCircle,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { CountdownBadge } from '../../components/common/CountdownBadge';
import { DemoBanner } from '../../components/common/DemoBanner';
import {
  downloadTextFile,
  formatDateShort,
  formatINR,
  generateInvoiceText,
} from '../../utils/formatters';

type BuyerTab =
  | 'overview'
  | 'registrations'
  | 'active_bids'
  | 'upcoming'
  | 'watchlist'
  | 'won'
  | 'lost'
  | 'emd'
  | 'transactions'
  | 'invoices'
  | 'profile'
  | 'notifications';

export const BuyerDashboard: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const {
    auctions,
    watchlist,
    toggleWatchlist,
    registeredAuctionIds,
    registerForAuction,
    emdRecords,
    transactions,
    notifications,
    markNotificationRead,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<BuyerTab>('overview');
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    city: user?.city || '',
    state: user?.state || '',
  });

  const registeredLots = useMemo(
    () => auctions.filter((a) => registeredAuctionIds.includes(a.id)),
    [auctions, registeredAuctionIds]
  );

  const activeBidLots = useMemo(
    () =>
      auctions.filter(
        (a) =>
          a.status === 'live' &&
          (registeredAuctionIds.includes(a.id) ||
            a.bidHistory.some((b) => b.bidderId === user?.id))
      ),
    [auctions, registeredAuctionIds, user?.id]
  );

  const upcomingLots = useMemo(
    () => auctions.filter((a) => a.status === 'upcoming'),
    [auctions]
  );

  const watchedLots = useMemo(
    () => auctions.filter((a) => watchlist.includes(a.id)),
    [auctions, watchlist]
  );

  const wonLots = useMemo(
    () =>
      auctions.filter(
        (a) =>
          a.status === 'completed' &&
          (a.winnerBidderId === user?.id || a.winnerBidderId === 'buyer-1')
      ),
    [auctions, user?.id]
  );

  const lostLots = useMemo(
    () =>
      auctions.filter(
        (a) =>
          a.status === 'completed' &&
          a.winnerBidderId !== user?.id &&
          a.winnerBidderId !== 'buyer-1'
      ),
    [auctions, user?.id]
  );

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'registrations',
      label: 'My Registrations',
      icon: <UserCheck className="h-4 w-4" />,
      badge: registeredLots.length,
    },
    {
      id: 'active_bids',
      label: 'Active Bids',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeBidLots.length,
    },
    {
      id: 'upcoming',
      label: 'Upcoming Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length,
    },
    {
      id: 'watchlist',
      label: 'Watchlist',
      icon: <Bookmark className="h-4 w-4" />,
      badge: watchedLots.length,
    },
    { id: 'won', label: 'Won Auctions', icon: <Award className="h-4 w-4" />, badge: wonLots.length },
    { id: 'lost', label: 'Lost Auctions', icon: <XCircle className="h-4 w-4" />, badge: lostLots.length },
    { id: 'emd', label: 'EMD Payment Records', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'transactions', label: 'Transaction History', icon: <Receipt className="h-4 w-4" /> },
    { id: 'invoices', label: 'Downloadable Invoices', icon: <FileText className="h-4 w-4" /> },
    { id: 'profile', label: 'Profile Management', icon: <UserCog className="h-4 w-4" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notifications.filter((n) => !n.read).length,
    },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(profileForm);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  return (
    <DashboardLayout
      portalTitle="Buyer Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as BuyerTab)}
      primaryAction={
        <Link
          to="/marketplace"
          className="inline-flex h-9 items-center rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
        >
          Browse Lots
        </Link>
      }
    >
      <DemoBanner className="mb-6 rounded-md" />

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Registered Lots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {registeredLots.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Live Eligible Auctions</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                {activeBidLots.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Watchlist Lots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {watchedLots.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Demo EMD Wallet</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatINR(user?.emdBalance || 1450000)}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Active &amp; Registered Lots
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('active_bids')}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View All Active Bids
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 font-medium">Auction ID</th>
                    <th className="pb-2.5 font-medium">Asset Title</th>
                    <th className="pb-2.5 font-medium">Closing In</th>
                    <th className="pb-2.5 text-right font-medium">Current Bid</th>
                    <th className="pb-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeBidLots.map((lot) => (
                    <tr key={lot.id} className="hover:bg-slate-50">
                      <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                        {lot.auctionCode}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#0F172A]">
                        {lot.title}
                      </td>
                      <td className="py-3">
                        <CountdownBadge targetIso={lot.closingDate} status={lot.status} compact />
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatINR(lot.currentBid)}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/auction/${lot.id}`}
                          className="rounded bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2563EB]"
                        >
                          Bid Now
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {(activeTab === 'registrations' ||
        activeTab === 'active_bids' ||
        activeTab === 'upcoming' ||
        activeTab === 'watchlist' ||
        activeTab === 'won' ||
        activeTab === 'lost') && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            {navItems.find((n) => n.id === activeTab)?.label}
          </h2>

          {(() => {
            const list =
              activeTab === 'registrations'
                ? registeredLots
                : activeTab === 'active_bids'
                ? activeBidLots
                : activeTab === 'upcoming'
                ? upcomingLots
                : activeTab === 'watchlist'
                ? watchedLots
                : activeTab === 'won'
                ? wonLots
                : lostLots;

            if (list.length === 0) {
              return (
                <div className="py-12 text-center">
                  <p className="text-sm text-slate-600">
                    No auction lots currently in this view.
                  </p>
                  <Link
                    to="/marketplace"
                    className="mt-4 inline-flex rounded-md bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Explore Marketplace
                  </Link>
                </div>
              );
            }

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="pb-3 font-medium">Lot Code</th>
                      <th className="pb-3 font-medium">Title &amp; Location</th>
                      <th className="pb-3 font-medium">Quantity</th>
                      <th className="pb-3 text-right font-medium">Current / Reserve</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {list.map((lot) => (
                      <tr key={lot.id} className="hover:bg-slate-50">
                        <td className="py-3.5 font-mono text-xs font-semibold text-[#2563EB]">
                          {lot.auctionCode}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Link
                            to={`/auction/${lot.id}`}
                            className="font-medium text-[#0F172A] hover:text-[#2563EB]"
                          >
                            {lot.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">{lot.location}</p>
                        </td>
                        <td className="py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                          {lot.quantity} {lot.unit}
                        </td>
                        <td className="py-3.5 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(lot.currentBid)}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {activeTab === 'upcoming' && !registeredAuctionIds.includes(lot.id) && (
                              <button
                                type="button"
                                onClick={() => registerForAuction(lot.id)}
                                className="rounded bg-[#2563EB] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                              >
                                Demo Register
                              </button>
                            )}
                            {activeTab === 'watchlist' && (
                              <button
                                type="button"
                                onClick={() => toggleWatchlist(lot.id)}
                                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                              >
                                Remove
                              </button>
                            )}
                            <Link
                              to={`/auction/${lot.id}`}
                              className="rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-100 whitespace-nowrap"
                            >
                              Open Lot
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {activeTab === 'emd' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            EMD Payment Records (Simulated Demo Ledger)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Reference No</th>
                  <th className="pb-3 font-medium">Auction Lot</th>
                  <th className="pb-3 font-medium">Mode</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emdRecords.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-3 font-mono text-xs font-semibold text-[#0F172A]">
                      {rec.referenceNo}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">
                      <span className="font-mono text-[#2563EB]">{rec.auctionCode}</span> ·{' '}
                      {rec.auctionTitle}
                    </td>
                    <td className="py-3 text-xs text-slate-600">{rec.paymentMode}</td>
                    <td className="py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {formatDateShort(rec.date)}
                    </td>
                    <td className="py-3 text-xs font-medium text-emerald-700">
                      {rec.status}
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatINR(rec.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(activeTab === 'transactions' || activeTab === 'invoices') && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            {activeTab === 'transactions'
              ? 'Transaction History (Demo)'
              : 'Downloadable Proforma Tax Invoices (Demo)'}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Invoice No</th>
                  <th className="pb-3 font-medium">Asset / Lot</th>
                  <th className="pb-3 text-right font-medium">Base Value</th>
                  <th className="pb-3 text-right font-medium">GST + TCS</th>
                  <th className="pb-3 text-right font-medium">Total Value</th>
                  <th className="pb-3 text-right font-medium">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 font-mono text-xs font-semibold text-[#0F172A]">
                      {tx.invoiceNo}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">
                      {tx.assetTitle}
                    </td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums">
                      {formatINR(tx.baseAmount)}
                    </td>
                    <td className="py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {formatINR(tx.gstAmount + tx.tcsAmount)}
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatINR(tx.totalAmount)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `${tx.invoiceNo.replace(/\//g, '-')}.txt`,
                            generateInvoiceText(tx)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Buyer Corporate Profile
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            GSTIN: <span className="font-mono font-medium">{user?.gstin}</span> · PAN:{' '}
            <span className="font-mono font-medium">{user?.pan}</span>
          </p>

          {profileSaved && (
            <div className="mt-4 flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              <span>Profile updated in current demo session.</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Authorized Name
                </label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Company Legal Name
                </label>
                <input
                  type="text"
                  value={profileForm.companyName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, companyName: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">State</label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            Alerts &amp; Bidding Notifications
          </h2>
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-4 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                  <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="shrink-0 text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
