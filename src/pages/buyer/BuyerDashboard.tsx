import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Bell,
  BellRing,
  Bookmark,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  Gavel,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  PackageCheck,
  PauseCircle,
  PlayCircle,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Truck,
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
import { BusinessVerificationPanel } from '../../components/common/BusinessVerificationPanel';
import { AdminContactCard } from '../../components/common/AdminContactCard';
import {
  CheckoutPaymentModal,
  CheckoutTarget,
} from '../../components/common/CheckoutPaymentModal';
import { MarketplaceListing, PriceAlertCondition, QuotationStatus } from '../../types';
import {
  downloadTextFile,
  formatDateShort,
  formatDateTime,
  formatINR,
  generateInvoiceText,
} from '../../utils/formatters';

type BuyerTab =
  | 'overview'
  | 'orders'
  | 'sent_inquiries'
  | 'quotations'
  | 'requirements'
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
  | 'membership'
  | 'verification'
  | 'profile'
  | 'alert_settings'
  | 'notifications'
  | 'support';

interface BuyerDashboardProps {
  portalTitleOverride?: string;
  dualWorkspaceSwitcher?: React.ReactNode;
}

export const BuyerDashboard: React.FC<BuyerDashboardProps> = ({
  portalTitleOverride,
  dualWorkspaceSwitcher,
}) => {
  const { user, updateProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const {
    listings,
    sentInquiries,
    recentlyViewedIds,
    recentSearches,
    savedSearches,
    toggleSavedSearch,
    quotations,
    updateQuotation,
    myRequirements,
    createRequirement,
    updateRequirementStatus,
    myOrders,
    negotiateOrder,
    updateOrderStatus,
    myInvoices,
    entitlements,
    monetizationSettings,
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

  const [activeTab, setActiveTab] = useState<BuyerTab>(() => {
    const t = searchParams.get('tab') as BuyerTab | null;
    return t || 'overview';
  });
  useEffect(() => {
    const t = searchParams.get('tab') as BuyerTab | null;
    if (t) setActiveTab(t);
  }, [searchParams]);

  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [orderCounterDrafts, setOrderCounterDrafts] = useState<
    Record<string, { priceINR: string; note: string }>
  >({});
  const [orderActionId, setOrderActionId] = useState<string | null>(null);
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
    showPhonePublicly: user?.showPhonePublicly !== false,
    showEmailPublicly: user?.showEmailPublicly !== false,
    allowWhatsappContact: user?.allowWhatsappContact !== false,
  });

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      phone: user.phone || '',
      companyName: user.companyName || '',
      city: user.city || '',
      state: user.state || '',
      gstin: user.gstin || '',
      showPhonePublicly: user.showPhonePublicly !== false,
      showEmailPublicly: user.showEmailPublicly !== false,
      allowWhatsappContact: user.allowWhatsappContact !== false,
    });
  }, [user?.id]);
  const [reqForm, setReqForm] = useState({
    title: '',
    categorySlug: categories[0]?.slug || 'machinery',
    quantity: '',
    unit: 'MT',
    targetBudget: '',
    city: user?.city || 'Pune',
    state: user?.state || 'Maharashtra',
    description: '',
    isBulkOrder: false,
    deliveryTimeline: '',
  });
  const [reqSubmitting, setReqSubmitting] = useState(false);

  const buyerOrders = useMemo(
    () => myOrders.filter((o) => o.buyerId === user?.id),
    [myOrders, user?.id]
  );

  const savedMarketplaceAds = useMemo(
    () => listings.filter((l) => watchlist.includes(l.id)),
    [listings, watchlist]
  );

  const recentlyViewedListings = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => listings.find((l) => l.id === id))
        .filter((item): item is MarketplaceListing => Boolean(item)),
    [recentlyViewedIds, listings]
  );

  const myQuotations = useMemo(
    () => quotations.filter((q) => q.buyerId === user?.id),
    [quotations, user?.id]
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
        (a) => a.status === 'completed' && Boolean(user?.id) && a.winnerBidderId === user?.id
      ),
    [auctions, user?.id]
  );

  const lostLots = useMemo(
    () =>
      auctions.filter(
        (a) => a.status === 'completed' && (!user?.id || a.winnerBidderId !== user?.id)
      ),
    [auctions, user?.id]
  );

  const buyerEmdRecords = useMemo(
    () => emdRecords.filter((rec) => Boolean(user?.id) && rec.userId === user?.id),
    [emdRecords, user?.id]
  );

  const buyerTransactions = useMemo(
    () => transactions.filter((tx) => Boolean(user?.id) && tx.userId === user?.id),
    [transactions, user?.id]
  );

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Buyer Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      section: 'Overview',
    },
    {
      id: 'orders',
      label: 'Orders & Tracking',
      icon: <ShoppingBag className="h-4 w-4" />,
      badge: buyerOrders.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'sent_inquiries',
      label: 'Sent Inquiries',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: sentInquiries.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'quotations',
      label: 'Formal Quotations',
      icon: <FileCheck2 className="h-4 w-4" />,
      badge: myQuotations.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'requirements',
      label: 'Purchase Requirements',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: myRequirements.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'saved_ads',
      label: 'Saved Ads & Searches',
      icon: <Store className="h-4 w-4" />,
      badge: savedMarketplaceAds.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'registrations',
      label: 'Official Registrations',
      icon: <UserCheck className="h-4 w-4" />,
      badge: registeredLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'active_bids',
      label: 'Official Active Bids',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeBidLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'upcoming',
      label: 'Upcoming E-Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'watchlist',
      label: 'Watched Auction Lots',
      icon: <Bookmark className="h-4 w-4" />,
      badge: watchedLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'won',
      label: 'Won Auctions',
      icon: <Award className="h-4 w-4" />,
      badge: wonLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'lost',
      label: 'Closed / Other Lots',
      icon: <XCircle className="h-4 w-4" />,
      badge: lostLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'emd',
      label: 'EMD Payment Records',
      icon: <CreditCard className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    {
      id: 'transactions',
      label: 'Transaction History',
      icon: <Receipt className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    {
      id: 'invoices',
      label: 'GST Invoices & Billing',
      icon: <FileText className="h-4 w-4" />,
      badge: myInvoices.length,
      section: 'Official E-Auctions',
    },
    ...(!monetizationSettings.freeLaunchPhase
      ? [
          {
            id: 'membership',
            label: 'Buyer Membership',
            icon: <Sparkles className="h-4 w-4" />,
            section: 'Account & Alerts',
          },
        ]
      : []),
    {
      id: 'verification',
      label: 'Business Verification',
      icon: <ShieldCheck className="h-4 w-4" />,
      section: 'Account & Alerts',
    },
    {
      id: 'profile',
      label: 'Profile Management',
      icon: <UserCog className="h-4 w-4" />,
      section: 'Account & Alerts',
    },
    {
      id: 'alert_settings',
      label: 'Alert Settings',
      icon: <SlidersHorizontal className="h-4 w-4" />,
      badge: priceAlerts.filter((a) => a.enabled).length,
      section: 'Account & Alerts',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notifications.filter((n) => !n.read).length,
      section: 'Account & Alerts',
    },
    {
      id: 'support',
      label: 'Support & Help',
      icon: <HelpCircle className="h-4 w-4" />,
      section: 'Account & Alerts',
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

  const handleQuotationDecision = async (id: string, status: QuotationStatus) => {
    try {
      await updateQuotation(id, { status });
      setActionNotice({ ok: true, text: `Quotation marked as "${status}".` });
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err) {
      setActionNotice({
        ok: false,
        text: (err as { message?: string }).message || 'Unable to update quotation.',
      });
    }
  };

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.title.trim() || !reqForm.quantity.trim() || !reqForm.description.trim()) {
      setActionNotice({ ok: false, text: 'Fill title, quantity, and requirement description.' });
      return;
    }
    setReqSubmitting(true);
    try {
      await createRequirement({
        title: reqForm.title.trim(),
        categorySlug: reqForm.categorySlug,
        quantity: reqForm.quantity.trim(),
        unit: reqForm.unit.trim() || 'MT',
        targetBudget: reqForm.targetBudget.trim() || undefined,
        city: reqForm.city.trim(),
        state: reqForm.state.trim(),
        description: reqForm.description.trim(),
        isBulkOrder: reqForm.isBulkOrder,
        deliveryTimeline: reqForm.deliveryTimeline.trim() || undefined,
      });
      setReqForm({
        ...reqForm,
        title: '',
        quantity: '',
        targetBudget: '',
        description: '',
        isBulkOrder: false,
        deliveryTimeline: '',
      });
      setActionNotice({
        ok: true,
        text: 'Purchase Requirement (RFQ) published to verified sellers.',
      });
    } catch (err) {
      setActionNotice({
        ok: false,
        text: (err as { message?: string }).message || 'Unable to post requirement.',
      });
    } finally {
      setReqSubmitting(false);
    }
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
      portalTitle={portalTitleOverride || 'Buyer Portal'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as BuyerTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          {dualWorkspaceSwitcher}
          <Link
            to="/marketplace"
            className="inline-flex h-9 items-center rounded-lg bg-[#2457C5] px-3.5 text-xs font-semibold text-white hover:bg-[#1D46A3] whitespace-nowrap"
          >
            Browse Free Ads
          </Link>
          <Link
            to="/auctions"
            className="hidden sm:inline-flex h-9 items-center rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA] whitespace-nowrap"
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
          {/* Buyer Account Tier Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#E5EAF0] bg-white px-6 py-4">
            <div>
              <p className="text-xs font-semibold text-[#667085]">
                Buyer Account Tier
              </p>
              <p className="mt-0.5 font-display text-base font-bold text-[#10243A]">
                {monetizationSettings.freeLaunchPhase
                  ? 'Free Launch Access (100% Free Marketplace)'
                  : entitlements?.subscriptionPlanName ||
                    user?.subscriptionPlanName ||
                    'Free Buyer Account'}
                {!monetizationSettings.freeLaunchPhase &&
                (entitlements?.isPriorityBuyer || user?.isPriorityBuyer) ? (
                  <span className="ml-2 font-sans text-xs font-semibold text-[#2457C5]">
                    · Priority Supplier Inquiry Access
                  </span>
                ) : null}
              </p>
              {!monetizationSettings.freeLaunchPhase && entitlements?.membershipExpiresAt && (
                <p className="mt-0.5 text-xs text-[#667085]">
                  Valid until {formatDateShort(entitlements.membershipExpiresAt)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/marketplace"
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] whitespace-nowrap"
              >
                Browse Marketplace
              </Link>
              <button
                type="button"
                onClick={() => setActiveTab('requirements')}
                className="rounded-md bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D48A8] whitespace-nowrap"
              >
                Post Purchase RFQ
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('support')}
                className="rounded-md border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B43] hover:border-[#2457C5] whitespace-nowrap"
              >
                Buyer Support
              </button>
              {!monetizationSettings.freeLaunchPhase && (
                <Link
                  to="/pricing"
                  className="rounded-md bg-[#10243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D3552] whitespace-nowrap"
                >
                  Upgrade Buyer Plan
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-md border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Active Industrial Orders</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2457C5] tabular-nums">
                {buyerOrders.length}
              </p>
            </div>
            <div className="rounded-md border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Sent Inquiries &amp; Quotes</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                {sentInquiries.length + myQuotations.length}
              </p>
            </div>
            <div className="rounded-md border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Open Purchase RFQs</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                {myRequirements.filter((r) => r.status === 'open').length}
              </p>
            </div>
            <div className="rounded-md border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Official Auction EMD Wallet</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatINR(user?.emdBalance || 0)}
              </p>
            </div>
          </div>

          {/* Recently Viewed & Saved Searches Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#10243A]">
                  <Clock className="h-4 w-4 text-[#2457C5]" />
                  <span>Recently Viewed Products ({recentlyViewedListings.length})</span>
                </h2>
                <Link
                  to="/marketplace"
                  className="text-xs font-semibold text-[#2457C5] hover:underline"
                >
                  Explore More
                </Link>
              </div>
              {recentlyViewedListings.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#667085]">
                  Products you inspect on the marketplace will appear here for quick access.
                </p>
              ) : (
                <div className="divide-y divide-[#E5EAF0]">
                  {recentlyViewedListings.slice(0, 4).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/listing/${item.id}`}
                          className="block truncate text-xs font-semibold text-[#172B43] hover:text-[#2457C5]"
                        >
                          {item.title}
                        </Link>
                        <p className="text-[11px] text-[#667085]">
                          {item.city}, {item.state} · {item.categoryName}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-[#10243A] tabular-nums">
                        {item.price > 0 ? formatINR(item.price) : 'Price on Request'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#10243A]">
                  <Search className="h-4 w-4 text-[#2457C5]" />
                  <span>Saved &amp; Recent Searches</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('saved_ads')}
                  className="text-xs font-semibold text-[#2457C5] hover:underline"
                >
                  Manage All
                </button>
              </div>
              {savedSearches.length === 0 && recentSearches.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#667085]">
                  Search or save keywords in the marketplace search bar to track matching inventory.
                </p>
              ) : (
                <div className="space-y-4">
                  {savedSearches.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                        Saved Searches
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {savedSearches.map((q) => (
                          <div
                            key={q}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2457C5]/30 bg-[#2457C5]/5 px-2.5 py-1 text-xs"
                          >
                            <Link
                              to={`/marketplace?q=${encodeURIComponent(q)}`}
                              className="font-semibold text-[#2457C5] hover:underline"
                            >
                              {q}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleSavedSearch(q)}
                              className="text-[#667085] hover:text-red-600"
                              aria-label={`Remove ${q}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {recentSearches.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                        Recent Searches
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.slice(0, 6).map((q) => (
                          <Link
                            key={q}
                            to={`/marketplace?q=${encodeURIComponent(q)}`}
                            className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-xs font-medium text-[#172B43] hover:border-[#2457C5]"
                          >
                            {q}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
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

      {activeTab === 'orders' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Industrial Orders, Price Negotiations &amp; Dispatch Tracking ({buyerOrders.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Track Buy Now purchases, negotiate unit prices with sellers, complete GST settlements via Razorpay or Corporate NEFT UTR, and follow inspection/delivery milestones.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="rounded-lg bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3] whitespace-nowrap"
            >
              Browse Marketplace
            </Link>
          </div>

          {buyerOrders.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">
              No marketplace orders placed yet. Open any product listing and click &ldquo;Buy Now&rdquo;, &ldquo;Negotiate Price&rdquo;, or &ldquo;Bulk Order&rdquo;.
            </div>
          ) : (
            <div className="space-y-4">
              {buyerOrders.map((order) => {
                const draft = orderCounterDrafts[order.id] || {
                  priceINR: String(order.agreedUnitPriceINR),
                  note: '',
                };
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#2457C5]">
                            {order.orderCode}
                          </span>
                          <span className="text-[11px] font-semibold uppercase text-[#667085]">
                            · {order.orderType.replace('_', ' ')}
                          </span>
                          <span className="text-[11px] text-[#667085]">
                            · {formatDateTime(order.createdAt)}
                          </span>
                        </div>
                        <Link
                          to={`/listing/${order.listingId}`}
                          className="mt-1 block text-sm font-bold text-[#10243A] hover:text-[#2457C5]"
                        >
                          {order.listingTitle}
                        </Link>
                        <p className="text-xs text-[#667085]">
                          Seller: {order.sellerCompany} · Qty: {order.quantity} {order.unit} ·
                          Delivery: {order.deliveryAddress}
                        </p>
                      </div>

                      <div className="text-right">
                        <span
                          className={`inline-block rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase ${
                            order.orderStatus === 'completed' ||
                            order.orderStatus === 'payment_verified'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : order.orderStatus === 'cancelled'
                              ? 'border-red-200 bg-red-50 text-red-700'
                              : 'border-[#2457C5]/30 bg-white text-[#2457C5]'
                          }`}
                        >
                          {order.orderStatus.replace(/_/g, ' ')}
                        </span>
                        <p className="mt-1 text-[11px] font-semibold text-[#667085] uppercase">
                          Payment: {order.paymentStatus.replace(/_/g, ' ')}
                          {order.paymentRef ? ` (${order.paymentRef})` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Financial Breakdown */}
                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5EAF0] bg-white p-3.5 text-xs sm:grid-cols-5">
                      <div>
                        <p className="text-[11px] text-[#667085]">Agreed Rate</p>
                        <p className="font-mono font-bold text-[#10243A] tabular-nums">
                          {formatINR(order.agreedUnitPriceINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#667085]">Subtotal</p>
                        <p className="font-mono font-semibold text-[#172B43] tabular-nums">
                          {formatINR(order.subtotalINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#667085]">GST ({order.gstPercent}%)</p>
                        <p className="font-mono font-semibold text-[#172B43] tabular-nums">
                          {formatINR(order.gstAmountINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#667085]">
                          Escrow Fee ({order.platformFeePercent}%)
                        </p>
                        <p className="font-mono font-semibold text-[#172B43] tabular-nums">
                          {formatINR(order.platformFeeINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#667085]">Grand Total</p>
                        <p className="font-mono text-sm font-extrabold text-[#2457C5] tabular-nums">
                          {formatINR(order.grandTotalINR)}
                        </p>
                      </div>
                    </div>

                    {/* Negotiation Counter-Offer Controls */}
                    {(order.orderStatus === 'negotiating' || order.orderStatus === 'offer_accepted') && (
                      <div className="rounded-lg border border-[#E5EAF0] bg-white p-3.5 space-y-2.5">
                        <p className="text-xs font-bold text-[#10243A]">
                          Price Negotiation Log &amp; Buyer Actions
                        </p>
                        <div className="space-y-1 text-[11px] text-[#667085]">
                          {order.negotiationHistory.slice(-4).map((h, idx) => (
                            <p key={`${order.id}-neg-${idx}`}>
                              <span className="font-semibold text-[#172B43]">{h.actorName}:</span>{' '}
                              <span className="font-mono font-semibold text-[#10243A]">
                                {formatINR(h.priceINR)}
                              </span>{' '}
                              × {h.quantity} — {h.note} ({formatDateTime(h.timestamp)})
                            </p>
                          ))}
                        </div>
                        {order.orderStatus === 'negotiating' && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              type="number"
                              min={1}
                              value={draft.priceINR}
                              onChange={(e) =>
                                setOrderCounterDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, priceINR: e.target.value },
                                }))
                              }
                              placeholder="Counter price (₹)"
                              className="h-9 w-36 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 font-mono text-xs"
                            />
                            <input
                              type="text"
                              value={draft.note}
                              onChange={(e) =>
                                setOrderCounterDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, note: e.target.value },
                                }))
                              }
                              placeholder="Note to seller..."
                              className="h-9 flex-1 min-w-[160px] rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
                            />
                            <button
                              type="button"
                              disabled={orderActionId === order.id}
                              onClick={async () => {
                                setOrderActionId(order.id);
                                try {
                                  await negotiateOrder(order.id, {
                                    action: 'counter',
                                    priceINR: Number(draft.priceINR) || order.agreedUnitPriceINR,
                                    note: draft.note || 'Revised buyer counter-offer',
                                  });
                                  setActionNotice({
                                    ok: true,
                                    text: `Counter-offer sent for ${order.orderCode}.`,
                                  });
                                } finally {
                                  setOrderActionId(null);
                                }
                              }}
                              className="h-9 rounded-lg bg-[#10243A] px-3 text-xs font-semibold text-white hover:bg-[#2457C5]"
                            >
                              Send Counter-Offer
                            </button>
                            <button
                              type="button"
                              disabled={orderActionId === order.id}
                              onClick={async () => {
                                setOrderActionId(order.id);
                                try {
                                  await negotiateOrder(order.id, { action: 'accept' });
                                  setActionNotice({
                                    ok: true,
                                    text: `Accepted seller offer on ${order.orderCode}. Proceed to payment settlement.`,
                                  });
                                } finally {
                                  setOrderActionId(null);
                                }
                              }}
                              className="h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              Accept Current Rate
                            </button>
                            <button
                              type="button"
                              disabled={orderActionId === order.id}
                              onClick={async () => {
                                setOrderActionId(order.id);
                                try {
                                  await negotiateOrder(order.id, { action: 'reject' });
                                  setActionNotice({
                                    ok: true,
                                    text: `Order ${order.orderCode} cancelled.`,
                                  });
                                } finally {
                                  setOrderActionId(null);
                                }
                              }}
                              className="h-9 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Settlement & Dispatch Tracking Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAF0] pt-3">
                      <div className="space-y-1 text-[11px] text-[#667085]">
                        {order.trackingUpdates.slice(-2).map((u, idx) => (
                          <p key={`${order.id}-trk-${idx}`} className="flex items-center gap-1.5">
                            <PackageCheck className="h-3.5 w-3.5 text-[#2457C5]" />
                            <span>
                              <strong className="text-[#172B43]">{u.stage}:</strong> {u.note} (
                              {formatDateTime(u.timestamp)})
                            </span>
                          </p>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(order.orderStatus === 'offer_accepted' ||
                          order.orderStatus === 'pending_payment') &&
                          order.paymentStatus !== 'verified' && (
                            <button
                              type="button"
                              onClick={() =>
                                setCheckoutTarget({
                                  targetType: 'order',
                                  targetId: order.id,
                                  title: `Order ${order.orderCode} · ${order.listingTitle}`,
                                })
                              }
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>Pay {formatINR(order.grandTotalINR)} / UTR</span>
                            </button>
                          )}

                        <Link
                          to={`/logistics-inspection?listingCode=${encodeURIComponent(
                            order.listingCode
                          )}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172B43] hover:border-[#2457C5]"
                        >
                          <Truck className="h-3.5 w-3.5 text-[#2457C5]" />
                          <span>Inspection / Logistics</span>
                        </Link>

                        {(order.orderStatus === 'dispatched' || order.orderStatus === 'delivered') && (
                          <button
                            type="button"
                            onClick={async () => {
                              await updateOrderStatus(order.id, {
                                orderStatus: 'completed',
                                note: 'Material weight and quality confirmed by buyer.',
                              });
                              setActionNotice({
                                ok: true,
                                text: `Order ${order.orderCode} marked Completed.`,
                              });
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Confirm Delivery Completed</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'quotations' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Formal B2B Quotations ({myQuotations.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Review GST-inclusive seller quotes requested from product pages and accept or decline directly.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="rounded-lg bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
            >
              Request New Quote
            </Link>
          </div>

          {myQuotations.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#667085]">
              No formal quotation requests submitted yet. Use "Request Formal Quotation" on any product page.
            </div>
          ) : (
            <div className="space-y-4">
              {myQuotations.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#2457C5]">
                        {q.quoteCode} · {q.listingCode}
                      </span>
                      <Link
                        to={`/listing/${q.listingId}`}
                        className="mt-0.5 block text-sm font-bold text-[#10243A] hover:text-[#2457C5]"
                      >
                        {q.listingTitle}
                      </Link>
                      <p className="text-xs text-[#667085]">
                        Seller: {q.sellerCompany} · Qty: {q.quantity} · Requested{' '}
                        {formatDateTime(q.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold uppercase ${
                        q.status === 'accepted'
                          ? 'text-emerald-700'
                          : q.status === 'declined'
                            ? 'text-red-700'
                            : q.status === 'quoted'
                              ? 'text-[#2457C5]'
                              : 'text-amber-700'
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>

                  {q.quotedUnitPrice ? (
                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5EAF0] bg-white p-3 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[#667085]">Quoted Unit Price</span>
                        <p className="mt-0.5 font-mono font-bold text-[#10243A] tabular-nums">
                          {formatINR(q.quotedUnitPrice)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#667085]">GST Rate</span>
                        <p className="mt-0.5 font-mono font-semibold text-[#172B43] tabular-nums">
                          {q.gstPercent ?? 18}%
                        </p>
                      </div>
                      <div>
                        <span className="text-[#667085]">Validity</span>
                        <p className="mt-0.5 font-mono font-semibold text-[#172B43] tabular-nums">
                          {q.validityDays ?? 15} days
                        </p>
                      </div>
                      <div>
                        <span className="text-[#667085]">Delivery Terms</span>
                        <p className="mt-0.5 font-semibold text-[#172B43]">
                          {q.deliveryTerms || 'Ex-Works'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#667085]">
                      Awaiting official quotation pricing from {q.sellerCompany}.
                    </p>
                  )}

                  {q.sellerNotes && (
                    <p className="text-xs text-[#172B43]">
                      <strong>Seller Remarks:</strong> {q.sellerNotes}
                    </p>
                  )}

                  {q.status === 'quoted' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuotationDecision(q.id, 'accepted')}
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Accept Quotation
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuotationDecision(q.id, 'declined')}
                        className="rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'requirements' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Post a Purchase Requirement (RFQ)
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Broadcast your recurring scrap, raw material, or machinery requirement to registered suppliers.
            </p>

            <form onSubmit={handleCreateRequirement} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">
                  Material / Equipment Required *
                </label>
                <input
                  type="text"
                  required
                  value={reqForm.title}
                  onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                  placeholder="e.g., Monthly Requirement: 50 MT HMS-1 Melting Scrap"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Category</label>
                <select
                  value={reqForm.categorySlug}
                  onChange={(e) => setReqForm({ ...reqForm, categorySlug: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">Quantity *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.quantity}
                    onChange={(e) => setReqForm({ ...reqForm, quantity: e.target.value })}
                    placeholder="e.g. 50"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">Unit</label>
                  <input
                    type="text"
                    value={reqForm.unit}
                    onChange={(e) => setReqForm({ ...reqForm, unit: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Target Budget (Optional)
                </label>
                <input
                  type="text"
                  value={reqForm.targetBudget}
                  onChange={(e) => setReqForm({ ...reqForm, targetBudget: e.target.value })}
                  placeholder="e.g. ₹36,500 / MT"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">City *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.city}
                    onChange={(e) => setReqForm({ ...reqForm, city: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">State *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.state}
                    onChange={(e) => setReqForm({ ...reqForm, state: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Target Delivery Timeline (Optional)
                  </label>
                  <input
                    type="text"
                    value={reqForm.deliveryTimeline}
                    onChange={(e) => setReqForm({ ...reqForm, deliveryTimeline: e.target.value })}
                    placeholder="e.g. Immediate within 7 days / Monthly contract"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3.5 py-2.5 text-xs font-semibold text-[#10243A]">
                    <input
                      type="checkbox"
                      checked={reqForm.isBulkOrder}
                      onChange={(e) => setReqForm({ ...reqForm, isBulkOrder: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Flag as Bulk Order Procurement Requirement</span>
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">
                  Specifications &amp; Delivery Terms *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reqForm.description}
                  onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })}
                  placeholder="Mention purity, dimensions, payment terms, and delivery plant..."
                  className="mt-1 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={reqSubmitting}
                  className="rounded-lg bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D46A3] disabled:opacity-60"
                >
                  {reqSubmitting ? 'Publishing RFQ...' : 'Post Purchase Requirement'}
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h3 className="mb-4 font-display text-base font-bold text-[#10243A]">
              My Posted RFQs ({myRequirements.length})
            </h3>
            {myRequirements.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#667085]">
                No purchase requirements posted yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E5EAF0]">
                {myRequirements.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#2457C5]">
                        {req.reqCode} · {req.categoryName}
                        {req.isBulkOrder ? ' · BULK PROCUREMENT' : ''}
                        {req.isPriorityBuyer ? ' · PRIORITY BUYER' : ''}
                      </span>
                      <p className="text-sm font-semibold text-[#10243A]">{req.title}</p>
                      <p className="mt-0.5 text-xs text-[#667085]">
                        Qty: {req.quantity} {req.unit}
                        {req.targetBudget ? ` · Budget: ${req.targetBudget}` : ''}
                        {req.deliveryTimeline ? ` · Timeline: ${req.deliveryTimeline}` : ''} ·{' '}
                        {req.city}, {req.state}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-bold uppercase ${
                          req.status === 'open'
                            ? 'text-emerald-700'
                            : req.status === 'fulfilled'
                              ? 'text-[#2457C5]'
                              : 'text-[#667085]'
                        }`}
                      >
                        {req.status}
                      </span>
                      {req.status === 'open' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateRequirementStatus(req.id, 'fulfilled')}
                            className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-xs font-semibold text-[#172B43] hover:border-[#2457C5]"
                          >
                            Mark Fulfilled
                          </button>
                          <button
                            type="button"
                            onClick={() => updateRequirementStatus(req.id, 'closed')}
                            className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-xs font-semibold text-[#667085] hover:text-red-700"
                          >
                            Close
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'verification' && <BusinessVerificationPanel />}

      {activeTab === 'sent_inquiries' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Sent Marketplace Inquiries &amp; Seller Replies
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                100% Free direct negotiations with industrial sellers across India.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="rounded-lg bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
            >
              Browse More Ads
            </Link>
          </div>

          {sentInquiries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#667085]">
              You have not sent any marketplace inquiries yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E5EAF0]">
              {sentInquiries.map((inq) => (
                <div key={inq.id} className="space-y-2 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/listing/${inq.listingId}`}
                        className="text-sm font-semibold text-[#10243A] hover:text-[#2457C5]"
                      >
                        {inq.listingTitle}
                      </Link>
                      <p className="text-xs text-[#667085]">
                        <span className="font-mono text-[#2457C5]">{inq.listingCode}</span> · Seller:{' '}
                        {inq.sellerCompany} · Sent {formatDateTime(inq.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-bold uppercase ${
                        inq.status === 'replied' ? 'text-emerald-700' : 'text-[#2457C5]'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#172B43]">
                    <strong>Your Message:</strong> {inq.message}
                    {inq.quantityRequired ? ` (Qty: ${inq.quantityRequired})` : ''}
                    {inq.offerPrice ? ` (Target: ${formatINR(inq.offerPrice)})` : ''}
                  </p>
                  {inq.replyMessage && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                      <strong>Seller Reply:</strong> {inq.replyMessage}
                    </div>
                  )}
                  {inq.followUps && inq.followUps.length > 0 && (
                    <div className="rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                        Follow-Up Updates ({inq.followUps.length})
                      </p>
                      {inq.followUps.map((fu) => (
                        <div
                          key={fu.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E5EAF0] pt-1.5 text-xs text-[#172B43] first:border-t-0 first:pt-0"
                        >
                          <span>
                            <strong>{fu.actorName}:</strong> {fu.note}
                          </span>
                          <span className="font-mono text-[10px] text-[#667085]">
                            {formatDateTime(fu.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'saved_ads' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#10243A]">
                  Saved &amp; Recent Marketplace Searches
                </h2>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Jump back into saved keyword alerts or repeat recent industrial searches.
                </p>
              </div>
              <Link
                to="/marketplace"
                className="rounded-lg bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
              >
                New Search
              </Link>
            </div>

            {savedSearches.length === 0 && recentSearches.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#667085]">
                No saved or recent searches yet. Search in the marketplace bar to track keywords.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                    Saved Searches ({savedSearches.length})
                  </p>
                  {savedSearches.length === 0 ? (
                    <p className="text-xs text-[#667085]">No saved keyword alerts yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {savedSearches.map((q) => (
                        <div
                          key={q}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2457C5]/30 bg-[#2457C5]/5 px-2.5 py-1 text-xs"
                        >
                          <Link
                            to={`/marketplace?q=${encodeURIComponent(q)}`}
                            className="font-semibold text-[#2457C5] hover:underline"
                          >
                            {q}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleSavedSearch(q)}
                            className="text-[#667085] hover:text-red-600"
                            aria-label={`Remove saved search ${q}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                    Recent Searches ({recentSearches.length})
                  </p>
                  {recentSearches.length === 0 ? (
                    <p className="text-xs text-[#667085]">No recent searches recorded.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((q) => {
                        const isSaved = savedSearches.includes(q);
                        return (
                          <div
                            key={q}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-xs"
                          >
                            <Link
                              to={`/marketplace?q=${encodeURIComponent(q)}`}
                              className="font-medium text-[#172B43] hover:text-[#2457C5]"
                            >
                              {q}
                            </Link>
                            {!isSaved && (
                              <button
                                type="button"
                                onClick={() => toggleSavedSearch(q)}
                                className="text-[11px] font-semibold text-[#2457C5] hover:underline"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-[#10243A]">
              Saved Free Marketplace Ads ({savedMarketplaceAds.length})
            </h2>
            {savedMarketplaceAds.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#667085]">
                No saved marketplace ads yet. Click the bookmark button on any product ad to save it here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5EAF0] text-xs text-[#667085]">
                      <th className="pb-3 font-medium">Ad Code</th>
                      <th className="pb-3 font-medium">Product &amp; Location</th>
                      <th className="pb-3 font-medium">Seller</th>
                      <th className="pb-3 text-right font-medium">Asking Price</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {savedMarketplaceAds.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 font-mono text-xs font-semibold text-[#2457C5]">
                          {item.listingCode}
                        </td>
                        <td className="py-3 pr-4">
                          <Link
                            to={`/listing/${item.id}`}
                            className="text-xs font-semibold text-[#10243A] hover:text-[#2457C5]"
                          >
                            {item.title}
                          </Link>
                          <p className="text-xs text-[#667085]">
                            {item.city}, {item.state}
                          </p>
                        </td>
                        <td className="py-3 text-xs text-[#667085]">{item.sellerCompany}</td>
                        <td className="py-3 text-right font-mono text-xs font-semibold text-[#10243A] tabular-nums">
                          {formatINR(item.price)}{' '}
                          <span className="font-sans font-normal text-[#667085]">{item.priceUnit}</span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => toggleWatchlist(item.id)}
                              className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-xs text-[#667085] hover:bg-[#F5F7FA]"
                            >
                              Remove
                            </button>
                            <Link
                              to={`/listing/${item.id}`}
                              className="rounded-lg bg-[#10243A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2457C5]"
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
                            {(lot.catalogueFileUrl || (lot.supportingDocuments && lot.supportingDocuments.length > 0)) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                {lot.catalogueFileUrl && (
                                  <a
                                    href={lot.catalogueFileUrl}
                                    className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#2457C5] hover:bg-blue-100"
                                  >
                                    <Download className="h-2.5 w-2.5" />
                                    <span>Catalogue</span>
                                  </a>
                                )}
                                {lot.supportingDocuments?.map((doc) => (
                                  <a
                                    key={doc.id}
                                    href={doc.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-[#10243A] hover:border-[#2457C5] hover:text-[#2457C5]"
                                  >
                                    <FileText className="h-2.5 w-2.5" />
                                    <span>{doc.name}</span>
                                  </a>
                                ))}
                              </div>
                            )}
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
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Official Auction EMD Payment Records
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Pre-Bid EMD deposits must show Verified status by GLOBAL E-AUCTION Admin before placing live auction bids.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Reference No</th>
                  <th className="pb-3 font-medium">Auction Lot</th>
                  <th className="pb-3 font-medium">Mode</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Verification Status</th>
                  <th className="pb-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {buyerEmdRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      No Pre-Bid EMD records submitted for your account yet.
                    </td>
                  </tr>
                ) : (
                  buyerEmdRecords.map((rec) => (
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
                      <td className="py-3 text-xs font-semibold">
                        <span
                          className={
                            rec.status === 'Verified'
                              ? 'text-emerald-700'
                              : rec.status === 'Pending'
                              ? 'text-amber-700'
                              : rec.status === 'Adjusted'
                              ? 'text-[#2457C5]'
                              : 'text-slate-600'
                          }
                        >
                          {rec.status === 'Pending' ? 'Pending Verification' : rec.status}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatINR(rec.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(activeTab === 'transactions' || activeTab === 'invoices') && (
        <div className="space-y-6">
          {/* Commercial GST Invoices & Billing Ledger */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#10243A]">
                  Commercial GST Invoices &amp; Order Settlements ({myInvoices.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Industrial orders and settlement invoices with live payment &amp; UTR status.
                </p>
              </div>
              {!monetizationSettings.freeLaunchPhase && (
                <Link
                  to="/pricing"
                  className="rounded-lg border border-[#E5EAF0] px-3 py-1.5 text-xs font-semibold text-[#2457C5] hover:border-[#2457C5]"
                >
                  Explore Buyer Memberships →
                </Link>
              )}
            </div>
            {myInvoices.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#667085]">
                No commercial GST invoices issued for your account yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5EAF0] text-xs text-[#667085]">
                      <th className="pb-2.5 font-medium">Invoice No</th>
                      <th className="pb-2.5 font-medium">Description</th>
                      <th className="pb-2.5 font-medium">Method / UTR</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">Total (Incl. GST)</th>
                      <th className="pb-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {myInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-3 font-mono text-xs font-semibold text-[#2457C5]">
                          {inv.invoiceNo}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#172B43]">
                          <p className="font-semibold text-[#10243A]">{inv.description}</p>
                          <p className="text-[11px] text-[#667085]">
                            {formatDateShort(inv.createdAt)} · Ref: {inv.referenceCode}
                          </p>
                        </td>
                        <td className="py-3 font-mono text-xs text-[#667085]">
                          {inv.paymentMethod}
                          {inv.utrNumber ? ` · ${inv.utrNumber}` : ''}
                        </td>
                        <td className="py-3 text-xs font-semibold uppercase">
                          <span
                            className={
                              inv.paymentStatus === 'verified'
                                ? 'text-emerald-700'
                                : inv.paymentStatus === 'failed'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }
                          >
                            {inv.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono text-xs font-bold text-[#10243A] tabular-nums">
                          {formatINR(inv.totalAmountINR)}
                        </td>
                        <td className="py-3 text-right">
                          {inv.paymentStatus === 'pending' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setCheckoutTarget({
                                  targetType: 'transaction',
                                  targetId: inv.id,
                                  title: `${inv.invoiceNo} · ${inv.description}`,
                                })
                              }
                              className="rounded-lg bg-[#2457C5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D46A3] whitespace-nowrap"
                            >
                              Pay / Submit UTR
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-xs font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
                            >
                              Print
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
              {activeTab === 'transactions'
                ? 'Official Auction Transaction History'
                : 'Official Auction Proforma Tax Invoices'}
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
                  {buyerTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                        No official auction invoices or completed settlements on your account yet.
                      </td>
                    </tr>
                  ) : (
                    buyerTransactions.map((tx) => (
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'membership' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            {monetizationSettings.freeLaunchPhase ? (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                  Launch Phase Access
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#10243A]">
                  100% Free Buyer Marketplace Access
                </h2>
                <p className="mt-1 text-xs text-[#667085]">
                  Searching industrial machinery and scrap, contacting sellers directly, sending purchase inquiries, requesting B2B quotations, and posting RFQs are completely free during our launch phase.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                    Active Buyer Membership
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#10243A]">
                    {entitlements?.subscriptionPlanName ||
                      user?.subscriptionPlanName ||
                      'Free Buyer Account'}
                  </h2>
                  <p className="mt-1 text-xs text-[#667085]">
                    {entitlements?.isPriorityBuyer
                      ? 'Priority Supplier Inquiry Routing & Verified Supplier Discovery unlocked.'
                      : 'Upgrade to Premium Buyer Membership for priority supplier routing, bulk RFQs, and advanced alerts.'}
                    {entitlements?.membershipExpiresAt
                      ? ` · Renews / Expires: ${formatDateShort(entitlements.membershipExpiresAt)}`
                      : ''}
                  </p>
                </div>
                <Link
                  to="/pricing"
                  className="rounded-lg bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                >
                  Compare Buyer Plans →
                </Link>
              </div>
            )}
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

              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Contact &amp; Privacy Controls
                </p>
                <p className="text-[11px] text-slate-500">
                  Control how your phone number, email, and WhatsApp link appear to counterparties on inquiries and public ads.
                </p>
                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={profileForm.showPhonePublicly}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, showPhonePublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Show Phone Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={profileForm.showEmailPublicly}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, showEmailPublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Show Email Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={profileForm.allowWhatsappContact}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, allowWhatsappContact: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Allow WhatsApp Direct Contact</span>
                  </label>
                </div>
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

      {activeTab === 'support' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Buyer Procurement &amp; E-Auction Help Center
              </h2>
              <p className="mt-1 text-xs text-[#667085]">
                Reference guides for direct marketplace orders, GST invoicing, and official EMD-backed e-auctions.
              </p>

              <div className="mt-5 divide-y divide-[#E5EAF0] text-xs">
                <div className="py-3.5">
                  <p className="font-bold text-[#10243A]">Direct Inquiry vs. Formal B2B Quotation</p>
                  <p className="mt-1 leading-relaxed text-[#667085]">
                    Use Direct Inquiry for quick stock availability and site inspection scheduling. Use Request Quote when you need unit rates with GST %, HSN code, and validity days documented in your portal.
                  </p>
                </div>
                <div className="py-3.5">
                  <p className="font-bold text-[#10243A]">Official E-Auction Pre-Bid EMD &amp; STC</p>
                  <p className="mt-1 leading-relaxed text-[#667085]">
                    Each official e-auction lot requires lot-specific Pre-Bid EMD verification prior to live bidding. Successful H1 winners receive automated Sale Intimation Letters under the auction&apos;s Special Terms &amp; Conditions.
                  </p>
                </div>
                <div className="py-3.5">
                  <p className="font-bold text-[#10243A]">Third-Party Inspection &amp; Dispatch Logistics</p>
                  <p className="mt-1 leading-relaxed text-[#667085]">
                    Coordinate physical machinery power-on tests, weighbridge checks, or flatbed transport directly via our Logistics &amp; Inspection desk before settlement release.
                  </p>
                  <Link
                    to="/logistics-inspection"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[#2457C5] hover:underline"
                  >
                    <span>Open Logistics &amp; Inspection Desk →</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AdminContactCard
              variant="card"
              sourcePage="Buyer Dashboard Support"
              heading="GLOBAL E-MARKETPLACE Buyer Helpdesk"
            />
          </div>
        </div>
      )}

      <CheckoutPaymentModal
        isOpen={Boolean(checkoutTarget)}
        target={checkoutTarget}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={() => {
          setActionNotice({
            ok: true,
            text: 'Payment settlement submitted. Track verification status under Orders or Invoices.',
          });
        }}
      />
    </DashboardLayout>
  );
};
