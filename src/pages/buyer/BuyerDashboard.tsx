import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Bell,
  BellRing,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  Gavel,
  HelpCircle,
  Heart,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  PackageCheck,
  PauseCircle,
  PlayCircle,
  Plus,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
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
import { BuyerDocumentsPanel } from '../../components/buyer/BuyerDocumentsPanel';
import { BuyerActivityPanel } from '../../components/buyer/BuyerActivityPanel';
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
  | 'documents'
  | 'membership'
  | 'verification'
  | 'profile'
  | 'alert_settings'
  | 'notifications'
  | 'activity'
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
    createOrder,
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
    addEnquiryFollowUp,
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
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<
    'all' | 'negotiating' | 'pending_payment' | 'verified_active' | 'completed' | 'cancelled'
  >('all');

  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'replied' | 'closed'>('all');
  const [inquiryFollowUpDrafts, setInquiryFollowUpDrafts] = useState<Record<string, string>>({});
  const [inquirySendingId, setInquirySendingId] = useState<string | null>(null);

  const [quoteSearch, setQuoteSearch] = useState('');
  const [quoteFilter, setQuoteFilter] = useState<
    'all' | 'requested' | 'quoted' | 'accepted' | 'declined'
  >('all');
  const [convertingQuoteId, setConvertingQuoteId] = useState<string | null>(null);

  const [wishlistSearch, setWishlistSearch] = useState('');
  const [auctionSearch, setAuctionSearch] = useState('');
  const [emdStatusFilter, setEmdStatusFilter] = useState<
    'all' | 'Verified' | 'Pending' | 'Adjusted' | 'Refunded'
  >('all');
  const [selectedEmdLotId, setSelectedEmdLotId] = useState('');
  const [selectedEmdMode, setSelectedEmdMode] = useState<
    'NEFT / RTGS' | 'Virtual Account' | 'Bank Guarantee'
  >('NEFT / RTGS');
  const [emdSubmitting, setEmdSubmitting] = useState(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');

  const [notifFilter, setNotifFilter] = useState<'all' | 'outbid' | 'price_alert' | 'inquiry'>(
    'all'
  );
  const [alertCategorySlug, setAlertCategorySlug] = useState(
    categories[0]?.slug || 'machinery'
  );
  const [alertCondition, setAlertCondition] = useState<PriceAlertCondition>('below_or_equal');
  const [alertTargetPrice, setAlertTargetPrice] = useState('2500000');
  const [alertFormError, setAlertFormError] = useState<string | null>(null);
  const [alertFormSuccess, setAlertFormSuccess] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    city: user?.city || '',
    state: user?.state || '',
    gstin: user?.gstin || '',
    pan: user?.pan || '',
    businessType: user?.businessType || '',
    yearEstablished: user?.yearEstablished || '',
    aboutCompany: user?.aboutCompany || '',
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
      pan: user.pan || '',
      businessType: user.businessType || '',
      yearEstablished: user.yearEstablished || '',
      aboutCompany: user.aboutCompany || '',
      showPhonePublicly: user.showPhonePublicly !== false,
      showEmailPublicly: user.showEmailPublicly !== false,
      allowWhatsappContact: user.allowWhatsappContact !== false,
    });
  }, [user?.id, user?.gstin, user?.pan, user?.companyName]);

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

  const eligibleEmdLots = useMemo(
    () =>
      auctions.filter(
        (a) =>
          (a.status === 'upcoming' || a.status === 'live') &&
          a.sellerId !== user?.id &&
          !registeredAuctionIds.includes(a.id)
      ),
    [auctions, registeredAuctionIds, user?.id]
  );

  useEffect(() => {
    if (eligibleEmdLots.length > 0 && !eligibleEmdLots.some((l) => l.id === selectedEmdLotId)) {
      setSelectedEmdLotId(eligibleEmdLots[0].id);
    }
  }, [eligibleEmdLots, selectedEmdLotId]);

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
        (a) => a.status === 'completed' && !!user && a.winnerBidderId !== user.id && a.bidHistory.some(b => b.bidderId === user.id)
      ),
    [auctions, user?.id]
  );

  const relevantAuctionsForDocs = useMemo(() => {
    const map = new Map<string, (typeof auctions)[number]>();
    [...registeredLots, ...activeBidLots, ...watchedLots, ...wonLots].forEach((lot) => {
      map.set(lot.id, lot);
    });
    return Array.from(map.values());
  }, [registeredLots, activeBidLots, watchedLots, wonLots]);

  const buyerEmdRecords = useMemo(
    () => emdRecords.filter((rec) => Boolean(user?.id) && rec.userId === user?.id),
    [emdRecords, user?.id]
  );

  const buyerTransactions = useMemo(
    () => transactions.filter((tx) => Boolean(user?.id) && tx.userId === user?.id),
    [transactions, user?.id]
  );

  const verifiedEmdTotal = useMemo(
    () =>
      buyerEmdRecords
        .filter((r) => r.status === 'Verified')
        .reduce((acc, r) => acc + r.amount, 0),
    [buyerEmdRecords]
  );

  const pendingEmdTotal = useMemo(
    () =>
      buyerEmdRecords
        .filter((r) => r.status === 'Pending')
        .reduce((acc, r) => acc + r.amount, 0),
    [buyerEmdRecords]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return buyerOrders.filter((o) => {
      if (orderFilter === 'negotiating' && o.orderStatus !== 'negotiating' && o.orderStatus !== 'offer_accepted') {
        return false;
      }
      if (orderFilter === 'pending_payment' && o.orderStatus !== 'pending_payment') return false;
      if (
        orderFilter === 'verified_active' &&
        !['payment_verified', 'inspection_scheduled', 'dispatched', 'delivered'].includes(
          o.orderStatus
        )
      ) {
        return false;
      }
      if (orderFilter === 'completed' && o.orderStatus !== 'completed') return false;
      if (orderFilter === 'cancelled' && o.orderStatus !== 'cancelled') return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.listingTitle.toLowerCase().includes(q) ||
        o.sellerCompany.toLowerCase().includes(q)
      );
    });
  }, [buyerOrders, orderSearch, orderFilter]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return sentInquiries.filter((inq) => {
      if (inquiryFilter !== 'all' && inq.status !== inquiryFilter) return false;
      if (!q) return true;
      return (
        inq.listingTitle.toLowerCase().includes(q) ||
        inq.listingCode.toLowerCase().includes(q) ||
        inq.sellerCompany.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [sentInquiries, inquirySearch, inquiryFilter]);

  const filteredQuotations = useMemo(() => {
    const q = quoteSearch.trim().toLowerCase();
    return myQuotations.filter((qt) => {
      if (quoteFilter !== 'all' && qt.status !== quoteFilter) return false;
      if (!q) return true;
      return (
        qt.quoteCode.toLowerCase().includes(q) ||
        qt.listingTitle.toLowerCase().includes(q) ||
        qt.sellerCompany.toLowerCase().includes(q)
      );
    });
  }, [myQuotations, quoteSearch, quoteFilter]);

  const filteredWishlistAds = useMemo(() => {
    const q = wishlistSearch.trim().toLowerCase();
    return savedMarketplaceAds.filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.listingCode.toLowerCase().includes(q) ||
        item.sellerCompany.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
    );
  }, [savedMarketplaceAds, wishlistSearch]);

  const filteredEmdRecords = useMemo(
    () =>
      buyerEmdRecords.filter(
        (rec) => emdStatusFilter === 'all' || rec.status === emdStatusFilter
      ),
    [buyerEmdRecords, emdStatusFilter]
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
      section: 'Procurement & Wishlist',
    },
    {
      id: 'sent_inquiries',
      label: 'My Enquiries',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: sentInquiries.length,
      section: 'Procurement & Wishlist',
    },
    {
      id: 'quotations',
      label: 'Request Quotations',
      icon: <FileCheck2 className="h-4 w-4" />,
      badge: myQuotations.length,
      section: 'Procurement & Wishlist',
    },
    {
      id: 'requirements',
      label: 'Purchase RFQs',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: myRequirements.length,
      section: 'Procurement & Wishlist',
    },
    {
      id: 'saved_ads',
      label: 'Wishlist & Saved Ads',
      icon: <Heart className="h-4 w-4" />,
      badge: savedMarketplaceAds.length,
      section: 'Procurement & Wishlist',
    },
    {
      id: 'registrations',
      label: 'Registered Auctions',
      icon: <UserCheck className="h-4 w-4" />,
      badge: registeredLots.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'active_bids',
      label: 'Live Bidding Rooms',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeBidLots.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'upcoming',
      label: 'Upcoming E-Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'watchlist',
      label: 'Watched Auction Lots',
      icon: <Bookmark className="h-4 w-4" />,
      badge: watchedLots.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'won',
      label: 'Won Auctions',
      icon: <Award className="h-4 w-4" />,
      badge: wonLots.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'lost',
      label: 'Closed / Other Lots',
      icon: <XCircle className="h-4 w-4" />,
      badge: lostLots.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'emd',
      label: 'EMD & Payments',
      icon: <CreditCard className="h-4 w-4" />,
      badge: buyerEmdRecords.length,
      section: 'E-Auctions & EMD',
    },
    {
      id: 'transactions',
      label: 'Payment History',
      icon: <Receipt className="h-4 w-4" />,
      section: 'Documents & Billing',
    },
    {
      id: 'invoices',
      label: 'GST Invoices',
      icon: <FileText className="h-4 w-4" />,
      badge: myInvoices.length,
      section: 'Documents & Billing',
    },
    {
      id: 'documents',
      label: 'Document Management',
      icon: <FolderOpen className="h-4 w-4" />,
      section: 'Documents & Billing',
    },
    ...(!monetizationSettings.freeLaunchPhase
      ? [
          {
            id: 'membership',
            label: 'Buyer Membership',
            icon: <ShieldCheck className="h-4 w-4" />,
            section: 'Company & Alerts',
          },
        ]
      : []),
    {
      id: 'verification',
      label: 'Business KYC & GST',
      icon: <ShieldCheck className="h-4 w-4" />,
      section: 'Company & Alerts',
    },
    {
      id: 'profile',
      label: 'Company Profile & PAN',
      icon: <UserCog className="h-4 w-4" />,
      section: 'Company & Alerts',
    },
    {
      id: 'alert_settings',
      label: 'Price Alert Rules',
      icon: <SlidersHorizontal className="h-4 w-4" />,
      badge: priceAlerts.filter((a) => a.enabled).length,
      section: 'Company & Alerts',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notifications.filter((n) => !n.read).length,
      section: 'Company & Alerts',
    },
    {
      id: 'activity',
      label: 'Activity History',
      icon: <Activity className="h-4 w-4" />,
      section: 'Company & Alerts',
    },
    {
      id: 'support',
      label: 'Support & Helpdesk',
      icon: <HelpCircle className="h-4 w-4" />,
      section: 'Company & Alerts',
    },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaved(false);

    const cleanGstin = profileForm.gstin.trim().toUpperCase();
    const cleanPan = profileForm.pan.trim().toUpperCase();
    if (
      cleanGstin &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGstin)
    ) {
      setProfileError('Enter a valid 15-character GSTIN (e.g. 27AABCA4412M1Z5) or leave blank.');
      return;
    }
    if (cleanPan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setProfileError('Enter a valid 10-character PAN number (e.g. AABCA4412M) or leave blank.');
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({
        ...profileForm,
        gstin: cleanGstin,
        pan: cleanPan,
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3500);
    } catch (err) {
      setProfileError((err as { message?: string }).message || 'Unable to save profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRegisterAuction = async (
    lotId: string,
    mode: 'NEFT / RTGS' | 'Virtual Account' | 'Bank Guarantee' = 'NEFT / RTGS'
  ) => {
    const res = await registerForAuction(lotId, mode);
    setActionNotice({ ok: res.ok, text: res.message });
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleSubmitEmdFromTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmdLotId) return;
    setEmdSubmitting(true);
    try {
      await handleRegisterAuction(selectedEmdLotId, selectedEmdMode);
    } finally {
      setEmdSubmitting(false);
    }
  };

  const handleSendInquiryFollowUp = async (inquiryId: string) => {
    const note = (inquiryFollowUpDrafts[inquiryId] || '').trim();
    if (!note) return;
    setInquirySendingId(inquiryId);
    try {
      await addEnquiryFollowUp('product', inquiryId, { note });
      setInquiryFollowUpDrafts((prev) => ({ ...prev, [inquiryId]: '' }));
      setActionNotice({ ok: true, text: 'Follow-up message sent to supplier.' });
    } catch (err) {
      setActionNotice({
        ok: false,
        text: (err as { message?: string }).message || 'Unable to send follow-up message.',
      });
    } finally {
      setInquirySendingId(null);
    }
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

  const handleConvertQuoteToOrder = async (quoteId: string) => {
    const q = myQuotations.find((item) => item.id === quoteId);
    if (!q) return;
    const qtyNum = Math.max(1, parseInt(q.quantity.replace(/[^\d]/g, ''), 10) || 1);
    setConvertingQuoteId(quoteId);
    try {
      const created = await createOrder({
        listingId: q.listingId,
        orderType: 'quote_accepted',
        quantity: qtyNum,
        offerUnitPriceINR: q.quotedUnitPrice,
        deliveryAddress: `${user?.companyName || ''}, ${user?.city || ''}, ${user?.state || ''}`,
        note: `Created from accepted quotation ${q.quoteCode}.`,
      });
      setActionNotice({
        ok: true,
        text: `Purchase order ${created.orderCode} created from quotation ${q.quoteCode}. Complete payment under Orders.`,
      });
      setActiveTab('orders');
    } catch (err) {
      setActionNotice({
        ok: false,
        text: (err as { message?: string }).message || 'Unable to convert quotation to order.',
      });
    } finally {
      setConvertingQuoteId(null);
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

  const kycBadge =
    user?.verificationStatus === 'approved' || user?.status === 'verified'
      ? { label: 'Verified Buyer', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' }
      : user?.verificationStatus === 'pending'
      ? { label: 'KYC Pending Review', cls: 'border-amber-200 bg-amber-50 text-amber-800' }
      : { label: 'KYC Unverified', cls: 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B]' };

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
            className="inline-flex h-9 items-center rounded-lg bg-[#1E4FD6] px-3.5 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
          >
            Browse Catalogue
          </Link>
          <Link
            to="/auctions"
            className="hidden sm:inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F233C] hover:bg-[#F4F6F9] whitespace-nowrap"
          >
            Official Auctions
          </Link>
        </div>
      }
    >
      <DemoBanner className="mb-4 rounded-xl" />

      {actionNotice && (
        <div
          className={`mb-4 flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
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
          className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
              >
                <span>Counter-Bid Now</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={dismissOutbidAlert}
              aria-label="Dismiss outbid alert"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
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
          className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <TrendingUp className="mt-0.5 h-5 w-5 shrink-0 text-[#1E4FD6]" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0F233C]">
                  {latestPriceAlert.title}
                </span>
                <span className="font-mono text-[11px] font-medium text-[#1E4FD6] tabular-nums">
                  {formatDateTime(latestPriceAlert.timestamp)}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#0F172A]">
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F233C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E4FD6] whitespace-nowrap"
              >
                <span>Inspect Matching Item</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={dismissPriceAlert}
              aria-label="Dismiss price alert"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-white text-[#1E4FD6] hover:bg-blue-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== 1. BUYER OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Corporate Account Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-6 py-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                  <Building2 className="h-3.5 w-3.5 text-[#1E4FD6]" />
                  <span>Buyer Procurement Account</span>
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${kycBadge.cls}`}
                >
                  {kycBadge.label}
                </span>
              </div>
              <p className="mt-1 font-display text-lg font-bold text-[#0F233C]">
                {user?.companyName}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                <span>
                  GSTIN:{' '}
                  <span className="font-mono font-semibold text-[#0F233C]">
                    {user?.gstin || 'Not Added'}
                  </span>
                </span>
                <span>
                  PAN:{' '}
                  <span className="font-mono font-semibold text-[#0F233C]">
                    {user?.pan || 'Not Added'}
                  </span>
                </span>
                <span>
                  Tier:{' '}
                  <strong className="text-[#1E4FD6]">
                    {monetizationSettings.freeLaunchPhase
                      ? 'Free Launch Access'
                      : entitlements?.subscriptionPlanName ||
                        user?.subscriptionPlanName ||
                        'Free Buyer Account'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3.5 py-2 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
              >
                Company &amp; GST/PAN
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
              >
                Documents Vault
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('requirements')}
                className="rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
              >
                Post Purchase RFQ
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('emd')}
                className="rounded-lg bg-[#0F233C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E4FD6] whitespace-nowrap"
              >
                EMD &amp; Auctions
              </button>
            </div>
          </div>

          {/* 4-Column KPI Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]/50"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>Industrial Orders</span>
                <ShoppingBag className="h-4 w-4 text-[#1E4FD6]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {buyerOrders.length}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {
                  buyerOrders.filter(
                    (o) => o.orderStatus === 'pending_payment' || o.orderStatus === 'negotiating'
                  ).length
                }{' '}
                active in settlement/negotiation
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('quotations')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]/50"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>Enquiries &amp; Quotations</span>
                <FileCheck2 className="h-4 w-4 text-[#1E4FD6]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {sentInquiries.length + myQuotations.length}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {myQuotations.filter((q) => q.status === 'quoted').length} quotes awaiting your decision
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('active_bids')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]/50"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>E-Auction Participation</span>
                <Gavel className="h-4 w-4 text-[#1E4FD6]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {registeredLots.length}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {activeBidLots.length} live bidding · {wonLots.length} won lots
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('emd')}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1E4FD6]/50"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>EMD Wallet &amp; Deposits</span>
                <CreditCard className="h-4 w-4 text-emerald-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatINR(user?.emdBalance || 0)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {formatINR(verifiedEmdTotal)} verified · {formatINR(pendingEmdTotal)} pending
              </p>
            </button>
          </div>

          {/* Recently Viewed & Saved Searches Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0F233C]">
                  <Clock className="h-4 w-4 text-[#1E4FD6]" />
                  <span>Recently Viewed Products ({recentlyViewedListings.length})</span>
                </h2>
                <Link
                  to="/marketplace"
                  className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
                  Explore Catalogue
                </Link>
              </div>
              {recentlyViewedListings.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B]">
                  Products you inspect on the marketplace will appear here for quick access.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {recentlyViewedListings.slice(0, 4).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/listing/${item.id}`}
                          className="block truncate text-xs font-semibold text-[#0F233C] hover:text-[#1E4FD6]"
                        >
                          {item.title}
                        </Link>
                        <p className="text-[11px] text-[#64748B]">
                          {item.city}, {item.state} · {item.categoryName}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-[#0F233C] tabular-nums">
                        {item.price > 0 ? formatINR(item.price) : 'Price on Request'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0F233C]">
                  <Search className="h-4 w-4 text-[#1E4FD6]" />
                  <span>Saved &amp; Recent Searches</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('saved_ads')}
                  className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                >
                  Wishlist &amp; Searches
                </button>
              </div>
              {savedSearches.length === 0 && recentSearches.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B]">
                  Search or save keywords in the marketplace search bar to track matching inventory.
                </p>
              ) : (
                <div className="space-y-4">
                  {savedSearches.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Saved Searches
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {savedSearches.map((q) => (
                          <div
                            key={q}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E4FD6]/30 bg-blue-50 px-2.5 py-1 text-xs"
                          >
                            <Link
                              to={`/marketplace?q=${encodeURIComponent(q)}`}
                              className="font-semibold text-[#1E4FD6] hover:underline"
                            >
                              {q}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleSavedSearch(q)}
                              className="text-[#64748B] hover:text-red-600"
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
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Recent Searches
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.slice(0, 6).map((q) => (
                          <Link
                            key={q}
                            to={`/marketplace?q=${encodeURIComponent(q)}`}
                            className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:border-[#1E4FD6]"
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

          {/* Recent Enquiries & Active E-Auctions */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="font-display text-base font-bold text-[#0F233C]">
                Recent Sent Enquiries
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('sent_inquiries')}
                className="text-xs font-semibold text-[#1E4FD6] hover:underline"
              >
                Manage All Enquiries →
              </button>
            </div>
            {sentInquiries.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                No product enquiries sent yet.{' '}
                <Link to="/marketplace" className="font-semibold text-[#1E4FD6] hover:underline">
                  Browse industrial listings
                </Link>{' '}
                to contact verified suppliers.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {sentInquiries.slice(0, 4).map((inq) => (
                  <div
                    key={inq.id}
                    className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <Link
                        to={`/listing/${inq.listingId}`}
                        className="text-xs font-semibold text-[#0F233C] hover:text-[#1E4FD6]"
                      >
                        {inq.listingTitle}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        To: {inq.sellerCompany} · {formatDateShort(inq.createdAt)}
                      </p>
                      {inq.replyMessage && (
                        <p className="mt-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-900">
                          Supplier Reply: {inq.replyMessage}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inq.status === 'replied'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="font-display text-base font-bold text-[#0F233C]">
                Live Official E-Auction Participation
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('upcoming')}
                className="text-xs font-semibold text-[#1E4FD6] hover:underline"
              >
                View Upcoming Schedule →
              </button>
            </div>
            {activeBidLots.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No live official auction bids active right now. Check Upcoming E-Auctions or EMD Management to register.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                      <th className="pb-2.5 font-medium">Auction ID</th>
                      <th className="pb-2.5 font-medium">Asset Title</th>
                      <th className="pb-2.5 font-medium">Your Standing</th>
                      <th className="pb-2.5 font-medium">Closing In</th>
                      <th className="pb-2.5 text-right font-medium">Current Bid</th>
                      <th className="pb-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {activeBidLots.map((lot) => {
                      const standing = getBuyerLotStanding(lot.id);
                      return (
                        <tr key={lot.id} className="hover:bg-[#F4F6F9]">
                          <td className="py-3 font-mono text-xs font-semibold text-[#1E4FD6]">
                            {lot.auctionCode}
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium text-[#0F233C]">
                            {lot.title}
                          </td>
                          <td className="py-3">
                            {standing === 'leading' ? (
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Leading H1</span>
                              </span>
                            ) : standing === 'outbid' ? (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" />
                                <span>Outbid</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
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
                          <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F233C] tabular-nums">
                            {formatINR(lot.currentBid)}
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/auction/${lot.id}`}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap ${
                                standing === 'outbid'
                                  ? 'bg-[#1E4FD6] hover:bg-[#183FA8]'
                                  : 'bg-[#0F233C] hover:bg-[#1E4FD6]'
                              }`}
                            >
                              {standing === 'outbid' ? 'Counter-Bid' : 'Open Room'}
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

      {/* ==================== 2. ORDERS & TRACKING ==================== */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  My Orders, Negotiations &amp; Dispatch Tracking ({buyerOrders.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Track Buy Now orders, submit price counter-offers, settle GST invoices via Razorpay or Corporate NEFT UTR, and monitor delivery.
                </p>
              </div>
              <Link
                to="/marketplace"
                className="rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
              >
                Browse Marketplace
              </Link>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${buyerOrders.length})` },
                    { id: 'negotiating', label: 'Negotiating' },
                    { id: 'pending_payment', label: 'Awaiting Payment' },
                    { id: 'verified_active', label: 'Verified / In Transit' },
                    { id: 'completed', label: 'Completed' },
                    { id: 'cancelled', label: 'Cancelled' },
                  ] as { id: typeof orderFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOrderFilter(f.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      orderFilter === f.id
                        ? 'border-[#0F233C] bg-[#0F233C] text-white'
                        : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order code or product..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-xs text-[#64748B]">
              {buyerOrders.length === 0
                ? 'No marketplace orders placed yet. Open any product listing and click "Buy Now", "Negotiate Price", or "Bulk Order".'
                : 'No orders match your current search or filter.'}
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
                    className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
                  >
                    {/* Top Row */}
                    <div className="flex flex-wrap items-start justify-between gap-3 p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#1E4FD6]">
                            {order.orderCode}
                          </span>
                          <span className="text-[11px] font-semibold uppercase text-[#64748B]">
                            · {order.orderType.replace(/_/g, ' ')}
                          </span>
                          <span className="text-[11px] text-[#64748B] tabular-nums">
                            · {formatDateTime(order.createdAt)}
                          </span>
                        </div>
                        <Link
                          to={`/listing/${order.listingId}`}
                          className="mt-1 block text-sm font-bold text-[#0F233C] hover:text-[#1E4FD6]"
                        >
                          {order.listingTitle}
                        </Link>
                        <p className="text-xs text-[#64748B]">
                          Supplier: {order.sellerCompany} · Qty: {order.quantity} {order.unit} ·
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
                              : 'border-[#1E4FD6]/30 bg-blue-50 text-[#1E4FD6]'
                          }`}
                        >
                          {order.orderStatus.replace(/_/g, ' ')}
                        </span>
                        <p className="mt-1 text-[11px] font-semibold text-[#64748B] uppercase">
                          Payment: {order.paymentStatus.replace(/_/g, ' ')}
                          {order.paymentRef ? ` (${order.paymentRef})` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Financial Strip */}
                    <div className="grid grid-cols-2 gap-3 border-y border-[#E2E8F0] bg-[#F4F6F9] px-5 py-3.5 text-xs sm:grid-cols-5">
                      <div>
                        <p className="text-[11px] text-[#64748B]">Agreed Rate</p>
                        <p className="font-mono font-bold text-[#0F233C] tabular-nums">
                          {formatINR(order.agreedUnitPriceINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B]">Subtotal</p>
                        <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(order.subtotalINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B]">GST ({order.gstPercent}%)</p>
                        <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(order.gstAmountINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B]">
                          Escrow Fee ({order.platformFeePercent}%)
                        </p>
                        <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(order.platformFeeINR)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B]">Grand Total</p>
                        <p className="font-mono text-sm font-extrabold text-[#1E4FD6] tabular-nums">
                          {formatINR(order.grandTotalINR)}
                        </p>
                      </div>
                    </div>

                    {/* Negotiation Controls */}
                    {(order.orderStatus === 'negotiating' ||
                      order.orderStatus === 'offer_accepted') && (
                      <div className="space-y-2.5 border-b border-[#E2E8F0] px-5 py-4">
                        <p className="text-xs font-bold text-[#0F233C]">
                          Price Negotiation Log &amp; Buyer Actions
                        </p>
                        <div className="space-y-1 text-[11px] text-[#64748B]">
                          {order.negotiationHistory.slice(-4).map((h, idx) => (
                            <p key={`${order.id}-neg-${idx}`}>
                              <span className="font-semibold text-[#0F172A]">{h.actorName}:</span>{' '}
                              <span className="font-mono font-semibold text-[#0F233C]">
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
                              placeholder="Note to seller..."
                              className="h-9 flex-1 min-w-[160px] rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs"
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
                              className="h-9 rounded-lg bg-[#0F233C] px-3 text-xs font-semibold text-white hover:bg-[#1E4FD6]"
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

                    {/* Settlement & Tracking Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="space-y-1 text-[11px] text-[#64748B]">
                        {order.trackingUpdates.slice(-2).map((u, idx) => (
                          <p key={`${order.id}-trk-${idx}`} className="flex items-center gap-1.5">
                            <PackageCheck className="h-3.5 w-3.5 text-[#1E4FD6]" />
                            <span>
                              <strong className="text-[#0F233C]">{u.stage}:</strong> {u.note} (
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
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white hover:bg-[#183FA8]"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>Pay {formatINR(order.grandTotalINR)} / UTR</span>
                            </button>
                          )}

                        <Link
                          to={`/logistics-inspection?listingCode=${encodeURIComponent(
                            order.listingCode
                          )}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                        >
                          <Truck className="h-3.5 w-3.5 text-[#1E4FD6]" />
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

      {/* ==================== 3. SENT INQUIRIES (WITH TWO-WAY FOLLOW-UPS) ==================== */}
      {activeTab === 'sent_inquiries' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                My Product Enquiries &amp; Follow-Up Threads ({sentInquiries.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Review supplier replies and post follow-up messages directly in each inquiry thread.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8]"
            >
              Browse More Ads
            </Link>
          </div>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${sentInquiries.length})` },
                  {
                    id: 'new',
                    label: `New (${sentInquiries.filter((i) => i.status === 'new').length})`,
                  },
                  {
                    id: 'replied',
                    label: `Replied (${sentInquiries.filter((i) => i.status === 'replied').length})`,
                  },
                  {
                    id: 'closed',
                    label: `Closed (${sentInquiries.filter((i) => i.status === 'closed').length})`,
                  },
                ] as { id: typeof inquiryFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInquiryFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    inquiryFilter === f.id
                      ? 'border-[#0F233C] bg-[#0F233C] text-white'
                      : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={inquirySearch}
                onChange={(e) => setInquirySearch(e.target.value)}
                placeholder="Search product or seller..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              {sentInquiries.length === 0
                ? 'You have not sent any marketplace inquiries yet.'
                : 'No inquiries match this filter.'}
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {filteredInquiries.map((inq) => (
                <div key={inq.id} className="space-y-3 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/listing/${inq.listingId}`}
                        className="text-sm font-semibold text-[#0F233C] hover:text-[#1E4FD6]"
                      >
                        {inq.listingTitle}
                      </Link>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        <span className="font-mono font-semibold text-[#1E4FD6]">
                          {inq.listingCode}
                        </span>{' '}
                        · Supplier: {inq.sellerCompany} · Sent {formatDateTime(inq.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${
                        inq.status === 'replied'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : inq.status === 'closed'
                          ? 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B]'
                          : 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>

                  <p className="text-xs text-[#0F172A]">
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
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-3 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Follow-Up Messages ({inq.followUps.length})
                      </p>
                      {inq.followUps.map((fu) => (
                        <div
                          key={fu.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E2E8F0] pt-1.5 text-xs text-[#0F172A] first:border-t-0 first:pt-0"
                        >
                          <span>
                            <strong>{fu.actorName}:</strong> {fu.note}
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                            {formatDateTime(fu.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {inq.status !== 'closed' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={inquiryFollowUpDrafts[inq.id] || ''}
                        onChange={(e) =>
                          setInquiryFollowUpDrafts((prev) => ({
                            ...prev,
                            [inq.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a follow-up question or inspection date request..."
                        className="h-9 flex-1 min-w-[200px] rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={
                          inquirySendingId === inq.id ||
                          !(inquiryFollowUpDrafts[inq.id] || '').trim()
                        }
                        onClick={() => handleSendInquiryFollowUp(inq.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F233C] px-3.5 text-xs font-semibold text-white hover:bg-[#1E4FD6] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{inquirySendingId === inq.id ? 'Sending...' : 'Send Reply'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== 4. FORMAL QUOTATIONS ==================== */}
      {activeTab === 'quotations' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  Formal B2B Quotations ({myQuotations.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Review GST-inclusive seller quotes, accept or decline offers, and convert accepted quotations directly into purchase orders.
                </p>
              </div>
              <Link
                to="/marketplace"
                className="rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8]"
              >
                Request New Quote
              </Link>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${myQuotations.length})` },
                    { id: 'requested', label: 'Requested' },
                    { id: 'quoted', label: 'Quoted' },
                    { id: 'accepted', label: 'Accepted' },
                    { id: 'declined', label: 'Declined' },
                  ] as { id: typeof quoteFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setQuoteFilter(f.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      quoteFilter === f.id
                        ? 'border-[#0F233C] bg-[#0F233C] text-white'
                        : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  placeholder="Search quote code or seller..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {filteredQuotations.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#64748B]">
              {myQuotations.length === 0
                ? 'No formal quotation requests submitted yet. Use "Request Formal Quotation" on any product page.'
                : 'No quotations match your current filter.'}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQuotations.map((q) => (
                <div
                  key={q.id}
                  className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 p-5">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#1E4FD6]">
                        {q.quoteCode} · {q.listingCode}
                      </span>
                      <Link
                        to={`/listing/${q.listingId}`}
                        className="mt-0.5 block text-sm font-bold text-[#0F233C] hover:text-[#1E4FD6]"
                      >
                        {q.listingTitle}
                      </Link>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        Supplier: {q.sellerCompany} · Qty: {q.quantity} · Requested{' '}
                        {formatDateTime(q.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        q.status === 'accepted'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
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

                  {q.quotedUnitPrice ? (
                    <div className="grid grid-cols-2 gap-3 border-y border-[#E2E8F0] bg-[#F4F6F9] px-5 py-3.5 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[#64748B]">Quoted Unit Price</span>
                        <p className="mt-0.5 font-mono font-bold text-[#0F233C] tabular-nums">
                          {formatINR(q.quotedUnitPrice)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#64748B]">GST Rate</span>
                        <p className="mt-0.5 font-mono font-semibold text-[#0F172A] tabular-nums">
                          {q.gstPercent ?? 18}%
                        </p>
                      </div>
                      <div>
                        <span className="text-[#64748B]">Validity</span>
                        <p className="mt-0.5 font-mono font-semibold text-[#0F172A] tabular-nums">
                          {q.validityDays ?? 15} days
                        </p>
                      </div>
                      <div>
                        <span className="text-[#64748B]">Delivery Terms</span>
                        <p className="mt-0.5 font-semibold text-[#0F172A]">
                          {q.deliveryTerms || 'Ex-Works'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="border-t border-[#E2E8F0] bg-[#F4F6F9] px-5 py-3 text-xs text-[#64748B]">
                      Awaiting official quotation pricing from {q.sellerCompany}.
                    </div>
                  )}

                  {(q.sellerNotes || q.status === 'quoted' || q.status === 'accepted') && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <p className="text-xs text-[#0F172A]">
                        {q.sellerNotes ? (
                          <>
                            <strong>Seller Remarks:</strong> {q.sellerNotes}
                          </>
                        ) : (
                          <span className="text-[#64748B]">
                            {q.status === 'accepted'
                              ? 'Quotation accepted. Convert into a formal Purchase Order to complete payment.'
                              : 'Review pricing terms above and respond.'}
                          </span>
                        )}
                      </p>

                      {q.status === 'quoted' && (
                        <div className="flex flex-wrap gap-2">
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

                      {q.status === 'accepted' && q.quotedUnitPrice && (
                        <button
                          type="button"
                          disabled={convertingQuoteId === q.id}
                          onClick={() => handleConvertQuoteToOrder(q.id)}
                          className="rounded-lg bg-[#1E4FD6] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#183FA8] disabled:opacity-60"
                        >
                          {convertingQuoteId === q.id
                            ? 'Creating Order...'
                            : 'Convert Quote to Purchase Order'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== 5. PURCHASE REQUIREMENTS (RFQS) ==================== */}
      {activeTab === 'requirements' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#0F233C]">
              Post a Purchase Requirement (RFQ)
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Broadcast your recurring scrap, raw material, or machinery requirement to verified industrial suppliers.
            </p>

            <form
              onSubmit={handleCreateRequirement}
              className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Material / Equipment Required *
                </label>
                <input
                  type="text"
                  required
                  value={reqForm.title}
                  onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                  placeholder="e.g., Monthly Requirement: 50 MT HMS-1 Melting Scrap"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">Category</label>
                <select
                  value={reqForm.categorySlug}
                  onChange={(e) => setReqForm({ ...reqForm, categorySlug: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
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
                  <label className="block text-xs font-semibold text-[#0F233C]">Quantity *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.quantity}
                    onChange={(e) => setReqForm({ ...reqForm, quantity: e.target.value })}
                    placeholder="e.g. 50"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F233C]">Unit</label>
                  <input
                    type="text"
                    value={reqForm.unit}
                    onChange={(e) => setReqForm({ ...reqForm, unit: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Target Budget (Optional)
                </label>
                <input
                  type="text"
                  value={reqForm.targetBudget}
                  onChange={(e) => setReqForm({ ...reqForm, targetBudget: e.target.value })}
                  placeholder="e.g. ₹36,500 / MT"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#0F233C]">City *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.city}
                    onChange={(e) => setReqForm({ ...reqForm, city: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F233C]">State *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.state}
                    onChange={(e) => setReqForm({ ...reqForm, state: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#0F233C]">
                    Target Delivery Timeline (Optional)
                  </label>
                  <input
                    type="text"
                    value={reqForm.deliveryTimeline}
                    onChange={(e) => setReqForm({ ...reqForm, deliveryTimeline: e.target.value })}
                    placeholder="e.g. Immediate within 7 days / Monthly contract"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3.5 py-2.5 text-xs font-semibold text-[#0F233C]">
                    <input
                      type="checkbox"
                      checked={reqForm.isBulkOrder}
                      onChange={(e) => setReqForm({ ...reqForm, isBulkOrder: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-[#1E4FD6]"
                    />
                    <span>Flag as Bulk Order Procurement Requirement</span>
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Specifications &amp; Delivery Terms *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reqForm.description}
                  onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })}
                  placeholder="Mention purity, dimensions, payment terms, and delivery plant..."
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={reqSubmitting}
                  className="rounded-lg bg-[#1E4FD6] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#183FA8] disabled:opacity-60"
                >
                  {reqSubmitting ? 'Publishing RFQ...' : 'Post Purchase Requirement'}
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="mb-4 font-display text-base font-bold text-[#0F233C]">
              My Posted RFQs ({myRequirements.length})
            </h3>
            {myRequirements.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#64748B]">
                No purchase requirements posted yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {myRequirements.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#1E4FD6]">
                        {req.reqCode} · {req.categoryName}
                        {req.isBulkOrder ? ' · BULK PROCUREMENT' : ''}
                        {req.isPriorityBuyer ? ' · PRIORITY BUYER' : ''}
                      </span>
                      <p className="text-sm font-semibold text-[#0F233C]">{req.title}</p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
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
                            ? 'text-[#1E4FD6]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {req.status}
                      </span>
                      {req.status === 'open' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateRequirementStatus(req.id, 'fulfilled')}
                            className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                          >
                            Mark Fulfilled
                          </button>
                          <button
                            type="button"
                            onClick={() => updateRequirementStatus(req.id, 'closed')}
                            className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold text-[#64748B] hover:text-red-700"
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

      {/* ==================== 6. WISHLIST & SAVED PRODUCTS ==================== */}
      {activeTab === 'saved_ads' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  Wishlist &amp; Saved Industrial Products ({savedMarketplaceAds.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Saved machinery, scrap lots, and surplus materials synced from your marketplace wishlist.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-52">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={wishlistSearch}
                    onChange={(e) => setWishlistSearch(e.target.value)}
                    placeholder="Filter wishlist..."
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                  />
                </div>
                <Link
                  to="/marketplace"
                  className="rounded-lg bg-[#1E4FD6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
                >
                  Explore More
                </Link>
              </div>
            </div>

            {filteredWishlistAds.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#64748B]">
                {savedMarketplaceAds.length === 0
                  ? 'No saved products yet. Click the Save / Heart button on any marketplace listing to add it here.'
                  : 'No saved products match your search.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredWishlistAds.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white transition-colors hover:border-[#1E4FD6]/50"
                  >
                    <Link
                      to={`/listing/${item.id}`}
                      className="relative aspect-[16/9] w-full overflow-hidden bg-[#F4F6F9]"
                    >
                      {item.images && item.images[0] ? (
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-semibold text-[#64748B]">
                          {item.categoryName}
                        </div>
                      )}
                      <span className="absolute left-2.5 top-2.5 rounded bg-[#0F233C]/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {item.listingCode}
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                        <span className="truncate font-medium text-[#1E4FD6]">
                          {item.categoryName}
                        </span>
                        {item.sellerVerified && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/listing/${item.id}`}
                        className="mt-1 line-clamp-2 text-sm font-bold text-[#0F233C] hover:text-[#1E4FD6]"
                      >
                        {item.title}
                      </Link>

                      <p className="mt-1 flex items-center gap-1 text-xs text-[#64748B]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {item.city}, {item.state} · {item.sellerCompany}
                        </span>
                      </p>

                      <div className="mt-3 flex items-baseline justify-between border-t border-[#E2E8F0] pt-3">
                        <div>
                          <span className="font-mono text-base font-extrabold text-[#0F233C] tabular-nums">
                            {item.price > 0 ? formatINR(item.price) : 'Price on Request'}
                          </span>
                          {item.price > 0 && item.priceUnit && (
                            <span className="ml-1 text-[11px] text-[#64748B]">
                              {item.priceUnit}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
                          {item.quantity} {item.unit}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <Link
                          to={`/listing/${item.id}`}
                          className="flex-1 rounded-lg bg-[#0F233C] py-2 text-center text-xs font-semibold text-white hover:bg-[#1E4FD6]"
                        >
                          View &amp; Enquire
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleWatchlist(item.id)}
                          aria-label={`Remove ${item.title} from wishlist`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-medium text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F233C]">
                  Saved &amp; Recent Marketplace Searches
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Jump back into saved keyword alerts or repeat recent industrial searches.
                </p>
              </div>
            </div>

            {savedSearches.length === 0 && recentSearches.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No saved or recent searches yet. Search in the marketplace bar to track keywords.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Saved Searches ({savedSearches.length})
                  </p>
                  {savedSearches.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No saved keyword alerts yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {savedSearches.map((q) => (
                        <div
                          key={q}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E4FD6]/30 bg-blue-50 px-2.5 py-1 text-xs"
                        >
                          <Link
                            to={`/marketplace?q=${encodeURIComponent(q)}`}
                            className="font-semibold text-[#1E4FD6] hover:underline"
                          >
                            {q}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleSavedSearch(q)}
                            className="text-[#64748B] hover:text-red-600"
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
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Recent Searches ({recentSearches.length})
                  </p>
                  {recentSearches.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No recent searches recorded.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((q) => {
                        const isSaved = savedSearches.includes(q);
                        return (
                          <div
                            key={q}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 py-1 text-xs"
                          >
                            <Link
                              to={`/marketplace?q=${encodeURIComponent(q)}`}
                              className="font-medium text-[#0F172A] hover:text-[#1E4FD6]"
                            >
                              {q}
                            </Link>
                            {!isSaved && (
                              <button
                                type="button"
                                onClick={() => toggleSavedSearch(q)}
                                className="text-[11px] font-semibold text-[#1E4FD6] hover:underline"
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
        </div>
      )}

      {/* ==================== 7. E-AUCTION PARTICIPATION DASHBOARD ==================== */}
      {(activeTab === 'registrations' ||
        activeTab === 'active_bids' ||
        activeTab === 'upcoming' ||
        activeTab === 'watchlist' ||
        activeTab === 'won' ||
        activeTab === 'lost') && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  E-Auction Participation Dashboard ·{' '}
                  {navItems.find((n) => n.id === activeTab)?.label}
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Monitor registered Forward, Reverse, and SARFAESI e-auction lots, live H1/Outbid standings, and closing timers.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={auctionSearch}
                  onChange={(e) => setAuctionSearch(e.target.value)}
                  placeholder="Search auction code or lot..."
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'registrations', label: `Registered (${registeredLots.length})` },
                  { id: 'active_bids', label: `Live Bidding (${activeBidLots.length})` },
                  { id: 'upcoming', label: `Upcoming (${upcomingLots.length})` },
                  { id: 'watchlist', label: `Watched (${watchedLots.length})` },
                  { id: 'won', label: `Won (${wonLots.length})` },
                  { id: 'lost', label: `Closed (${lostLots.length})` },
                ] as { id: BuyerTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === t.id
                      ? 'border-[#0F233C] bg-[#0F233C] text-white'
                      : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            {(() => {
              const rawList =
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

              const q = auctionSearch.trim().toLowerCase();
              const list = rawList.filter(
                (lot) =>
                  !q ||
                  lot.auctionCode.toLowerCase().includes(q) ||
                  lot.title.toLowerCase().includes(q) ||
                  lot.location.toLowerCase().includes(q)
              );

              if (list.length === 0) {
                return (
                  <div className="py-12 text-center">
                    <p className="text-sm text-[#64748B]">
                      {rawList.length === 0
                        ? 'No official auction lots currently in this view.'
                        : 'No lots match your search filter.'}
                    </p>
                    <Link
                      to="/auctions"
                      className="mt-4 inline-flex rounded-lg bg-[#0F233C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E4FD6]"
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
                      <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                        <th className="pb-3 font-medium">Lot Code</th>
                        <th className="pb-3 font-medium">Title, Format &amp; Documents</th>
                        {(activeTab === 'active_bids' || activeTab === 'registrations') && (
                          <th className="pb-3 font-medium">Standing</th>
                        )}
                        <th className="pb-3 font-medium">Schedule</th>
                        <th className="pb-3 text-right font-medium">Current Bid / EMD</th>
                        <th className="pb-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {list.map((lot) => {
                        const standing = getBuyerLotStanding(lot.id);
                        return (
                          <tr key={lot.id} className="hover:bg-[#F4F6F9]">
                            <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-[#1E4FD6] whitespace-nowrap">
                              {lot.auctionCode}
                            </td>
                            <td className="py-3.5 pr-4">
                              <Link
                                to={`/auction/${lot.id}`}
                                className="font-semibold text-[#0F233C] hover:text-[#1E4FD6]"
                              >
                                {lot.title}
                              </Link>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                {lot.auctionFormat} · {lot.location} ·{' '}
                                {lot.quantity > 0 ? `${lot.quantity} ${lot.unit}` : 'See Catalogue'}
                              </p>
                              {(lot.catalogueFileUrl ||
                                (lot.supportingDocuments &&
                                  lot.supportingDocuments.length > 0)) && (
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  {lot.catalogueFileUrl && (
                                    <a
                                      href={lot.catalogueFileUrl}
                                      className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E4FD6] hover:bg-blue-100"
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
                                      className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F4F6F9] px-2 py-0.5 text-[10px] font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                                    >
                                      <FileText className="h-2.5 w-2.5" />
                                      <span>{doc.name}</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </td>
                            {(activeTab === 'active_bids' || activeTab === 'registrations') && (
                              <td className="py-3.5 pr-3">
                                {standing === 'leading' ? (
                                  <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 whitespace-nowrap">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span>Leading H1</span>
                                  </span>
                                ) : standing === 'outbid' ? (
                                  <span className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 whitespace-nowrap">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span>Outbid</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B] whitespace-nowrap">
                                    <span>Eligible</span>
                                  </span>
                                )}
                              </td>
                            )}
                            <td className="py-3.5 pr-3">
                              <CountdownTimer
                                targetDate={lot.closingDate}
                                status={lot.status}
                                variant="compact"
                              />
                            </td>
                            <td className="py-3.5 pr-3 text-right font-mono text-xs tabular-nums">
                              <p className="font-bold text-[#0F233C]">
                                {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'On Request'}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                EMD {formatINR(lot.preBidEmd)}
                              </p>
                            </td>
                            <td className="py-3.5 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {activeTab === 'upcoming' &&
                                  !registeredAuctionIds.includes(lot.id) && (
                                    <button
                                      type="button"
                                      onClick={() => handleRegisterAuction(lot.id)}
                                      className="rounded-lg bg-[#1E4FD6] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
                                    >
                                      Register (EMD)
                                    </button>
                                  )}
                                {activeTab === 'watchlist' && (
                                  <button
                                    type="button"
                                    onClick={() => toggleWatchlist(lot.id)}
                                    className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:bg-[#F4F6F9]"
                                  >
                                    Remove
                                  </button>
                                )}
                                <Link
                                  to={`/auction/${lot.id}`}
                                  className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6] whitespace-nowrap"
                                >
                                  {lot.status === 'live' ? 'Enter Room' : 'Open Lot'}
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
        </div>
      )}

      {/* ==================== 8. EMD & PAYMENT MANAGEMENT ==================== */}
      {activeTab === 'emd' && (
        <div className="space-y-6">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Available EMD Wallet Balance</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#0F233C] tabular-nums">
                {formatINR(user?.emdBalance || 0)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Verified Pre-Bid EMDs</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatINR(verifiedEmdTotal)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Pending Admin Verification</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {formatINR(pendingEmdTotal)}
              </p>
            </div>
          </div>

          {/* Pre-Bid EMD Registration Form */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#0F233C]">
              Register Pre-Bid EMD for Official E-Auction Lot
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Select an active or upcoming auction lot and preferred corporate remittance mode to generate an official EMD reference.
            </p>

            {eligibleEmdLots.length === 0 ? (
              <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-4 text-xs text-[#64748B]">
                You are already registered on all open Upcoming &amp; Live official auctions, or no additional eligible lots are currently open.
              </div>
            ) : (
              <form
                onSubmit={handleSubmitEmdFromTab}
                className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
              >
                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold text-[#0F233C]">
                    Eligible Official Auction Lot
                  </label>
                  <select
                    value={selectedEmdLotId}
                    onChange={(e) => setSelectedEmdLotId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A]"
                  >
                    {eligibleEmdLots.map((lot) => (
                      <option key={lot.id} value={lot.id}>
                        {lot.auctionCode} · {lot.title} (EMD: {formatINR(lot.preBidEmd)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-[#0F233C]">
                    Remittance Mode
                  </label>
                  <select
                    value={selectedEmdMode}
                    onChange={(e) =>
                      setSelectedEmdMode(
                        e.target.value as 'NEFT / RTGS' | 'Virtual Account' | 'Bank Guarantee'
                      )
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A]"
                  >
                    <option value="NEFT / RTGS">NEFT / RTGS</option>
                    <option value="Virtual Account">Virtual Account</option>
                    <option value="Bank Guarantee">Bank Guarantee (BG)</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={emdSubmitting}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white hover:bg-[#183FA8] disabled:opacity-60"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>{emdSubmitting ? 'Submitting...' : 'Submit Pre-Bid EMD'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* EMD Ledger */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F233C]">
                  EMD Payment &amp; Verification Records ({buyerEmdRecords.length})
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Verified EMD status unlocks live bidding access in the official auction room.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'Verified', 'Pending', 'Adjusted', 'Refunded'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEmdStatusFilter(st)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      emdStatusFilter === st
                        ? 'border-[#0F233C] bg-[#0F233C] text-white'
                        : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {st === 'all' ? 'All' : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="pb-3 font-medium">Reference No</th>
                    <th className="pb-3 font-medium">Auction Lot</th>
                    <th className="pb-3 font-medium">Mode</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Amount</th>
                    <th className="pb-3 text-right font-medium">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredEmdRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs text-[#64748B]">
                        No Pre-Bid EMD records match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredEmdRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#F4F6F9]">
                        <td className="py-3 font-mono text-xs font-semibold text-[#0F233C]">
                          {rec.referenceNo}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#0F172A]">
                          <span className="font-mono font-semibold text-[#1E4FD6]">
                            {rec.auctionCode}
                          </span>{' '}
                          · {rec.auctionTitle}
                        </td>
                        <td className="py-3 text-xs text-[#64748B]">{rec.paymentMode}</td>
                        <td className="py-3 font-mono text-xs text-[#64748B] tabular-nums">
                          {formatDateShort(rec.date)}
                        </td>
                        <td className="py-3 text-xs font-semibold">
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] ${
                              rec.status === 'Verified'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : rec.status === 'Pending'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : rec.status === 'Adjusted'
                                ? 'border-blue-200 bg-blue-50 text-[#1E4FD6]'
                                : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B]'
                            }`}
                          >
                            {rec.status === 'Pending' ? 'Pending Verification' : rec.status}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F233C] tabular-nums">
                          {formatINR(rec.amount)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              downloadTextFile(
                                `${rec.referenceNo}.txt`,
                                [
                                  'GLOBAL E-AUCTION PRIVATE LIMITED — PRE-BID EMD RECEIPT',
                                  `EMD Reference No: ${rec.referenceNo}`,
                                  `Company: ${rec.companyName}`,
                                  `Auction Code: ${rec.auctionCode}`,
                                  `Lot Title: ${rec.auctionTitle}`,
                                  `Payment Mode: ${rec.paymentMode}`,
                                  `Amount: ${formatINR(rec.amount)}`,
                                  `Verification Status: ${rec.status}`,
                                  `Date: ${formatDateTime(rec.date)}`,
                                  rec.notes ? `Notes: ${rec.notes}` : '',
                                ]
                                  .filter(Boolean)
                                  .join('\n')
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
                          >
                            <Download className="h-3 w-3" />
                            <span>Slip</span>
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

      {/* ==================== 9. PAYMENT HISTORY & GST INVOICES ==================== */}
      {(activeTab === 'transactions' || activeTab === 'invoices') && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F233C]">
                  Commercial GST Invoices &amp; Order Settlements ({myInvoices.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Industrial orders and settlement invoices with live Razorpay / NEFT UTR payment status.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                    placeholder="Search invoice or UTR..."
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                  />
                </div>
                {!monetizationSettings.freeLaunchPhase && (
                  <Link
                    to="/pricing"
                    className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#1E4FD6] hover:border-[#1E4FD6]"
                  >
                    Buyer Memberships →
                  </Link>
                )}
              </div>
            </div>

            {(() => {
              const q = invoiceSearch.trim().toLowerCase();
              const filteredInv = myInvoices.filter(
                (inv) =>
                  !q ||
                  inv.invoiceNo.toLowerCase().includes(q) ||
                  inv.description.toLowerCase().includes(q) ||
                  (inv.utrNumber || '').toLowerCase().includes(q)
              );
              if (filteredInv.length === 0) {
                return (
                  <p className="py-6 text-center text-xs text-[#64748B]">
                    No commercial GST invoices match your view yet.
                  </p>
                );
              }
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                        <th className="pb-2.5 font-medium">Invoice No</th>
                        <th className="pb-2.5 font-medium">Description</th>
                        <th className="pb-2.5 font-medium">Method / UTR</th>
                        <th className="pb-2.5 font-medium">Status</th>
                        <th className="pb-2.5 text-right font-medium">Total (Incl. GST)</th>
                        <th className="pb-2.5 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredInv.map((inv) => (
                        <tr key={inv.id} className="hover:bg-[#F4F6F9]">
                          <td className="py-3 font-mono text-xs font-semibold text-[#1E4FD6]">
                            {inv.invoiceNo}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#0F172A]">
                            <p className="font-semibold text-[#0F233C]">{inv.description}</p>
                            <p className="text-[11px] text-[#64748B] tabular-nums">
                              {formatDateShort(inv.createdAt)} · Ref: {inv.referenceCode}
                            </p>
                          </td>
                          <td className="py-3 font-mono text-xs text-[#64748B]">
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
                          <td className="py-3 text-right font-mono text-xs font-bold text-[#0F233C] tabular-nums">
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
                                className="rounded-lg bg-[#1E4FD6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
                              >
                                Pay / Submit UTR
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => window.print()}
                                className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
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
              );
            })()}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F233C]">
              {activeTab === 'transactions'
                ? 'Official Auction Transaction History'
                : 'Official Auction Proforma Tax Invoices'}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                    <th className="pb-3 font-medium">Invoice No</th>
                    <th className="pb-3 font-medium">Asset / Lot</th>
                    <th className="pb-3 text-right font-medium">Base Value</th>
                    <th className="pb-3 text-right font-medium">GST + TCS</th>
                    <th className="pb-3 text-right font-medium">Total Value</th>
                    <th className="pb-3 text-right font-medium">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {buyerTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#64748B]">
                        No official auction invoices or completed settlements on your account yet.
                      </td>
                    </tr>
                  ) : (
                    buyerTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F4F6F9]">
                        <td className="py-3 font-mono text-xs font-semibold text-[#0F233C]">
                          {tx.invoiceNo}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#0F172A]">{tx.assetTitle}</td>
                        <td className="py-3 text-right font-mono text-xs tabular-nums">
                          {formatINR(tx.baseAmount)}
                        </td>
                        <td className="py-3 text-right font-mono text-xs text-[#64748B] tabular-nums">
                          {formatINR(tx.gstAmount + tx.tcsAmount)}
                        </td>
                        <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F233C] tabular-nums">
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
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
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

      {/* ==================== 10. DOCUMENT MANAGEMENT ==================== */}
      {activeTab === 'documents' && (
        <BuyerDocumentsPanel
          myInvoices={myInvoices}
          buyerTransactions={buyerTransactions}
          relevantAuctions={relevantAuctionsForDocs}
          onOpenKycUpload={() => setActiveTab('verification')}
          onPayInvoice={(inv) =>
            setCheckoutTarget({
              targetType: 'transaction',
              targetId: inv.id,
              title: `${inv.invoiceNo} · ${inv.description}`,
            })
          }
        />
      )}

      {/* ==================== MEMBERSHIP ==================== */}
      {activeTab === 'membership' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            {monetizationSettings.freeLaunchPhase ? (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Launch Phase Access
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F233C]">
                  100% Free Buyer Marketplace Access
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Searching industrial machinery and scrap, contacting sellers directly, sending purchase inquiries, requesting B2B quotations, and posting RFQs are completely free during our launch phase.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Active Buyer Membership
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#0F233C]">
                    {entitlements?.subscriptionPlanName ||
                      user?.subscriptionPlanName ||
                      'Free Buyer Account'}
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B]">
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
                  className="rounded-lg bg-[#1E4FD6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#183FA8]"
                >
                  Compare Buyer Plans →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== KYC VERIFICATION ==================== */}
      {activeTab === 'verification' && <BusinessVerificationPanel />}

      {/* ==================== COMPANY PROFILE & GST/PAN ==================== */}
      {activeTab === 'profile' && (
        <div className="max-w-3xl rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Company Profile, GSTIN &amp; PAN Details
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Email: <span className="font-mono font-medium text-[#0F233C]">{user?.email}</span>{' '}
                · Role: <span className="capitalize font-medium">{user?.role}</span> · Joined:{' '}
                <span className="font-mono tabular-nums">{user?.joinedDate}</span>
              </p>
            </div>
            <span
              className={`rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase ${kycBadge.cls}`}
            >
              {kycBadge.label}
            </span>
          </div>

          {profileSaved && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Company profile, GSTIN, and PAN saved to database.</span>
            </div>
          )}

          {profileError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Authorized Buyer Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Mobile / Office Phone *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Company Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.companyName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, companyName: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  GSTIN (15-Character Tax ID)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={profileForm.gstin}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, gstin: e.target.value.toUpperCase() })
                  }
                  placeholder="27AABCA4412M1Z5"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm uppercase focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Company / Entity PAN (10-Character)
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={profileForm.pan}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, pan: e.target.value.toUpperCase() })
                  }
                  placeholder="AABCA4412M"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm uppercase focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Industry / Business Type
                </label>
                <input
                  type="text"
                  value={profileForm.businessType}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, businessType: e.target.value })
                  }
                  placeholder="e.g. Automotive Forging & Foundry"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Year Established
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={profileForm.yearEstablished}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, yearEstablished: e.target.value })
                  }
                  placeholder="e.g. 2012"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">City</label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F233C]">State</label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  About Company / Procurement Mandate
                </label>
                <textarea
                  rows={2}
                  value={profileForm.aboutCompany}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, aboutCompany: e.target.value })
                  }
                  placeholder="Describe your plant requirements, monthly raw material tonnage, or machinery focus..."
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-3 text-sm focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F4F6F9] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#0F233C]">
                  Contact &amp; Privacy Controls
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Control how your phone number, email, and WhatsApp link appear to counterparties on inquiries and orders.
                </p>
                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={profileForm.showPhonePublicly}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, showPhonePublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#1E4FD6]"
                    />
                    <span>Show Phone Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={profileForm.showEmailPublicly}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, showEmailPublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#1E4FD6]"
                    />
                    <span>Show Email Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={profileForm.allowWhatsappContact}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, allowWhatsappContact: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#1E4FD6]"
                    />
                    <span>Allow WhatsApp Direct Contact</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="rounded-lg bg-[#1E4FD6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#183FA8] disabled:opacity-60"
              >
                {profileSaving ? 'Saving Changes...' : 'Save Company Profile'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('verification')}
                className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6]"
              >
                Open Business KYC Upload →
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== PRICE ALERT SETTINGS ==================== */}
      {activeTab === 'alert_settings' && (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Category Target Price Alert Settings
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Define target price thresholds across industrial scrap &amp; machinery categories.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3.5 py-2 text-right">
                <p className="text-[11px] font-medium text-[#64748B]">Active Rules</p>
                <p className="font-mono text-base font-bold text-[#0F233C] tabular-nums">
                  {priceAlerts.filter((a) => a.enabled).length} / {priceAlerts.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotifFilter('price_alert');
                  setActiveTab('notifications');
                }}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] whitespace-nowrap"
              >
                View Triggered Alerts (
                {notifications.filter((n) => n.type === 'price_alert').length})
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="font-display text-base font-bold text-[#0F233C]">
              Add Category Price Threshold
            </h3>

            {alertFormError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{alertFormError}</span>
              </div>
            )}

            {alertFormSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{alertFormSuccess}</span>
              </div>
            )}

            <form
              onSubmit={handleAddPriceAlert}
              className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
            >
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Industrial Category
                </label>
                <select
                  value={alertCategorySlug}
                  onChange={(e) => setAlertCategorySlug(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm text-[#0F172A]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name} (HSN {cat.hsnChapter})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Trigger Condition
                </label>
                <select
                  value={alertCondition}
                  onChange={(e) => setAlertCondition(e.target.value as PriceAlertCondition)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-sm text-[#0F172A]"
                >
                  <option value="below_or_equal">At or below target (≤)</option>
                  <option value="above_or_equal">Reaches or exceeds target (≥)</option>
                  <option value="any_change">Any price change</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#0F233C]">
                  Target Price Threshold (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  disabled={alertCondition === 'any_change'}
                  value={alertCondition === 'any_change' ? '' : alertTargetPrice}
                  placeholder={
                    alertCondition === 'any_change' ? 'Tracks all changes' : 'e.g. 2500000'
                  }
                  onChange={(e) => setAlertTargetPrice(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-sm tabular-nums disabled:opacity-60"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E4FD6] px-4 text-xs font-semibold text-white hover:bg-[#183FA8] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Rule</span>
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="mb-4 font-display text-base font-bold text-[#0F233C]">
              Configured Category Price Rules
            </h3>

            {priceAlerts.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#64748B]">
                No category price thresholds configured yet. Add a rule above to start monitoring.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                      <th className="pb-3 font-medium">Category</th>
                      <th className="pb-3 font-medium">Condition</th>
                      <th className="pb-3 text-right font-medium">Target Threshold</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Last Triggered</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {priceAlerts.map((alert) => {
                      const catInfo = categories.find((c) => c.slug === alert.categorySlug);
                      return (
                        <tr key={alert.id} className="hover:bg-[#F4F6F9]">
                          <td className="py-3.5 pr-4">
                            <p className="text-xs font-semibold text-[#0F233C]">
                              {alert.categoryName}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                              HSN {catInfo?.hsnChapter || 'Industrial'}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-[#0F172A]">
                            {alert.condition === 'below_or_equal'
                              ? 'Price at or below target (≤)'
                              : alert.condition === 'above_or_equal'
                              ? 'Price reaches or exceeds target (≥)'
                              : 'Any category price change'}
                          </td>
                          <td className="py-3.5 pr-4 text-right font-mono text-xs font-semibold text-[#0F233C] tabular-nums">
                            {alert.condition === 'any_change'
                              ? 'All Movements'
                              : formatINR(alert.targetPrice)}
                          </td>
                          <td className="py-3.5 pr-4">
                            <button
                              type="button"
                              onClick={() => togglePriceAlert(alert.id)}
                              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                alert.enabled
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-[#E2E8F0] bg-[#F4F6F9] text-[#64748B]'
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
                          <td className="py-3.5 pr-4 font-mono text-xs text-[#64748B] tabular-nums">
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
                                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                              >
                                Check Matching Ads
                              </button>
                              <button
                                type="button"
                                onClick={() => deletePriceAlert(alert.id)}
                                aria-label={`Delete alert for ${alert.categoryName}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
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

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-[#1E4FD6]" />
                <h3 className="font-display text-base font-bold text-[#0F233C]">
                  Recent Price Change Notifications
                </h3>
              </div>
              <span className="font-mono text-xs text-[#64748B] tabular-nums">
                {notifications.filter((n) => n.type === 'price_alert').length} triggered
              </span>
            </div>

            {notifications.filter((n) => n.type === 'price_alert').length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No price-threshold notifications triggered yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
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
                          <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#1E4FD6]">
                            <TrendingUp className="h-3 w-3" />
                            <span>Price Alert</span>
                          </span>
                          <p className="text-xs font-semibold text-[#0F233C]">{n.title}</p>
                          <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                            {formatDateTime(n.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#64748B]">{n.message}</p>
                      </div>
                      {n.targetRoute && (
                        <Link
                          to={n.targetRoute}
                          onClick={() => markNotificationRead(n.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6] whitespace-nowrap"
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

      {/* ==================== NOTIFICATIONS ==================== */}
      {activeTab === 'notifications' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Buyer Notifications &amp; Price Alerts
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Inquiry confirmations, category price alerts, and official e-auction updates.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-0.5">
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
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      notifFilter === f.id
                        ? 'bg-[#0F233C] text-white'
                        : 'text-[#64748B] hover:text-[#0F233C]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#0F233C] hover:bg-[#F4F6F9]"
              >
                Mark all read
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className="rounded-lg bg-[#0F233C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E4FD6]"
              >
                Activity History →
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {notifications.filter((n) => (notifFilter === 'all' ? true : n.type === notifFilter))
              .length === 0 ? (
              <p className="py-10 text-center text-xs text-[#64748B]">
                No notifications match this filter.
              </p>
            ) : (
              notifications
                .filter((n) => (notifFilter === 'all' ? true : n.type === notifFilter))
                .map((n) => (
                  <div
                    key={n.id}
                    className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start ${
                      !n.read && n.type === 'outbid'
                        ? 'bg-amber-50/40 px-3 -mx-3 rounded-lg'
                        : !n.read && n.type === 'price_alert'
                        ? 'bg-blue-50/40 px-3 -mx-3 rounded-lg'
                        : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {n.type === 'outbid' && (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            <AlertTriangle className="h-3 w-3" />
                            <span>Outbid</span>
                          </span>
                        )}
                        {n.type === 'price_alert' && (
                          <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#1E4FD6]">
                            <TrendingUp className="h-3 w-3" />
                            <span>Price Alert</span>
                          </span>
                        )}
                        <p className="text-sm font-semibold text-[#0F233C]">{n.title}</p>
                        <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                          {formatDateTime(n.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{n.message}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {n.targetRoute && (
                        <Link
                          to={n.targetRoute}
                          onClick={() => markNotificationRead(n.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6]"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className="text-xs font-semibold text-[#1E4FD6] hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* ==================== ACTIVITY HISTORY ==================== */}
      {activeTab === 'activity' && <BuyerActivityPanel />}

      {/* ==================== SUPPORT & HELPDESK ==================== */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#0F233C]">
                Buyer Procurement &amp; E-Auction Help Center
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Reference guides for direct marketplace orders, GST invoicing, and official EMD-backed e-auctions.
              </p>

              <div className="mt-5 divide-y divide-[#E2E8F0] text-xs">
                <div className="py-3.5">
                  <p className="font-bold text-[#0F233C]">Direct Inquiry vs. Formal B2B Quotation</p>
                  <p className="mt-1 leading-relaxed text-[#64748B]">
                    Use Direct Inquiry for quick stock availability and site inspection scheduling. Use Request Quote when you need unit rates with GST %, HSN code, and validity days documented in your portal.
                  </p>
                </div>
                <div className="py-3.5">
                  <p className="font-bold text-[#0F233C]">Official E-Auction Pre-Bid EMD &amp; STC</p>
                  <p className="mt-1 leading-relaxed text-[#64748B]">
                    Each official e-auction lot requires lot-specific Pre-Bid EMD verification prior to live bidding. Successful H1 winners receive automated Sale Intimation Letters under the auction&apos;s Special Terms &amp; Conditions.
                  </p>
                </div>
                <div className="py-3.5">
                  <p className="font-bold text-[#0F233C]">Third-Party Inspection &amp; Dispatch Logistics</p>
                  <p className="mt-1 leading-relaxed text-[#64748B]">
                    Coordinate physical machinery power-on tests, weighbridge checks, or flatbed transport directly via our Logistics &amp; Inspection desk before settlement release.
                  </p>
                  <Link
                    to="/logistics-inspection"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[#1E4FD6] hover:underline"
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
