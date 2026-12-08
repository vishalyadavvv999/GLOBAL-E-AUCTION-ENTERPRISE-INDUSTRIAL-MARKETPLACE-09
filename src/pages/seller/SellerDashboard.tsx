import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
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
  ImagePlus,
  LayoutDashboard,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  PhoneCall,
  PlusCircle,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { uploadService } from '../../services/uploadService';
import { DemoBanner } from '../../components/common/DemoBanner';
import { BulkUploadTool } from '../../components/seller/BulkUploadTool';
import { BusinessVerificationPanel } from '../../components/common/BusinessVerificationPanel';
import {
  CheckoutPaymentModal,
  CheckoutTarget,
} from '../../components/common/CheckoutPaymentModal';
import {
  AdPlacement,
  AuctionFormat,
  ListingCondition,
  ListingOrderStatus,
  MarketplaceListing,
} from '../../types';
import {
  downloadTextFile,
  exportSalesReportCSV,
  formatDateShort,
  formatDateTime,
  formatINR,
  generateAuctionCatalogueText,
} from '../../utils/formatters';

type SellerTab =
  | 'overview'
  | 'orders'
  | 'my_listings'
  | 'bulk_upload'
  | 'inquiries'
  | 'quotations'
  | 'buyer_rfqs'
  | 'auction_leads'
  | 'add_asset'
  | 'inventory'
  | 'active'
  | 'upcoming'
  | 'bidders'
  | 'analytics'
  | 'reports'
  | 'documents'
  | 'plans'
  | 'verification'
  | 'notifications'
  | 'settings';

interface SellerDashboardProps {
  portalTitleOverride?: string;
  dualWorkspaceSwitcher?: React.ReactNode;
}

export const SellerDashboard: React.FC<SellerDashboardProps> = ({
  portalTitleOverride,
  dualWorkspaceSwitcher,
}) => {
  const { user, updateProfile } = useAuth();
  const [searchParams] = useSearchParams();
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
    return t || 'overview';
  });
  useEffect(() => {
    const t = searchParams.get('tab') as SellerTab | null;
    if (t) setActiveTab(t);
  }, [searchParams]);

  const [createdNotice, setCreatedNotice] = useState('');
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [orderCounterDrafts, setOrderCounterDrafts] = useState<
    Record<string, { priceINR: string; note: string }>
  >({});
  const [orderTrackingNotes, setOrderTrackingNotes] = useState<Record<string, string>>({});
  const [orderActionId, setOrderActionId] = useState<string | null>(null);
  const [promotingListingId, setPromotingListingId] = useState<string | null>(null);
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

  const [listingStatusFilter, setListingStatusFilter] = useState<
    'all' | 'active' | 'pending' | 'rejected' | 'sold' | 'paused'
  >('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySendingId, setReplySendingId] = useState<string | null>(null);
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const [followUpSavingId, setFollowUpSavingId] = useState<string | null>(null);
  const [auctionSubmitAdId, setAuctionSubmitAdId] = useState<string | null>(null);
  const [auctionSubmitForm, setAuctionSubmitForm] = useState({
    auctionTypeRequested: 'Forward Auction (FA)',
    expectedValue: '',
    note: '',
  });
  const [auctionSubmittingId, setAuctionSubmittingId] = useState<string | null>(null);
  const [rfqCategoryFilter, setRfqCategoryFilter] = useState<string>('all');
  const [editingListing, setEditingListing] = useState<MarketplaceListing | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editUploadingPhoto, setEditUploadingPhoto] = useState(false);
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editForm, setEditForm] = useState({
    title: '',
    categorySlug: 'machinery',
    subcategory: '',
    materialType: '',
    condition: 'Used Operational' as ListingCondition,
    price: 0,
    priceUnit: 'Total Lot',
    quantity: 1,
    unit: 'Unit',
    city: '',
    state: '',
    location: '',
    hsnCode: '',
    gstApplicable: true,
    negotiable: true,
    showPhonePublicly: true,
    showEmailPublicly: true,
    allowWhatsappContact: true,
    status: 'active' as 'active' | 'sold' | 'paused',
    description: '',
  });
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
  const [planRequestingId, setPlanRequestingId] = useState<string | null>(null);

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

  const filteredMyListings = useMemo(() => {
    if (listingStatusFilter === 'all') return myListings;
    if (listingStatusFilter === 'pending') {
      return myListings.filter((l) => l.moderationStatus === 'pending');
    }
    if (listingStatusFilter === 'rejected') {
      return myListings.filter((l) => l.moderationStatus === 'rejected');
    }
    if (listingStatusFilter === 'active') {
      return myListings.filter(
        (l) => l.status === 'active' && (l.moderationStatus || 'approved') === 'approved'
      );
    }
    return myListings.filter((l) => l.status === listingStatusFilter);
  }, [myListings, listingStatusFilter]);

  const sellerLots = useMemo(() => {
    const owned = auctions.filter(
      (a) => a.sellerId === user?.id || a.sellerName === user?.companyName
    );
    return owned;
  }, [auctions, user?.id, user?.companyName]);

  const activeLots = sellerLots.filter((a) => a.status === 'live');
  const upcomingLots = sellerLots.filter((a) => a.status === 'upcoming');
  const newInquiriesCount = receivedInquiries.filter((i) => i.status === 'new').length;
  const totalViews = myListings.reduce((sum, l) => sum + (l.views || 0), 0);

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

  const [companyForm, setCompanyForm] = useState({
    companyName: user?.companyName || '',
    businessType: user?.businessType || 'Industrial Machinery & Scrap Supplier',
    yearEstablished: user?.yearEstablished || '2016',
    city: user?.city || '',
    state: user?.state || '',
    phone: user?.phone || '',
    gstin: user?.gstin || '',
    aboutCompany: user?.aboutCompany || '',
    showPhonePublicly: user?.showPhonePublicly !== false,
    showEmailPublicly: user?.showEmailPublicly !== false,
    allowWhatsappContact: user?.allowWhatsappContact !== false,
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const sellerQuotations = useMemo(
    () => quotations.filter((q) => q.sellerId === user?.id),
    [quotations, user?.id]
  );

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Seller Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      section: 'Overview',
    },
    {
      id: 'orders',
      label: 'Orders & Price Offers',
      icon: <ShoppingBag className="h-4 w-4" />,
      badge: sellerOrders.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'my_listings',
      label: monetizationSettings.freeLaunchPhase
        ? 'My Product Ads'
        : 'My Product Ads & Boosts',
      icon: <Store className="h-4 w-4" />,
      badge: myListings.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'bulk_upload',
      label: 'Bulk Excel Upload',
      icon: <UploadCloud className="h-4 w-4" />,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'inquiries',
      label: 'Buyer Inquiries',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: newInquiriesCount || receivedInquiries.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'quotations',
      label: 'B2B Quotations',
      icon: <FileCheck2 className="h-4 w-4" />,
      badge: sellerQuotations.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'buyer_rfqs',
      label: 'Buyer Requirements (RFQs)',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: openRequirements.length,
      section: 'Buy & Sell Marketplace',
    },
    {
      id: 'auction_leads',
      label: 'Sell Through Global Leads',
      icon: <Gavel className="h-4 w-4" />,
      badge: myAuctionLeads.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'add_asset',
      label: 'Request Official Auction',
      icon: <PlusCircle className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    {
      id: 'inventory',
      label: 'Official Auction Lots',
      icon: <Package className="h-4 w-4" />,
      badge: sellerLots.length,
      section: 'Official E-Auctions',
    },
    {
      id: 'active',
      label: 'Live E-Auctions',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeLots.length,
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
      id: 'bidders',
      label: 'Bidder Activity',
      icon: <Users className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    {
      id: 'analytics',
      label: 'Auction Analytics',
      icon: <BarChart3 className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    {
      id: 'reports',
      label: 'Sales Reports CSV',
      icon: <FileSpreadsheet className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    {
      id: 'documents',
      label: 'Lot Catalogues',
      icon: <FileText className="h-4 w-4" />,
      section: 'Official E-Auctions',
    },
    ...(!monetizationSettings.freeLaunchPhase
      ? [
          {
            id: 'plans',
            label: 'Memberships, Ads & Invoices',
            icon: <Sparkles className="h-4 w-4" />,
            badge: myInvoices.filter((i) => i.paymentStatus === 'pending').length || undefined,
            section: 'Account & Billing',
          },
        ]
      : []),
    {
      id: 'verification',
      label: 'Business Verification',
      icon: <ShieldCheck className="h-4 w-4" />,
      section: 'Account & Billing',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notifications.filter((n) => !n.read).length || undefined,
      section: 'Account & Billing',
    },
    {
      id: 'settings',
      label: 'Business Profile Settings',
      icon: <Settings className="h-4 w-4" />,
      section: 'Account & Billing',
    },
  ];

  const handleToggleListingStatus = async (
    id: string,
    nextStatus: 'active' | 'sold' | 'paused'
  ) => {
    await updateListing(id, { status: nextStatus });
    setCreatedNotice(`Ad status updated to "${nextStatus}".`);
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

  const openEditListingModal = (ad: MarketplaceListing) => {
    setEditingListing(ad);
    setEditImages(ad.images || []);
    setEditForm({
      title: ad.title,
      categorySlug: ad.categorySlug,
      subcategory: ad.subcategory || '',
      materialType: ad.materialType || '',
      condition: ad.condition,
      price: ad.price,
      priceUnit: ad.priceUnit,
      quantity: ad.quantity,
      unit: ad.unit,
      city: ad.city,
      state: ad.state,
      location: ad.location,
      hsnCode: ad.hsnCode || '',
      gstApplicable: ad.gstApplicable ?? true,
      negotiable: ad.negotiable,
      showPhonePublicly: ad.showPhonePublicly !== false,
      showEmailPublicly: ad.showEmailPublicly !== false,
      allowWhatsappContact: ad.allowWhatsappContact !== false,
      status: ad.status,
      description: ad.description,
    });
  };

  const handleEditPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setEditUploadingPhoto(true);
    try {
      const added: string[] = [];
      for (const file of files.slice(0, 6 - editImages.length)) {
        const url = await uploadService.uploadImage(file);
        added.push(url);
      }
      setEditImages((prev) => [...prev, ...added].slice(0, 6));
    } finally {
      setEditUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveEditedListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    setEditSaving(true);
    try {
      await updateListing(editingListing.id, {
        ...editForm,
        images: editImages,
        price: Number(editForm.price) || editingListing.price,
        quantity: Number(editForm.quantity) || 1,
      });
      setCreatedNotice(`Updated listing "${editForm.title}".`);
      setEditingListing(null);
    } finally {
      setEditSaving(false);
    }
  };

  const handleSendQuote = async (quoteId: string, status: 'quoted' | 'declined') => {
    const draft = quoteDrafts[quoteId];
    setQuoteSubmittingId(quoteId);
    try {
      await updateQuotation(quoteId, {
        status,
        quotedUnitPrice: status === 'quoted' ? Number(draft?.quotedUnitPrice || 0) || undefined : undefined,
        gstPercent: status === 'quoted' ? Number(draft?.gstPercent || 18) : undefined,
        validityDays: status === 'quoted' ? Number(draft?.validityDays || 15) : undefined,
        deliveryTerms: draft?.deliveryTerms || 'Ex-Works Plant',
        sellerNotes: draft?.sellerNotes || undefined,
      });
      setCreatedNotice(status === 'quoted' ? 'Official quote sent to buyer.' : 'Quotation declined.');
    } finally {
      setQuoteSubmittingId(null);
    }
  };

  const handleReplyInquiry = async (inquiryId: string) => {
    const text = (replyDrafts[inquiryId] || '').trim();
    if (!text) return;
    setReplySendingId(inquiryId);
    try {
      await replyToInquiry(inquiryId, text, 'replied');
      setReplyDrafts((prev) => ({ ...prev, [inquiryId]: '' }));
      setCreatedNotice('Reply sent to buyer.');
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
      setCreatedNotice('Follow-up logged to Central Enquiries Hub.');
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
    setActiveTab('inventory');
  };

  const handleSaveCompanySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    try {
      await updateProfile(companyForm);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3500);
    } finally {
      setSettingsSaving(false);
    }
  };

  return (
    <DashboardLayout
      portalTitle={portalTitleOverride || 'Seller Portal'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as SellerTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          {dualWorkspaceSwitcher}
          <Link
            to="/post-ad"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2457C5] px-3.5 text-xs font-semibold text-white hover:bg-[#1D46A3] whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Post Free Ad (₹0)</span>
          </Link>
          {user && (
            <Link
              to={`/seller/${user.id}`}
              className="hidden sm:inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA] whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Public Profile</span>
            </Link>
          )}
        </div>
      }
    >
      <DemoBanner className="mb-6 rounded-md" />

      {createdNotice && (
        <div className="mb-6 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>{createdNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setCreatedNotice('')}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Seller Quota, Verification & Quick Actions Bar */}
          {entitlements && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#E5EAF0] bg-white px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-[#667085]">
                    Seller Access &amp; Listing Quota
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('verification')}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      user?.status === 'verified' || user?.verificationStatus === 'approved'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    <span>
                      {user?.status === 'verified' || user?.verificationStatus === 'approved'
                        ? 'Verified Business'
                        : `Verification: ${user?.verificationStatus || 'Pending'}`}
                    </span>
                  </button>
                </div>
                <p className="mt-1 font-display text-base font-bold text-[#10243A]">
                  {monetizationSettings.freeLaunchPhase
                    ? 'Free Launch Access (100% Free)'
                    : entitlements.subscriptionPlanName}
                  <span className="ml-2 font-mono text-xs font-semibold text-[#2457C5]">
                    · {entitlements.activeListingsCount} /{' '}
                    {entitlements.totalAllowedListings > 9000 || monetizationSettings.freeLaunchPhase
                      ? 'Unlimited'
                      : entitlements.totalAllowedListings}{' '}
                    Active Ads
                  </span>
                  {!monetizationSettings.freeLaunchPhase && entitlements.extraListingCredits > 0 && (
                    <span className="ml-2 font-sans text-xs font-medium text-emerald-700">
                      (+{entitlements.extraListingCredits} extra listing credits)
                    </span>
                  )}
                </p>
                {!monetizationSettings.freeLaunchPhase && entitlements.membershipExpiresAt && (
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Plan expires {formatDateShort(entitlements.membershipExpiresAt)}
                    {entitlements.membershipAutoRenew ? ' · Auto-renew active' : ''}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/post-ad"
                  className="rounded-md bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D48A8] whitespace-nowrap"
                >
                  + Post Free Ad
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('bulk_upload')}
                  className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] whitespace-nowrap"
                >
                  Bulk Excel Upload
                </button>
                {sellerOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="rounded-md border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] whitespace-nowrap"
                  >
                    Manage {sellerOrders.length} Order{sellerOrders.length > 1 ? 's' : ''}
                  </button>
                )}
                {!monetizationSettings.freeLaunchPhase && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('plans')}
                    className="rounded-md bg-[#10243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D3552] whitespace-nowrap"
                  >
                    Upgrade Quota / Ads
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">My Active Marketplace Ads</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                {myListings.length}
              </p>
            </div>
            <div className="rounded-lg border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Incoming Orders &amp; Offers</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2457C5] tabular-nums">
                {sellerOrders.length}
              </p>
            </div>
            <div className="rounded-lg border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Buyer Inquiries Received</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                {receivedInquiries.length}{' '}
                <span className="text-xs font-normal text-amber-700">
                  ({newInquiriesCount} new)
                </span>
              </p>
            </div>
            <div className="rounded-lg border border-[#E5EAF0] bg-white p-5">
              <p className="text-xs font-medium text-[#667085]">Total Listing Views</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                {totalViews}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* My Free Ads Summary */}
            <div className="rounded-lg border border-[#E5EAF0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#10243A]">
                  Recent Free Buy &amp; Sell Ads
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('my_listings')}
                  className="text-xs font-semibold text-[#2457C5] hover:underline"
                >
                  Manage All Ads
                </button>
              </div>
              {myListings.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-[#667085]">
                    No free product ads posted yet. Publish machinery or scrap for ₹0.
                  </p>
                  <Link
                    to="/post-ad"
                    className="mt-3 inline-flex rounded-lg bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                  >
                    Post First Free Ad
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E5EAF0]">
                  {myListings.slice(0, 5).map((ad) => (
                    <div key={ad.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/listing/${ad.id}`}
                          className="block truncate text-xs font-semibold text-[#10243A] hover:text-[#2457C5]"
                        >
                          {ad.title}
                        </Link>
                        <p className="text-[11px] text-[#667085] tabular-nums">
                          {ad.categoryName} · {ad.city} · {ad.views} views · {ad.inquiriesCount}{' '}
                          inquiries
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-[#10243A] tabular-nums">
                        {ad.price > 0 ? formatINR(ad.price) : 'Price on Request'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Buyer Inquiries */}
            <div className="rounded-lg border border-[#E5EAF0] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#10243A]">
                  Latest Buyer Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('inquiries')}
                  className="text-xs font-semibold text-[#2457C5] hover:underline"
                >
                  Open Inbox
                </button>
              </div>
              {receivedInquiries.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#667085]">
                  Buyers who inquire on your listings will appear here with direct phone and email.
                </p>
              ) : (
                <div className="divide-y divide-[#E5EAF0]">
                  {receivedInquiries.slice(0, 5).map((inq) => (
                    <div key={inq.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#10243A]">
                          {inq.buyerName} ({inq.buyerCompany})
                        </p>
                        <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-[#2457C5]">
                          {inq.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#667085] line-clamp-2">{inq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 border-b border-[#E5EAF0] pb-4">
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Incoming Industrial Orders &amp; Buyer Price Offers ({sellerOrders.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#667085]">
              Accept or counter-offer buyer Buy Now, Negotiate Price, and Bulk Order proposals, then update dispatch milestones once escrow/UTR settlement is verified.
            </p>
          </div>

          {sellerOrders.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">
              No Buy Now, Negotiated, or Bulk Order requests received yet.
            </div>
          ) : (
            <div className="space-y-4">
              {sellerOrders.map((order) => {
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
                        <span className="font-mono text-xs font-bold text-[#2457C5]">
                          {order.orderCode} · {order.orderType.replace('_', ' ').toUpperCase()}
                        </span>
                        <h3 className="mt-0.5 text-sm font-bold text-[#10243A]">
                          {order.listingTitle}
                        </h3>
                        <p className="text-xs text-[#667085]">
                          Buyer: {order.buyerName} ({order.buyerCompany}) · {order.buyerPhone} ·{' '}
                          Qty: {order.quantity} {order.unit}
                        </p>
                        <p className="text-[11px] text-[#667085]">
                          Delivery Address: {order.deliveryAddress}
                          {order.inspectionRequested ? ' · Inspection Requested' : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-bold uppercase text-[#10243A]">
                          {order.orderStatus.replace(/_/g, ' ')}
                        </span>
                        <p className="mt-1 text-[11px] font-semibold uppercase text-[#667085]">
                          Payment: {order.paymentStatus.replace(/_/g, ' ')}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5EAF0] bg-white p-3 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[11px] text-[#667085]">Asking Price</span>
                        <p className="font-mono font-semibold text-[#172B43] tabular-nums">
                          {formatINR(order.askingUnitPriceINR)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#667085]">Current Offer</span>
                        <p className="font-mono font-bold text-[#2457C5] tabular-nums">
                          {formatINR(order.agreedUnitPriceINR)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#667085]">Subtotal (Excl. GST)</span>
                        <p className="font-mono font-semibold text-[#172B43] tabular-nums">
                          {formatINR(order.subtotalINR)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#667085]">Buyer Total (Incl. GST)</span>
                        <p className="font-mono font-bold text-[#10243A] tabular-nums">
                          {formatINR(order.grandTotalINR)}
                        </p>
                      </div>
                    </div>

                    {order.orderStatus === 'negotiating' && (
                      <div className="rounded-lg border border-[#E5EAF0] bg-white p-3.5 space-y-2.5">
                        <p className="text-xs font-bold text-[#10243A]">
                          Respond to Buyer Offer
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
                            placeholder="Counter terms or loading schedule..."
                            className="h-9 flex-1 min-w-[160px] rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={orderActionId === order.id}
                            onClick={async () => {
                              setOrderActionId(order.id);
                              try {
                                await negotiateOrder(order.id, { action: 'accept' });
                                setCreatedNotice(
                                  `Accepted buyer offer for ${order.orderCode}. Buyer notified to complete settlement.`
                                );
                              } finally {
                                setOrderActionId(null);
                              }
                            }}
                            className="h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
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
                            className="h-9 rounded-lg bg-[#10243A] px-3 text-xs font-semibold text-white hover:bg-[#2457C5]"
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
                            className="h-9 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    )}

                    {order.paymentStatus === 'verified' && order.orderStatus !== 'completed' && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <span className="text-xs font-bold text-emerald-900">
                          Settlement Verified — Update Dispatch Stage:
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
                          placeholder="Vehicle no, weighbridge slip, or tracking note..."
                          className="h-8 flex-1 min-w-[180px] rounded border border-emerald-300 bg-white px-2.5 text-xs"
                        />
                        {(
                          [
                            { status: 'inspection_scheduled', label: 'Inspection Scheduled' },
                            { status: 'dispatched', label: 'Mark Dispatched' },
                            { status: 'delivered', label: 'Mark Delivered' },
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
                              setCreatedNotice(
                                `Order ${order.orderCode} updated to ${step.label}.`
                              );
                            }}
                            className="h-8 rounded-lg bg-[#10243A] px-2.5 text-[11px] font-semibold text-white hover:bg-[#2457C5]"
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

      {activeTab === 'my_listings' && (
        <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                My Product Ads &amp; Promotions ({myListings.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Free launch listings up to {entitlements?.freeListingLimit ?? 10} active ads. Filter by status, edit multiple photos, or submit active ads for Official E-Auction.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${myListings.length})` },
                  {
                    id: 'active',
                    label: `Active (${myListings.filter((l) => l.status === 'active' && (l.moderationStatus || 'approved') === 'approved').length})`,
                  },
                  {
                    id: 'pending',
                    label: `Pending (${myListings.filter((l) => l.moderationStatus === 'pending').length})`,
                  },
                  {
                    id: 'rejected',
                    label: `Rejected (${myListings.filter((l) => l.moderationStatus === 'rejected').length})`,
                  },
                  {
                    id: 'sold',
                    label: `Sold (${myListings.filter((l) => l.status === 'sold').length})`,
                  },
                  {
                    id: 'paused',
                    label: `Archived / Paused (${myListings.filter((l) => l.status === 'paused').length})`,
                  },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setListingStatusFilter(st.id)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold ${
                    listingStatusFilter === st.id
                      ? 'border-[#10243A] bg-[#10243A] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#667085] hover:bg-[#F5F7FA] hover:text-[#172B43]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              <Link
                to="/post-ad"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2457C5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D48A8]"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Post Ad</span>
              </Link>
            </div>
          </div>

          {filteredMyListings.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No marketplace ads found in this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-3 font-medium">Code</th>
                    <th className="pb-3 font-medium">Product Title &amp; Visibility</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 text-right font-medium">Price</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Promote / Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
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
                          <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                            {ad.listingCode}
                          </td>
                          <td className="py-3 pr-4">
                            <Link
                              to={`/listing/${ad.id}`}
                              className="text-xs font-semibold text-[#0F172A] hover:text-[#2563EB]"
                            >
                              {ad.title}
                            </Link>
                            <p className="text-[11px] text-slate-500">
                              {ad.city}, {ad.state} · {ad.views} views · {ad.inquiriesCount} inquiries
                              {ad.expiresAt
                                ? Date.parse(ad.expiresAt) < Date.now()
                                  ? ' · Expired'
                                  : ` · Valid till ${formatDateShort(ad.expiresAt)}`
                                : ''}
                            </p>
                            {(ad.moderationStatus === 'pending' || ad.moderationStatus === 'rejected') && (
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
                            {ad.auctionSubmissionStatus && ad.auctionSubmissionStatus !== 'none' && (
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    ad.auctionSubmissionStatus === 'published'
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : ad.auctionSubmissionStatus === 'rejected'
                                      ? 'border-red-200 bg-red-50 text-red-700'
                                      : 'border-blue-200 bg-blue-50 text-[#2457C5]'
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
                                    className="text-[11px] font-semibold text-[#2457C5] hover:underline"
                                  >
                                    Open Lot ({ad.linkedAuctionCode || 'Live'}) →
                                  </Link>
                                )}
                              </div>
                            )}
                            {(isBoostActive || ad.featured || ad.isSponsored || ad.isHomepagePromoted) && (
                              <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#2457C5]">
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
                          <td className="py-3 text-xs text-slate-600">{ad.categoryName}</td>
                          <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                            {ad.price > 0 ? formatINR(ad.price) : 'Price on Request'}
                          </td>
                          <td className="py-3">
                            <span
                              className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                ad.moderationStatus === 'rejected'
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
                              {ad.moderationStatus === 'pending'
                                ? 'Pending'
                                : ad.moderationStatus === 'rejected'
                                ? 'Rejected'
                                : ad.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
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
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#2457C5]/30 bg-[#2457C5]/5 px-2.5 py-1 text-[11px] font-semibold text-[#2457C5] hover:bg-[#2457C5]/15"
                                  title="Request Official E-Auction conversion for this product"
                                >
                                  <Gavel className="h-3 w-3" />
                                  <span>Submit for E-Auction</span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={renewingId === ad.id}
                                onClick={() => handleRenewAd(ad)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                                title="Extend listing visibility by 30 days"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>{renewingId === ad.id ? 'Renewing...' : 'Renew (+30d)'}</span>
                              </button>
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
                                  className="h-7 rounded-lg border border-[#2457C5]/40 bg-[#2457C5]/5 px-2 text-[11px] font-semibold text-[#2457C5]"
                                >
                                  <option value="">Promote Ad…</option>
                                  <option value="boost">
                                    Boost to Top ({formatINR(monetizationSettings.boostToTopPriceINR ?? 499)})
                                  </option>
                                  <option value="featured">
                                    Featured Slot ({formatINR(monetizationSettings.featuredListingPriceINR ?? 999)})
                                  </option>
                                  <option value="sponsored">
                                    Sponsored Search ({formatINR(monetizationSettings.sponsoredSearchPriceINR ?? 1999)})
                                  </option>
                                  <option value="homepage">
                                    Homepage Spotlight ({formatINR(monetizationSettings.featuredListingPriceINR ?? 999)})
                                  </option>
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditListingModal(ad)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#172B43] hover:border-[#2457C5] hover:text-[#2457C5]"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>Edit</span>
                              </button>
                              {ad.status !== 'sold' && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'sold')}
                                  className="rounded-lg border border-[#E5EAF0] px-2 py-1 text-[11px] font-medium text-[#172B43] hover:bg-[#F5F7FA]"
                                >
                                  Mark Sold
                                </button>
                              )}
                              {ad.status === 'active' ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'paused')}
                                  className="rounded-lg border border-[#E5EAF0] px-2 py-1 text-[11px] font-medium text-[#172B43] hover:bg-[#F5F7FA]"
                                >
                                  Pause
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListingStatus(ad.id, 'active')}
                                  className="rounded-lg bg-[#2457C5] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#1D46A3]"
                                >
                                  Reactivate
                                </button>
                              )}
                              {confirmDeleteId === ad.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAd(ad.id)}
                                  className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                                >
                                  Confirm Delete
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
                          <tr className="bg-[#F5F7FA]">
                            <td colSpan={6} className="p-4">
                              <div className="rounded-lg border border-[#2457C5]/25 bg-white p-4">
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold text-[#10243A]">
                                      Submit {ad.listingCode} for Official Global E-Auction
                                    </p>
                                    <p className="text-[11px] text-[#667085]">
                                      Your free marketplace ad remains live while Auction Manager &amp; Catalogue Manager prepare the official catalogue lot.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setAuctionSubmitAdId(null)}
                                    className="text-xs text-[#667085] hover:text-[#10243A]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                                  <div>
                                    <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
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
                                      className="h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
                                    >
                                      <option value="Forward Auction (FA)">Forward Auction (FA)</option>
                                      <option value="Reverse Auction (RA)">Reverse Auction (RA)</option>
                                      <option value="Industrial Scrap Auction">Industrial Scrap Auction</option>
                                      <option value="Machinery Auction">Machinery Auction</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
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
                                      className="h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 font-mono text-xs"
                                    />
                                  </div>
                                  <div className="sm:col-span-2 flex flex-col justify-end gap-2 sm:flex-row sm:items-end">
                                    <div className="flex-1">
                                      <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                                        Inspection / Lot Notes for Auction Team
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
                                        placeholder="Inspection timings, lifting terms, or target closing date..."
                                        className="h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      disabled={auctionSubmittingId === ad.id}
                                      onClick={() => handleSubmitListingForAuction(ad)}
                                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#10243A] px-4 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Gavel className="h-3.5 w-3.5 text-[#F29D38]" />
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

      {activeTab === 'bulk_upload' && (
        <BulkUploadTool
          onPublished={(count) => {
            setCreatedNotice(`Bulk uploaded ${count} product listing(s) live for ₹0.`);
            setActiveTab('my_listings');
          }}
        />
      )}

      {activeTab === 'quotations' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#10243A]">
            B2B Quotation Requests ({sellerQuotations.length})
          </h2>
          <p className="mt-1 text-xs text-[#667085]">
            Send formal GST-compliant quotations with unit price, validity, and dispatch terms.
          </p>

          {sellerQuotations.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#667085]">
              No formal quotation requests received yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {sellerQuotations.map((q) => {
                const draft = quoteDrafts[q.id] || {
                  quotedUnitPrice: String(q.quotedUnitPrice || q.requestedPrice || ''),
                  gstPercent: String(q.gstPercent ?? 18),
                  validityDays: String(q.validityDays ?? 15),
                  deliveryTerms: q.deliveryTerms || 'Ex-Works Plant',
                  sellerNotes: q.sellerNotes || '',
                };
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#2457C5]">
                          {q.quoteCode} · {q.listingCode}
                        </span>
                        <p className="text-sm font-bold text-[#10243A]">{q.listingTitle}</p>
                        <p className="text-xs text-[#667085]">
                          Buyer: {q.buyerName} ({q.buyerCompany}) · {q.buyerPhone} · Qty:{' '}
                          {q.quantity}
                          {q.requestedPrice ? ` · Target: ${formatINR(q.requestedPrice)}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-bold uppercase text-[#2457C5]">{q.status}</span>
                    </div>

                    {q.buyerNotes && (
                      <p className="rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs text-[#172B43]">
                        <strong>Buyer Notes:</strong> {q.buyerNotes}
                      </p>
                    )}

                    {q.status === 'requested' && (
                      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#E5EAF0] bg-white p-4 sm:grid-cols-4">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Unit Price (₹) *
                          </label>
                          <input
                            type="number"
                            value={draft.quotedUnitPrice}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, quotedUnitPrice: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded border border-[#E5EAF0] px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            GST %
                          </label>
                          <input
                            type="number"
                            value={draft.gstPercent}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, gstPercent: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded border border-[#E5EAF0] px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Validity (Days)
                          </label>
                          <input
                            type="number"
                            value={draft.validityDays}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, validityDays: e.target.value },
                              }))
                            }
                            className="mt-1 h-9 w-full rounded border border-[#E5EAF0] px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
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
                            className="mt-1 h-9 w-full rounded border border-[#E5EAF0] px-2.5 text-xs"
                          />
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
                            className="h-9 flex-1 rounded border border-[#E5EAF0] px-3 text-xs"
                          />
                          <button
                            type="button"
                            disabled={quoteSubmittingId === q.id || !Number(draft.quotedUnitPrice)}
                            onClick={() => handleSendQuote(q.id, 'quoted')}
                            className="h-9 rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white hover:bg-[#1D46A3] disabled:opacity-50"
                          >
                            {quoteSubmittingId === q.id ? 'Sending...' : 'Send Official Quote'}
                          </button>
                          <button
                            type="button"
                            disabled={quoteSubmittingId === q.id}
                            onClick={() => handleSendQuote(q.id, 'declined')}
                            className="h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Decline
                          </button>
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

      {activeTab === 'buyer_rfqs' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Live Buyer Purchase Requirements ({openRequirements.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Verified buyers actively sourcing scrap, metals, and machinery across India.
              </p>
            </div>
            <select
              value={rfqCategoryFilter}
              onChange={(e) => setRfqCategoryFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs font-semibold text-[#172B43]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {openRequirements
              .filter((r) => (rfqCategoryFilter === 'all' ? true : r.categorySlug === rfqCategoryFilter))
              .map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-[#2457C5]">
                      {req.reqCode} · {req.categoryName}
                    </span>
                    <h3 className="mt-0.5 text-sm font-bold text-[#10243A]">{req.title}</h3>
                    <p className="mt-1 text-xs text-[#667085]">{req.description}</p>
                    <p className="mt-1.5 text-xs font-medium text-[#172B43]">
                      Buyer: {req.buyerCompany} · Qty: {req.quantity} {req.unit}
                      {req.targetBudget ? ` · Target: ${req.targetBudget}` : ''} · {req.city},{' '}
                      {req.state}
                    </p>
                  </div>
                  <Link
                    to="/post-ad"
                    className="shrink-0 rounded-lg bg-[#10243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2457C5] whitespace-nowrap"
                  >
                    List Matching Stock
                  </Link>
                </div>
              ))}
            {openRequirements.length === 0 && (
              <p className="py-10 text-center text-xs text-[#667085]">
                No open buyer RFQs matching this filter currently.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'auction_leads' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                My Sell Through Global E-Auction Leads ({myAuctionLeads.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Track liquidation mandates submitted to GLOBAL E-AUCTION PRIVATE LIMITED.
              </p>
            </div>
            <Link
              to="/sell-through-global"
              className="rounded-lg bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
            >
              Submit New Asset Mandate
            </Link>
          </div>
          {myAuctionLeads.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#667085]">
              No managed auction mandates submitted under your account yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E5EAF0]">
              {myAuctionLeads.map((lead) => (
                <div key={lead.id} className="py-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#2457C5]">
                      {lead.leadCode} · {lead.materialCategory}
                    </span>
                    <span className="font-bold text-[#10243A]">{lead.status}</span>
                  </div>
                  <p className="mt-1 font-medium text-[#172B43]">{lead.materialDescription}</p>
                  <p className="mt-1 text-[#667085]">
                    Qty: {lead.estimatedQuantity} {lead.unit} · {lead.location} · Submitted{' '}
                    {formatDateTime(lead.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'plans' && monetizationSettings.freeLaunchPhase && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
            Launch Phase Policy
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#10243A]">
            100% Free Seller Listings &amp; Zero Commission
          </h2>
          <p className="mt-1 text-xs text-[#667085]">
            During our initial launch phase, product ads, photo uploads, bulk Excel imports, and buyer inquiry management carry zero listing fees or commissions. Official E-Auction liquidation requests are managed separately with company approval.
          </p>
        </div>
      )}

      {activeTab === 'plans' && !monetizationSettings.freeLaunchPhase && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  Current Account Package &amp; Quota
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#10243A]">
                  {entitlements?.subscriptionPlanName ||
                    user?.subscriptionPlanName ||
                    'Free Seller Plan'}
                </h2>
                {entitlements && (
                  <p className="mt-1 text-xs text-[#667085]">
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
                className="rounded-lg border border-[#E5EAF0] px-4 py-2 text-xs font-semibold text-[#2457C5] hover:border-[#2457C5]"
              >
                View Full Pricing Matrix
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {plans
              .filter(
                (p) =>
                  p.isActive &&
                  p.planCategory !== 'buyer_membership'
              )
              .map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5EAF0] bg-white p-5"
                >
                  <div>
                    <p className="font-mono text-[11px] font-bold text-[#667085]">{plan.code}</p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#10243A]">
                      {plan.name}
                    </h3>
                    <p className="mt-2 font-mono text-xl font-extrabold text-[#2457C5] tabular-nums">
                      {plan.priceMonthlyINR === 0 ? '₹0' : formatINR(plan.priceMonthlyINR)}
                      <span className="ml-1 font-sans text-xs font-normal text-[#667085]">
                        / {plan.billingLabel}
                      </span>
                    </p>
                    <p className="mt-2 text-xs text-[#667085]">{plan.tagline}</p>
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
                    className="mt-4 h-9 w-full rounded-lg bg-[#10243A] text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-60"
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

          {/* Industrial Ad Campaign Launcher */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#2457C5]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#10243A]">
                  Launch Industrial Banner / Category Sponsored Ad Campaign
                </h3>
                <p className="text-xs text-[#667085]">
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
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Ad Placement
                </label>
                <select
                  value={adForm.placement}
                  onChange={(e) =>
                    setAdForm({ ...adForm, placement: e.target.value as AdPlacement })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
                >
                  <option value="homepage_banner">Homepage Corporate Banner</option>
                  <option value="category_sponsored">Sponsored Category Placement</option>
                  <option value="featured_company_profile">Featured Company Profile</option>
                  <option value="procurement_spotlight">Procurement Spotlight</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Target Category (Optional)
                </label>
                <select
                  value={adForm.categorySlug}
                  onChange={(e) => setAdForm({ ...adForm, categorySlug: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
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
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Campaign Headline *
                </label>
                <input
                  type="text"
                  required
                  value={adForm.headline}
                  onChange={(e) => setAdForm({ ...adForm, headline: e.target.value })}
                  placeholder="e.g. Ready CNC & Steel Mill Stock — Direct Dispatch"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Supporting Copy &amp; Target Link
                </label>
                <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={adForm.subheadline}
                    onChange={(e) => setAdForm({ ...adForm, subheadline: e.target.value })}
                    placeholder="ISO Certified Plant · GST Invoice Available"
                    className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={adForm.targetUrl}
                    onChange={(e) => setAdForm({ ...adForm, targetUrl: e.target.value })}
                    placeholder="/marketplace"
                    className="h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={adSubmitting}
                  className="h-9 w-full rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white hover:bg-[#1D46A3] disabled:opacity-60"
                >
                  {adSubmitting ? 'Creating Campaign...' : 'Launch Ad & Pay GST'}
                </button>
              </div>
            </form>

            {myAdCampaigns.length > 0 && (
              <div className="border-t border-[#E5EAF0] pt-4">
                <p className="mb-2 text-xs font-bold text-[#10243A]">
                  My Ad Campaigns ({myAdCampaigns.length})
                </p>
                <div className="divide-y divide-[#E5EAF0]">
                  {myAdCampaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#2457C5]">
                          {camp.campaignCode}
                        </span>{' '}
                        · <strong>{camp.headline}</strong>
                        <p className="text-[11px] text-[#667085]">
                          {camp.placement.replace(/_/g, ' ')} · {camp.impressions} impressions ·{' '}
                          {camp.clicks} clicks
                        </p>
                      </div>
                      <span className="font-bold uppercase text-[#10243A]">
                        {camp.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Seller Invoices & UTR Verification Status */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h3 className="mb-3 font-display text-base font-bold text-[#10243A]">
              Commercial GST Invoices &amp; Subscriptions ({myInvoices.length})
            </h3>
            {myInvoices.length === 0 ? (
              <p className="py-4 text-xs text-[#667085]">
                No paid subscription, promotion, or ad invoices generated yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5EAF0] text-[#667085]">
                      <th className="pb-2 font-medium">Invoice No</th>
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 font-medium">UTR / Gateway</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 text-right font-medium">Total (Incl. GST)</th>
                      <th className="pb-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {myInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 font-mono font-semibold text-[#2457C5]">
                          {inv.invoiceNo}
                        </td>
                        <td className="py-2.5 pr-3 text-[#172B43]">{inv.description}</td>
                        <td className="py-2.5 font-mono text-[#667085]">
                          {inv.utrNumber || inv.gatewayPaymentId || inv.paymentMethod}
                        </td>
                        <td className="py-2.5 font-bold uppercase">{inv.paymentStatus}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-[#10243A] tabular-nums">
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
                              className="inline-flex items-center gap-1 rounded-lg bg-[#2457C5] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1D46A3]"
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>Pay / UTR</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-[11px] font-semibold text-[#172B43]"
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
            <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
              <h3 className="mb-3 font-display text-base font-bold text-[#10243A]">
                Plan Activation History ({myPlanRequests.length})
              </h3>
              <div className="divide-y divide-[#E5EAF0]">
                {myPlanRequests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-[#172B43]">
                      {r.planName} ({formatINR(r.amountINR)})
                    </span>
                    <span className="font-bold uppercase text-[#2457C5]">
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'verification' && <BusinessVerificationPanel />}

      {activeTab === 'inquiries' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-1 font-display text-lg font-bold text-[#0F172A]">
            Buyer Inquiries Inbox ({receivedInquiries.length})
          </h2>
          <p className="mb-5 text-xs text-slate-500">
            Respond directly to buyer quote requests by message, phone, or email.
          </p>

          {receivedInquiries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No buyer inquiries received yet. Ensure your ads have clear photos and specs!
            </div>
          ) : (
            <div className="space-y-4">
              {receivedInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#2563EB]">
                          {inq.listingCode}
                        </span>
                        <Link
                          to={`/listing/${inq.listingId}`}
                          className="text-sm font-bold text-[#0F172A] hover:text-[#2563EB]"
                        >
                          {inq.listingTitle}
                        </Link>
                      </div>
                      <p className="mt-1 text-xs text-slate-700">
                        <strong>From:</strong> {inq.buyerName} · {inq.buyerCompany} ·{' '}
                        {formatDateTime(inq.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        inq.status === 'new'
                          ? 'border-blue-200 bg-blue-50 text-blue-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>

                  <p className="rounded border border-slate-200 bg-white p-3 text-xs text-slate-700">
                    {inq.message}
                    {inq.quantityRequired ? ` — Qty Needed: ${inq.quantityRequired}` : ''}
                    {inq.offerPrice ? ` — Offer: ${formatINR(inq.offerPrice)}` : ''}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <a
                      href={`tel:${inq.buyerPhone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-slate-50"
                    >
                      <PhoneCall className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span>Call {inq.buyerPhone}</span>
                    </a>
                    <a
                      href={`mailto:${inq.buyerEmail}`}
                      className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-slate-50"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span>Email {inq.buyerEmail}</span>
                    </a>
                  </div>

                  {inq.replyMessage && (
                    <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <strong>Your Reply:</strong> {inq.replyMessage}
                    </div>
                  )}

                  {inq.followUps && inq.followUps.length > 0 && (
                    <div className="rounded border border-slate-200 bg-white p-3 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Shared Follow-Up Activity ({inq.followUps.length})
                      </p>
                      {inq.followUps.map((fu) => (
                        <div key={fu.id} className="text-xs text-slate-700 flex flex-wrap items-baseline justify-between gap-2 border-t border-slate-100 pt-1.5 first:border-t-0 first:pt-0">
                          <span>
                            <strong className="text-[#10243A]">{fu.actorName}</strong> ({fu.actorRole.replace(/_/g, ' ')}): {fu.note}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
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
                      className="h-9 flex-1 rounded-md border border-slate-300 bg-white px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={replySendingId === inq.id || !(replyDrafts[inq.id] || '').trim()}
                      onClick={() => handleReplyInquiry(inq.id)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-50"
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
                      placeholder="Log internal/shared call or inspection follow-up note..."
                      className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={followUpSavingId === inq.id || (followUpDrafts[inq.id] || '').trim().length < 2}
                      onClick={() => handleAddEnquiryFollowUp(inq.id)}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] hover:text-[#2457C5] disabled:opacity-50 whitespace-nowrap"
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

      {activeTab === 'add_asset' && (
        <div className="max-w-3xl rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <span className="inline-block rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
            Official Global E-Auction Service (Separate from Free Ads)
          </span>
          <h2 className="mt-2 font-display text-xl font-bold text-[#0F172A]">
            Submit Official E-Auction Lot Mandate
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Want GLOBAL E-AUCTION PRIVATE LIMITED to conduct an audited FA/RA/Rank auction with EMD protection? Submit lot details for Admin review.
          </p>

          <form onSubmit={handleCreateAsset} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Asset / Lot Title *
                </label>
                <input
                  type="text"
                  required
                  value={newAsset.title}
                  onChange={(e) => setNewAsset({ ...newAsset, title: e.target.value })}
                  placeholder="e.g. DMG Mori CTX 310 CNC Lathe or 20 MT Brass Scrap"
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={newAsset.categorySlug}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, categorySlug: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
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
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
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
                <label className="block text-xs font-semibold text-slate-700">HSN Code</label>
                <input
                  type="text"
                  value={newAsset.hsnCode}
                  onChange={(e) => setNewAsset({ ...newAsset, hsnCode: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={newAsset.quantity}
                  onChange={(e) => setNewAsset({ ...newAsset, quantity: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Unit</label>
                <select
                  value={newAsset.unit}
                  onChange={(e) => setNewAsset({ ...newAsset, unit: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="Unit">Unit</option>
                  <option value="MT">MT (Metric Ton)</option>
                  <option value="Set">Set</option>
                  <option value="Lot">Composite Lot</option>
                  <option value="Sq.Mtr">Sq.Mtr</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Starting Reserve Price (INR)
                </label>
                <input
                  type="number"
                  value={newAsset.startingPrice}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, startingPrice: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Pre-Bid EMD (INR)
                </label>
                <input
                  type="number"
                  value={newAsset.preBidEmd}
                  onChange={(e) => setNewAsset({ ...newAsset, preBidEmd: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Plant / Yard Location
                </label>
                <input
                  type="text"
                  value={newAsset.location}
                  onChange={(e) => setNewAsset({ ...newAsset, location: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Material Description &amp; Condition *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newAsset.description}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-md bg-[#0F172A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#2563EB]"
            >
              Submit to Official Auction Queue
            </button>
          </form>
        </div>
      )}

      {(activeTab === 'inventory' || activeTab === 'active' || activeTab === 'upcoming') && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            {navItems.find((n) => n.id === activeTab)?.label}
          </h2>
          {(activeTab === 'active'
            ? activeLots
            : activeTab === 'upcoming'
            ? upcomingLots
            : sellerLots
          ).length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No official auction lots assigned to your seller account yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-3 font-medium">Code</th>
                    <th className="pb-3 font-medium">Asset</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Reserve / Bid</th>
                    <th className="pb-3 text-right font-medium">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(activeTab === 'active'
                    ? activeLots
                    : activeTab === 'upcoming'
                    ? upcomingLots
                    : sellerLots
                  ).map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                        {lot.auctionCode}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#0F172A]">
                        {lot.title}
                      </td>
                      <td className="py-3 text-xs text-slate-600">{lot.categoryName}</td>
                      <td className="py-3 text-xs capitalize text-slate-700">
                        {lot.status.replace('_', ' ')}
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'On Request'}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/auction/${lot.id}`}
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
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

      {activeTab === 'bidders' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            Registered Bidders &amp; Official Bid Activity
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Lot Code</th>
                  <th className="pb-3 font-medium">Asset</th>
                  <th className="pb-3 text-right font-medium">EMD Verified Bidders</th>
                  <th className="pb-3 text-right font-medium">Total Bids</th>
                  <th className="pb-3 text-right font-medium">H1 Bid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sellerLots.map((lot) => (
                  <tr key={lot.id}>
                    <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                      {lot.auctionCode}
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium text-[#0F172A]">{lot.title}</td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums">
                      {lot.registeredBidders}
                    </td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums">
                      {lot.totalBids}
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatINR(lot.currentBid)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Marketplace Engagement &amp; Auction Analytics
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Free listing views and inquiries across your posted inventory.
          </p>
          <div className="mt-6 space-y-4">
            {myListings.slice(0, 6).map((ad) => (
              <div key={ad.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-[#0F172A]">
                    <span className="font-mono text-[#2563EB]">{ad.listingCode}</span> · {ad.title}
                  </span>
                  <span className="ml-4 shrink-0 font-mono font-semibold text-[#0F172A] tabular-nums">
                    {ad.views} views · {ad.inquiriesCount} inquiries
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded bg-slate-100">
                  <div
                    className="h-full rounded bg-[#2563EB]"
                    style={{ width: `${Math.min(100, Math.max(12, ad.views))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Official Auction Lots CSV Export
              </h2>
              <p className="mt-1 text-xs text-slate-600">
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
              className="inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
            >
              <Download className="h-4 w-4" />
              <span>Export Sales CSV</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            Official Lot Catalogues
          </h2>
          <div className="divide-y divide-slate-100">
            {sellerLots.map((lot) => (
              <div key={lot.id} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">{lot.title}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {lot.auctionCode} · HSN {lot.hsnCode || 'N/A'}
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
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Catalogue</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Business Profile Settings
              </h2>
            </div>
            {user && (
              <Link
                to={`/seller/${user.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <span>View Public Profile</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {settingsSaved && (
            <div className="mt-4 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              Business profile saved and updated publicly.
            </div>
          )}

          <form onSubmit={handleSaveCompanySettings} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Company / Organization Name
                </label>
                <input
                  type="text"
                  value={companyForm.companyName}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, companyName: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Business Type
                </label>
                <input
                  type="text"
                  value={companyForm.businessType}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, businessType: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Year Established
                </label>
                <input
                  type="text"
                  value={companyForm.yearEstablished}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, yearEstablished: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  value={companyForm.city}
                  onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">State</label>
                <input
                  type="text"
                  value={companyForm.state}
                  onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">GSTIN</label>
                <input
                  type="text"
                  value={companyForm.gstin}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, gstin: e.target.value.toUpperCase() })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm uppercase"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  About Business (Displayed on Seller Profile)
                </label>
                <textarea
                  rows={3}
                  value={companyForm.aboutCompany}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, aboutCompany: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 p-3 text-sm"
                />
              </div>

              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-[#F5F7FA] p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#10243A]">
                  Public Contact &amp; Privacy Controls
                </p>
                <p className="text-[11px] text-[#667085]">
                  Changes sync automatically across your public seller profile and active marketplace ads.
                </p>
                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                    <input
                      type="checkbox"
                      checked={companyForm.showPhonePublicly}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, showPhonePublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Show Phone Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                    <input
                      type="checkbox"
                      checked={companyForm.showEmailPublicly}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, showEmailPublicly: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Show Email Publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                    <input
                      type="checkbox"
                      checked={companyForm.allowWhatsappContact}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, allowWhatsappContact: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#2457C5]"
                    />
                    <span>Allow WhatsApp Direct Button</span>
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={settingsSaving}
              className="rounded-md bg-[#10243A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2457C5] disabled:opacity-60"
            >
              {settingsSaving ? 'Saving...' : 'Save Business Profile'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Seller Notifications &amp; Activity ({notifications.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                New buyer inquiries, quotation requests, moderation approvals, and auction updates.
              </p>
            </div>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="rounded-md border border-[#E5EAF0] px-3 py-1.5 text-xs font-semibold text-[#172B43] hover:bg-[#F5F7FA]"
            >
              Mark all read
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#667085]">
              No seller notifications recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E5EAF0]">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start ${
                    !n.read ? 'bg-blue-50/40 px-3 -mx-3 rounded-md' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#E5EAF0] bg-[#F5F7FA] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#2457C5]">
                        {n.type.replace(/_/g, ' ')}
                      </span>
                      <p className="text-sm font-semibold text-[#10243A]">{n.title}</p>
                      <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                        {formatDateTime(n.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#667085]">{n.message}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {n.targetRoute && (
                      <Link
                        to={n.targetRoute}
                        onClick={() => markNotificationRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] hover:text-[#2457C5]"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-medium text-[#2457C5] hover:underline"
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

      {/* Full Edit Listing Modal */}
      {editingListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10243A]/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-[#2457C5]">
                  {editingListing.listingCode}
                </span>
                <h3 className="font-display text-lg font-bold text-[#10243A]">
                  Edit Product Listing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F5F7FA]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedListing} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">Title *</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Category</label>
                <select
                  value={editForm.categorySlug}
                  onChange={(e) => setEditForm({ ...editForm, categorySlug: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Condition</label>
                <select
                  value={editForm.condition}
                  onChange={(e) =>
                    setEditForm({ ...editForm, condition: e.target.value as ListingCondition })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-sm"
                >
                  <option value="New / Unused">New / Unused</option>
                  <option value="Used Operational">Used Operational</option>
                  <option value="Refurbished">Refurbished</option>
                  <option value="Industrial Scrap / Arising">Industrial Scrap / Arising</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Subcategory</label>
                <input
                  type="text"
                  value={editForm.subcategory}
                  onChange={(e) => setEditForm({ ...editForm, subcategory: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Material Grade</label>
                <input
                  type="text"
                  value={editForm.materialType}
                  onChange={(e) => setEditForm({ ...editForm, materialType: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Price (₹ — enter 0 for Price on Request)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) || 0 })}
                  className="mt-1 h-10 w-full rounded-md border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Price Basis</label>
                <input
                  type="text"
                  value={editForm.priceUnit}
                  onChange={(e) => setEditForm({ ...editForm, priceUnit: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={editForm.quantity}
                  onChange={(e) =>
                    setEditForm({ ...editForm, quantity: Number(e.target.value) || 1 })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Unit</label>
                <input
                  type="text"
                  value={editForm.unit}
                  onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">City</label>
                <input
                  type="text"
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">State</label>
                <input
                  type="text"
                  value={editForm.state}
                  onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">HSN Code</label>
                <input
                  type="text"
                  value={editForm.hsnCode}
                  onChange={(e) => setEditForm({ ...editForm, hsnCode: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Listing Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      status: e.target.value as 'active' | 'sold' | 'paused',
                    })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="sold">Sold</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">Description</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E5EAF0] p-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2 rounded-lg border border-dashed border-[#E5EAF0] bg-[#F5F7FA] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#10243A]">
                    Product Photos ({editImages.length}/6)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#10243A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2457C5]">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{editUploadingPhoto ? 'Uploading...' : 'Add Photos'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={editUploadingPhoto || editImages.length >= 6}
                      onChange={handleEditPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {editImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {editImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative aspect-square overflow-hidden rounded-lg border border-[#E5EAF0] bg-white"
                      >
                        <img
                          src={url}
                          alt={`Listing photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute right-1 top-1 rounded bg-[#10243A]/85 p-1 text-white hover:bg-red-600"
                          aria-label="Remove image"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-5 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3.5 py-2.5">
                <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={editForm.showPhonePublicly}
                    onChange={(e) =>
                      setEditForm({ ...editForm, showPhonePublicly: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                  />
                  <span>Show Phone</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={editForm.showEmailPublicly}
                    onChange={(e) =>
                      setEditForm({ ...editForm, showEmailPublicly: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                  />
                  <span>Show Email</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={editForm.allowWhatsappContact}
                    onChange={(e) =>
                      setEditForm({ ...editForm, allowWhatsappContact: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                  />
                  <span>WhatsApp Contact</span>
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 border-t border-[#E5EAF0] pt-4">
                <button
                  type="button"
                  onClick={() => setEditingListing(null)}
                  className="rounded-lg border border-[#E5EAF0] px-4 py-2 text-xs font-semibold text-[#172B43]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="rounded-lg bg-[#2457C5] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3] disabled:opacity-60"
                >
                  {editSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <CheckoutPaymentModal
        isOpen={Boolean(checkoutTarget)}
        target={checkoutTarget}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={() => {
          setCreatedNotice(
            'Payment settlement recorded. Entitlements, promotions, or ad campaigns activate upon verified settlement.'
          );
        }}
      />
    </DashboardLayout>
  );
};
