import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Gavel,
  Landmark,
  LayoutDashboard,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  PackageCheck,
  PhoneCall,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  TrendingUp,
  UploadCloud,
  Users,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import { BulkUploadTool } from '../../components/seller/BulkUploadTool';
import { BusinessVerificationPanel } from '../../components/common/BusinessVerificationPanel';
import {
  ListingPrefillData,
  SellerListingModal,
} from '../../components/seller/SellerListingModal';
import { SellerInventoryPanel } from '../../components/seller/SellerInventoryPanel';
import { SellerSettlementsPanel } from '../../components/seller/SellerSettlementsPanel';
import { SellerDocumentsPanel } from '../../components/seller/SellerDocumentsPanel';
import { SellerActivityPanel } from '../../components/seller/SellerActivityPanel';
import {
  CheckoutPaymentModal,
  CheckoutTarget,
} from '../../components/common/CheckoutPaymentModal';
import { monetizationService } from '../../services/monetizationService';
import {
  AdPlacement,
  AuctionFormat,
  ListingOrder,
  ListingOrderStatus,
  MarketplaceListing,
  SellerEarningsSummary,
} from '../../types';
import {
  downloadTextFile,
  exportSalesReportCSV,
  formatDateShort,
  formatDateTime,
  formatINR,
} from '../../utils/formatters';

type SellerTab =
  | 'overview'
  | 'my_listings'
  | 'stock_inventory'
  | 'bulk_upload'
  | 'inquiries'
  | 'quotations'
  | 'buyer_rfqs'
  | 'orders'
  | 'auction_leads'
  | 'add_asset'
  | 'inventory'
  | 'active'
  | 'upcoming'
  | 'bidders'
  | 'analytics'
  | 'reports'
  | 'settlements'
  | 'documents'
  | 'plans'
  | 'verification'
  | 'activity'
  | 'notifications'
  | 'settings';

interface SellerDashboardProps {
  portalTitleOverride?: string;
  dualWorkspaceSwitcher?: React.ReactNode;
}

const VALID_SELLER_TABS: SellerTab[] = [
  'overview',
  'my_listings',
  'stock_inventory',
  'bulk_upload',
  'inquiries',
  'quotations',
  'buyer_rfqs',
  'orders',
  'auction_leads',
  'add_asset',
  'inventory',
  'active',
  'upcoming',
  'bidders',
  'analytics',
  'reports',
  'settlements',
  'documents',
  'plans',
  'verification',
  'activity',
  'notifications',
  'settings',
];

function generateOrderChallanText(order: ListingOrder, sellerCompany: string): string {
  const lines = [
    'GLOBAL E-MARKETPLACE — SELLER DISPATCH & GST SALE SUMMARY',
    'Operated by Global E-Auction Pvt. Ltd.',
    '====================================================================',
    `Order Reference      : ${order.orderCode}`,
    `Order Type           : ${order.orderType.replace(/_/g, ' ').toUpperCase()}`,
    `Order Status         : ${order.orderStatus.replace(/_/g, ' ').toUpperCase()}`,
    `Payment Status       : ${order.paymentStatus.replace(/_/g, ' ').toUpperCase()}`,
    `Created At           : ${formatDateTime(order.createdAt)}`,
    '',
    'SUPPLIER DETAILS',
    `Seller Company       : ${sellerCompany}`,
    `Seller Contact       : ${order.sellerName}`,
    '',
    'BUYER DETAILS',
    `Buyer Name           : ${order.buyerName}`,
    `Buyer Company        : ${order.buyerCompany}`,
    `Buyer Phone          : ${order.buyerPhone}`,
    `Delivery Address     : ${order.deliveryAddress}`,
    '',
    'ITEM & TAX BREAKDOWN',
    `Product              : ${order.listingTitle} (${order.listingCode})`,
    `Quantity             : ${order.quantity} ${order.unit}`,
    `Agreed Unit Rate     : ${formatINR(order.agreedUnitPriceINR)}`,
    `Taxable Subtotal     : ${formatINR(order.subtotalINR)}`,
    `GST (${order.gstPercent}%)            : ${formatINR(order.gstAmountINR)}`,
    `Platform Fee (Incl.) : ${formatINR(order.platformFeeINR)}`,
    `Buyer Grand Total    : ${formatINR(order.grandTotalINR)}`,
    ...(order.paymentRef ? [`Settlement UTR       : ${order.paymentRef}`] : []),
    '====================================================================',
  ];
  return lines.join('\n');
}

function exportListingsCSV(items: MarketplaceListing[]): string {
  const headers = [
    'Listing Code',
    'SKU',
    'Title',
    'Category',
    'Condition',
    'Status',
    'Moderation',
    'Price (INR)',
    'Price Basis',
    'Quantity',
    'Unit',
    'Min Stock Alert',
    'City',
    'State',
    'Views',
    'Inquiries',
  ];
  const escape = (v: unknown) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const rows = items.map((l) =>
    [
      l.listingCode,
      l.sku || '',
      l.title,
      l.categoryName,
      l.condition,
      l.status,
      l.moderationStatus || 'approved',
      l.price,
      l.priceUnit,
      l.quantity,
      l.unit,
      l.minStockAlert ?? 2,
      l.city,
      l.state,
      l.views,
      l.inquiriesCount,
    ]
      .map(escape)
      .join(',')
  );
  return [headers.map(escape).join(','), ...rows].join('\n');
}

export const SellerDashboard: React.FC<SellerDashboardProps> = ({
  portalTitleOverride,
  dualWorkspaceSwitcher,
}) => {
  const { user, updateProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    listings,
    receivedInquiries,
    updateListing,
    renewListing,
    deleteListing,
    replyToInquiry,
    quotations,
    updateQuotation,
    openRequirements,
    myAuctionLeads,
    plans,
    myPlanRequests,
    requestPlanActivation,
    entitlements,
    monetizationSettings,
    myOrders,
    negotiateOrder,
    updateOrderStatus,
    requestListingPromotion,
    myAdCampaigns,
    createAdCampaign,
    myInvoices,
    auctions,
    categories,
    createAuctionLot,
    submitListingForAuction,
    addEnquiryFollowUp,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<SellerTab>(() => {
    const t = searchParams.get('tab') as SellerTab | null;
    return t && VALID_SELLER_TABS.includes(t) ? t : 'overview';
  });

  useEffect(() => {
    const t = searchParams.get('tab') as SellerTab | null;
    if (t && VALID_SELLER_TABS.includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const navigateTab = useCallback(
    (nextTab: SellerTab) => {
      setActiveTab(nextTab);
      const next = new URLSearchParams(searchParams);
      if (nextTab === 'overview') {
        next.delete('tab');
      } else {
        next.set('tab', nextTab);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const [createdNotice, setCreatedNotice] = useState('');
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [earningsSummary, setEarningsSummary] = useState<SellerEarningsSummary | null>(null);

  const loadSellerEarnings = useCallback(async () => {
    try {
      const data = await monetizationService.getSellerEarnings();
      setEarningsSummary(data);
    } catch {
      // Silent fallback to order totals on Overview KPI card
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadSellerEarnings();
    }
  }, [user, loadSellerEarnings]);

  // Listing Modal State (Unified Add + Edit + Prefill from RFQ)
  const [listingModalOpen, setListingModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<MarketplaceListing | null>(null);
  const [listingPrefill, setListingPrefill] = useState<ListingPrefillData | null>(null);

  const openAddListingModal = (prefill?: ListingPrefillData) => {
    setEditingListing(null);
    setListingPrefill(prefill || null);
    setListingModalOpen(true);
  };

  const openEditListingModal = (ad: MarketplaceListing) => {
    setListingPrefill(null);
    setEditingListing(ad);
    setListingModalOpen(true);
  };

  // Listings filters & actions
  const [listingStatusFilter, setListingStatusFilter] = useState<
    'all' | 'active' | 'draft' | 'pending' | 'rejected' | 'sold' | 'paused'
  >('all');
  const [listingSearch, setListingSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [promotingListingId, setPromotingListingId] = useState<string | null>(null);
  const [auctionSubmitAdId, setAuctionSubmitAdId] = useState<string | null>(null);
  const [auctionSubmitForm, setAuctionSubmitForm] = useState({
    auctionTypeRequested: 'Forward Auction (FA)',
    expectedValue: '',
    note: '',
  });
  const [auctionSubmittingId, setAuctionSubmittingId] = useState<string | null>(null);

  // Inquiries filters & drafts
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<
    'all' | 'new' | 'replied' | 'closed'
  >('all');
  const [inquirySearch, setInquirySearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySendingId, setReplySendingId] = useState<string | null>(null);
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const [followUpSavingId, setFollowUpSavingId] = useState<string | null>(null);

  // Quotations filters, revision toggle & drafts
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<
    'all' | 'requested' | 'quoted' | 'accepted' | 'declined'
  >('all');
  const [quoteSearch, setQuoteSearch] = useState('');
  const [revisingQuoteId, setRevisingQuoteId] = useState<string | null>(null);
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<
      string,
      {
        quotedUnitPrice: string;
        gstPercent: string;
        validityDays: string;
        deliveryTerms: string;
        sellerNotes: string;
      }
    >
  >({});
  const [quoteSubmittingId, setQuoteSubmittingId] = useState<string | null>(null);

  // RFQs search & filter
  const [rfqCategoryFilter, setRfqCategoryFilter] = useState<string>('all');
  const [rfqSearch, setRfqSearch] = useState('');

  // Orders filters & drafts
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    'all' | 'negotiating' | 'pending_payment' | 'verified' | 'dispatched' | 'completed'
  >('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderCounterDrafts, setOrderCounterDrafts] = useState<
    Record<string, { priceINR: string; note: string }>
  >({});
  const [orderTrackingNotes, setOrderTrackingNotes] = useState<Record<string, string>>({});
  const [orderActionId, setOrderActionId] = useState<string | null>(null);

  // Ad campaigns & plans
  const [adForm, setAdForm] = useState({
    placement: 'homepage_banner' as AdPlacement,
    categorySlug: '',
    headline: '',
    subheadline: '',
    targetUrl: '/marketplace',
    durationDays: 14,
    autoRenew: false,
  });
  const [adSubmitting, setAdSubmitting] = useState(false);
  const [planRequestingId, setPlanRequestingId] = useState<string | null>(null);

  // Owned records
  const sellerOrders = useMemo(
    () =>
      myOrders.filter(
        (o) => o.sellerId === user?.id || o.sellerCompany === user?.companyName
      ),
    [myOrders, user?.id, user?.companyName]
  );

  const myListings = useMemo(
    () =>
      listings.filter(
        (l) => l.sellerId === user?.id || l.sellerCompany === user?.companyName
      ),
    [listings, user?.id, user?.companyName]
  );

  const sellerQuotations = useMemo(
    () => quotations.filter((q) => q.sellerId === user?.id),
    [quotations, user?.id]
  );

  const sellerLots = useMemo(
    () =>
      auctions.filter(
        (a) => a.sellerId === user?.id || a.sellerName === user?.companyName
      ),
    [auctions, user?.id, user?.companyName]
  );

  const activeAdsCount = useMemo(
    () =>
      myListings.filter(
        (l) => l.status === 'active' && (l.moderationStatus || 'approved') === 'approved'
      ).length,
    [myListings]
  );

  const draftAdsCount = useMemo(
    () => myListings.filter((l) => l.status === 'draft').length,
    [myListings]
  );

  const lowOrOutStockCount = useMemo(
    () =>
      myListings.filter(
        (l) => l.status !== 'sold' && l.quantity <= (l.minStockAlert ?? 2)
      ).length,
    [myListings]
  );

  const filteredMyListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return myListings.filter((l) => {
      if (listingStatusFilter === 'pending' && l.moderationStatus !== 'pending') return false;
      if (listingStatusFilter === 'rejected' && l.moderationStatus !== 'rejected') return false;
      if (listingStatusFilter === 'draft' && l.status !== 'draft') return false;
      if (
        listingStatusFilter === 'active' &&
        !(l.status === 'active' && (l.moderationStatus || 'approved') === 'approved')
      ) {
        return false;
      }
      if (
        (listingStatusFilter === 'sold' || listingStatusFilter === 'paused') &&
        l.status !== listingStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.listingCode.toLowerCase().includes(q) ||
        (l.sku || '').toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q)
      );
    });
  }, [myListings, listingStatusFilter, listingSearch]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return receivedInquiries.filter((inq) => {
      if (inquiryStatusFilter !== 'all' && inq.status !== inquiryStatusFilter) return false;
      if (!q) return true;
      return (
        inq.listingTitle.toLowerCase().includes(q) ||
        inq.listingCode.toLowerCase().includes(q) ||
        inq.buyerName.toLowerCase().includes(q) ||
        inq.buyerCompany.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [receivedInquiries, inquiryStatusFilter, inquirySearch]);

  const filteredQuotations = useMemo(() => {
    const s = quoteSearch.trim().toLowerCase();
    return sellerQuotations.filter((q) => {
      if (quoteStatusFilter !== 'all' && q.status !== quoteStatusFilter) return false;
      if (!s) return true;
      return (
        q.quoteCode.toLowerCase().includes(s) ||
        q.listingTitle.toLowerCase().includes(s) ||
        q.buyerName.toLowerCase().includes(s) ||
        q.buyerCompany.toLowerCase().includes(s)
      );
    });
  }, [sellerQuotations, quoteStatusFilter, quoteSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return sellerOrders.filter((o) => {
      if (orderStatusFilter === 'negotiating' && o.orderStatus !== 'negotiating') return false;
      if (orderStatusFilter === 'pending_payment' && o.orderStatus !== 'pending_payment')
        return false;
      if (orderStatusFilter === 'verified' && o.paymentStatus !== 'verified') return false;
      if (
        orderStatusFilter === 'dispatched' &&
        !['inspection_scheduled', 'dispatched', 'delivered'].includes(o.orderStatus)
      )
        return false;
      if (orderStatusFilter === 'completed' && o.orderStatus !== 'completed') return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.listingTitle.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerCompany.toLowerCase().includes(q)
      );
    });
  }, [sellerOrders, orderStatusFilter, orderSearch]);

  const activeLots = sellerLots.filter((a) => a.status === 'live');
  const upcomingLots = sellerLots.filter((a) => a.status === 'upcoming');
  const newInquiriesCount = receivedInquiries.filter((i) => i.status === 'new').length;
  const pendingQuotesCount = sellerQuotations.filter((q) => q.status === 'requested').length;
  const totalViews = myListings.reduce((sum, l) => sum + (l.views || 0), 0);
  const fallbackVerifiedSales = sellerOrders
    .filter((o) => o.paymentStatus === 'verified')
    .reduce((sum, o) => sum + o.subtotalINR, 0);

  // Official Auction Asset Request Form
  const [newAsset, setNewAsset] = useState({
    title: '',
    categorySlug: categories[0]?.slug || 'machinery',
    auctionFormat: 'Forward Auction (FA)' as AuctionFormat,
    location: `${user?.city || 'Pune'}, ${user?.state || 'Maharashtra'}`,
    quantity: '1',
    unit: 'Unit',
    hsnCode: '84581100',
    startingPrice: '1500000',
    minIncrement: '25000',
    preBidEmd: '150000',
    gstPercent: '18',
    tcsPercent: '0',
    description: '',
    inspectionDetails: 'Mon–Fri, 10:00 AM to 4:00 PM with prior gate pass.',
    submitMode: 'pending_approval' as 'upcoming' | 'pending_approval',
  });

  // Business Profile Settings (synced with AuthContext.user)
  const [companyForm, setCompanyForm] = useState({
    companyName: user?.companyName || '',
    businessType: user?.businessType || 'Industrial Machinery & Scrap Supplier',
    yearEstablished: user?.yearEstablished || '2016',
    city: user?.city || '',
    state: user?.state || '',
    phone: user?.phone || '',
    gstin: user?.gstin || '',
    pan: user?.pan || '',
    aboutCompany: user?.aboutCompany || '',
    showPhonePublicly: user?.showPhonePublicly !== false,
    showEmailPublicly: user?.showEmailPublicly !== false,
    allowWhatsappContact: user?.allowWhatsappContact !== false,
  });

  useEffect(() => {
    if (!user) return;
    setCompanyForm({
      companyName: user.companyName || '',
      businessType: user.businessType || 'Industrial Machinery & Scrap Supplier',
      yearEstablished: user.yearEstablished || '2016',
      city: user.city || '',
      state: user.state || '',
      phone: user.phone || '',
      gstin: user.gstin || '',
      pan: user.pan || '',
      aboutCompany: user.aboutCompany || '',
      showPhonePublicly: user.showPhonePublicly !== false,
      showEmailPublicly: user.showEmailPublicly !== false,
      allowWhatsappContact: user.allowWhatsappContact !== false,
    });
  }, [user]);

  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsSaving, setSettingsSaving] = useState(false);

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Seller Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      section: 'Overview',
    },
    {
      id: 'my_listings',
      label: 'My Product Ads',
      icon: <Store className="h-4 w-4" />,
      badge: myListings.length || undefined,
      section: 'Catalogue & Inventory',
    },
    {
      id: 'stock_inventory',
      label: 'Stock & Inventory',
      icon: <Package className="h-4 w-4" />,
      badge: lowOrOutStockCount || undefined,
      section: 'Catalogue & Inventory',
    },
    {
      id: 'bulk_upload',
      label: 'Bulk Excel Upload',
      icon: <UploadCloud className="h-4 w-4" />,
      section: 'Catalogue & Inventory',
    },
    {
      id: 'inquiries',
      label: 'Buyer Inquiries',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: newInquiriesCount || receivedInquiries.length || undefined,
      section: 'Leads, Quotes & Orders',
    },
    {
      id: 'quotations',
      label: 'B2B Quotations',
      icon: <FileCheck2 className="h-4 w-4" />,
      badge: pendingQuotesCount || sellerQuotations.length || undefined,
      section: 'Leads, Quotes & Orders',
    },
    {
      id: 'buyer_rfqs',
      label: 'Buyer RFQs',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: openRequirements.length || undefined,
      section: 'Leads, Quotes & Orders',
    },
    {
      id: 'orders',
      label: 'Sales Orders & Offers',
      icon: <ShoppingBag className="h-4 w-4" />,
      badge: sellerOrders.length || undefined,
      section: 'Leads, Quotes & Orders',
    },
    {
      id: 'auction_leads',
      label: 'Auction Mandates & Leads',
      icon: <Gavel className="h-4 w-4" />,
      badge: myAuctionLeads.length || undefined,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'add_asset',
      label: 'Request Official Auction',
      icon: <PlusCircle className="h-4 w-4" />,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'inventory',
      label: 'Official Auction Lots',
      icon: <PackageCheck className="h-4 w-4" />,
      badge: sellerLots.length || undefined,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'active',
      label: 'Live E-Auctions',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeLots.length || undefined,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'upcoming',
      label: 'Upcoming E-Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length || undefined,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'bidders',
      label: 'Bidder Activity',
      icon: <Users className="h-4 w-4" />,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'analytics',
      label: 'Engagement Analytics',
      icon: <BarChart3 className="h-4 w-4" />,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'reports',
      label: 'CSV Sales Reports',
      icon: <FileSpreadsheet className="h-4 w-4" />,
      section: 'E-Auctions & Liquidation',
    },
    {
      id: 'settlements',
      label: 'Earnings, Bank & Payouts',
      icon: <Landmark className="h-4 w-4" />,
      badge:
        (earningsSummary?.payouts.filter(
          (p) => p.status === 'requested' || p.status === 'processing'
        ).length ?? 0) || undefined,
      section: 'Finance, Docs & Compliance',
    },
    {
      id: 'documents',
      label: 'GST Invoices & Docs',
      icon: <FileText className="h-4 w-4" />,
      section: 'Finance, Docs & Compliance',
    },
    ...(!monetizationSettings.freeLaunchPhase
      ? [
          {
            id: 'plans',
            label: 'Memberships & Ads',
            icon: <Megaphone className="h-4 w-4" />,
            badge: myInvoices.filter((i) => i.paymentStatus === 'pending').length || undefined,
            section: 'Finance, Docs & Compliance',
          },
        ]
      : []),
    {
      id: 'verification',
      label: 'KYC & GSTIN/PAN',
      icon: <ShieldCheck className="h-4 w-4" />,
      section: 'Finance, Docs & Compliance',
    },
    {
      id: 'activity',
      label: 'Activity & Audit Log',
      icon: <Activity className="h-4 w-4" />,
      section: 'Finance, Docs & Compliance',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notifications.filter((n) => !n.read).length || undefined,
      section: 'Finance, Docs & Compliance',
    },
    {
      id: 'settings',
      label: 'Business Profile & Privacy',
      icon: <Settings className="h-4 w-4" />,
      section: 'Finance, Docs & Compliance',
    },
  ];

  const handleToggleListingStatus = async (
    id: string,
    nextStatus: 'active' | 'sold' | 'paused' | 'draft'
  ) => {
    await updateListing(id, { status: nextStatus });
    setCreatedNotice(
      nextStatus === 'draft'
        ? 'Listing moved to Drafts.'
        : nextStatus === 'active'
        ? 'Listing published live.'
        : `Listing status updated to "${nextStatus}".`
    );
  };

  const handleDeleteAd = async (id: string) => {
    await deleteListing(id);
    setConfirmDeleteId(null);
    setCreatedNotice('Listing moved to Admin Recycle Bin.');
  };

  const handleRenewAd = async (ad: MarketplaceListing) => {
    setRenewingId(ad.id);
    try {
      await renewListing(ad.id);
      setCreatedNotice(`Renewed "${ad.title}" (${ad.listingCode}) for 30 more days.`);
    } finally {
      setRenewingId(null);
    }
  };

  const handleSendQuote = async (quoteId: string, status: 'quoted' | 'declined') => {
    const draft = quoteDrafts[quoteId];
    setQuoteSubmittingId(quoteId);
    try {
      await updateQuotation(quoteId, {
        status,
        quotedUnitPrice:
          status === 'quoted' ? Number(draft?.quotedUnitPrice || 0) || undefined : undefined,
        gstPercent: status === 'quoted' ? Number(draft?.gstPercent || 18) : undefined,
        validityDays: status === 'quoted' ? Number(draft?.validityDays || 15) : undefined,
        deliveryTerms: draft?.deliveryTerms || 'Ex-Works Plant',
        sellerNotes: draft?.sellerNotes || undefined,
      });
      setRevisingQuoteId(null);
      setCreatedNotice(
        status === 'quoted'
          ? 'Official GST quotation sent to buyer.'
          : 'Quotation declined.'
      );
    } finally {
      setQuoteSubmittingId(null);
    }
  };

  const handleReplyInquiry = async (
    inquiryId: string,
    status: 'replied' | 'closed' = 'replied',
    fallbackText?: string
  ) => {
    const text = (replyDrafts[inquiryId] || fallbackText || '').trim();
    if (!text) return;
    setReplySendingId(inquiryId);
    try {
      await replyToInquiry(inquiryId, text, status);
      setReplyDrafts((prev) => ({ ...prev, [inquiryId]: '' }));
      setCreatedNotice(
        status === 'closed'
          ? 'Buyer inquiry marked as closed.'
          : 'Reply sent to buyer.'
      );
    } finally {
      setReplySendingId(null);
    }
  };

  const handleAddEnquiryFollowUp = async (inquiryId: string) => {
    const note = (followUpDrafts[inquiryId] || '').trim();
    if (note.length < 2) return;
    setFollowUpSavingId(inquiryId);
    try {
      await addEnquiryFollowUp('product', inquiryId, { note });
      setFollowUpDrafts((prev) => ({ ...prev, [inquiryId]: '' }));
      setCreatedNotice('Follow-up note logged.');
    } finally {
      setFollowUpSavingId(null);
    }
  };

  const handleSubmitListingForAuction = async (ad: MarketplaceListing) => {
    setAuctionSubmittingId(ad.id);
    try {
      const res = await submitListingForAuction(ad.id, {
        auctionTypeRequested: auctionSubmitForm.auctionTypeRequested,
        expectedValue: auctionSubmitForm.expectedValue || String(ad.price),
        note: auctionSubmitForm.note.trim(),
      });
      setAuctionSubmitAdId(null);
      setAuctionSubmitForm({
        auctionTypeRequested: 'Forward Auction (FA)',
        expectedValue: '',
        note: '',
      });
      setCreatedNotice(
        `Submitted ${ad.listingCode} for Official E-Auction review (${res.lead.leadCode}).`
      );
    } finally {
      setAuctionSubmittingId(null);
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsset.title.trim() || !newAsset.description.trim()) return;

    const cat = categories.find((c) => c.slug === newAsset.categorySlug) || categories[0];
    const now = Date.now();
    const startPrice = Number(newAsset.startingPrice) || 1000000;

    const created = await createAuctionLot({
      title: newAsset.title.trim(),
      categorySlug: cat.slug,
      categoryName: cat.name,
      auctionFormat: newAsset.auctionFormat,
      sellerId: user?.id || 'seller-1',
      sellerName: user?.companyName || 'Verified Seller',
      sellerVerified: true,
      description: newAsset.description.trim(),
      specifications: [
        { label: 'Category', value: cat.name },
        { label: 'Format', value: newAsset.auctionFormat },
        { label: 'Inspection', value: newAsset.inspectionDetails },
      ],
      quantity: Number(newAsset.quantity) || 1,
      unit: newAsset.unit,
      location: newAsset.location,
      inspectionDetails: newAsset.inspectionDetails,
      startingPrice: startPrice,
      currentBid: startPrice,
      minIncrement: Number(newAsset.minIncrement) || 10000,
      preBidEmd: Number(newAsset.preBidEmd) || 100000,
      gstPercent: Number(newAsset.gstPercent) || 18,
      tcsPercent: Number(newAsset.tcsPercent) || 0,
      hsnCode: newAsset.hsnCode,
      startDate: new Date(now + 24 * 3600 * 1000).toISOString(),
      closingDate: new Date(now + 72 * 3600 * 1000).toISOString(),
      status: newAsset.submitMode,
      visualMotif: cat.motif,
      terms: [
        'As Is, Where Is basis subject to physical inspection.',
        'Pre-bid EMD required prior to bidding.',
      ],
    });

    setCreatedNotice(
      `Official auction request ${created.auctionCode} submitted (${created.status}).`
    );
    setNewAsset({ ...newAsset, title: '', description: '' });
    navigateTab('inventory');
  };

  const handleSaveCompanySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    setSettingsSaved(false);

    const cleanGstin = companyForm.gstin.trim().toUpperCase();
    const cleanPan = companyForm.pan.trim().toUpperCase();

    if (cleanGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(cleanGstin)) {
      setSettingsError('Enter a valid 15-character GSTIN (e.g., 27AAAAA0000A1Z5) or leave blank.');
      return;
    }
    if (cleanPan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      setSettingsError('Enter a valid 10-character PAN (e.g., ABCDE1234F) or leave blank.');
      return;
    }

    setSettingsSaving(true);
    try {
      await updateProfile({
        ...companyForm,
        gstin: cleanGstin,
        pan: cleanPan,
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3500);
    } catch (err) {
      setSettingsError((err as { message?: string }).message || 'Unable to save business profile.');
    } finally {
      setSettingsSaving(false);
    }
  };

  return (
    <DashboardLayout
      portalTitle={portalTitleOverride || 'Seller Portal'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => navigateTab(id as SellerTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          {dualWorkspaceSwitcher}
          <button
            type="button"
            onClick={() => openAddListingModal()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1E4FD6] px-3.5 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>
          <Link
            to="/post-ad"
            className="hidden md:inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F233C] hover:bg-[#F4F6F9] whitespace-nowrap shrink-0"
          >
            <span>Full Ad Form</span>
          </Link>
          {user && (
            <Link
              to={`/seller/${user.id}`}
              className="hidden sm:inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F233C] hover:bg-[#F4F6F9] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Public Storefront</span>
            </Link>
          )}
        </div>
      }
    >
      <DemoBanner className="mb-6 rounded-xl" />

      {createdNotice && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{createdNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setCreatedNotice('')}
            className="font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Seller Access, KYC, Bank Status & Quick Operations Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-6 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-[#64748B]">
                  Supplier Operations Status
                </p>
                <button
                  type="button"
                  onClick={() => navigateTab('verification')}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    user?.status === 'verified' || user?.verificationStatus === 'approved'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>
                    {user?.status === 'verified' || user?.verificationStatus === 'approved'
                      ? 'KYC Verified Supplier'
                      : `KYC: ${user?.verificationStatus || 'Pending'}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('settlements')}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    user?.bankAccount
                      ? 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  <Landmark className="h-3 w-3" />
                  <span>
                    {user?.bankAccount
                      ? `Payout Bank: ${user.bankAccount.accountNumberMasked}`
                      : 'Setup Settlement Bank'}
                  </span>
                </button>
              </div>
              <p className="mt-1.5 font-display text-base font-bold text-[#0F233C]">
                {monetizationSettings.freeLaunchPhase
                  ? 'Free Marketplace Access (₹0 Commission)'
                  : entitlements?.subscriptionPlanName || 'Seller Business Plan'}
                <span className="ml-2 font-mono text-xs font-semibold text-[#1E4FD6] tabular-nums">
                  · {activeAdsCount} /{' '}
                  {monetizationSettings.freeLaunchPhase ||
                  (entitlements?.totalAllowedListings ?? 0) > 9000
                    ? 'Unlimited'
                    : entitlements?.totalAllowedListings ?? 10}{' '}
                  Live Ads
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openAddListingModal()}
                className="rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
              >
                + Add Product
              </button>
              <button
                type="button"
                onClick={() => navigateTab('stock_inventory')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3.5 py-2 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
              >
                Manage Stock
              </button>
              <button
                type="button"
                onClick={() => navigateTab('settlements')}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
              >
                Earnings &amp; Payouts
              </button>
            </div>
          </div>

          {/* Live Business KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => navigateTab('my_listings')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]"
            >
              <p className="text-xs font-medium text-[#64748B]">Product Catalogue &amp; Stock</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {myListings.length}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {activeAdsCount} active · {draftAdsCount} drafts ·{' '}
                <span className={lowOrOutStockCount > 0 ? 'font-semibold text-amber-700' : ''}>
                  {lowOrOutStockCount} low/out stock
                </span>
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigateTab('settlements')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]"
            >
              <p className="text-xs font-medium text-[#64748B]">Verified Sales Revenue</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1E4FD6] tabular-nums">
                {formatINR(earningsSummary?.grossVerifiedSalesINR ?? fallbackVerifiedSales)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                Available Balance:{' '}
                <span className="font-semibold text-[#0F233C]">
                  {formatINR(earningsSummary?.availableBalanceINR ?? 0)}
                </span>
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigateTab('inquiries')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]"
            >
              <p className="text-xs font-medium text-[#64748B]">Inquiries &amp; B2B Quotes</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {receivedInquiries.length}
                <span className="ml-2 text-xs font-semibold text-amber-700">
                  ({newInquiriesCount} new)
                </span>
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {sellerQuotations.length} total quotes · {pendingQuotesCount} awaiting response
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigateTab('orders')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]"
            >
              <p className="text-xs font-medium text-[#64748B]">Sales Orders &amp; Auctions</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {sellerOrders.length} Orders
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {sellerLots.length} auction lots · {totalViews} ad views
              </p>
            </button>
          </div>

          {lowOrOutStockCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong>{lowOrOutStockCount}</strong> product SKU(s) are at or below minimum
                  stock threshold. Update stock availability to prevent missed buyer orders.
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigateTab('stock_inventory')}
                className="rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900 whitespace-nowrap"
              >
                Open Stock Manager →
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Product Ads */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F233C]">
                  Recent Product Listings
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTab('my_listings')}
                  className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
                  Manage Catalogue
                </button>
              </div>
              {myListings.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-[#64748B]">
                    No product listings created yet. Add your first machinery or scrap listing.
                  </p>
                  <button
                    type="button"
                    onClick={() => openAddListingModal()}
                    className="mt-3 inline-flex rounded-lg bg-[#1E4FD6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#183FA8]"
                  >
                    + Add First Product
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {myListings.slice(0, 5).map((ad) => (
                    <div key={ad.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/listing/${ad.id}`}
                            className="truncate text-xs font-semibold text-[#0F233C] hover:text-[#1E4FD6]"
                          >
                            {ad.title}
                          </Link>
                          {ad.status === 'draft' && (
                            <span className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                              Draft
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {ad.listingCode} · Stock: {ad.quantity} {ad.unit} · {ad.views} views ·{' '}
                          {ad.inquiriesCount} inquiries
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-[#0F233C] tabular-nums">
                        {ad.price > 0 ? formatINR(ad.price) : 'On Request'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Buyer Inquiries & Pending Quotations */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F233C]">
                  Latest Buyer Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTab('inquiries')}
                  className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
                  Open Inbox
                </button>
              </div>
              {receivedInquiries.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  Buyers who inquire on your listings will appear here with direct phone and email.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {receivedInquiries.slice(0, 5).map((inq) => (
                    <div key={inq.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0F233C]">
                          {inq.buyerName} ({inq.buyerCompany})
                        </p>
                        <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-[#1E4FD6]">
                          {inq.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B] line-clamp-2">{inq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MY PRODUCT ADS */}
      {activeTab === 'my_listings' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Product Catalogue Management ({myListings.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Create drafts or live industrial listings, upload images and technical datasheets, adjust visibility, or convert active listings to Official E-Auctions.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openAddListingModal()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1E4FD6] px-3.5 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Add New Product</span>
              </button>
              <Link
                to="/post-ad"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
              >
                <span>Open Full Page Form</span>
              </Link>
            </div>
          </div>

          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${myListings.length})` },
                  { id: 'active', label: `Active (${activeAdsCount})` },
                  { id: 'draft', label: `Drafts (${draftAdsCount})` },
                  {
                    id: 'pending',
                    label: `Pending (${myListings.filter((l) => l.moderationStatus === 'pending').length})`,
                  },
                  {
                    id: 'paused',
                    label: `Paused (${myListings.filter((l) => l.status === 'paused').length})`,
                  },
                  {
                    id: 'sold',
                    label: `Sold (${myListings.filter((l) => l.status === 'sold').length})`,
                  },
                  {
                    id: 'rejected',
                    label: `Rejected (${myListings.filter((l) => l.moderationStatus === 'rejected').length})`,
                  },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setListingStatusFilter(st.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    listingStatusFilter === st.id
                      ? 'border-[#0F233C] bg-[#0F233C] text-white'
                      : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={listingSearch}
                onChange={(e) => setListingSearch(e.target.value)}
                placeholder="Search title, code, SKU..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filteredMyListings.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              No marketplace ads found matching this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="pb-3 font-medium">Code / SKU</th>
                    <th className="pb-3 font-medium">Product Title &amp; Assets</th>
                    <th className="pb-3 font-medium">Stock</th>
                    <th className="pb-3 text-right font-medium">Price</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredMyListings.map((ad) => {
                    const isBoostActive =
                      ad.boostedUntil && new Date(ad.boostedUntil).getTime() > Date.now();
                    const canSubmitAuction =
                      (!ad.auctionSubmissionStatus ||
                        ad.auctionSubmissionStatus === 'none' ||
                        ad.auctionSubmissionStatus === 'rejected') &&
                      (ad.moderationStatus || 'approved') === 'approved' &&
                      ad.status === 'active';
                    return (
                      <React.Fragment key={ad.id}>
                        <tr>
                          <td className="py-3 pr-3 align-top">
                            <span className="font-mono text-xs font-semibold text-[#1E4FD6]">
                              {ad.listingCode}
                            </span>
                            {ad.sku && (
                              <p className="font-mono text-[10px] text-[#64748B]">SKU: {ad.sku}</p>
                            )}
                          </td>
                          <td className="py-3 pr-4 align-top">
                            <Link
                              to={`/listing/${ad.id}`}
                              className="text-xs font-semibold text-[#0F233C] hover:text-[#1E4FD6]"
                            >
                              {ad.title}
                            </Link>
                            <p className="text-[11px] text-[#64748B] tabular-nums">
                              {ad.categoryName} · {ad.city}, {ad.state} · {ad.views} views ·{' '}
                              {ad.inquiriesCount} inquiries
                              {ad.images?.length ? ` · ${ad.images.length} photo(s)` : ''}
                              {ad.documents?.length ? ` · ${ad.documents.length} spec doc(s)` : ''}
                              {ad.expiresAt
                                ? Date.parse(ad.expiresAt) < Date.now()
                                  ? ' · Expired'
                                  : ` · Valid till ${formatDateShort(ad.expiresAt)}`
                                : ''}
                            </p>
                            {(ad.moderationStatus === 'pending' ||
                              ad.moderationStatus === 'rejected') &&
                              ad.status !== 'draft' && (
                                <p
                                  className={`mt-0.5 text-[11px] font-semibold ${
                                    ad.moderationStatus === 'rejected'
                                      ? 'text-red-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {ad.moderationStatus === 'rejected'
                                    ? `Rejected${ad.moderationNote ? `: ${ad.moderationNote}` : ''}`
                                    : 'Pending Admin Review'}
                                </p>
                              )}
                            {ad.auctionSubmissionStatus &&
                              ad.auctionSubmissionStatus !== 'none' && (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                      ad.auctionSubmissionStatus === 'published'
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                        : ad.auctionSubmissionStatus === 'rejected'
                                        ? 'border-red-200 bg-red-50 text-red-700'
                                        : 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                                    }`}
                                  >
                                    <Gavel className="h-3 w-3" />
                                    <span>
                                      E-Auction: {ad.auctionSubmissionStatus.replace(/_/g, ' ')}
                                    </span>
                                  </span>
                                  {ad.linkedAuctionId && (
                                    <Link
                                      to={`/auction/${ad.linkedAuctionId}`}
                                      className="text-[11px] font-semibold text-[#1E4FD6] hover:underline"
                                    >
                                      Open Lot ({ad.linkedAuctionCode || 'Live'}) →
                                    </Link>
                                  )}
                                </div>
                              )}
                            {(isBoostActive ||
                              ad.featured ||
                              ad.isSponsored ||
                              ad.isHomepagePromoted) && (
                              <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#1E4FD6]">
                                <TrendingUp className="h-3 w-3" />
                                <span>
                                  {ad.isSponsored
                                    ? 'Sponsored Search'
                                    : isBoostActive
                                    ? `Boosted until ${formatDateShort(ad.boostedUntil!)}`
                                    : ad.isHomepagePromoted
                                    ? 'Homepage Spotlight'
                                    : 'Featured Listing'}
                                </span>
                              </p>
                            )}
                          </td>
                          <td className="py-3 pr-3 align-top font-mono text-xs tabular-nums">
                            <span
                              className={`font-semibold ${
                                ad.quantity <= 0
                                  ? 'text-red-700'
                                  : ad.quantity <= (ad.minStockAlert ?? 2)
                                  ? 'text-amber-700'
                                  : 'text-[#0F233C]'
                              }`}
                            >
                              {ad.quantity} {ad.unit}
                            </span>
                          </td>
                          <td className="py-3 pr-3 align-top text-right font-mono text-xs font-semibold tabular-nums text-[#0F233C]">
                            {ad.price > 0 ? formatINR(ad.price) : 'On Request'}
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <span
                              className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                ad.status === 'draft'
                                  ? 'border-slate-300 bg-slate-100 text-slate-700'
                                  : ad.moderationStatus === 'rejected'
                                  ? 'border-red-200 bg-red-50 text-red-800'
                                  : ad.moderationStatus === 'pending'
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : ad.status === 'active'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : ad.status === 'sold'
                                  ? 'border-slate-300 bg-slate-100 text-slate-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                              }`}
                            >
                              {ad.status === 'draft'
                                ? 'Draft'
                                : ad.moderationStatus === 'pending'
                                ? 'Pending'
                                : ad.moderationStatus === 'rejected'
                                ? 'Rejected'
                                : ad.status}
                            </span>
                          </td>
                          <td className="py-3 align-top text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {ad.status === 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'active')}
                                  className="rounded-lg bg-[#1E4FD6] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
                                >
                                  Publish Now
                                </button>
                              )}
                              {ad.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'draft')}
                                  className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2 py-1 text-[11px] font-medium text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
                                >
                                  Move to Draft
                                </button>
                              )}
                              {canSubmitAuction && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (auctionSubmitAdId === ad.id) {
                                      setAuctionSubmitAdId(null);
                                    } else {
                                      setAuctionSubmitAdId(ad.id);
                                      setAuctionSubmitForm({
                                        auctionTypeRequested: 'Forward Auction (FA)',
                                        expectedValue: String(ad.price),
                                        note: '',
                                      });
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E4FD6]/30 bg-[#1E4FD6]/5 px-2.5 py-1 text-[11px] font-semibold text-[#1E4FD6] hover:bg-[#1E4FD6]/15 whitespace-nowrap"
                                >
                                  <Gavel className="h-3 w-3" />
                                  <span>E-Auction</span>
                                </button>
                              )}
                              {ad.status !== 'draft' && (
                                <button
                                  type="button"
                                  disabled={renewingId === ad.id}
                                  onClick={() => handleRenewAd(ad)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  <span>{renewingId === ad.id ? '...' : '+30d'}</span>
                                </button>
                              )}
                              {!monetizationSettings.freeLaunchPhase && ad.status === 'active' && (
                                <select
                                  aria-label="Promote listing"
                                  disabled={promotingListingId === ad.id}
                                  defaultValue=""
                                  onChange={async (e) => {
                                    const tier = e.target.value as
                                      | 'boost'
                                      | 'featured'
                                      | 'sponsored'
                                      | 'homepage'
                                      | '';
                                    e.target.value = '';
                                    if (!tier) return;
                                    setPromotingListingId(ad.id);
                                    try {
                                      const tx = await requestListingPromotion({
                                        listingId: ad.id,
                                        tier,
                                      });
                                      setCheckoutTarget({
                                        targetType: 'transaction',
                                        targetId: tx.id,
                                        title: `Promote ${ad.listingCode} (${tier.toUpperCase()})`,
                                      });
                                    } finally {
                                      setPromotingListingId(null);
                                    }
                                  }}
                                  className="h-7 rounded-lg border border-[#1E4FD6]/40 bg-[#1E4FD6]/5 px-2 text-[11px] font-semibold text-[#1E4FD6]"
                                >
                                  <option value="">Promote…</option>
                                  <option value="boost">
                                    Boost ({formatINR(monetizationSettings.boostToTopPriceINR ?? 499)})
                                  </option>
                                  <option value="featured">
                                    Featured ({formatINR(monetizationSettings.featuredListingPriceINR ?? 999)})
                                  </option>
                                  <option value="sponsored">
                                    Sponsored ({formatINR(monetizationSettings.sponsoredSearchPriceINR ?? 1999)})
                                  </option>
                                  <option value="homepage">
                                    Homepage ({formatINR(monetizationSettings.featuredListingPriceINR ?? 999)})
                                  </option>
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditListingModal(ad)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6] whitespace-nowrap"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>Edit</span>
                              </button>
                              {ad.status !== 'sold' && ad.status !== 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'sold')}
                                  className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-[11px] font-medium text-[#0F233C] hover:bg-[#F4F6F9] whitespace-nowrap"
                                >
                                  Mark Sold
                                </button>
                              )}
                              {ad.status === 'active' ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'paused')}
                                  className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-[11px] font-medium text-[#0F233C] hover:bg-[#F4F6F9] whitespace-nowrap"
                                >
                                  Pause
                                </button>
                              ) : ad.status !== 'draft' ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'active')}
                                  className="rounded-lg bg-[#1E4FD6] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#183FA8] whitespace-nowrap"
                                >
                                  Reactivate
                                </button>
                              ) : null}
                              {confirmDeleteId === ad.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAd(ad.id)}
                                  className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-semibold text-white whitespace-nowrap"
                                >
                                  Confirm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(ad.id)}
                                  className="inline-flex items-center rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                  aria-label="Delete listing"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        {auctionSubmitAdId === ad.id && (
                          <tr className="bg-[#F4F6F9]">
                            <td colSpan={6} className="p-4">
                              <div className="rounded-xl border border-[#1E4FD6]/25 bg-white p-4">
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold text-[#0F233C]">
                                      Submit {ad.listingCode} for Official Global E-Auction
                                    </p>
                                    <p className="text-[11px] text-[#64748B]">
                                      Your marketplace ad stays live while our Auction &amp; Catalogue desk prepares the official auction lot.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setAuctionSubmitAdId(null)}
                                    className="text-xs text-[#64748B] hover:text-[#0F233C]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                                  <div>
                                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                                      Preferred Auction Type
                                    </label>
                                    <select
                                      value={auctionSubmitForm.auctionTypeRequested}
                                      onChange={(e) =>
                                        setAuctionSubmitForm((prev) => ({
                                          ...prev,
                                          auctionTypeRequested: e.target.value,
                                        }))
                                      }
                                      className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs"
                                    >
                                      <option value="Forward Auction (FA)">Forward Auction (FA)</option>
                                      <option value="Reverse Auction (RA)">Reverse Auction (RA)</option>
                                      <option value="Industrial Scrap Auction">Industrial Scrap Auction</option>
                                      <option value="Machinery Auction">Machinery Auction</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                                      Expected Reserve (INR)
                                    </label>
                                    <input
                                      type="text"
                                      value={auctionSubmitForm.expectedValue}
                                      onChange={(e) =>
                                        setAuctionSubmitForm((prev) => ({
                                          ...prev,
                                          expectedValue: e.target.value,
                                        }))
                                      }
                                      className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 font-mono text-xs"
                                    />
                                  </div>
                                  <div className="sm:col-span-2 flex flex-col justify-end gap-2 sm:flex-row sm:items-end">
                                    <div className="flex-1">
                                      <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                                        Inspection / Lot Notes
                                      </label>
                                      <input
                                        type="text"
                                        value={auctionSubmitForm.note}
                                        onChange={(e) =>
                                          setAuctionSubmitForm((prev) => ({
                                            ...prev,
                                            note: e.target.value,
                                          }))
                                        }
                                        placeholder="Inspection timings, lifting terms..."
                                        className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      disabled={auctionSubmittingId === ad.id}
                                      onClick={() => handleSubmitListingForAuction(ad)}
                                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0F233C] px-4 text-xs font-semibold text-white hover:bg-[#1E4FD6] disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Gavel className="h-3.5 w-3.5" />
                                      <span>
                                        {auctionSubmittingId === ad.id
                                          ? 'Submitting...'
                                          : 'Send to E-Auction Desk'}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* STOCK & INVENTORY MANAGEMENT */}
      {activeTab === 'stock_inventory' && (
        <SellerInventoryPanel
          listings={myListings}
          onUpdateListing={async (id, updates) => {
            const updated = await updateListing(id, updates);
            setCreatedNotice(`Stock updated for "${updated.title}".`);
            return updated;
          }}
          onOpenEditModal={openEditListingModal}
          onOpenAddModal={() => openAddListingModal()}
        />
      )}

      {/* BULK UPLOAD */}
      {activeTab === 'bulk_upload' && (
        <BulkUploadTool
          onPublished={(count) => {
            setCreatedNotice(`Bulk uploaded ${count} product listing(s) live for ₹0.`);
            navigateTab('my_listings');
          }}
        />
      )}

      {/* BUYER INQUIRIES */}
      {activeTab === 'inquiries' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Buyer Inquiries Inbox ({receivedInquiries.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Respond directly to buyer inquiries by message, phone, or email and maintain shared follow-up records.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'new', 'replied', 'closed'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setInquiryStatusFilter(s)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize ${
                      inquiryStatusFilter === s
                        ? 'border-[#0F233C] bg-[#0F233C] text-white'
                        : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={inquirySearch}
                  onChange={(e) => setInquirySearch(e.target.value)}
                  placeholder="Search buyer or product..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs"
                />
              </div>
            </div>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              No buyer inquiries match your filter. Ensure your ads have clear photos and specs!
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F4F6F9] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#1E4FD6]">
                          {inq.listingCode}
                        </span>
                        <Link
                          to={`/listing/${inq.listingId}`}
                          className="text-sm font-bold text-[#0F233C] hover:text-[#1E4FD6]"
                        >
                          {inq.listingTitle}
                        </Link>
                      </div>
                      <p className="mt-1 text-xs text-[#475569]">
                        <strong>From:</strong> {inq.buyerName} · {inq.buyerCompany} ·{' '}
                        {formatDateTime(inq.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inq.status === 'new'
                          ? 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                          : inq.status === 'closed'
                          ? 'border-slate-300 bg-slate-100 text-slate-700'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>

                  <p className="rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A]">
                    {inq.message}
                    {inq.quantityRequired ? ` — Qty Needed: ${inq.quantityRequired}` : ''}
                    {inq.offerPrice ? ` — Offer: ${formatINR(inq.offerPrice)}` : ''}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${inq.buyerPhone.replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                      >
                        <PhoneCall className="h-3.5 w-3.5 text-[#1E4FD6]" />
                        <span>Call {inq.buyerPhone}</span>
                      </a>
                      <a
                        href={`mailto:${inq.buyerEmail}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#1E4FD6]" />
                        <span>Email {inq.buyerEmail}</span>
                      </a>
                    </div>
                    {inq.status !== 'closed' && (
                      <button
                        type="button"
                        disabled={replySendingId === inq.id}
                        onClick={() =>
                          handleReplyInquiry(
                            inq.id,
                            'closed',
                            inq.replyMessage || 'Marked closed by seller after discussion.'
                          )
                        }
                        className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#64748B] hover:border-slate-400 hover:text-[#0F233C]"
                      >
                        Mark Closed
                      </button>
                    )}
                  </div>

                  {inq.replyMessage && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <strong>Your Reply:</strong> {inq.replyMessage}
                    </div>
                  )}

                  {inq.followUps && inq.followUps.length > 0 && (
                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Shared Follow-Up Activity ({inq.followUps.length})
                      </p>
                      {inq.followUps.map((fu) => (
                        <div
                          key={fu.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E2E8F0] pt-1.5 text-xs text-[#0F172A] first:border-t-0 first:pt-0"
                        >
                          <span>
                            <strong className="text-[#0F233C]">{fu.actorName}</strong> (
                            {fu.actorRole.replace(/_/g, ' ')}): {fu.note}
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                            {formatDateTime(fu.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={replyDrafts[inq.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                      }
                      placeholder="Write a quote or inspection availability reply..."
                      className="h-9 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={replySendingId === inq.id || !(replyDrafts[inq.id] || '').trim()}
                      onClick={() => handleReplyInquiry(inq.id, 'replied')}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0F233C] px-4 text-xs font-semibold text-white hover:bg-[#1E4FD6] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{replySendingId === inq.id ? 'Sending...' : 'Send Reply'}</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={followUpDrafts[inq.id] || ''}
                      onChange={(e) =>
                        setFollowUpDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                      }
                      placeholder="Log call or site inspection follow-up note..."
                      className="h-8 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={
                        followUpSavingId === inq.id ||
                        (followUpDrafts[inq.id] || '').trim().length < 2
                      }
                      onClick={() => handleAddEnquiryFollowUp(inq.id)}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6] disabled:opacity-50 whitespace-nowrap"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      <span>{followUpSavingId === inq.id ? 'Logging...' : 'Log Follow-Up'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* B2B QUOTATIONS (SEND + REVISE + LIVE GST PREVIEW) */}
      {activeTab === 'quotations' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                B2B Quotations &amp; Revisions ({sellerQuotations.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Issue formal GST-compliant quotations or revise pricing, GST %, validity, and delivery terms for active buyer RFQs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'requested', 'quoted', 'accepted', 'declined'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setQuoteStatusFilter(st)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize ${
                      quoteStatusFilter === st
                        ? 'border-[#0F233C] bg-[#0F233C] text-white'
                        : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  placeholder="Search quote or buyer..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs"
                />
              </div>
            </div>
          </div>

          {filteredQuotations.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748B]">
              No quotation requests match this filter.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredQuotations.map((q) => {
                const draft = quoteDrafts[q.id] || {
                  quotedUnitPrice: String(q.quotedUnitPrice || q.requestedPrice || ''),
                  gstPercent: String(q.gstPercent ?? 18),
                  validityDays: String(q.validityDays ?? 15),
                  deliveryTerms: q.deliveryTerms || 'Ex-Works Plant',
                  sellerNotes: q.sellerNotes || '',
                };
                const qtyNum = parseFloat(String(q.quantity).replace(/[^\d.]/g, '')) || 1;
                const unitPriceNum = Number(draft.quotedUnitPrice || 0);
                const gstPctNum = Number(draft.gstPercent || 18);
                const estTotal =
                  unitPriceNum > 0
                    ? Math.round(unitPriceNum * qtyNum * (1 + gstPctNum / 100))
                    : 0;
                const isEditingForm = q.status === 'requested' || revisingQuoteId === q.id;

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F4F6F9] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#1E4FD6]">
                          {q.quoteCode} · {q.listingCode}
                        </span>
                        <p className="text-sm font-bold text-[#0F233C]">{q.listingTitle}</p>
                        <p className="text-xs text-[#64748B]">
                          Buyer: {q.buyerName} ({q.buyerCompany}) · {q.buyerPhone} · Qty:{' '}
                          <span className="font-mono font-semibold text-[#0F233C]">
                            {q.quantity}
                          </span>
                          {q.requestedPrice
                            ? ` · Buyer Target: ${formatINR(q.requestedPrice)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {q.status === 'quoted' && revisingQuoteId !== q.id && (
                          <button
                            type="button"
                            onClick={() => setRevisingQuoteId(q.id)}
                            className="rounded-lg border border-[#1E4FD6]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1E4FD6] hover:bg-blue-50"
                          >
                            Revise Quote
                          </button>
                        )}
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                            q.status === 'accepted'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : q.status === 'declined'
                              ? 'border-red-200 bg-red-50 text-red-700'
                              : q.status === 'quoted'
                              ? 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {q.status}
                        </span>
                      </div>
                    </div>

                    {q.buyerNotes && (
                      <p className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A]">
                        <strong>Buyer Notes:</strong> {q.buyerNotes}
                      </p>
                    )}

                    {q.status !== 'requested' && revisingQuoteId !== q.id && q.quotedUnitPrice && (
                      <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs sm:grid-cols-4">
                        <div>
                          <span className="text-[11px] text-[#64748B]">Quoted Unit Rate</span>
                          <p className="font-mono font-bold text-[#0F233C] tabular-nums">
                            {formatINR(q.quotedUnitPrice)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#64748B]">GST &amp; Validity</span>
                          <p className="font-mono font-semibold text-[#0F233C] tabular-nums">
                            {q.gstPercent ?? 18}% GST · {q.validityDays ?? 15} Days
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#64748B]">Delivery Terms</span>
                          <p className="font-semibold text-[#0F233C]">
                            {q.deliveryTerms || 'Ex-Works'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#64748B]">Seller Notes</span>
                          <p className="text-[#475569] truncate">{q.sellerNotes || 'Standard'}</p>
                        </div>
                      </div>
                    )}

                    {isEditingForm && (
                      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:grid-cols-4">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748B]">
                            Unit Price (₹) *
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draft.quotedUnitPrice}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, quotedUnitPrice: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748B]">
                            GST %
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={28}
                            value={draft.gstPercent}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, gstPercent: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748B]">
                            Validity (Days)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draft.validityDays}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, validityDays: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748B]">
                            Delivery Terms
                          </label>
                          <input
                            type="text"
                            value={draft.deliveryTerms}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, deliveryTerms: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F4F6F9] px-3 py-2 text-xs">
                          <span className="text-[#64748B]">
                            Estimated Buyer Total (Qty {qtyNum} + {gstPctNum}% GST):
                          </span>
                          <span className="font-mono font-bold text-[#0F233C] tabular-nums">
                            {estTotal > 0 ? formatINR(estTotal) : 'Enter unit price'}
                          </span>
                        </div>
                        <div className="sm:col-span-4 flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={draft.sellerNotes}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, sellerNotes: e.target.value },
                              }))
                            }
                            placeholder="Loading terms, test certificates, payment terms..."
                            className="h-9 flex-1 rounded-lg border border-[#E2E8F0] px-3 text-xs"
                          />
                          <button
                            type="button"
                            disabled={quoteSubmittingId === q.id || !Number(draft.quotedUnitPrice)}
                            onClick={() => handleSendQuote(q.id, 'quoted')}
                            className="h-9 rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white hover:bg-[#183FA8] disabled:opacity-50 whitespace-nowrap"
                          >
                            {quoteSubmittingId === q.id
                              ? 'Sending...'
                              : q.status === 'quoted'
                              ? 'Save Revised Quote'
                              : 'Send Official Quote'}
                          </button>
                          {revisingQuoteId === q.id ? (
                            <button
                              type="button"
                              onClick={() => setRevisingQuoteId(null)}
                              className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-xs font-semibold text-[#64748B]"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={quoteSubmittingId === q.id}
                              onClick={() => handleSendQuote(q.id, 'declined')}
                              className="h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Decline
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BUYER RFQS */}
      {activeTab === 'buyer_rfqs' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Live Buyer Purchase Requirements ({openRequirements.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Verified buyers actively sourcing scrap, metals, and industrial machinery. Create matching stock directly from any RFQ.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={rfqSearch}
                  onChange={(e) => setRfqSearch(e.target.value)}
                  placeholder="Search RFQs..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs"
                />
              </div>
              <select
                value={rfqCategoryFilter}
                onChange={(e) => setRfqCategoryFilter(e.target.value)}
                className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs font-semibold text-[#0F233C]"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {openRequirements
              .filter((r) => {
                if (rfqCategoryFilter !== 'all' && r.categorySlug !== rfqCategoryFilter)
                  return false;
                const q = rfqSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  r.title.toLowerCase().includes(q) ||
                  r.reqCode.toLowerCase().includes(q) ||
                  r.buyerCompany.toLowerCase().includes(q) ||
                  r.city.toLowerCase().includes(q)
                );
              })
              .map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F4F6F9] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-[#1E4FD6]">
                      {req.reqCode} · {req.categoryName}
                    </span>
                    <h3 className="mt-0.5 text-sm font-bold text-[#0F233C]">{req.title}</h3>
                    <p className="mt-1 text-xs text-[#64748B]">{req.description}</p>
                    <p className="mt-1.5 text-xs font-medium text-[#0F172A]">
                      Buyer: {req.buyerCompany} · Qty: {req.quantity} {req.unit}
                      {req.targetBudget ? ` · Target: ${req.targetBudget}` : ''} · {req.city},{' '}
                      {req.state}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openAddListingModal({
                          title: req.title,
                          categorySlug: req.categorySlug,
                          quantity: parseFloat(req.quantity) || 1,
                          unit: req.unit,
                          city: user?.city || req.city,
                          state: user?.state || req.state,
                          description: `Supply matching ${req.reqCode}: ${req.description}`,
                        })
                      }
                      className="rounded-lg bg-[#0F233C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E4FD6] whitespace-nowrap"
                    >
                      List Matching Stock
                    </button>
                  </div>
                </div>
              ))}
            {openRequirements.length === 0 && (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No open buyer RFQs matching this filter currently.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ORDERS & PRICE OFFERS */}
      {activeTab === 'orders' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Incoming Sales Orders &amp; Price Offers ({sellerOrders.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Accept or counter buyer Buy Now, Negotiate Price, and Bulk Orders, manage dispatch stages, and export GST sale slips.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'negotiating', label: 'Negotiating' },
                    { id: 'pending_payment', label: 'Awaiting Pay' },
                    { id: 'verified', label: 'Paid / Verified' },
                    { id: 'dispatched', label: 'Dispatched' },
                    { id: 'completed', label: 'Completed' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setOrderStatusFilter(st.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      orderStatusFilter === st.id
                        ? 'border-[#0F233C] bg-[#0F233C] text-white'
                        : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order or buyer..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs"
                />
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#64748B]">
              No Buy Now, Negotiated, or Bulk Order requests match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const draft = orderCounterDrafts[order.id] || {
                  priceINR: String(order.agreedUnitPriceINR),
                  note: '',
                };
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F4F6F9] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#1E4FD6]">
                          {order.orderCode} · {order.orderType.replace(/_/g, ' ').toUpperCase()}
                        </span>
                        <h3 className="mt-0.5 text-sm font-bold text-[#0F233C]">
                          {order.listingTitle}
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          Buyer: {order.buyerName} ({order.buyerCompany}) · {order.buyerPhone} ·
                          Qty: {order.quantity} {order.unit}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Delivery Address: {order.deliveryAddress}
                          {order.inspectionRequested ? ' · Pre-dispatch Inspection Requested' : ''}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              downloadTextFile(
                                `${order.orderCode}-seller-gst-slip.txt`,
                                generateOrderChallanText(
                                  order,
                                  user?.companyName || order.sellerCompany
                                )
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                          >
                            <Download className="h-3 w-3" />
                            <span>GST Slip</span>
                          </button>
                          <span className="inline-block rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold uppercase text-[#0F233C]">
                            {order.orderStatus.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold uppercase text-[#64748B]">
                          Payment: {order.paymentStatus.replace(/_/g, ' ')}
                          {order.paymentRef ? ` · UTR ${order.paymentRef}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[11px] text-[#64748B]">Asking Rate</span>
                        <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(order.askingUnitPriceINR)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#64748B]">Agreed / Offer Rate</span>
                        <p className="font-mono font-bold text-[#1E4FD6] tabular-nums">
                          {formatINR(order.agreedUnitPriceINR)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#64748B]">Taxable Subtotal</span>
                        <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(order.subtotalINR)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#64748B]">
                          Total (Incl. {order.gstPercent}% GST)
                        </span>
                        <p className="font-mono font-bold text-[#0F233C] tabular-nums">
                          {formatINR(order.grandTotalINR)}
                        </p>
                      </div>
                    </div>

                    {order.orderStatus === 'negotiating' && (
                      <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 space-y-2.5">
                        <p className="text-xs font-bold text-[#0F233C]">
                          Respond to Buyer Price Proposal
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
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
                            placeholder="Counter rate (₹)"
                            className="h-9 w-36 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 font-mono text-xs"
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
                            placeholder="Counter terms or loading schedule..."
                            className="h-9 flex-1 min-w-[160px] rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={orderActionId === order.id}
                            onClick={async () => {
                              setOrderActionId(order.id);
                              try {
                                await negotiateOrder(order.id, { action: 'accept' });
                                setCreatedNotice(
                                  `Accepted buyer offer for ${order.orderCode}. Buyer notified to settle payment.`
                                );
                              } finally {
                                setOrderActionId(null);
                              }
                            }}
                            className="h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                          >
                            Accept Offer
                          </button>
                          <button
                            type="button"
                            disabled={orderActionId === order.id}
                            onClick={async () => {
                              setOrderActionId(order.id);
                              try {
                                await negotiateOrder(order.id, {
                                  action: 'counter',
                                  priceINR: Number(draft.priceINR) || order.agreedUnitPriceINR,
                                  note: draft.note || 'Seller counter-offer rate',
                                });
                                setCreatedNotice(`Counter-offer sent for ${order.orderCode}.`);
                              } finally {
                                setOrderActionId(null);
                              }
                            }}
                            className="h-9 rounded-lg bg-[#0F233C] px-3 text-xs font-semibold text-white hover:bg-[#1E4FD6] whitespace-nowrap"
                          >
                            Send Counter
                          </button>
                          <button
                            type="button"
                            disabled={orderActionId === order.id}
                            onClick={async () => {
                              setOrderActionId(order.id);
                              try {
                                await negotiateOrder(order.id, { action: 'reject' });
                                setCreatedNotice(`Offer rejected for ${order.orderCode}.`);
                              } finally {
                                setOrderActionId(null);
                              }
                            }}
                            className="h-9 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    )}

                    {order.paymentStatus === 'verified' && order.orderStatus !== 'completed' && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <span className="text-xs font-bold text-emerald-900">
                          Settlement Verified — Dispatch Stage:
                        </span>
                        <input
                          type="text"
                          value={orderTrackingNotes[order.id] || ''}
                          onChange={(e) =>
                            setOrderTrackingNotes((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          placeholder="Vehicle no, weighbridge slip, or LR number..."
                          className="h-8 flex-1 min-w-[180px] rounded-lg border border-emerald-300 bg-white px-2.5 text-xs"
                        />
                        {(
                          [
                            { status: 'inspection_scheduled', label: 'Inspection Scheduled' },
                            { status: 'dispatched', label: 'Mark Dispatched' },
                            { status: 'delivered', label: 'Mark Delivered' },
                            { status: 'completed', label: 'Complete Order' },
                          ] as { status: ListingOrderStatus; label: string }[]
                        ).map((step) => (
                          <button
                            key={step.status}
                            type="button"
                            onClick={async () => {
                              await updateOrderStatus(order.id, {
                                orderStatus: step.status,
                                note: orderTrackingNotes[order.id] || step.label,
                              });
                              loadSellerEarnings();
                              setCreatedNotice(
                                `Order ${order.orderCode} updated to ${step.label}.`
                              );
                            }}
                            className="h-8 rounded-lg bg-[#0F233C] px-2.5 text-[11px] font-semibold text-white hover:bg-[#1E4FD6] whitespace-nowrap"
                          >
                            {step.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* AUCTION LEADS */}
      {activeTab === 'auction_leads' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Sell Through Global E-Auction Mandates ({myAuctionLeads.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Track liquidation mandates submitted to Global E-Auction Pvt. Ltd.
              </p>
            </div>
            <Link
              to="/sell-through-global"
              className="rounded-lg bg-[#1E4FD6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#183FA8]"
            >
              Submit New Asset Mandate
            </Link>
          </div>
          {myAuctionLeads.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#64748B]">
              No managed auction mandates submitted under your account yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {myAuctionLeads.map((lead) => (
                <div key={lead.id} className="py-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#1E4FD6]">
                      {lead.leadCode} · {lead.materialCategory}
                    </span>
                    <span className="font-bold uppercase text-[#0F233C]">
                      {lead.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-[#0F172A]">{lead.materialDescription}</p>
                  <p className="mt-1 text-[#64748B]">
                    Qty: {lead.estimatedQuantity} {lead.unit} · {lead.location} · Submitted{' '}
                    {formatDateTime(lead.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REQUEST OFFICIAL E-AUCTION LOT */}
      {activeTab === 'add_asset' && (
        <div className="max-w-3xl rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <span className="inline-block rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4FD6]">
            Official Global E-Auction Service
          </span>
          <h2 className="mt-2 font-display text-xl font-bold text-[#0F233C]">
            Submit Official E-Auction Lot Mandate
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Submit high-value plant, scrap, or machinery lots for an audited Forward, Reverse, or Rank e-auction with EMD protection.
          </p>

          <form onSubmit={handleCreateAsset} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Asset / Lot Title *
                </label>
                <input
                  type="text"
                  required
                  value={newAsset.title}
                  onChange={(e) => setNewAsset({ ...newAsset, title: e.target.value })}
                  placeholder="e.g. DMG Mori CTX 310 CNC Lathe or 20 MT Brass Scrap"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Category</label>
                <select
                  value={newAsset.categorySlug}
                  onChange={(e) => setNewAsset({ ...newAsset, categorySlug: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Auction Format &amp; Service Fee
                </label>
                <select
                  value={newAsset.auctionFormat}
                  onChange={(e) =>
                    setNewAsset({
                      ...newAsset,
                      auctionFormat: e.target.value as AuctionFormat,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="Forward Auction (FA)">
                    Forward Auction ({monetizationSettings.forwardAuctionFeePercent ?? 2.5}% fee +{' '}
                    {formatINR(monetizationSettings.auctionListingSetupFeeINR ?? 2500)} setup)
                  </option>
                  <option value="Reverse Auction (RA)">
                    Reverse Auction ({monetizationSettings.reverseAuctionFeePercent ?? 1.5}% fee +{' '}
                    {formatINR(monetizationSettings.auctionListingSetupFeeINR ?? 2500)} setup)
                  </option>
                  <option value="Rank Auction">
                    Rank / Industrial Scrap ({monetizationSettings.scrapAuctionFeePercent ?? 2}% fee)
                  </option>
                  <option value="Sealed E-Tender">
                    Machinery Sealed Tender ({monetizationSettings.machineryAuctionFeePercent ?? 3}% fee)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">HSN Code</label>
                <input
                  type="text"
                  value={newAsset.hsnCode}
                  onChange={(e) => setNewAsset({ ...newAsset, hsnCode: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={newAsset.quantity}
                  onChange={(e) => setNewAsset({ ...newAsset, quantity: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Unit</label>
                <select
                  value={newAsset.unit}
                  onChange={(e) => setNewAsset({ ...newAsset, unit: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="Unit">Unit</option>
                  <option value="MT">MT (Metric Ton)</option>
                  <option value="Set">Set</option>
                  <option value="Lot">Composite Lot</option>
                  <option value="Sq.Mtr">Sq.Mtr</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Starting Reserve Price (INR)
                </label>
                <input
                  type="number"
                  value={newAsset.startingPrice}
                  onChange={(e) => setNewAsset({ ...newAsset, startingPrice: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Pre-Bid EMD (INR)
                </label>
                <input
                  type="number"
                  value={newAsset.preBidEmd}
                  onChange={(e) => setNewAsset({ ...newAsset, preBidEmd: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Plant / Yard Location
                </label>
                <input
                  type="text"
                  value={newAsset.location}
                  onChange={(e) => setNewAsset({ ...newAsset, location: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Material Description &amp; Condition *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newAsset.description}
                  onChange={(e) => setNewAsset({ ...newAsset, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#0F233C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4FD6]"
            >
              Submit to Official Auction Queue
            </button>
          </form>
        </div>
      )}

      {/* OFFICIAL AUCTION LOTS */}
      {(activeTab === 'inventory' || activeTab === 'active' || activeTab === 'upcoming') && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#0F233C]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
            <button
              type="button"
              onClick={() => navigateTab('add_asset')}
              className="rounded-lg bg-[#0F233C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E4FD6]"
            >
              + Request New Auction Lot
            </button>
          </div>
          {(activeTab === 'active'
            ? activeLots
            : activeTab === 'upcoming'
            ? upcomingLots
            : sellerLots
          ).length === 0 ? (
            <p className="py-10 text-center text-xs text-[#64748B]">
              No official auction lots assigned to your seller account yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="pb-3 font-medium">Code</th>
                    <th className="pb-3 font-medium">Asset</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Reserve / Bid</th>
                    <th className="pb-3 text-right font-medium">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {(activeTab === 'active'
                    ? activeLots
                    : activeTab === 'upcoming'
                    ? upcomingLots
                    : sellerLots
                  ).map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-mono text-xs font-semibold text-[#1E4FD6]">
                        {lot.auctionCode}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#0F233C]">{lot.title}</td>
                      <td className="py-3 text-xs text-[#64748B]">{lot.categoryName}</td>
                      <td className="py-3 text-xs capitalize text-[#0F172A]">
                        {lot.status.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#0F233C]">
                        {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'On Request'}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/auction/${lot.id}`}
                          className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6]"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* BIDDER ACTIVITY */}
      {activeTab === 'bidders' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F233C]">
              Registered Bidders &amp; Official Bid Activity
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Monitor EMD-qualified bidders and real-time highest bid progression across your assigned e-auction lots.
            </p>
          </div>
          {sellerLots.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#64748B]">
              No auction lots assigned to display bidder activity.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="pb-3 font-medium">Lot Code</th>
                    <th className="pb-3 font-medium">Asset</th>
                    <th className="pb-3 text-right font-medium">EMD Verified Bidders</th>
                    <th className="pb-3 text-right font-medium">Total Bids</th>
                    <th className="pb-3 text-right font-medium">H1 Bid</th>
                    <th className="pb-3 text-right font-medium">Auction Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {sellerLots.map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-mono text-xs font-semibold text-[#1E4FD6]">
                        {lot.auctionCode}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#0F233C]">{lot.title}</td>
                      <td className="py-3 text-right font-mono text-xs tabular-nums">
                        {lot.registeredBidders}
                      </td>
                      <td className="py-3 text-right font-mono text-xs tabular-nums">
                        {lot.totalBids}
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#0F233C]">
                        {formatINR(lot.currentBid)}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/auction/${lot.id}`}
                          className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F233C]">
              Marketplace Engagement &amp; Conversion Analytics
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Product views, inquiry conversion, and official auction traction across your active portfolio.
            </p>
          </div>
          {myListings.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#64748B]">
              Add listings to track product views and inquiry rates.
            </p>
          ) : (
            <div className="space-y-4">
              {myListings.slice(0, 8).map((ad) => (
                <div key={ad.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-[#0F233C]">
                      <span className="font-mono text-[#1E4FD6]">{ad.listingCode}</span> · {ad.title}
                    </span>
                    <span className="ml-4 shrink-0 font-mono font-semibold text-[#0F233C] tabular-nums">
                      {ad.views} views · {ad.inquiriesCount} inquiries
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded bg-[#F4F6F9]">
                    <div
                      className="h-full rounded bg-[#1E4FD6]"
                      style={{ width: `${Math.min(100, Math.max(8, ad.views))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS CSV */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  Product Stock &amp; Catalogue CSV Export
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Export all your marketplace listings, SKUs, stock counts, views, and pricing in CSV format.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'seller-product-catalogue.csv',
                    exportListingsCSV(myListings),
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E4FD6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#183FA8]"
              >
                <Download className="h-4 w-4" />
                <span>Export Product CSV</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  Official Auction Lots CSV Export
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Export your official auction lots, pricing, bid counts, and status metrics.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'seller-auction-report.csv',
                    exportSalesReportCSV(sellerLots),
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F233C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E4FD6]"
              >
                <Download className="h-4 w-4" />
                <span>Export Auction CSV</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EARNINGS, BANK & PAYOUTS */}
      {activeTab === 'settlements' && (
        <SellerSettlementsPanel
          myInvoices={myInvoices}
          onSettlePlatformInvoice={(tx) =>
            setCheckoutTarget({
              targetType: 'transaction',
              targetId: tx.id,
              title: `${tx.invoiceNo} · ${tx.description}`,
            })
          }
        />
      )}

      {/* DOCUMENTS, GST INVOICES & CATALOGUES */}
      {activeTab === 'documents' && (
        <SellerDocumentsPanel
          sellerListings={myListings}
          sellerOrders={sellerOrders}
          sellerAuctions={sellerLots}
          myInvoices={myInvoices}
          onOpenKycUpload={() => navigateTab('verification')}
          onSettlePlatformInvoice={(inv) =>
            setCheckoutTarget({
              targetType: 'transaction',
              targetId: inv.id,
              title: `${inv.invoiceNo} · ${inv.description}`,
            })
          }
        />
      )}

      {/* PLANS & AD CAMPAIGNS */}
      {activeTab === 'plans' && monetizationSettings.freeLaunchPhase && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Launch Phase Policy
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#0F233C]">
            100% Free Seller Listings &amp; Zero Commission
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            During our launch phase, product ads, photo/datasheet uploads, bulk Excel imports, and buyer inquiry management carry zero listing fees.
          </p>
        </div>
      )}

      {activeTab === 'plans' && !monetizationSettings.freeLaunchPhase && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Current Account Package &amp; Quota
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F233C]">
                  {entitlements?.subscriptionPlanName ||
                    user?.subscriptionPlanName ||
                    'Free Seller Plan'}
                </h2>
                {entitlements && (
                  <p className="mt-1 text-xs text-[#64748B]">
                    Active Listings: {entitlements.activeListingsCount} /{' '}
                    {entitlements.totalAllowedListings > 9000
                      ? 'Unlimited'
                      : entitlements.totalAllowedListings}
                    {entitlements.extraListingCredits > 0
                      ? ` · Extra Credits: ${entitlements.extraListingCredits}`
                      : ''}
                    {entitlements.membershipExpiresAt
                      ? ` · Expires: ${formatDateShort(entitlements.membershipExpiresAt)}`
                      : ''}
                  </p>
                )}
              </div>
              <Link
                to="/pricing"
                className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#1E4FD6] hover:border-[#1E4FD6]"
              >
                View Full Pricing Matrix
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {plans
              .filter((p) => p.isActive && p.planCategory !== 'buyer_membership')
              .map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5"
                >
                  <div>
                    <p className="font-mono text-[11px] font-bold text-[#64748B]">{plan.code}</p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#0F233C]">
                      {plan.name}
                    </h3>
                    <p className="mt-2 font-mono text-xl font-extrabold text-[#1E4FD6] tabular-nums">
                      {plan.priceMonthlyINR === 0 ? '₹0' : formatINR(plan.priceMonthlyINR)}
                      <span className="ml-1 font-sans text-xs font-normal text-[#64748B]">
                        / {plan.billingLabel}
                      </span>
                    </p>
                    <p className="mt-2 text-xs text-[#64748B]">{plan.tagline}</p>
                  </div>
                  <button
                    type="button"
                    disabled={planRequestingId === plan.id}
                    onClick={async () => {
                      setPlanRequestingId(plan.id);
                      try {
                        const createdReq = await requestPlanActivation(plan.id);
                        if (plan.priceMonthlyINR === 0) {
                          setCreatedNotice(`Plan "${plan.name}" activated immediately.`);
                        } else if (createdReq.revenueTransactionId) {
                          setCheckoutTarget({
                            targetType: 'transaction',
                            targetId: createdReq.revenueTransactionId,
                            title: `${plan.name} (${plan.code})`,
                          });
                        } else {
                          setCheckoutTarget({
                            targetType: 'plan',
                            targetId: plan.id,
                            title: `${plan.name} (${plan.code})`,
                          });
                        }
                      } finally {
                        setPlanRequestingId(null);
                      }
                    }}
                    className="mt-4 h-9 w-full rounded-lg bg-[#0F233C] text-xs font-semibold text-white hover:bg-[#1E4FD6] disabled:opacity-60"
                  >
                    {planRequestingId === plan.id
                      ? 'Preparing Checkout...'
                      : plan.priceMonthlyINR === 0
                      ? 'Activate Free Plan'
                      : 'Subscribe & Pay GST Invoice'}
                  </button>
                </div>
              ))}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#1E4FD6]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0F233C]">
                  Launch Industrial Banner / Category Sponsored Ad Campaign
                </h3>
                <p className="text-xs text-[#64748B]">
                  Promote your brand on Homepage Banners, Category Sponsorship slots, or Featured Company Profiles.
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!adForm.headline.trim()) return;
                setAdSubmitting(true);
                try {
                  const res = await createAdCampaign({
                    placement: adForm.placement,
                    categorySlug: adForm.categorySlug || undefined,
                    headline: adForm.headline.trim(),
                    subheadline: adForm.subheadline.trim() || undefined,
                    targetUrl: adForm.targetUrl.trim() || '/marketplace',
                    durationDays: Number(adForm.durationDays) || 14,
                    autoRenew: adForm.autoRenew,
                  });
                  setAdForm({ ...adForm, headline: '', subheadline: '' });
                  setCheckoutTarget({
                    targetType: 'transaction',
                    targetId: res.transaction.id,
                    title: `Ad Campaign ${res.campaign.campaignCode}`,
                  });
                } finally {
                  setAdSubmitting(false);
                }
              }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              <div>
                <label className="block text-[11px] font-semibold text-[#0F233C]">
                  Ad Placement
                </label>
                <select
                  value={adForm.placement}
                  onChange={(e) =>
                    setAdForm({ ...adForm, placement: e.target.value as AdPlacement })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs"
                >
                  <option value="homepage_banner">Homepage Corporate Banner</option>
                  <option value="category_sponsored">Sponsored Category Placement</option>
                  <option value="featured_company_profile">Featured Company Profile</option>
                  <option value="procurement_spotlight">Procurement Spotlight</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#0F233C]">
                  Target Category (Optional)
                </label>
                <select
                  value={adForm.categorySlug}
                  onChange={(e) => setAdForm({ ...adForm, categorySlug: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#0F233C]">
                  Campaign Headline *
                </label>
                <input
                  type="text"
                  required
                  value={adForm.headline}
                  onChange={(e) => setAdForm({ ...adForm, headline: e.target.value })}
                  placeholder="e.g. Ready CNC & Steel Mill Stock"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#0F233C]">
                  Supporting Copy &amp; Target Link
                </label>
                <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={adForm.subheadline}
                    onChange={(e) => setAdForm({ ...adForm, subheadline: e.target.value })}
                    placeholder="ISO Certified Plant · GST Invoice"
                    className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={adForm.targetUrl}
                    onChange={(e) => setAdForm({ ...adForm, targetUrl: e.target.value })}
                    placeholder="/marketplace"
                    className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={adSubmitting}
                  className="h-9 w-full rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white hover:bg-[#183FA8] disabled:opacity-60"
                >
                  {adSubmitting ? 'Creating...' : 'Launch Ad & Pay GST'}
                </button>
              </div>
            </form>

            {myAdCampaigns.length > 0 && (
              <div className="border-t border-[#E2E8F0] pt-4">
                <p className="mb-2 text-xs font-bold text-[#0F233C]">
                  My Ad Campaigns ({myAdCampaigns.length})
                </p>
                <div className="divide-y divide-[#E2E8F0]">
                  {myAdCampaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#1E4FD6]">
                          {camp.campaignCode}
                        </span>{' '}
                        · <strong>{camp.headline}</strong>
                        <p className="text-[11px] text-[#64748B]">
                          {camp.placement.replace(/_/g, ' ')} · {camp.impressions} impressions ·{' '}
                          {camp.clicks} clicks
                        </p>
                      </div>
                      <span className="font-bold uppercase text-[#0F233C]">
                        {camp.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="mb-3 font-display text-base font-bold text-[#0F233C]">
              Commercial GST Invoices &amp; Subscriptions ({myInvoices.length})
            </h3>
            {myInvoices.length === 0 ? (
              <p className="py-4 text-xs text-[#64748B]">
                No paid subscription, promotion, or ad invoices generated yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="pb-2 font-medium">Invoice No</th>
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 font-medium">UTR / Gateway</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 text-right font-medium">Total (Incl. GST)</th>
                      <th className="pb-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {myInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 font-mono font-semibold text-[#1E4FD6]">
                          {inv.invoiceNo}
                        </td>
                        <td className="py-2.5 pr-3 text-[#0F172A]">{inv.description}</td>
                        <td className="py-2.5 font-mono text-[#64748B]">
                          {inv.utrNumber || inv.gatewayPaymentId || inv.paymentMethod}
                        </td>
                        <td className="py-2.5 font-bold uppercase">{inv.paymentStatus}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-[#0F233C] tabular-nums">
                          {formatINR(inv.totalAmountINR)}
                        </td>
                        <td className="py-2.5 text-right">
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
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1E4FD6] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#183FA8]"
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>Pay / UTR</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A]"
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

          {myPlanRequests.length > 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h3 className="mb-3 font-display text-base font-bold text-[#0F233C]">
                Plan Activation History ({myPlanRequests.length})
              </h3>
              <div className="divide-y divide-[#E2E8F0]">
                {myPlanRequests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-[#0F172A]">
                      {r.planName} ({formatINR(r.amountINR)})
                    </span>
                    <span className="font-bold uppercase text-[#1E4FD6]">
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KYC & GSTIN/PAN VERIFICATION */}
      {activeTab === 'verification' && <BusinessVerificationPanel />}

      {/* SELLER AUDIT LOG */}
      {activeTab === 'activity' && <SellerActivityPanel />}

      {/* NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Seller Notifications ({notifications.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Buyer inquiries, quotation acceptances, new sales orders, and settlement alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
            >
              Mark all read
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#64748B]">
              No seller notifications recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start ${
                    !n.read ? 'rounded-lg bg-blue-50/40 px-3 -mx-3' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#E2E8F0] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#1E4FD6]">
                        {n.type.replace(/_/g, ' ')}
                      </span>
                      <p className="text-sm font-semibold text-[#0F233C]">{n.title}</p>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {formatDateTime(n.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{n.message}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {n.targetRoute && (
                      <Link
                        to={n.targetRoute}
                        onClick={() => markNotificationRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6]"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-medium text-[#1E4FD6] hover:underline"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BUSINESS PROFILE & GST/PAN SETTINGS */}
      {activeTab === 'settings' && (
        <div className="max-w-2xl rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#1E4FD6]" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  Company Profile, GSTIN / PAN &amp; Privacy
                </h2>
                <p className="text-xs text-[#64748B]">
                  Verified legal and tax details sync across your public storefront and GST documents.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTab('settlements')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
              >
                Bank Account →
              </button>
              {user && (
                <Link
                  to={`/seller/${user.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
                  <span>Public Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {settingsSaved && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              Business profile, GSTIN/PAN, and privacy preferences saved.
            </div>
          )}
          {settingsError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
              {settingsError}
            </div>
          )}

          <form onSubmit={handleSaveCompanySettings} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Company / Organization Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={companyForm.companyName}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, companyName: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Business Type</label>
                <input
                  type="text"
                  value={companyForm.businessType}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, businessType: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Year Established
                </label>
                <input
                  type="text"
                  value={companyForm.yearEstablished}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, yearEstablished: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">City</label>
                <input
                  type="text"
                  value={companyForm.city}
                  onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">State</label>
                <input
                  type="text"
                  value={companyForm.state}
                  onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Contact Phone</label>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">GSTIN</label>
                <input
                  type="text"
                  maxLength={15}
                  value={companyForm.gstin}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, gstin: e.target.value.toUpperCase() })
                  }
                  placeholder="27AAAAA0000A1Z5"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Company PAN</label>
                <input
                  type="text"
                  maxLength={10}
                  value={companyForm.pan}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, pan: e.target.value.toUpperCase() })
                  }
                  placeholder="ABCDE1234F"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm uppercase"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  About Business (Displayed on Seller Storefront)
                </label>
                <textarea
                  rows={3}
                  value={companyForm.aboutCompany}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, aboutCompany: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F4F6F9] p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F233C]">
                  Public Contact &amp; Privacy Controls
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Changes sync automatically across your public seller profile and active marketplace ads.
                </p>
                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={companyForm.showPhonePublicly}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, showPhonePublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E4FD6]"
                    />
                    <span>Show Phone Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={companyForm.showEmailPublicly}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, showEmailPublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E4FD6]"
                    />
                    <span>Show Email Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={companyForm.allowWhatsappContact}
                      onChange={(e) =>
                        setCompanyForm({
                          ...companyForm,
                          allowWhatsappContact: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E4FD6]"
                    />
                    <span>Allow WhatsApp Direct Button</span>
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={settingsSaving}
              className="rounded-lg bg-[#0F233C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4FD6] disabled:opacity-60"
            >
              {settingsSaving ? 'Saving...' : 'Save Business Profile'}
            </button>
          </form>
        </div>
      )}

      {/* UNIFIED ADD / EDIT PRODUCT LISTING MODAL */}
      <SellerListingModal
        isOpen={listingModalOpen}
        editingListing={editingListing}
        prefill={listingPrefill}
        onClose={() => {
          setListingModalOpen(false);
          setEditingListing(null);
          setListingPrefill(null);
        }}
        onSaved={(saved) => {
          setCreatedNotice(
            saved.status === 'draft'
              ? `Saved "${saved.title}" (${saved.listingCode}) to Drafts.`
              : editingListing
              ? `Updated listing "${saved.title}" (${saved.listingCode}).`
              : `Published listing "${saved.title}" (${saved.listingCode}).`
          );
          navigateTab('my_listings');
        }}
      />

      <CheckoutPaymentModal
        isOpen={Boolean(checkoutTarget)}
        target={checkoutTarget}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={() => {
          loadSellerEarnings();
          setCreatedNotice(
            'Payment settlement recorded. Entitlements, promotions, or ad campaigns activate upon verified settlement.'
          );
        }}
      />
    </DashboardLayout>
  );
};
