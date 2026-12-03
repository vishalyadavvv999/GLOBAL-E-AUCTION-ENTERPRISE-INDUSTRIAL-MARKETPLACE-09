import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Bell,
  BellRing,
  Bookmark,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Gavel,
  LayoutDashboard,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Plus,
  Receipt,
  SlidersHorizontal,
  Store,
  Trash2,
  TrendingUp,
  UserCheck,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { CountdownTimer } from '../../components/common/CountdownTimer';
import { DemoBanner } from '../../components/common/DemoBanner';
import { PriceAlertCondition } from '../../types';
import {
  downloadTextFile,
  formatDateShort,
  formatDateTime,
  formatINR,
  generateInvoiceText,
} from '../../utils/formatters';

type BuyerTab =
  | 'overview'
  | 'sent_inquiries'
  | 'saved_ads'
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
  | 'alert_settings'
  | 'notifications';

export const BuyerDashboard: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const {
    listings,
    sentInquiries,
    auctions,
    categories,
    watchlist,
    toggleWatchlist,
    registeredAuctionIds,
    registerForAuction,
    emdRecords,
    transactions,
    notifications,
    latestOutbidAlert,
    latestPriceAlert,
    priceAlerts,
    dismissOutbidAlert,
    dismissPriceAlert,
    addPriceAlert,
    togglePriceAlert,
    deletePriceAlert,
    simulateCategoryPriceChange,
    getBuyerLotStanding,
    markNotificationRead,
    markAllNotificationsRead,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<BuyerTab>('overview');
  const [notifFilter, setNotifFilter] = useState<'all' | 'outbid' | 'price_alert' | 'inquiry'>('all');
  const [alertCategorySlug, setAlertCategorySlug] = useState(
    categories[0]?.slug || 'machinery'
  );
  const [alertCondition, setAlertCondition] = useState<PriceAlertCondition>('below_or_equal');
  const [alertTargetPrice, setAlertTargetPrice] = useState('2500000');
  const [alertFormError, setAlertFormError] = useState<string | null>(null);
  const [alertFormSuccess, setAlertFormSuccess] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    city: user?.city || '',
    state: user?.state || '',
    gstin: user?.gstin || '',
  });

  const savedMarketplaceAds = useMemo(
    () => listings.filter((l) => watchlist.includes(l.id)),
    [listings, watchlist]
  );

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
    { id: 'overview', label: 'Buyer Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'sent_inquiries',
      label: 'Sent Inquiries & Quotes',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: sentInquiries.length,
    },
    {
      id: 'saved_ads',
      label: 'Saved Marketplace Ads',
      icon: <Store className="h-4 w-4" />,
      badge: savedMarketplaceAds.length,
    },
    {
      id: 'registrations',
      label: 'Official Registrations',
      icon: <UserCheck className="h-4 w-4" />,
      badge: registeredLots.length,
    },
    {
      id: 'active_bids',
      label: 'Official Active Bids',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeBidLots.length,
    },
    {
      id: 'upcoming',
      label: 'Upcoming E-Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length,
    },
    {
      id: 'watchlist',
      label: 'Watched Auction Lots',
      icon: <Bookmark className="h-4 w-4" />,
      badge: watchedLots.length,
    },
    { id: 'won', label: 'Won Auctions', icon: <Award className="h-4 w-4" />, badge: wonLots.length },
    { id: 'lost', label: 'Closed / Other Lots', icon: <XCircle className="h-4 w-4" />, badge: lostLots.length },
    { id: 'emd', label: 'EMD Payment Records', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'transactions', label: 'Transaction History', icon: <Receipt className="h-4 w-4" /> },
    { id: 'invoices', label: 'Downloadable Invoices', icon: <FileText className="h-4 w-4" /> },
    { id: 'profile', label: 'Profile Management', icon: <UserCog className="h-4 w-4" /> },
    {
      id: 'alert_settings',
      label: 'Alert Settings',
      icon: <SlidersHorizontal className="h-4 w-4" />,
      badge: priceAlerts.filter((a) => a.enabled).length,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notifications.filter((n) => !n.read).length,
    },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await updateProfile(profileForm);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRegisterAuction = async (lotId: string) => {
    const res = await registerForAuction(lotId);
    setActionNotice({ ok: res.ok, text: res.message });
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleAddPriceAlert = (e: React.FormEvent) => {
    e.preventDefault();
    setAlertFormError(null);
    setAlertFormSuccess(null);

    const parsedPrice = Number(alertTargetPrice);
    if (alertCondition !== 'any_change' && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      setAlertFormError('Enter a valid target price threshold greater than ₹0.');
      return;
    }

    const created = addPriceAlert({
      categorySlug: alertCategorySlug,
      condition: alertCondition,
      targetPrice: alertCondition === 'any_change' ? 0 : parsedPrice,
    });

    setAlertFormSuccess(
      `Price alert rule saved for ${created.categoryName}. Notifications will appear whenever matching prices update.`
    );
    setTimeout(() => setAlertFormSuccess(null), 4000);
  };

  return (
    <DashboardLayout
      portalTitle="Buyer Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as BuyerTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          <Link
            to="/marketplace"
            className="inline-flex h-9 items-center rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            Browse Free Ads
          </Link>
          <Link
            to="/auctions"
            className="hidden sm:inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
          >
            Official Auctions
          </Link>
        </div>
      }
    >
      <DemoBanner className="mb-4 rounded-md" />

      {actionNotice && (
        <div
          className={`mb-4 flex items-center justify-between gap-2 rounded-md border px-4 py-3 text-xs ${
            actionNotice.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span>{actionNotice.text}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Real-Time Outbid Toast Alert */}
      {latestOutbidAlert && (
        <div
          role="alert"
          className="mb-6 flex flex-col justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-amber-950">
                  {latestOutbidAlert.title}
                </span>
                <span className="font-mono text-[11px] font-medium text-amber-800 tabular-nums">
                  {formatDateTime(latestOutbidAlert.timestamp)}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                {latestOutbidAlert.message}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {latestOutbidAlert.targetRoute && (
              <Link
                to={latestOutbidAlert.targetRoute}
                onClick={() => {
                  markNotificationRead(latestOutbidAlert.id);
                  dismissOutbidAlert();
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                <span>Counter-Bid Now</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={dismissOutbidAlert}
              aria-label="Dismiss outbid alert"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Category Price Alert Toast */}
      {latestPriceAlert && (
        <div
          role="alert"
          className="mb-6 flex flex-col justify-between gap-4 rounded-lg border border-blue-300 bg-blue-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <TrendingUp className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0F172A]">
                  {latestPriceAlert.title}
                </span>
                <span className="font-mono text-[11px] font-medium text-blue-900 tabular-nums">
                  {formatDateTime(latestPriceAlert.timestamp)}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {latestPriceAlert.message}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {latestPriceAlert.targetRoute && (
              <Link
                to={latestPriceAlert.targetRoute}
                onClick={() => {
                  markNotificationRead(latestPriceAlert.id);
                  dismissPriceAlert();
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap"
              >
                <span>Inspect Matching Item</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={dismissPriceAlert}
              aria-label="Dismiss price alert"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-blue-300 bg-white text-blue-900 hover:bg-blue-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Sent Free-Ad Inquiries</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                {sentInquiries.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Saved Marketplace Ads</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {savedMarketplaceAds.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Registered Official Lots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {registeredLots.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Official Auction EMD Wallet</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatINR(user?.emdBalance || 0)}
              </p>
            </div>
          </div>

          {/* Recent Sent Inquiries */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Recent Free Marketplace Inquiries
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('sent_inquiries')}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View All Inquiries
              </button>
            </div>
            {sentInquiries.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No product inquiries sent yet.{' '}
                <Link to="/marketplace" className="font-semibold text-[#2563EB] hover:underline">
                  Browse free industrial ads
                </Link>{' '}
                to contact sellers directly.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {sentInquiries.slice(0, 4).map((inq) => (
                  <div
                    key={inq.id}
                    className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <Link
                        to={`/listing/${inq.listingId}`}
                        className="text-xs font-semibold text-[#0F172A] hover:text-[#2563EB]"
                      >
                        {inq.listingTitle}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        To: {inq.sellerCompany} · {formatDateShort(inq.createdAt)}
                      </p>
                      {inq.replyMessage && (
                        <p className="mt-1 rounded bg-emerald-50 px-2.5 py-1 text-xs text-emerald-900">
                          Seller Reply: {inq.replyMessage}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-sm border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inq.status === 'replied'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-blue-200 bg-blue-50 text-blue-800'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Official E-Auctions Table */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Official Global E-Auction Lots (Registered)
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('upcoming')}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View Upcoming Schedule
              </button>
            </div>
            {activeBidLots.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No active live official auction lots right now. Check Upcoming E-Auctions or Official Catalogues.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="pb-2.5 font-medium">Auction ID</th>
                      <th className="pb-2.5 font-medium">Asset Title</th>
                      <th className="pb-2.5 font-medium">Your Standing</th>
                      <th className="pb-2.5 font-medium">Closing In</th>
                      <th className="pb-2.5 text-right font-medium">Current Bid</th>
                      <th className="pb-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeBidLots.map((lot) => {
                      const standing = getBuyerLotStanding(lot.id);
                      return (
                        <tr key={lot.id} className="hover:bg-slate-50">
                          <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                            {lot.auctionCode}
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium text-[#0F172A]">
                            {lot.title}
                          </td>
                          <td className="py-3">
                            {standing === 'leading' ? (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Leading H1</span>
                              </span>
                            ) : standing === 'outbid' ? (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" />
                                <span>Outbid</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                <span>Eligible</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3">
                            <CountdownTimer
                              targetDate={lot.closingDate}
                              status={lot.status}
                              variant="compact"
                            />
                          </td>
                          <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                            {formatINR(lot.currentBid)}
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/auction/${lot.id}`}
                              className={`rounded px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap ${
                                standing === 'outbid'
                                  ? 'bg-[#2563EB] hover:bg-blue-700'
                                  : 'bg-[#0F172A] hover:bg-[#2563EB]'
                              }`}
                            >
                              {standing === 'outbid' ? 'Counter-Bid' : 'Open Lot'}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'sent_inquiries' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Sent Marketplace Inquiries &amp; Seller Replies
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                100% Free direct negotiations with industrial sellers across India.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="rounded-md bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Browse More Ads
            </Link>
          </div>

          {sentInquiries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              You have not sent any marketplace inquiries yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {sentInquiries.map((inq) => (
                <div key={inq.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/listing/${inq.listingId}`}
                        className="text-sm font-semibold text-[#0F172A] hover:text-[#2563EB]"
                      >
                        {inq.listingTitle}
                      </Link>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono text-[#2563EB]">{inq.listingCode}</span> · Seller:{' '}
                        {inq.sellerCompany} · Sent {formatDateTime(inq.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inq.status === 'replied'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-blue-200 bg-blue-50 text-blue-800'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">
                    <strong>Your Message:</strong> {inq.message}
                    {inq.quantityRequired ? ` (Qty: ${inq.quantityRequired})` : ''}
                    {inq.offerPrice ? ` (Target: ${formatINR(inq.offerPrice)})` : ''}
                  </p>
                  {inq.replyMessage && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                      <strong>Seller Reply:</strong> {inq.replyMessage}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'saved_ads' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            Saved Free Marketplace Ads ({savedMarketplaceAds.length})
          </h2>
          {savedMarketplaceAds.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No saved marketplace ads yet. Click the bookmark button on any product ad to save it here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-3 font-medium">Ad Code</th>
                    <th className="pb-3 font-medium">Product &amp; Location</th>
                    <th className="pb-3 font-medium">Seller</th>
                    <th className="pb-3 text-right font-medium">Asking Price</th>
                    <th className="pb-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {savedMarketplaceAds.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                        {item.listingCode}
                      </td>
                      <td className="py-3 pr-4">
                        <Link
                          to={`/listing/${item.id}`}
                          className="text-xs font-semibold text-[#0F172A] hover:text-[#2563EB]"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {item.city}, {item.state}
                        </p>
                      </td>
                      <td className="py-3 text-xs text-slate-600">{item.sellerCompany}</td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatINR(item.price)}{' '}
                        <span className="font-sans font-normal text-slate-500">{item.priceUnit}</span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => toggleWatchlist(item.id)}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
                          >
                            Remove
                          </button>
                          <Link
                            to={`/listing/${item.id}`}
                            className="rounded bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2563EB]"
                          >
                            Contact Seller
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                    No official auction lots currently in this view.
                  </p>
                  <Link
                    to="/auctions"
                    className="mt-4 inline-flex rounded-md bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Explore Official E-Auctions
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
                      {activeTab === 'active_bids' && (
                        <th className="pb-3 font-medium">Standing</th>
                      )}
                      <th className="pb-3 font-medium">Quantity</th>
                      <th className="pb-3 text-right font-medium">Reserve / Current</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {list.map((lot) => {
                      const standing = getBuyerLotStanding(lot.id);
                      return (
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
                          {activeTab === 'active_bids' && (
                            <td className="py-3.5">
                              {standing === 'leading' ? (
                                <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Leading H1</span>
                                </span>
                              ) : standing === 'outbid' ? (
                                <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>Outbid</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-sm border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                  <span>Eligible</span>
                                </span>
                              )}
                            </td>
                          )}
                          <td className="py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                            {lot.quantity > 0 ? `${lot.quantity} ${lot.unit}` : 'See Catalogue'}
                          </td>
                          <td className="py-3.5 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                            {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'On Request'}
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {activeTab === 'upcoming' && !registeredAuctionIds.includes(lot.id) && (
                                <button
                                  type="button"
                                  onClick={() => handleRegisterAuction(lot.id)}
                                  className="rounded bg-[#2563EB] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                                >
                                  Register (EMD)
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
                      );
                    })}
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
            Official Auction EMD Payment Records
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
              ? 'Official Auction Transaction History'
              : 'Downloadable Proforma Tax Invoices'}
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
                    <td className="py-3 pr-4 text-xs text-slate-700">{tx.assetTitle}</td>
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
            Buyer Business Profile
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Email: <span className="font-mono font-medium">{user?.email}</span> · Role:{' '}
            <span className="capitalize font-medium">{user?.role}</span>
          </p>

          {profileSaved && (
            <div className="mt-4 flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              <span>Buyer profile saved to database.</span>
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
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">GSTIN</label>
                <input
                  type="text"
                  value={profileForm.gstin}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, gstin: e.target.value.toUpperCase() })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm uppercase"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {profileSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'alert_settings' && (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Category Target Price Alert Settings
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Define target price thresholds across industrial scrap &amp; machinery categories.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-right">
                <p className="text-[11px] font-medium text-slate-500">Active Rules</p>
                <p className="font-mono text-base font-bold text-[#0F172A] tabular-nums">
                  {priceAlerts.filter((a) => a.enabled).length} / {priceAlerts.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotifFilter('price_alert');
                  setActiveTab('notifications');
                }}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
              >
                View Triggered Alerts (
                {notifications.filter((n) => n.type === 'price_alert').length})
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Add Category Price Threshold
            </h3>

            {alertFormError && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{alertFormError}</span>
              </div>
            )}

            {alertFormSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{alertFormSuccess}</span>
              </div>
            )}

            <form
              onSubmit={handleAddPriceAlert}
              className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
            >
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Industrial Category
                </label>
                <select
                  value={alertCategorySlug}
                  onChange={(e) => setAlertCategorySlug(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-[#0F172A]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name} (HSN {cat.hsnChapter})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Trigger Condition
                </label>
                <select
                  value={alertCondition}
                  onChange={(e) => setAlertCondition(e.target.value as PriceAlertCondition)}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-[#0F172A]"
                >
                  <option value="below_or_equal">At or below target (≤)</option>
                  <option value="above_or_equal">Reaches or exceeds target (≥)</option>
                  <option value="any_change">Any price change</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Target Price Threshold (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  disabled={alertCondition === 'any_change'}
                  value={alertCondition === 'any_change' ? '' : alertTargetPrice}
                  placeholder={alertCondition === 'any_change' ? 'Tracks all changes' : 'e.g. 2500000'}
                  onChange={(e) => setAlertTargetPrice(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm tabular-nums disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Rule</span>
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="mb-4 font-display text-base font-bold text-[#0F172A]">
              Configured Category Price Rules
            </h3>

            {priceAlerts.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No category price thresholds configured yet. Add a rule above to start monitoring.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="pb-3 font-medium">Category</th>
                      <th className="pb-3 font-medium">Condition</th>
                      <th className="pb-3 text-right font-medium">Target Threshold</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Last Triggered</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {priceAlerts.map((alert) => {
                      const catInfo = categories.find((c) => c.slug === alert.categorySlug);
                      return (
                        <tr key={alert.id} className="hover:bg-slate-50">
                          <td className="py-3.5 pr-4">
                            <p className="text-xs font-semibold text-[#0F172A]">
                              {alert.categoryName}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                              HSN {catInfo?.hsnChapter || 'Industrial'}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-700">
                            {alert.condition === 'below_or_equal'
                              ? 'Price at or below target (≤)'
                              : alert.condition === 'above_or_equal'
                              ? 'Price reaches or exceeds target (≥)'
                              : 'Any category price change'}
                          </td>
                          <td className="py-3.5 pr-4 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                            {alert.condition === 'any_change'
                              ? 'All Movements'
                              : formatINR(alert.targetPrice)}
                          </td>
                          <td className="py-3.5 pr-4">
                            <button
                              type="button"
                              onClick={() => togglePriceAlert(alert.id)}
                              className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                alert.enabled
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {alert.enabled ? (
                                <>
                                  <PlayCircle className="h-3 w-3" />
                                  <span>Active</span>
                                </>
                              ) : (
                                <>
                                  <PauseCircle className="h-3 w-3" />
                                  <span>Paused</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                            {alert.lastTriggeredAt
                              ? formatDateTime(alert.lastTriggeredAt)
                              : 'Awaiting update'}
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={!alert.enabled}
                                onClick={() => simulateCategoryPriceChange(alert.categorySlug)}
                                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                              >
                                Check Matching Ads
                              </button>
                              <button
                                type="button"
                                onClick={() => deletePriceAlert(alert.id)}
                                aria-label={`Delete alert for ${alert.categoryName}`}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-[#2563EB]" />
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Recent Price Change Notifications
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {notifications.filter((n) => n.type === 'price_alert').length} triggered
              </span>
            </div>

            {notifications.filter((n) => n.type === 'price_alert').length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No price-threshold notifications triggered yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications
                  .filter((n) => n.type === 'price_alert')
                  .slice(0, 6)
                  .map((n) => (
                    <div
                      key={n.id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-sm border border-blue-300 bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900">
                            <TrendingUp className="h-3 w-3" />
                            <span>Price Alert</span>
                          </span>
                          <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {formatDateTime(n.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                      </div>
                      {n.targetRoute && (
                        <Link
                          to={n.targetRoute}
                          onClick={() => markNotificationRead(n.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] whitespace-nowrap"
                        >
                          <span>Inspect Item</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Buyer Notifications &amp; Price Alerts
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Inquiry confirmations, category price alerts, and official auction notifications.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-md border border-slate-200 bg-[#F8FAFC] p-0.5">
                {[
                  { id: 'all', label: `All (${notifications.length})` },
                  {
                    id: 'inquiry',
                    label: `Inquiries (${notifications.filter((n) => n.type === 'inquiry').length})`,
                  },
                  {
                    id: 'price_alert',
                    label: `Price Alerts (${notifications.filter((n) => n.type === 'price_alert').length})`,
                  },
                  {
                    id: 'outbid',
                    label: `Outbid (${notifications.filter((n) => n.type === 'outbid').length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      setNotifFilter(f.id as 'all' | 'outbid' | 'price_alert' | 'inquiry')
                    }
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      notifFilter === f.id
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Mark all read
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {notifications
              .filter((n) => (notifFilter === 'all' ? true : n.type === notifFilter))
              .map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start ${
                    !n.read && n.type === 'outbid'
                      ? 'bg-amber-50/40 px-3 -mx-3 rounded'
                      : !n.read && n.type === 'price_alert'
                      ? 'bg-blue-50/40 px-3 -mx-3 rounded'
                      : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {n.type === 'outbid' && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          <AlertTriangle className="h-3 w-3" />
                          <span>Outbid</span>
                        </span>
                      )}
                      {n.type === 'price_alert' && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-blue-300 bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900">
                          <TrendingUp className="h-3 w-3" />
                          <span>Price Alert</span>
                        </span>
                      )}
                      <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatDateTime(n.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.message}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {n.targetRoute && (
                      <Link
                        to={n.targetRoute}
                        onClick={() => markNotificationRead(n.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-medium text-[#2563EB] hover:underline"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
