import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Flag,
  FolderTree,
  Gavel,
  GitBranch,
  Globe,
  History,
  ImagePlus,
  IndianRupee,
  Layers,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  Paperclip,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Sparkles,
  Star,
  Store,
  Trash2,
  Truck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import { AdminContactConfiguration } from '../../components/admin/AdminContactConfiguration';
import { AdminUsersPermissionsTab } from '../../components/admin/AdminUsersPermissionsTab';
import { AdminEmdPaymentsTab } from '../../components/admin/AdminEmdPaymentsTab';
import { AdminBidAuditTab } from '../../components/admin/AdminBidAuditTab';
import { AdminActivityLogsTab } from '../../components/admin/AdminActivityLogsTab';
import { AdminReportedListingsTab } from '../../components/admin/AdminReportedListingsTab';
import { AdminRecycleBinTab } from '../../components/admin/AdminRecycleBinTab';
import { AdminEcosystemHubTab } from '../../components/admin/AdminEcosystemHubTab';
import { AdminEnquiriesHubTab } from '../../components/admin/AdminEnquiriesHubTab';
import { PRIMARY_CATEGORY_GROUPS } from '../../data/categories';
import { catalogueService } from '../../services/catalogueService';
import { adminService, AdminOverviewResponse } from '../../services/adminService';
import { uploadService } from '../../services/uploadService';
import { hasPermission, ROLE_LABELS } from '../../utils/rbac';
import {
  AdCampaign,
  AuctionLead,
  AuctionLeadStatus,
  AuctionLot,
  BusinessInquiry,
  CatalogueDocument,
  CatalogueImport,
  Category,
  ExtractedCatalogueLot,
  ListingType,
  LogisticsRequest,
  LogisticsRequestStatus,
  PaymentGatewayConfig,
  PlanCategory,
  PlanRequest,
  RevenueTransaction,
  RevenueType,
  StaffPermission,
  SubscriptionPlan,
} from '../../types';
import {
  downloadTextFile,
  exportSalesReportCSV,
  formatDateShort,
  formatDateTime,
  formatINR,
  generateAuctionCatalogueText,
} from '../../utils/formatters';

type AdminTab =
  | 'overview'
  | 'ecosystem'
  | 'enquiries_hub'
  | 'revenue_analytics'
  | 'catalogue_reader'
  | 'contact_inquiries'
  | 'auction_leads'
  | 'verifications'
  | 'logistics'
  | 'marketplace_ads'
  | 'reported_listings'
  | 'plans_billing'
  | 'monetization'
  | 'users'
  | 'approvals'
  | 'products'
  | 'categories'
  | 'emd_payments'
  | 'bid_audit'
  | 'activity_logs'
  | 'recycle_bin'
  | 'reports'
  | 'notifications'
  | 'cms'
  | 'settings';

const AUCTION_LEAD_STATUSES: AuctionLeadStatus[] = [
  'New',
  'Contacted',
  'Under Discussion',
  'Inspection Required',
  'Proposal Sent',
  'Converted',
  'Closed',
];

const LOGISTICS_STATUSES: LogisticsRequestStatus[] = [
  'New',
  'Assigned',
  'In Progress',
  'Completed',
  'Closed',
];

const PAYMENT_PROVIDERS: PaymentGatewayConfig['provider'][] = [
  'Manual Invoice / NEFT',
  'Razorpay',
  'Stripe',
  'UPI Intent',
];

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    listings,
    updateListing,
    renewListing,
    deleteListing,
    monetizationSettings,
    updateMonetizationSettings,
    auctions,
    categories,
    users,
    refreshUsers,
    emdRecords,
    transactions,
    notifications,
    siteBannerText,
    approveAuctionLot,
    deleteAuctionLot,
    updateUserAccountStatus,
    addCategory,
    updateCategory,
    deleteCategory,
    listingReports,
    updateListingReport,
    recycleBin,
    refreshAdminReportsAndTrash,
    restoreFromRecycleBin,
    purgeFromRecycleBin,
    broadcastNotification,
    adminContactInfo,
    updateContactInfo,
    businessInquiries,
    updateBusinessInquiryStatus,
    catalogues,
    registerCatalogueDraft,
    registerPublishedCatalogue,
    createManualCatalogue,
    updateCatalogueDraft,
    restoreCatalogueVersion,
    addCatalogueDocument,
    deleteCatalogueDocument,
    unpublishCatalogue,
    deleteCatalogue,
    auctionSubmissions,
    enquiriesHub,
    ecosystemOverview,
    refreshEcosystemData,
    reviewAuctionSubmission,
    approveSubmissionToCatalogue,
    addEnquiryFollowUp,
    adminAuctionLeads,
    updateAdminAuctionLead,
    adminVerifications,
    reviewAdminVerification,
    adminLogisticsRequests,
    updateAdminLogisticsRequest,
    plans,
    createAdminPlan,
    updateAdminPlan,
    deleteAdminPlan,
    adminPlanRequests,
    updateAdminPlanRequest,
    paymentConfig,
    updateAdminPaymentConfig,
    adminRevenue,
    fetchAdminRevenue,
    verifyAdminTransaction,
    createAuctionServiceInvoice,
    adminAdCampaigns,
    updateAdminAdCampaignStatus,
    updateUserRoleAndPermissions,
    updateEmdStatus,
    adminBids,
    activityLogs,
    refreshAdminAuditData,
  } = useMarketplace();

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const t = searchParams.get('tab') as AdminTab | null;
    return t || 'overview';
  });
  useEffect(() => {
    const t = searchParams.get('tab') as AdminTab | null;
    if (t) setActiveTab(t);
  }, [searchParams]);

  const [statusNotice, setStatusNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');

  // Overview API state
  const [overviewData, setOverviewData] = useState<AdminOverviewResponse | null>(null);

  // Revenue Management & UTR Verification State
  const [revFilters, setRevFilters] = useState({
    startDate: '',
    endDate: '',
    revenueType: 'all',
    customer: '',
  });
  const [verifyingTxId, setVerifyingTxId] = useState<string | null>(null);
  const [txUtrOverrides, setTxUtrOverrides] = useState<Record<string, string>>({});
  const [auctionInvoiceForm, setAuctionInvoiceForm] = useState({
    leadId: '',
    customerCompany: '',
    customerEmail: '',
    baseAmountINR: '25000',
    description: '',
    utrNumber: '',
    markVerified: false,
  });
  const [creatingAuctionInvoice, setCreatingAuctionInvoice] = useState(false);

  // Module 1: Business Inquiries State
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'reviewed' | 'resolved'>('all');
  const [inquiryNotes, setInquiryNotes] = useState<Record<string, string>>({});

  // Module 2: Automatic Auction Catalogue Reader State + Versioning & Docs
  const [uploadingCatalogue, setUploadingCatalogue] = useState(false);
  const [activeCatalogueDraft, setActiveCatalogueDraft] = useState<CatalogueImport | null>(null);
  const [publishStatus, setPublishStatus] = useState<'upcoming' | 'live'>('upcoming');
  const [savingDraft, setSavingDraft] = useState(false);
  const [approvingCatalogue, setApprovingCatalogue] = useState(false);
  const [versionNote, setVersionNote] = useState('');
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);
  const [docType, setDocType] = useState<CatalogueDocument['docType']>('auction_stc');
  const [uploadingSupportingDoc, setUploadingSupportingDoc] = useState(false);
  const [showManualCatalogueForm, setShowManualCatalogueForm] = useState(false);
  const [creatingManualCatalogue, setCreatingManualCatalogue] = useState(false);
  const [manualCatForm, setManualCatForm] = useState({
    auctionTitle: '',
    companyName: '',
    auctionReferenceNo: '',
    location: '',
    auctionDate: '',
    closingDate: '',
  });
  const [manualCatFile, setManualCatFile] = useState<File | null>(null);
  const [uploadingDraftAttachment, setUploadingDraftAttachment] = useState(false);
  const [uploadingLotPhotoId, setUploadingLotPhotoId] = useState<string | null>(null);
  const [showCataloguePreview, setShowCataloguePreview] = useState(false);

  // Auction Leads CRM State
  const [leadFilter, setLeadFilter] = useState<'All' | AuctionLeadStatus>('All');
  const [leadEdits, setLeadEdits] = useState<
    Record<string, { status: AuctionLeadStatus; assignedTo: string; adminNotes: string }>
  >({});

  // Business Verifications State
  const [verificationFilter, setVerificationFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [verificationNotes, setVerificationNotes] = useState<Record<string, string>>({});

  // Logistics & Inspection State
  const [logisticsFilter, setLogisticsFilter] = useState<'All' | LogisticsRequestStatus>('All');
  const [logisticsEdits, setLogisticsEdits] = useState<
    Record<string, { status: LogisticsRequestStatus; assignedTo: string; adminNotes: string }>
  >({});

  // Plans & Payment Config State
  const [planEdits, setPlanEdits] = useState<
    Record<
      string,
      {
        priceMonthlyINR: number;
        durationDays: number;
        maxActiveListings: number;
        featuredSlots: number;
        extraListingCredits: number;
        tagline: string;
        isActive: boolean;
      }
    >
  >({});
  const [newPlanForm, setNewPlanForm] = useState({
    code: '',
    name: '',
    tagline: '',
    targetAudience: 'Industrial Sellers',
    planCategory: 'seller_membership' as PlanCategory,
    revenueType: 'seller_subscription' as RevenueType,
    priceMonthlyINR: 999,
    billingLabel: 'month',
    durationDays: 30,
    maxActiveListings: 25,
    featuredSlots: 2,
    extraListingCredits: 0,
    featuresText: '',
  });
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [planReqNotes, setPlanReqNotes] = useState<Record<string, string>>({});
  const [paymentForm, setPaymentForm] = useState<PaymentGatewayConfig>(paymentConfig);
  const [savingPaymentConfig, setSavingPaymentConfig] = useState(false);

  // Monetization Config State
  const [monetizationForm, setMonetizationForm] = useState(monetizationSettings);
  const [savingMonetization, setSavingMonetization] = useState(false);

  useEffect(() => {
    setMonetizationForm(monetizationSettings);
  }, [monetizationSettings]);

  useEffect(() => {
    setPaymentForm(paymentConfig);
  }, [paymentConfig]);

  // Marketplace Ads & Official Auctions Filter/Inspection State
  const [adminQuickSearch, setAdminQuickSearch] = useState('');
  const [adSearch, setAdSearch] = useState('');
  const [adTypeFilter, setAdTypeFilter] = useState<'all' | 'scrap' | 'machinery' | 'equipment' | 'surplus'>('all');
  const [adModFilter, setAdModFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'expired'>('all');
  const [rejectingAdId, setRejectingAdId] = useState<string | null>(null);
  const [rejectAdNote, setRejectAdNote] = useState('');
  const [adPage, setAdPage] = useState(1);
  const [lotSearch, setLotSearch] = useState('');
  const [lotStatusFilter, setLotStatusFilter] = useState<
    'all' | 'live' | 'upcoming' | 'pending_approval' | 'completed'
  >('all');
  const [rejectingLotId, setRejectingLotId] = useState<string | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState('');
  const [inspectBidsLot, setInspectBidsLot] = useState<AuctionLot | null>(null);

  // Categories / Broadcast / CMS State
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<string>(PRIMARY_CATEGORY_GROUPS[5]);
  const [newCatType, setNewCatType] = useState<ListingType>('machinery');
  const [newCatHsn, setNewCatHsn] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatSubcategories, setNewCatSubcategories] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatForm, setEditCatForm] = useState<{
    name: string;
    primaryGroup: string;
    listingType: ListingType;
    hsnChapter: string;
    shortDesc: string;
    featuredSubcategoriesText: string;
  }>({
    name: '',
    primaryGroup: PRIMARY_CATEGORY_GROUPS[5],
    listingType: 'machinery',
    hsnChapter: '',
    shortDesc: '',
    featuredSubcategoriesText: '',
  });
  const [savingCategory, setSavingCategory] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [cmsInput, setCmsInput] = useState(siteBannerText);

  useEffect(() => {
    setCmsInput(siteBannerText);
  }, [siteBannerText]);

  const notify = (msg: string) => {
    setErrorNotice('');
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 4500);
  };

  const notifyError = (msg: string) => {
    setStatusNotice('');
    setErrorNotice(msg);
    setTimeout(() => setErrorNotice(''), 5500);
  };

  const pendingApprovalLots = auctions.filter((a) => a.status === 'pending_approval');
  const pendingUsers = users.filter((u) => u.status === 'pending');
  const pendingAdsCount = listings.filter(
    (l) => !l.isDeleted && l.moderationStatus === 'pending'
  ).length;
  const openReportsCount = listingReports.filter((r) => r.status === 'open').length;
  const recycleBinCount =
    recycleBin.catalogues.length + recycleBin.auctions.length + recycleBin.listings.length;
  const newBusinessInquiries = businessInquiries.filter((i) => i.status === 'new').length;
  const draftCataloguesCount = catalogues.filter((c) => c.status === 'draft_review').length;
  const newAuctionLeadsCount = adminAuctionLeads.filter((l) => l.status === 'New').length;
  const pendingVerificationsCount = adminVerifications.filter((v) => v.status === 'pending').length;
  const pendingLogisticsCount = adminLogisticsRequests.filter(
    (r) => r.status === 'New' || r.status === 'Assigned'
  ).length;
  const awaitingPlanRequestsCount = adminPlanRequests.filter(
    (p) => p.status === 'awaiting_payment'
  ).length;

  const pendingSubmissionCount = auctionSubmissions.filter(
    (s) =>
      s.listing.auctionSubmissionStatus === 'submitted' ||
      s.listing.auctionSubmissionStatus === 'under_review'
  ).length;
  const openCombinedEnquiriesCount = enquiriesHub?.summary.openCount || 0;

  interface PermissionedNavItem extends SidebarNavItem {
    requiredPerms?: StaffPermission[];
    adminOnly?: boolean;
  }

  const allNavItems: PermissionedNavItem[] = [
    {
      id: 'overview',
      label: 'Operations Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      section: 'Overview',
    },
    {
      id: 'ecosystem',
      label: 'Ecosystem & Submissions',
      icon: <GitBranch className="h-4 w-4" />,
      badge: pendingSubmissionCount || undefined,
      section: 'Overview',
      requiredPerms: ['view_reports', 'manage_auctions', 'manage_catalogues'],
    },
    {
      id: 'enquiries_hub',
      label: 'Central Enquiries Hub',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: openCombinedEnquiriesCount || enquiriesHub?.summary.total || undefined,
      section: 'Operations & Logs',
      requiredPerms: ['manage_enquiries'],
    },
    {
      id: 'users',
      label: 'Users & Permissions',
      icon: <Users className="h-4 w-4" />,
      badge: pendingUsers.length,
      section: 'Users & Access',
      requiredPerms: ['manage_users'],
    },
    {
      id: 'verifications',
      label: 'Business Verifications',
      icon: <BadgeCheck className="h-4 w-4" />,
      badge: pendingVerificationsCount,
      section: 'Users & Access',
      requiredPerms: ['manage_users'],
    },
    {
      id: 'marketplace_ads',
      label: 'Buy & Sell Moderation',
      icon: <Store className="h-4 w-4" />,
      badge: pendingAdsCount > 0 ? pendingAdsCount : listings.length,
      section: 'Marketplace',
      requiredPerms: ['moderate_listings'],
    },
    {
      id: 'reported_listings',
      label: 'Reported Ads & Fraud',
      icon: <Flag className="h-4 w-4" />,
      badge: openReportsCount || undefined,
      section: 'Marketplace',
      requiredPerms: ['moderate_listings'],
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: <FolderTree className="h-4 w-4" />,
      badge: categories.length,
      section: 'Marketplace',
      requiredPerms: ['manage_content'],
    },
    {
      id: 'catalogue_reader',
      label: 'Catalogue Reader (DOC/XLS/PDF)',
      icon: <FileSpreadsheet className="h-4 w-4" />,
      badge: draftCataloguesCount || catalogues.length,
      section: 'Official E-Auctions',
      requiredPerms: ['manage_catalogues', 'manage_auctions'],
    },
    {
      id: 'approvals',
      label: 'Auction Approvals',
      icon: <ShieldAlert className="h-4 w-4" />,
      badge: pendingApprovalLots.length,
      section: 'Official E-Auctions',
      requiredPerms: ['manage_auctions'],
    },
    {
      id: 'products',
      label: 'Official Auction Lots',
      icon: <Package className="h-4 w-4" />,
      badge: auctions.length,
      section: 'Official E-Auctions',
      requiredPerms: ['manage_auctions'],
    },
    {
      id: 'emd_payments',
      label: 'EMD Verification & Ledger',
      icon: <CreditCard className="h-4 w-4" />,
      badge: emdRecords.filter((r) => r.status === 'Pending').length,
      section: 'Official E-Auctions',
      requiredPerms: ['verify_emd', 'manage_accounts', 'manage_auctions'],
    },
    {
      id: 'bid_audit',
      label: 'Auction Bid Audit Log',
      icon: <Gavel className="h-4 w-4" />,
      badge: adminBids.length || undefined,
      section: 'Official E-Auctions',
      requiredPerms: ['manage_auctions'],
    },
    {
      id: 'auction_leads',
      label: 'Auction Leads CRM',
      icon: <Briefcase className="h-4 w-4" />,
      badge: newAuctionLeadsCount || adminAuctionLeads.length,
      section: 'Official E-Auctions',
      requiredPerms: ['manage_auctions', 'manage_enquiries'],
    },
    {
      id: 'logistics',
      label: 'Logistics & Inspection',
      icon: <Truck className="h-4 w-4" />,
      badge: pendingLogisticsCount,
      section: 'Official E-Auctions',
      requiredPerms: ['manage_enquiries'],
    },
    {
      id: 'contact_inquiries',
      label: 'Contact Config & Inquiries',
      icon: <Phone className="h-4 w-4" />,
      badge: newBusinessInquiries || businessInquiries.length,
      section: 'Operations & Logs',
      requiredPerms: ['manage_content', 'manage_enquiries'],
    },
    {
      id: 'reports',
      label: 'Reports & Excel Exports',
      icon: <BarChart3 className="h-4 w-4" />,
      section: 'Operations & Logs',
      requiredPerms: ['view_reports'],
    },
    {
      id: 'activity_logs',
      label: 'Platform Activity Logs',
      icon: <FileText className="h-4 w-4" />,
      section: 'Operations & Logs',
      requiredPerms: ['view_reports'],
    },
    {
      id: 'recycle_bin',
      label: 'Recycle Bin & Restore',
      icon: <RotateCcw className="h-4 w-4" />,
      badge: recycleBinCount || undefined,
      section: 'Operations & Logs',
      requiredPerms: ['moderate_listings', 'manage_auctions', 'manage_catalogues'],
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      section: 'Operations & Logs',
    },
    {
      id: 'cms',
      label: 'Banner CMS',
      icon: <Globe className="h-4 w-4" />,
      section: 'Operations & Logs',
      requiredPerms: ['manage_content'],
    },
    {
      id: 'settings',
      label: 'Source ZIP & Settings',
      icon: <Settings className="h-4 w-4" />,
      section: 'Operations & Logs',
      adminOnly: true,
    },
    {
      id: 'monetization',
      label: 'Launch & Monetization',
      icon: <Sliders className="h-4 w-4" />,
      section: monetizationSettings.freeLaunchPhase ? 'Commercial (Inactive)' : 'Commercial',
      requiredPerms: ['manage_accounts'],
    },
    {
      id: 'plans_billing',
      label: 'Plans & Payment Config',
      icon: <Sparkles className="h-4 w-4" />,
      badge: awaitingPlanRequestsCount,
      section: monetizationSettings.freeLaunchPhase ? 'Commercial (Inactive)' : 'Commercial',
      requiredPerms: ['manage_accounts'],
    },
    {
      id: 'revenue_analytics',
      label: 'Revenue & UTR Verification',
      icon: <IndianRupee className="h-4 w-4" />,
      badge: adminRevenue?.summary.pendingCount || undefined,
      section: monetizationSettings.freeLaunchPhase ? 'Commercial (Inactive)' : 'Commercial',
      requiredPerms: ['manage_accounts'],
    },
  ];

  const navItems: SidebarNavItem[] = allNavItems.filter((item) => {
    if (item.adminOnly && user?.role !== 'admin') return false;
    if (!item.requiredPerms || item.requiredPerms.length === 0) return true;
    return hasPermission(user, ...item.requiredPerms);
  });

  const effectiveTab: AdminTab = navItems.some((item) => item.id === activeTab)
    ? activeTab
    : ((navItems[0]?.id as AdminTab) || 'overview');

  useEffect(() => {
    if (navItems.length > 0 && !navItems.some((item) => item.id === activeTab)) {
      setActiveTab(navItems[0].id as AdminTab);
    }
  }, [user?.role, activeTab, navItems.length]);

  useEffect(() => {
    if (effectiveTab === 'users') {
      refreshUsers().catch(() => notifyError('Could not load accounts. Please retry.'));
    }
    if (effectiveTab === 'ecosystem' || effectiveTab === 'enquiries_hub') {
      refreshEcosystemData().catch(() => {});
    }
    if (effectiveTab === 'revenue_analytics') {
      fetchAdminRevenue(revFilters).catch(() => {});
    }
    if (
      effectiveTab === 'overview' ||
      effectiveTab === 'bid_audit' ||
      effectiveTab === 'activity_logs' ||
      effectiveTab === 'emd_payments' ||
      effectiveTab === 'users'
    ) {
      refreshAdminAuditData().catch(() => {});
    }
    if (
      effectiveTab === 'reported_listings' ||
      effectiveTab === 'recycle_bin' ||
      effectiveTab === 'marketplace_ads' ||
      effectiveTab === 'catalogue_reader'
    ) {
      refreshAdminReportsAndTrash().catch(() => {});
    }
    let active = true;
    adminService
      .getOverview()
      .then((res) => {
        if (active) setOverviewData(res);
      })
      .catch(() => {
        // Fallback smoothly to live context values if offline
      });
    return () => {
      active = false;
    };
  }, [effectiveTab]);

  // --- Excel Export Helper ---
  const exportToExcel = (rows: Record<string, unknown>[], sheetName: string, fileName: string) => {
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, fileName);
    notify(`Exported ${fileName}`);
  };

  // --- Module 1 Handlers ---
  const handleInquiryStatusChange = async (
    inq: BusinessInquiry,
    status: BusinessInquiry['status']
  ) => {
    try {
      const notes =
        inquiryNotes[inq.id] !== undefined ? inquiryNotes[inq.id] : inq.adminNotes || '';
      await updateBusinessInquiryStatus(inq.id, { status, adminNotes: notes });
      notify(`Inquiry from ${inq.companyName || inq.name} updated to "${status}".`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to update inquiry.');
    }
  };

  // --- Module 2 Handlers ---
  const handleUploadCatalogueFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCatalogue(true);
    setErrorNotice('');
    try {
      const parsed = await catalogueService.uploadAndParse(file);
      registerCatalogueDraft(parsed);
      setActiveCatalogueDraft(parsed);
      notify(
        `Extracted ${parsed.lots.length} lot(s) from "${parsed.originalFileName}". Please review highlighted fields before publishing.`
      );
    } catch (err) {
      notifyError(
        (err as { message?: string }).message ||
          'Failed to parse catalogue file. Please upload a valid DOC, DOCX, XLS, XLSX, CSV, or PDF file.'
      );
    } finally {
      setUploadingCatalogue(false);
      e.target.value = '';
    }
  };

  const updateDraftLotField = <K extends keyof ExtractedCatalogueLot>(
    tempId: string,
    field: K,
    value: ExtractedCatalogueLot[K]
  ) => {
    if (!activeCatalogueDraft) return;
    setActiveCatalogueDraft({
      ...activeCatalogueDraft,
      lots: activeCatalogueDraft.lots.map((lot) => {
        if (lot.tempId !== tempId) return lot;
        return {
          ...lot,
          [field]: value,
          uncertainFields: lot.uncertainFields.filter((f) => f !== String(field)),
        };
      }),
    });
  };

  const handleAddEmptyLotRow = () => {
    if (!activeCatalogueDraft) return;
    const newRow: ExtractedCatalogueLot = {
      tempId: `lot-manual-${Date.now()}`,
      lotNumber: `LOT-${activeCatalogueDraft.lots.length + 1}`,
      title: '',
      materialDescription: '',
      categorySlug: categories[0]?.slug || 'ms-scrap',
      quantity: null,
      unit: 'MT',
      hsnCode: '',
      gstPercent: 18,
      tcsPercent: 1,
      emdAmount: null,
      startingPrice: null,
      minIncrement: null,
      location: activeCatalogueDraft.location || '',
      auctionDate: activeCatalogueDraft.auctionDate || '',
      closingDate: activeCatalogueDraft.closingDate || '',
      imageUrl: '',
      gallery: [],
      uncertainFields: ['title', 'quantity', 'hsnCode', 'emdAmount', 'location'],
      include: true,
    };
    setActiveCatalogueDraft({
      ...activeCatalogueDraft,
      lots: [...activeCatalogueDraft.lots, newRow],
    });
  };

  const handleCreateManualCatalogue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCatForm.auctionTitle.trim() || !manualCatForm.companyName.trim()) {
      notifyError('Enter Auction Title and Selling Company Name.');
      return;
    }
    setCreatingManualCatalogue(true);
    try {
      const created = await createManualCatalogue({
        auctionTitle: manualCatForm.auctionTitle.trim(),
        companyName: manualCatForm.companyName.trim(),
        auctionReferenceNo: manualCatForm.auctionReferenceNo.trim(),
        location: manualCatForm.location.trim() || 'India',
        auctionDate: manualCatForm.auctionDate.trim(),
        closingDate: manualCatForm.closingDate.trim(),
        file: manualCatFile || undefined,
      });
      setActiveCatalogueDraft(created);
      setShowManualCatalogueForm(false);
      setManualCatForm({
        auctionTitle: '',
        companyName: '',
        auctionReferenceNo: '',
        location: '',
        auctionDate: '',
        closingDate: '',
      });
      setManualCatFile(null);
      notify(`Created manual catalogue "${created.auctionTitle}". Add lots and publish when ready.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to create manual catalogue.');
    } finally {
      setCreatingManualCatalogue(false);
    }
  };

  const handleAttachDraftFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCatalogueDraft) return;
    setUploadingDraftAttachment(true);
    try {
      const updated = await catalogueService.updateDraft(activeCatalogueDraft.id, {
        auctionTitle: activeCatalogueDraft.auctionTitle,
        companyName: activeCatalogueDraft.companyName,
        auctionReferenceNo: activeCatalogueDraft.auctionReferenceNo,
        auctionDate: activeCatalogueDraft.auctionDate,
        closingDate: activeCatalogueDraft.closingDate,
        location: activeCatalogueDraft.location,
        lots: activeCatalogueDraft.lots,
        file,
      });
      registerCatalogueDraft(updated);
      setActiveCatalogueDraft(updated);
      notify(`Attached "${updated.originalFileName}" to catalogue draft.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to attach catalogue document.');
    } finally {
      setUploadingDraftAttachment(false);
      e.target.value = '';
    }
  };

  const handleUploadLotPhoto = async (
    tempId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeCatalogueDraft) return;
    setUploadingLotPhotoId(tempId);
    try {
      const uploadedUrl = await uploadService.uploadImage(file);
      updateDraftLotField(tempId, 'imageUrl', uploadedUrl);
      notify('Lot photo uploaded.');
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to upload lot photo.');
    } finally {
      setUploadingLotPhotoId(null);
      e.target.value = '';
    }
  };

  const handleSaveCatalogueDraft = async () => {
    if (!activeCatalogueDraft) return;
    setSavingDraft(true);
    try {
      const updated = await updateCatalogueDraft(activeCatalogueDraft.id, {
        auctionTitle: activeCatalogueDraft.auctionTitle,
        companyName: activeCatalogueDraft.companyName,
        auctionReferenceNo: activeCatalogueDraft.auctionReferenceNo,
        auctionDate: activeCatalogueDraft.auctionDate,
        closingDate: activeCatalogueDraft.closingDate,
        location: activeCatalogueDraft.location,
        lots: activeCatalogueDraft.lots,
        versionNote: versionNote.trim() || undefined,
      });
      setActiveCatalogueDraft(updated);
      setVersionNote('');
      notify(`Catalogue draft saved as v${updated.version || 1}.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRestoreCatalogueVersion = async (versionNum: number) => {
    if (!activeCatalogueDraft) return;
    setRestoringVersion(versionNum);
    try {
      const restored = await restoreCatalogueVersion(activeCatalogueDraft.id, versionNum);
      setActiveCatalogueDraft(restored);
      notify(`Restored snapshot v${versionNum} into new version v${restored.version || 1}.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to restore version.');
    } finally {
      setRestoringVersion(null);
    }
  };

  const handleUploadSupportingDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCatalogueDraft) return;
    setUploadingSupportingDoc(true);
    try {
      const uploaded = await uploadService.uploadAttachment(file);
      const updated = await addCatalogueDocument(activeCatalogueDraft.id, {
        name: uploaded.name,
        url: uploaded.url,
        docType,
      });
      setActiveCatalogueDraft(updated);
      notify(`Attached supporting document "${uploaded.name}" to catalogue.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to attach supporting document.');
    } finally {
      setUploadingSupportingDoc(false);
      e.target.value = '';
    }
  };

  const handleDeleteSupportingDoc = async (docId: string) => {
    if (!activeCatalogueDraft) return;
    try {
      const updated = await deleteCatalogueDocument(activeCatalogueDraft.id, docId);
      setActiveCatalogueDraft(updated);
      notify('Supporting document removed.');
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to delete document.');
    }
  };

  const handleApproveAndPublishCatalogue = async () => {
    if (!activeCatalogueDraft) return;
    const selected = activeCatalogueDraft.lots.filter((l) => l.include);
    if (selected.length === 0) {
      notifyError('Select at least one lot row to publish.');
      return;
    }
    const missingTitle = selected.find((l) => !l.title.trim());
    if (missingTitle) {
      notifyError(
        `Lot "${missingTitle.lotNumber}" is missing a Title/Material name. Fill all required fields before publishing.`
      );
      return;
    }

    setApprovingCatalogue(true);
    try {
      const { catalogue, publishedLots } = await catalogueService.approveAndPublish(
        activeCatalogueDraft.id,
        {
          auctionTitle: activeCatalogueDraft.auctionTitle,
          companyName: activeCatalogueDraft.companyName,
          auctionReferenceNo: activeCatalogueDraft.auctionReferenceNo,
          auctionDate: activeCatalogueDraft.auctionDate,
          closingDate: activeCatalogueDraft.closingDate,
          location: activeCatalogueDraft.location,
          lots: activeCatalogueDraft.lots,
          publishStatus,
        }
      );
      registerPublishedCatalogue(catalogue, publishedLots);
      setActiveCatalogueDraft(catalogue);
      notify(
        `Approved & published ${publishedLots.length} auction lot(s) to Global E-Auction Materials and Upcoming Auctions!`
      );
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Failed to approve catalogue.');
    } finally {
      setApprovingCatalogue(false);
    }
  };

  const handleUnpublishCatalogue = async (cat: CatalogueImport) => {
    try {
      const updated = await unpublishCatalogue(cat.id);
      if (activeCatalogueDraft?.id === cat.id) {
        setActiveCatalogueDraft(updated);
      }
      notify(`Unpublished lots from "${cat.auctionTitle || cat.originalFileName}" back to draft.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to unpublish catalogue.');
    }
  };

  const handleDeleteCatalogue = async (cat: CatalogueImport) => {
    try {
      await deleteCatalogue(cat.id, false);
      if (activeCatalogueDraft?.id === cat.id) {
        setActiveCatalogueDraft(null);
      }
      notify(`Moved "${cat.auctionTitle || cat.originalFileName}" to Recycle Bin.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to delete catalogue.');
    }
  };

  // --- Enterprise CRM Handlers ---
  const getLeadDraft = (lead: AuctionLead) =>
    leadEdits[lead.id] || {
      status: lead.status,
      assignedTo: lead.assignedTo || '',
      adminNotes: lead.adminNotes || '',
    };

  const handleSaveAuctionLead = async (lead: AuctionLead) => {
    const draft = getLeadDraft(lead);
    try {
      await updateAdminAuctionLead(lead.id, draft);
      notify(`Auction lead ${lead.leadCode} updated (${draft.status}).`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Failed to update auction lead.');
    }
  };

  const handleReviewVerification = async (
    id: string,
    companyName: string,
    status: 'approved' | 'rejected'
  ) => {
    try {
      await reviewAdminVerification(id, {
        status,
        reviewNotes: verificationNotes[id] || '',
      });
      notify(`Verification for ${companyName} marked "${status}".`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to update verification.');
    }
  };

  const getLogisticsDraft = (req: LogisticsRequest) =>
    logisticsEdits[req.id] || {
      status: req.status,
      assignedTo: req.assignedTo || '',
      adminNotes: req.adminNotes || '',
    };

  const handleSaveLogistics = async (req: LogisticsRequest) => {
    const draft = getLogisticsDraft(req);
    try {
      await updateAdminLogisticsRequest(req.id, draft);
      notify(`Logistics request ${req.requestCode} saved (${draft.status}).`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Failed to update logistics request.');
    }
  };

  const getPlanDraft = (plan: SubscriptionPlan) =>
    planEdits[plan.id] || {
      priceMonthlyINR: plan.priceMonthlyINR,
      durationDays: plan.durationDays ?? 30,
      maxActiveListings: plan.maxActiveListings,
      featuredSlots: plan.featuredSlots,
      extraListingCredits: plan.extraListingCredits ?? 0,
      tagline: plan.tagline,
      isActive: plan.isActive,
    };

  const handleSavePlan = async (plan: SubscriptionPlan) => {
    const draft = getPlanDraft(plan);
    try {
      await updateAdminPlan(plan.id, draft);
      notify(`Subscription tier "${plan.name}" updated.`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to update subscription plan.');
    }
  };

  const handleUpdatePlanRequest = async (req: PlanRequest, status: PlanRequest['status']) => {
    try {
      await updateAdminPlanRequest(req.id, {
        status,
        notes: planReqNotes[req.id] !== undefined ? planReqNotes[req.id] : req.notes,
      });
      notify(`Plan request from ${req.companyName} marked "${status}".`);
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Failed to update plan request.');
    }
  };

  const categoryDist =
    overviewData?.categoryDistribution && overviewData.categoryDistribution.length > 0
      ? overviewData.categoryDistribution
      : Array.from(
          listings.reduce((acc, l) => {
            acc.set(l.categoryName, (acc.get(l.categoryName) || 0) + 1);
            return acc;
          }, new Map<string, number>())
        ).map(([category, count]) => ({ category, count }));

  const maxCategoryCount = Math.max(1, ...categoryDist.map((c) => c.count));

  const quickQuery = adminQuickSearch.trim().toLowerCase();
  const quickMatchingAds =
    quickQuery && hasPermission(user, 'moderate_listings')
      ? listings
          .filter(
            (l) =>
              !l.isDeleted &&
              (l.title.toLowerCase().includes(quickQuery) ||
                l.listingCode.toLowerCase().includes(quickQuery) ||
                l.sellerCompany.toLowerCase().includes(quickQuery))
          )
          .slice(0, 3)
      : [];
  const quickMatchingAuctions =
    quickQuery && hasPermission(user, 'manage_auctions')
      ? auctions
          .filter(
            (a) =>
              a.auctionCode.toLowerCase().includes(quickQuery) ||
              a.title.toLowerCase().includes(quickQuery) ||
              a.sellerName.toLowerCase().includes(quickQuery)
          )
          .slice(0, 3)
      : [];
  const quickMatchingUsers =
    quickQuery && hasPermission(user, 'manage_users')
      ? users
          .filter(
            (u) =>
              u.companyName.toLowerCase().includes(quickQuery) ||
              u.name.toLowerCase().includes(quickQuery) ||
              u.email.toLowerCase().includes(quickQuery)
          )
          .slice(0, 2)
      : [];
  const quickMatchingCatalogues =
    quickQuery && hasPermission(user, 'manage_catalogues', 'manage_auctions')
      ? catalogues
          .filter(
            (c) =>
              c.auctionTitle.toLowerCase().includes(quickQuery) ||
              c.companyName.toLowerCase().includes(quickQuery) ||
              c.auctionReferenceNo.toLowerCase().includes(quickQuery)
          )
          .slice(0, 2)
      : [];

  return (
    <DashboardLayout
      portalTitle={user ? ROLE_LABELS[user.role] : 'Staff Operations'}
      navItems={navItems}
      activeTab={effectiveTab}
      onTabChange={(id) => setActiveTab(id as AdminTab)}
      headerSearch={
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
          <input
            type="search"
            value={adminQuickSearch}
            onChange={(e) => setAdminQuickSearch(e.target.value)}
            placeholder="Quick jump: ads, auction lots, sellers, catalogues..."
            aria-label="Admin quick jump search"
            className="h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] pl-8 pr-3 text-xs text-[#172B43] placeholder-[#667085] focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
          {quickQuery && (
            <div className="absolute left-0 right-0 top-10 z-50 rounded-md border border-[#E5EAF0] bg-white p-2 shadow-lg">
              {quickMatchingAds.length === 0 &&
              quickMatchingAuctions.length === 0 &&
              quickMatchingUsers.length === 0 &&
              quickMatchingCatalogues.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#667085]">
                  No matching marketplace ads, lots, accounts, or catalogues.
                </p>
              ) : (
                <div className="space-y-1 text-xs">
                  {quickMatchingAds.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAdSearch(item.listingCode || item.title);
                        setActiveTab('marketplace_ads');
                        setAdminQuickSearch('');
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                    >
                      <span className="truncate font-medium text-[#10243A]">{item.title}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] font-semibold text-[#2457C5]">
                        AD · {item.listingCode}
                      </span>
                    </button>
                  ))}
                  {quickMatchingAuctions.map((lot) => (
                    <button
                      key={lot.id}
                      type="button"
                      onClick={() => {
                        setLotSearch(lot.auctionCode);
                        setActiveTab('products');
                        setAdminQuickSearch('');
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                    >
                      <span className="truncate font-medium text-[#10243A]">{lot.title}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] font-semibold text-[#F29D38]">
                        LOT · {lot.auctionCode}
                      </span>
                    </button>
                  ))}
                  {quickMatchingCatalogues.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCatalogueDraft(cat);
                        setActiveTab('catalogue_reader');
                        setAdminQuickSearch('');
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                    >
                      <span className="truncate font-medium text-[#10243A]">
                        {cat.auctionTitle || cat.originalFileName}
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] font-semibold text-emerald-700">
                        CATALOGUE
                      </span>
                    </button>
                  ))}
                  {quickMatchingUsers.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setAdminQuickSearch('');
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                    >
                      <span className="truncate font-medium text-[#10243A]">{acc.companyName}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] font-semibold text-[#667085]">
                        USER · {acc.role.toUpperCase()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      }
      primaryAction={
        <div className="flex items-center gap-2">
          {hasPermission(user, 'view_reports', 'manage_auctions', 'manage_catalogues') && (
            <button
              type="button"
              onClick={() => setActiveTab('ecosystem')}
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#10243A] hover:border-[#2457C5] whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#2457C5]" />
              <span>Ecosystem Hub</span>
            </button>
          )}
          {user?.role === 'admin' && (
            <a
              href="/api/export-zip"
              download="global-e-auction-source.zip"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2457C5] px-3.5 text-xs font-semibold text-white hover:bg-[#1D46A3] whitespace-nowrap"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Export ZIP</span>
            </a>
          )}
          {hasPermission(user, 'view_reports') && (
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'global-e-auction-master-report.csv',
                  exportSalesReportCSV(auctions),
                  'text/csv;charset=utf-8'
                )
              }
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#10243A] px-3.5 text-xs font-semibold text-white hover:bg-[#1E3A58] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      }
    >
      <DemoBanner className="mb-6 rounded-lg" />

      {statusNotice && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{statusNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{errorNotice}</span>
        </div>
      )}

      {/* ================= ECOSYSTEM ARCHITECTURE & SUBMISSION BRIDGE ================= */}
      {effectiveTab === 'ecosystem' && (
        <AdminEcosystemHubTab
          overview={ecosystemOverview}
          submissions={auctionSubmissions}
          canManageAuctions={hasPermission(user, 'manage_auctions', 'manage_catalogues')}
          canBroadcast={hasPermission(user, 'manage_content', 'manage_auctions', 'view_reports')}
          onRefresh={refreshEcosystemData}
          onNavigateTab={(t) => setActiveTab(t as AdminTab)}
          onReviewSubmission={reviewAuctionSubmission}
          onApproveToCatalogue={approveSubmissionToCatalogue}
          onBroadcast={broadcastNotification}
          onNotify={notify}
          onError={notifyError}
        />
      )}

      {/* ================= CENTRAL ENQUIRIES & FOLLOW-UP HUB ================= */}
      {effectiveTab === 'enquiries_hub' && (
        <AdminEnquiriesHubTab
          hub={enquiriesHub}
          onRefresh={refreshEcosystemData}
          onAddFollowUp={addEnquiryFollowUp}
          onNotify={notify}
          onError={notifyError}
        />
      )}

      {/* ================= OVERVIEW ================= */}
      {effectiveTab === 'overview' && (() => {
        const canUsers = hasPermission(user, 'manage_users');
        const canListings = hasPermission(user, 'moderate_listings');
        const canEnquiries = hasPermission(user, 'manage_enquiries');
        const canAuctions = hasPermission(user, 'manage_auctions');
        const canCatalogues = hasPermission(user, 'manage_catalogues', 'manage_auctions');
        const canEmd = hasPermission(user, 'verify_emd', 'manage_accounts', 'manage_auctions');
        const canAccounts = hasPermission(user, 'manage_accounts');
        const canReports = hasPermission(user, 'view_reports');
        const canCategories = hasPermission(user, 'manage_content');

        const totalUsersCount = overviewData?.stats.totalUsers ?? users.length;
        const buyersOnlyTotal =
          overviewData?.stats.buyersOnlyCount ??
          users.filter((u) => u.role === 'buyer').length;
        const sellersOnlyTotal =
          overviewData?.stats.sellersOnlyCount ??
          users.filter((u) => u.role === 'seller').length;
        const bothTotal =
          overviewData?.stats.bothCount ?? users.filter((u) => u.role === 'both').length;
        const verifiedTotal =
          overviewData?.stats.verifiedBusinesses ??
          users.filter((u) => u.status === 'verified' || u.verificationStatus === 'approved').length;

        const totalAds = overviewData?.stats.totalListings ?? listings.filter((l) => !l.isDeleted).length;
        const approvedAdsCount =
          overviewData?.stats.activeListings ??
          listings.filter(
            (l) => !l.isDeleted && (l.moderationStatus === 'approved' || !l.moderationStatus)
          ).length;
        const pendingListingApprovals =
          overviewData?.stats.pendingListingApprovals ?? pendingAdsCount;
        const rejectedAdsCount = listings.filter(
          (l) => !l.isDeleted && l.moderationStatus === 'rejected'
        ).length;

        const liveAuctionCount =
          overviewData?.stats.liveAuctions ?? auctions.filter((a) => a.status === 'live').length;
        const upcomingAuctionCount =
          overviewData?.stats.upcomingAuctions ?? auctions.filter((a) => a.status === 'upcoming').length;
        const completedAuctionCount =
          overviewData?.stats.completedAuctions ?? auctions.filter((a) => a.status === 'completed').length;
        const pendingApprovalAuctionCount =
          overviewData?.stats.pendingApprovalAuctions ?? pendingApprovalLots.length;
        const pendingCatCount =
          overviewData?.stats.pendingCatalogueApprovals ?? draftCataloguesCount;

        const totalEnquiriesCount =
          (overviewData?.stats.totalInquiries ?? businessInquiries.length) +
          (enquiriesHub?.summary.total ?? 0);
        const pendingEnquiriesTotal = newBusinessInquiries + openCombinedEnquiriesCount;

        const emdPending =
          overviewData?.stats.emdPendingCount ??
          emdRecords.filter((r) => r.status === 'Pending').length;
        const emdVerified =
          overviewData?.stats.emdVerifiedCount ??
          emdRecords.filter((r) => r.status === 'Verified').length;
        const emdRefunded =
          overviewData?.stats.emdRefundedCount ??
          emdRecords.filter((r) => r.status === 'Refunded').length;
        const emdVerifiedINR =
          overviewData?.stats.emdTotalVerifiedINR ??
          emdRecords
            .filter((r) => r.status === 'Verified')
            .reduce((sum, r) => sum + (r.amount || 0), 0);
        const verifiedRevINR =
          overviewData?.stats.verifiedRevenueINR ?? adminRevenue?.summary.totalRevenue ?? 0;
        const pendingSettleINR =
          overviewData?.stats.pendingSettlementINR ??
          adminRevenue?.summary.pendingSettlementINR ??
          0;

        const recentRegs =
          overviewData?.recentRegistrations && overviewData.recentRegistrations.length > 0
            ? overviewData.recentRegistrations
            : [...users]
                .sort((a, b) => (b.joinedDate || '').localeCompare(a.joinedDate || ''))
                .slice(0, 6);

        const pipelineTotalUsers = Math.max(1, users.length);
        const pipelineTotalAds = Math.max(1, totalAds);
        const pipelineTotalAuctions = Math.max(1, auctions.length);

        return (
          <div className="space-y-6">
            {/* Executive KPI Grid (Live Database Counters) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {canUsers && (
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Registered Accounts</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                    {totalUsersCount}{' '}
                    <span className="text-xs font-normal text-emerald-700">
                      ({verifiedTotal} verified)
                    </span>
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#667085] tabular-nums">
                    {buyersOnlyTotal} Buyers · {sellersOnlyTotal} Sellers · {bothTotal} Dual
                  </p>
                </button>
              )}

              {canListings && (
                <button
                  type="button"
                  onClick={() => {
                    if (pendingListingApprovals > 0) setAdModFilter('pending');
                    setActiveTab('marketplace_ads');
                  }}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Marketplace Listings</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                    {approvedAdsCount}{' '}
                    {pendingListingApprovals > 0 && (
                      <span className="text-xs font-semibold text-amber-700">
                        ({pendingListingApprovals} pending)
                      </span>
                    )}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#667085] tabular-nums">
                    {totalAds} total ads · {openReportsCount} fraud report(s)
                  </p>
                </button>
              )}

              {canEnquiries && (
                <button
                  type="button"
                  onClick={() => setActiveTab('enquiries_hub')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Total Enquiries &amp; RFQs</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#2457C5] tabular-nums">
                    {totalEnquiriesCount}{' '}
                    {pendingEnquiriesTotal > 0 && (
                      <span className="text-xs font-semibold text-amber-700">
                        ({pendingEnquiriesTotal} open)
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    {overviewData?.stats.totalQuotations ?? 0} buyer quotations · {pendingLogisticsCount} logistics
                  </p>
                </button>
              )}

              {canAuctions && (
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Official E-Auctions</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#2457C5] tabular-nums">
                    {auctions.length}{' '}
                    {pendingApprovalAuctionCount > 0 && (
                      <span className="text-xs font-semibold text-amber-700">
                        ({pendingApprovalAuctionCount} hold)
                      </span>
                    )}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#667085] tabular-nums">
                    {liveAuctionCount} live · {upcomingAuctionCount} upcoming · {completedAuctionCount} closed
                  </p>
                </button>
              )}

              {canCatalogues && (
                <button
                  type="button"
                  onClick={() => setActiveTab('catalogue_reader')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Auction Catalogues</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                    {catalogues.length}{' '}
                    {pendingCatCount > 0 && (
                      <span className="text-xs font-semibold text-amber-700">
                        ({pendingCatCount} pending)
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    {catalogues.filter((c) => c.status === 'approved').length} published official docs
                  </p>
                </button>
              )}

              {canUsers && (
                <button
                  type="button"
                  onClick={() => setActiveTab('verifications')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Pending KYC Verifications</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                    {overviewData?.stats.pendingVerifications ?? pendingVerificationsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-[#667085]">
                    {pendingUsers.length} account approvals · GSTIN review
                  </p>
                </button>
              )}

              {canEmd && (
                <button
                  type="button"
                  onClick={() => setActiveTab('emd_payments')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">EMD &amp; Escrow Ledger</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#10243A] tabular-nums">
                    {formatINR(emdVerifiedINR)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#667085] tabular-nums">
                    {emdPending} pending · {emdVerified} verified · {emdRefunded} refunded
                  </p>
                </button>
              )}

              {canAccounts && (
                <button
                  type="button"
                  onClick={() => setActiveTab('revenue_analytics')}
                  className="rounded-md border border-[#E5EAF0] bg-white p-5 text-left transition-colors hover:border-[#2457C5]"
                >
                  <p className="text-xs font-medium text-[#667085]">Payments &amp; Revenue</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                    {formatINR(verifiedRevINR)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#667085] tabular-nums">
                    {formatINR(pendingSettleINR)} pending UTR · {overviewData?.stats.premiumMembers ?? 0} plans
                  </p>
                </button>
              )}
            </div>

            {/* Visual Analytics Breakdown Charts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-md border border-[#E5EAF0] bg-white p-6 lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#10243A]">
                      Marketplace Inventory Distribution by Category
                    </h2>
                    <p className="text-xs text-[#667085]">
                      Live listing volume across active industrial scrap, metal, and machinery categories.
                    </p>
                  </div>
                  {canReports && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('reports')}
                      className="text-xs font-semibold text-[#2457C5] hover:underline"
                    >
                      Reports &amp; Exports →
                    </button>
                  )}
                </div>
                {categoryDist.length === 0 ? (
                  <p className="text-xs text-[#667085]">No marketplace listings recorded yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {categoryDist.map((item) => {
                      const pct = Math.max(8, Math.round((item.count / maxCategoryCount) * 100));
                      return (
                        <div key={item.category} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-medium text-[#172B43]">{item.category}</span>
                            <span className="ml-2 font-mono font-semibold text-[#10243A] tabular-nums">
                              {item.count}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-sm bg-[#F5F7FA]">
                            <div
                              className="h-full rounded-sm bg-[#2457C5]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-md border border-[#E5EAF0] bg-white p-6 lg:col-span-5 space-y-5">
                <div>
                  <h2 className="font-display text-base font-bold text-[#10243A]">
                    Platform Operations Breakdown
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Real-time split across accounts, marketplace moderation, and auction lots.
                  </p>
                </div>

                {/* Official Auctions Status Bar */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#10243A]">Auction Pipeline ({auctions.length})</span>
                    <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                      {liveAuctionCount} Live · {upcomingAuctionCount} Upcoming · {pendingApprovalLots.length} Hold
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-[#F5F7FA]">
                    <div
                      className="bg-emerald-600"
                      style={{ width: `${(liveAuctionCount / pipelineTotalAuctions) * 100}%` }}
                      title={`Live: ${liveAuctionCount}`}
                    />
                    <div
                      className="bg-[#2457C5]"
                      style={{ width: `${(upcomingAuctionCount / pipelineTotalAuctions) * 100}%` }}
                      title={`Upcoming: ${upcomingAuctionCount}`}
                    />
                    <div
                      className="bg-[#F29D38]"
                      style={{ width: `${(pendingApprovalLots.length / pipelineTotalAuctions) * 100}%` }}
                      title={`Pending: ${pendingApprovalLots.length}`}
                    />
                    <div
                      className="bg-slate-400"
                      style={{ width: `${(completedAuctionCount / pipelineTotalAuctions) * 100}%` }}
                      title={`Completed: ${completedAuctionCount}`}
                    />
                  </div>
                </div>

                {/* Marketplace Ad Moderation Bar */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#10243A]">Marketplace Moderation ({totalAds})</span>
                    <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                      {approvedAdsCount} Approved · {pendingAdsCount} Pending · {rejectedAdsCount} Rejected
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-[#F5F7FA]">
                    <div
                      className="bg-[#2457C5]"
                      style={{ width: `${(approvedAdsCount / pipelineTotalAds) * 100}%` }}
                    />
                    <div
                      className="bg-amber-500"
                      style={{ width: `${(pendingAdsCount / pipelineTotalAds) * 100}%` }}
                    />
                    <div
                      className="bg-red-500"
                      style={{ width: `${(rejectedAdsCount / pipelineTotalAds) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Account Verification Bar */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#10243A]">Business Accounts ({totalUsersCount})</span>
                    <span className="font-mono text-[11px] text-[#667085] tabular-nums">
                      {verifiedTotal} Verified · {pendingUsers.length} Pending Review
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-[#F5F7FA]">
                    <div
                      className="bg-emerald-600"
                      style={{ width: `${(verifiedTotal / pipelineTotalUsers) * 100}%` }}
                    />
                    <div
                      className="bg-amber-500"
                      style={{ width: `${(pendingUsers.length / pipelineTotalUsers) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-[#E5EAF0] pt-3">
                  {canCatalogues && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalogue_reader')}
                      className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-left hover:border-[#2457C5]"
                    >
                      <p className="text-xs font-semibold text-[#10243A]">Catalogue Reader</p>
                      <p className="text-[11px] text-[#667085]">{catalogues.length} total catalogues</p>
                    </button>
                  )}
                  {canCategories && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('categories')}
                      className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-left hover:border-[#2457C5]"
                    >
                      <p className="text-xs font-semibold text-[#10243A]">Categories</p>
                      <p className="text-[11px] text-[#667085]">{categories.length} active nodes</p>
                    </button>
                  )}
                  {canAuctions && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('approvals')}
                      className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-left hover:border-[#2457C5]"
                    >
                      <p className="text-xs font-semibold text-[#10243A]">Auction Approvals</p>
                      <p className="text-[11px] text-[#667085]">{pendingApprovalAuctionCount} pending lot(s)</p>
                    </button>
                  )}
                  {canEnquiries && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('logistics')}
                      className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-2 text-left hover:border-[#2457C5]"
                    >
                      <p className="text-xs font-semibold text-[#10243A]">Logistics Desk</p>
                      <p className="text-[11px] text-[#667085]">{pendingLogisticsCount} active request(s)</p>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Recent Registrations & Pending Account Approvals */}
              {canUsers && (
                <div className="rounded-md border border-[#E5EAF0] bg-white p-6 space-y-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-[#10243A]">
                        Recent Registrations ({totalUsersCount})
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('users')}
                        className="text-xs font-semibold text-[#2457C5] hover:underline"
                      >
                        Manage All Users →
                      </button>
                    </div>
                    <div className="mt-3 divide-y divide-[#E5EAF0]">
                      {recentRegs.slice(0, 5).map((u) => (
                        <div key={u.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#10243A]">{u.companyName}</p>
                            <p className="truncate text-[11px] text-[#667085]">
                              {u.name} · {ROLE_LABELS[u.role] || u.role} · {u.city}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <span
                              className={`text-[11px] font-semibold capitalize ${
                                u.status === 'verified'
                                  ? 'text-emerald-700'
                                  : u.status === 'pending'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {u.status}
                            </span>
                            {u.status === 'pending' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateUserAccountStatus(u.id, 'verified');
                                  notify(`${u.companyName} marked verified.`);
                                }}
                                className="ml-2 rounded bg-[#2457C5] px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-[#1D46A3]"
                              >
                                Approve
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Recent Activity Logs & Platform Alerts */}
              <div className="rounded-md border border-[#E5EAF0] bg-white p-6 space-y-5">
                {canReports && (
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-[#10243A]">
                        Recent System Activities
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('activity_logs')}
                        className="text-xs font-semibold text-[#2457C5] hover:underline"
                      >
                        Full Audit Trail →
                      </button>
                    </div>
                    {activityLogs.length === 0 ? (
                      <p className="py-3 text-xs text-[#667085]">
                        No recent staff or system audit events recorded yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E5EAF0]">
                        {activityLogs.slice(0, 4).map((log) => (
                          <div key={log.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#10243A]">{log.action}</p>
                              <p className="truncate text-[11px] text-[#667085]">
                                {log.actorName || 'System'} ({log.actorRole}) · {log.entityType}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] text-[#667085] tabular-nums">
                              {formatDateShort(log.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className={canReports ? 'border-t border-[#E5EAF0] pt-4' : ''}>
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#10243A]">
                      Notifications &amp; Alerts ({notifications.filter((n) => !n.read).length} unread)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notifications')}
                      className="text-xs font-semibold text-[#2457C5] hover:underline"
                    >
                      Notification Center →
                    </button>
                  </div>
                  <div className="divide-y divide-[#E5EAF0]">
                    {notifications.slice(0, 3).map((n) => (
                      <div key={n.id} className="py-2 text-xs">
                        <p className="font-semibold text-[#10243A]">{n.title}</p>
                        <p className="truncate text-[11px] text-[#667085]">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 border-t border-[#E5EAF0] pt-4 sm:grid-cols-2">
                  {(canAuctions || canEnquiries) && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('auction_leads')}
                      className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-3 text-left hover:border-[#2457C5]"
                    >
                      <p className="text-xs font-bold text-[#10243A]">
                        Auction Leads CRM ({adminAuctionLeads.length})
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#667085]">
                        {newAuctionLeadsCount} new liquidation mandates
                      </p>
                    </button>
                  )}
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="rounded-md border border-[#E5EAF0] bg-[#10243A] p-3 text-left text-white hover:bg-[#1E3A58]"
                    >
                      <p className="text-xs font-bold">Platform Settings &amp; ZIP</p>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        Super Admin settings &amp; project source export
                      </p>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= REVENUE MANAGEMENT & UTR RECONCILIATION ================= */}
      {effectiveTab === 'revenue_analytics' && (
        <div className="space-y-6">
          {/* 10 Revenue Breakdown KPI Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[
              {
                label: 'Total Revenue',
                val: adminRevenue?.summary.totalRevenue ?? 0,
                highlight: true,
              },
              {
                label: 'Monthly Revenue',
                val: adminRevenue?.summary.monthlyRevenue ?? 0,
                highlight: true,
              },
              {
                label: 'Seller Subscriptions',
                val: adminRevenue?.summary.sellerSubscriptionRevenue ?? 0,
              },
              {
                label: 'Buyer Memberships',
                val: adminRevenue?.summary.buyerMembershipRevenue ?? 0,
              },
              {
                label: 'Featured & Boosts',
                val: adminRevenue?.summary.featuredListingRevenue ?? 0,
              },
              {
                label: 'Advertisement Ads',
                val: adminRevenue?.summary.advertisementRevenue ?? 0,
              },
              {
                label: 'Listing Packages',
                val: adminRevenue?.summary.listingPackageRevenue ?? 0,
              },
              {
                label: 'Enterprise Packages',
                val: adminRevenue?.summary.enterpriseRevenue ?? 0,
              },
              {
                label: 'Transaction Service Fees',
                val: adminRevenue?.summary.transactionServiceFees ?? 0,
              },
              {
                label: 'Auction Service Revenue',
                val: adminRevenue?.summary.auctionServiceRevenue ?? 0,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className={`rounded-xl border p-4 ${
                  kpi.highlight
                    ? 'border-[#2457C5]/30 bg-[#10243A] text-white'
                    : 'border-[#E5EAF0] bg-white text-[#10243A]'
                }`}
              >
                <p
                  className={`text-[11px] font-medium ${
                    kpi.highlight ? 'text-slate-300' : 'text-[#667085]'
                  }`}
                >
                  {kpi.label}
                </p>
                <p className="mt-1 font-mono text-lg font-extrabold tabular-nums">
                  {formatINR(kpi.val)}
                </p>
              </div>
            ))}
          </div>

          {/* Filters & Export Toolbar */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#10243A]">
                  Revenue Analytics, GST Invoices &amp; UTR Settlement Ledger
                </h2>
                <p className="text-xs text-[#667085]">
                  Verified Invoices: {adminRevenue?.summary.verifiedCount ?? 0} · Pending UTR/Verification:{' '}
                  <strong className="text-amber-700">
                    {adminRevenue?.summary.pendingCount ?? 0} (
                    {formatINR(adminRevenue?.summary.pendingSettlementINR ?? 0)})
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    (adminRevenue?.transactions || []).map((t) => ({
                      InvoiceNo: t.invoiceNo,
                      ReferenceCode: t.referenceCode,
                      CustomerCompany: t.customerCompany,
                      CustomerEmail: t.customerEmail,
                      Category: t.revenueType,
                      Description: t.description,
                      BaseINR: t.baseAmountINR,
                      GSTINR: t.gstAmountINR,
                      TotalINR: t.totalAmountINR,
                      PaymentMethod: t.paymentMethod,
                      UTRorGatewayID: t.utrNumber || t.gatewayPaymentId || '',
                      Status: t.paymentStatus,
                      CreatedAt: t.createdAt,
                      VerifiedAt: t.verifiedAt || '',
                    })),
                    'RevenueLedger',
                    'GEA-Revenue-Ledger.xlsx'
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#10243A] px-4 text-xs font-semibold text-white hover:bg-[#2457C5]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Export Revenue Excel (.xlsx)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#E5EAF0] pt-4 sm:grid-cols-5">
              <div>
                <label className="block text-[11px] font-semibold text-[#667085]">
                  Start Date
                </label>
                <input
                  type="date"
                  value={revFilters.startDate}
                  onChange={(e) => setRevFilters({ ...revFilters, startDate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#667085]">End Date</label>
                <input
                  type="date"
                  value={revFilters.endDate}
                  onChange={(e) => setRevFilters({ ...revFilters, endDate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#667085]">
                  Revenue Stream
                </label>
                <select
                  value={revFilters.revenueType}
                  onChange={(e) =>
                    setRevFilters({ ...revFilters, revenueType: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs"
                >
                  <option value="all">All Revenue Streams</option>
                  <option value="seller_subscription">Seller Subscriptions</option>
                  <option value="buyer_membership">Buyer Memberships</option>
                  <option value="featured_listing">Featured / Boosted Ads</option>
                  <option value="advertisement">Industrial Ad Campaigns</option>
                  <option value="listing_package">Extra &amp; Bulk Listing Packs</option>
                  <option value="enterprise_package">Enterprise Packages</option>
                  <option value="transaction_fee">Transaction / Escrow Fees</option>
                  <option value="auction_service">Auction Service Revenue</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#667085]">
                  Customer / Invoice Search
                </label>
                <input
                  type="text"
                  value={revFilters.customer}
                  onChange={(e) => setRevFilters({ ...revFilters, customer: e.target.value })}
                  placeholder="Company, email, invoice..."
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 text-xs"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => fetchAdminRevenue(revFilters)}
                  className="h-9 flex-1 rounded-lg bg-[#2457C5] px-3 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                >
                  Filter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const reset = { startDate: '', endDate: '', revenueType: 'all', customer: '' };
                    setRevFilters(reset);
                    fetchAdminRevenue(reset);
                  }}
                  className="h-9 rounded-lg border border-[#E5EAF0] px-3 text-xs font-semibold text-[#667085] hover:bg-[#F5F7FA]"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Invoices & UTR Verification Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5EAF0] text-[#667085]">
                    <th className="pb-2.5 font-medium">Invoice &amp; Date</th>
                    <th className="pb-2.5 font-medium">Customer &amp; Description</th>
                    <th className="pb-2.5 font-medium">Stream</th>
                    <th className="pb-2.5 text-right font-medium">Total (Incl. GST)</th>
                    <th className="pb-2.5 font-medium">Method / UTR Ref</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 text-right font-medium">Admin Reconciliation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF0]">
                  {(adminRevenue?.transactions || []).map((tx: RevenueTransaction) => (
                    <tr key={tx.id}>
                      <td className="py-3 pr-3">
                        <p className="font-mono font-bold text-[#2457C5]">{tx.invoiceNo}</p>
                        <p className="text-[11px] text-[#667085]">{formatDateShort(tx.createdAt)}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-[#10243A]">{tx.customerCompany}</p>
                        <p className="text-[11px] text-[#667085]">{tx.description}</p>
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-[#172B43]">
                        {tx.revenueType}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono font-bold text-[#10243A] tabular-nums">
                        {formatINR(tx.totalAmountINR)}
                        <p className="text-[10px] font-normal text-[#667085]">
                          Base {formatINR(tx.baseAmountINR)} + GST {formatINR(tx.gstAmountINR)}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-mono text-[11px] font-semibold text-[#172B43]">
                          {tx.paymentMethod}
                        </p>
                        {tx.paymentStatus === 'pending' ? (
                          <input
                            type="text"
                            value={txUtrOverrides[tx.id] ?? tx.utrNumber ?? ''}
                            onChange={(e) =>
                              setTxUtrOverrides((prev) => ({ ...prev, [tx.id]: e.target.value }))
                            }
                            placeholder="Verify / enter UTR..."
                            className="mt-1 h-7 w-36 rounded border border-[#E5EAF0] bg-[#F5F7FA] px-2 font-mono text-[11px]"
                          />
                        ) : (
                          <p className="font-mono text-[11px] text-[#667085]">
                            {tx.utrNumber || tx.gatewayPaymentId || '—'}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-bold uppercase">
                        <span
                          className={
                            tx.paymentStatus === 'verified'
                              ? 'text-emerald-700'
                              : tx.paymentStatus === 'failed' || tx.paymentStatus === 'refunded'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }
                        >
                          {tx.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {tx.paymentStatus === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={verifyingTxId === tx.id}
                                onClick={async () => {
                                  setVerifyingTxId(tx.id);
                                  try {
                                    await verifyAdminTransaction(tx.id, {
                                      status: 'verified',
                                      utrNumber: txUtrOverrides[tx.id] ?? tx.utrNumber,
                                    });
                                    notify(
                                      `Invoice ${tx.invoiceNo} verified & entitlements activated.`
                                    );
                                  } catch (err) {
                                    notifyError(
                                      (err as { message?: string }).message ||
                                        'Unable to verify transaction.'
                                    );
                                  } finally {
                                    setVerifyingTxId(null);
                                  }
                                }}
                                className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                              >
                                Approve &amp; Activate
                              </button>
                              <button
                                type="button"
                                disabled={verifyingTxId === tx.id}
                                onClick={async () => {
                                  setVerifyingTxId(tx.id);
                                  try {
                                    await verifyAdminTransaction(tx.id, { status: 'failed' });
                                    notify(`Invoice ${tx.invoiceNo} marked Failed.`);
                                  } finally {
                                    setVerifyingTxId(null);
                                  }
                                }}
                                className="rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {tx.paymentStatus === 'verified' && (
                            <button
                              type="button"
                              disabled={verifyingTxId === tx.id}
                              onClick={async () => {
                                setVerifyingTxId(tx.id);
                                try {
                                  await verifyAdminTransaction(tx.id, { status: 'refunded' });
                                  notify(`Invoice ${tx.invoiceNo} marked Refunded.`);
                                } finally {
                                  setVerifyingTxId(null);
                                }
                              }}
                              className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-[11px] font-semibold text-[#667085] hover:text-red-700"
                            >
                              Mark Refunded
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

          {/* Issue Official Auction Service Invoice */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#10243A]">
                Issue Auction Service Fee / Setup Invoice
              </h3>
              <p className="text-xs text-[#667085]">
                Bill corporate clients for Forward/Reverse/Scrap/Machinery E-Auction execution fees (adds 18% GST automatically).
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCreatingAuctionInvoice(true);
                try {
                  const tx = await createAuctionServiceInvoice({
                    leadId: auctionInvoiceForm.leadId || undefined,
                    customerCompany: auctionInvoiceForm.customerCompany.trim() || undefined,
                    customerEmail: auctionInvoiceForm.customerEmail.trim() || undefined,
                    baseAmountINR: Number(auctionInvoiceForm.baseAmountINR) || 25000,
                    description: auctionInvoiceForm.description.trim() || undefined,
                    utrNumber: auctionInvoiceForm.utrNumber.trim() || undefined,
                    markVerified: auctionInvoiceForm.markVerified,
                  });
                  setAuctionInvoiceForm({
                    leadId: '',
                    customerCompany: '',
                    customerEmail: '',
                    baseAmountINR: '25000',
                    description: '',
                    utrNumber: '',
                    markVerified: false,
                  });
                  notify(`Issued Auction Service Invoice ${tx.invoiceNo}.`);
                } catch (err) {
                  notifyError(
                    (err as { message?: string }).message || 'Unable to issue auction invoice.'
                  );
                } finally {
                  setCreatingAuctionInvoice(false);
                }
              }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Link Auction Lead (Optional)
                </label>
                <select
                  value={auctionInvoiceForm.leadId}
                  onChange={(e) => {
                    const lead = adminAuctionLeads.find((l) => l.id === e.target.value);
                    setAuctionInvoiceForm({
                      ...auctionInvoiceForm,
                      leadId: e.target.value,
                      customerCompany: lead ? lead.companyName : auctionInvoiceForm.customerCompany,
                      customerEmail: lead ? lead.email : auctionInvoiceForm.customerEmail,
                      description: lead
                        ? `Auction Mandate (${lead.leadCode}) — ${lead.auctionTypeRequested || 'Forward Auction (FA)'}`
                        : auctionInvoiceForm.description,
                    });
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs"
                >
                  <option value="">Manual Client Entry</option>
                  {adminAuctionLeads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.leadCode} · {l.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Client Company *
                </label>
                <input
                  type="text"
                  required={!auctionInvoiceForm.leadId}
                  value={auctionInvoiceForm.customerCompany}
                  onChange={(e) =>
                    setAuctionInvoiceForm({
                      ...auctionInvoiceForm,
                      customerCompany: e.target.value,
                    })
                  }
                  placeholder="Client Legal Name"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Base Service Fee (INR, Excl. 18% GST) *
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={auctionInvoiceForm.baseAmountINR}
                  onChange={(e) =>
                    setAuctionInvoiceForm({
                      ...auctionInvoiceForm,
                      baseAmountINR: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Service Description &amp; UTR (Optional)
                </label>
                <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={auctionInvoiceForm.description}
                    onChange={(e) =>
                      setAuctionInvoiceForm({
                        ...auctionInvoiceForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Auction Event Setup & Bidder Verification Fee"
                    className="h-9 rounded-lg border border-[#E5EAF0] px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={auctionInvoiceForm.utrNumber}
                    onChange={(e) =>
                      setAuctionInvoiceForm({
                        ...auctionInvoiceForm,
                        utrNumber: e.target.value,
                      })
                    }
                    placeholder="Bank UTR Reference (if paid)"
                    className="h-9 rounded-lg border border-[#E5EAF0] px-3 font-mono text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-col justify-end gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={auctionInvoiceForm.markVerified}
                    onChange={(e) =>
                      setAuctionInvoiceForm({
                        ...auctionInvoiceForm,
                        markVerified: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#2457C5]"
                  />
                  <span>Mark Paid &amp; Verified Immediately</span>
                </label>
                <button
                  type="submit"
                  disabled={creatingAuctionInvoice}
                  className="h-9 rounded-lg bg-[#10243A] px-4 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-60"
                >
                  {creatingAuctionInvoice ? 'Issuing Invoice...' : 'Issue Auction Service Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODULE 2: AUTOMATIC AUCTION CATALOGUE READER ================= */}
      {effectiveTab === 'catalogue_reader' && (
        <div className="space-y-6">
          {/* Catalogue Console Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-[#E5EAF0] bg-white p-4">
              <p className="text-[11px] font-medium text-[#667085]">Total Catalogues</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#10243A] tabular-nums">
                {catalogues.length}
              </p>
            </div>
            <div className="rounded-md border border-[#E5EAF0] bg-white p-4">
              <p className="text-[11px] font-medium text-[#667085]">Drafts Pending Review</p>
              <p className="mt-1 font-mono text-xl font-bold text-amber-700 tabular-nums">
                {catalogues.filter((c) => c.status !== 'approved').length}
              </p>
            </div>
            <div className="rounded-md border border-[#E5EAF0] bg-white p-4">
              <p className="text-[11px] font-medium text-[#667085]">Published Official</p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                {catalogues.filter((c) => c.status === 'approved').length}
              </p>
            </div>
            <div className="rounded-md border border-[#E5EAF0] bg-white p-4">
              <p className="text-[11px] font-medium text-[#667085]">Total Catalogue Lots</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#2457C5] tabular-nums">
                {catalogues.reduce((sum, c) => sum + c.lots.length, 0)}
              </p>
            </div>
          </div>

          {/* Upload & Manual Authoring Box */}
          <div className="rounded-md border border-[#E5EAF0] bg-white p-6 space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="inline-block rounded-sm border border-[#2457C5]/20 bg-[#2457C5]/5 px-2 py-0.5 text-[11px] font-semibold text-[#2457C5]">
                  Document Parsing &amp; Manual Authoring
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-[#10243A]">
                  Automatic Auction Catalogue Reader
                </h2>
                <p className="mt-1 text-xs text-[#667085]">
                  Upload Word (DOC / DOCX), Excel (XLS / XLSX / CSV), or PDF catalogues—or compose an official auction catalogue manually with lot photos, GST/TCS rates, and printable preview.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowManualCatalogueForm((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#10243A] bg-white px-4 py-2.5 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>{showManualCatalogueForm ? 'Close Manual Form' : 'Create Manual Catalogue'}</span>
                </button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D46A3] whitespace-nowrap">
                  <Upload className="h-4 w-4" />
                  <span>
                    {uploadingCatalogue ? 'Parsing Catalogue...' : 'Upload DOC / XLS / PDF'}
                  </span>
                  <input
                    type="file"
                    accept=".doc,.docx,.xls,.xlsx,.csv,.pdf"
                    disabled={uploadingCatalogue}
                    onChange={handleUploadCatalogueFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {showManualCatalogueForm && (
              <form
                onSubmit={handleCreateManualCatalogue}
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#10243A]">
                    Compose New Official Auction Catalogue
                  </h3>
                  <span className="text-[11px] text-[#667085]">
                    Creates an editable draft with an optional reference document attachment.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Auction Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={manualCatForm.auctionTitle}
                      onChange={(e) =>
                        setManualCatForm({ ...manualCatForm, auctionTitle: e.target.value })
                      }
                      placeholder="e.g. Q2 Industrial Ferrous & Plant Liquidation"
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Selling Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={manualCatForm.companyName}
                      onChange={(e) =>
                        setManualCatForm({ ...manualCatForm, companyName: e.target.value })
                      }
                      placeholder="e.g. Tata Steel Downstream Products Ltd."
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Auction Reference No.
                    </label>
                    <input
                      type="text"
                      value={manualCatForm.auctionReferenceNo}
                      onChange={(e) =>
                        setManualCatForm({
                          ...manualCatForm,
                          auctionReferenceNo: e.target.value,
                        })
                      }
                      placeholder="e.g. GEA/2026/MAN-01"
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Plant / Yard Location
                    </label>
                    <input
                      type="text"
                      value={manualCatForm.location}
                      onChange={(e) =>
                        setManualCatForm({ ...manualCatForm, location: e.target.value })
                      }
                      placeholder="e.g. Chakan MIDC, Pune"
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Auction Date (YYYY-MM-DD)
                    </label>
                    <input
                      type="text"
                      value={manualCatForm.auctionDate}
                      onChange={(e) =>
                        setManualCatForm({ ...manualCatForm, auctionDate: e.target.value })
                      }
                      placeholder="2026-12-20"
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Closing Date (YYYY-MM-DD)
                    </label>
                    <input
                      type="text"
                      value={manualCatForm.closingDate}
                      onChange={(e) =>
                        setManualCatForm({ ...manualCatForm, closingDate: e.target.value })
                      }
                      placeholder="2026-12-22"
                      className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 font-mono text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-[#172B43]">
                      Optional Catalogue File Attachment (DOC / XLS / PDF)
                    </label>
                    <input
                      type="file"
                      accept=".doc,.docx,.xls,.xlsx,.csv,.pdf"
                      onChange={(e) => setManualCatFile(e.target.files?.[0] || null)}
                      className="mt-1 block w-full text-xs text-[#667085] file:mr-3 file:rounded-lg file:border file:border-[#E5EAF0] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#10243A]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualCatalogueForm(false)}
                    className="rounded-lg border border-[#E5EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#172B43]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingManualCatalogue}
                    className="rounded-lg bg-[#10243A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-60"
                  >
                    {creatingManualCatalogue ? 'Creating Draft...' : 'Create Catalogue Draft'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Editable Review Screen */}
          {activeCatalogueDraft && (
            <div className="rounded-xl border-2 border-[#2457C5]/30 bg-white p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EAF0] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#10243A]">
                      Editable Review Screen — {activeCatalogueDraft.originalFileName}
                    </h3>
                    <span className="rounded-sm border border-[#2457C5]/30 bg-[#2457C5]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#2457C5]">
                      v{activeCatalogueDraft.version || 1}
                    </span>
                    {activeCatalogueDraft.linkedListingId && (
                      <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <Layers className="h-3 w-3" />
                        <span>Marketplace Bridge Linked</span>
                      </span>
                    )}
                    <span className="rounded-sm border border-[#E5EAF0] bg-[#F5F7FA] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#172B43]">
                      {activeCatalogueDraft.extractionMethod === 'gemini-ai'
                        ? 'AI + Document Parser'
                        : 'Structured / Manual'}
                    </span>
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                        activeCatalogueDraft.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-300 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {activeCatalogueDraft.status.replace('_', ' ')}
                    </span>
                  </div>
                  {activeCatalogueDraft.extractionWarning && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{activeCatalogueDraft.extractionWarning}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowVersionHistory((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                  >
                    <History className="h-3.5 w-3.5 text-[#2457C5]" />
                    <span>
                      Versions ({activeCatalogueDraft.versions?.length || activeCatalogueDraft.version || 1})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCataloguePreview(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#2457C5]" />
                    <span>Preview Catalogue</span>
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]">
                    <Upload className="h-3.5 w-3.5 text-[#2457C5]" />
                    <span>
                      {uploadingDraftAttachment ? 'Uploading...' : 'Attach / Replace File'}
                    </span>
                    <input
                      type="file"
                      accept=".doc,.docx,.xls,.xlsx,.csv,.pdf"
                      disabled={uploadingDraftAttachment}
                      onChange={handleAttachDraftFile}
                      className="hidden"
                    />
                  </label>
                  <a
                    href={activeCatalogueDraft.fileUrl}
                    download={activeCatalogueDraft.originalFileName}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#2457C5]" />
                    <span>Download File</span>
                  </a>
                </div>
              </div>

              {/* Header Details */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Auction Title
                  </label>
                  <input
                    type="text"
                    value={activeCatalogueDraft.auctionTitle}
                    onChange={(e) =>
                      setActiveCatalogueDraft({
                        ...activeCatalogueDraft,
                        auctionTitle: e.target.value,
                      })
                    }
                    placeholder="Enter auction title"
                    className={`mt-1 h-9 w-full rounded-lg border px-3 text-xs ${
                      !activeCatalogueDraft.auctionTitle
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-[#E5EAF0]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Selling Company Name
                  </label>
                  <input
                    type="text"
                    value={activeCatalogueDraft.companyName}
                    onChange={(e) =>
                      setActiveCatalogueDraft({
                        ...activeCatalogueDraft,
                        companyName: e.target.value,
                      })
                    }
                    placeholder="Missing — enter company name"
                    className={`mt-1 h-9 w-full rounded-lg border px-3 text-xs ${
                      !activeCatalogueDraft.companyName
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-[#E5EAF0]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Auction Reference Number
                  </label>
                  <input
                    type="text"
                    value={activeCatalogueDraft.auctionReferenceNo}
                    onChange={(e) =>
                      setActiveCatalogueDraft({
                        ...activeCatalogueDraft,
                        auctionReferenceNo: e.target.value,
                      })
                    }
                    placeholder="Missing — e.g. GEA/2026/CAT-01"
                    className={`mt-1 h-9 w-full rounded-lg border px-3 font-mono text-xs ${
                      !activeCatalogueDraft.auctionReferenceNo
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-[#E5EAF0]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Default Plant / Yard Location
                  </label>
                  <input
                    type="text"
                    value={activeCatalogueDraft.location}
                    onChange={(e) =>
                      setActiveCatalogueDraft({
                        ...activeCatalogueDraft,
                        location: e.target.value,
                      })
                    }
                    placeholder="City, State"
                    className={`mt-1 h-9 w-full rounded-lg border px-3 text-xs ${
                      !activeCatalogueDraft.location
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-[#E5EAF0]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Auction Start Date (ISO / YYYY-MM-DD)
                  </label>
                  <input
                    type="text"
                    value={activeCatalogueDraft.auctionDate}
                    onChange={(e) =>
                      setActiveCatalogueDraft({
                        ...activeCatalogueDraft,
                        auctionDate: e.target.value,
                      })
                    }
                    placeholder="YYYY-MM-DD"
                    className={`mt-1 h-9 w-full rounded-lg border px-3 font-mono text-xs ${
                      !activeCatalogueDraft.auctionDate
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-[#E5EAF0]'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B43]">
                    Closing Date (ISO / YYYY-MM-DD)
                  </label>
                  <input
                    type="text"
                    value={activeCatalogueDraft.closingDate}
                    onChange={(e) =>
                      setActiveCatalogueDraft({
                        ...activeCatalogueDraft,
                        closingDate: e.target.value,
                      })
                    }
                    placeholder="YYYY-MM-DD"
                    className={`mt-1 h-9 w-full rounded-lg border px-3 font-mono text-xs ${
                      !activeCatalogueDraft.closingDate
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-[#E5EAF0]'
                    }`}
                  />
                </div>
              </div>

              {/* Multi-Lot Editable Cards */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#10243A]">
                    Extracted Lots ({activeCatalogueDraft.lots.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddEmptyLotRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Lot Row</span>
                  </button>
                </div>

                {activeCatalogueDraft.lots.map((lot, idx) => {
                  const isUncertain = (field: string, emptyCheck: boolean) =>
                    lot.uncertainFields.includes(field) || emptyCheck;
                  return (
                    <div
                      key={lot.tempId}
                      className={`rounded-xl border p-4 space-y-3 ${
                        lot.include
                          ? 'border-[#E5EAF0] bg-[#F5F7FA]'
                          : 'border-[#E5EAF0] bg-slate-100 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#10243A]">
                          <input
                            type="checkbox"
                            checked={lot.include}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'include', e.target.checked)
                            }
                          />
                          <span>
                            Lot Row #{idx + 1} · {lot.lotNumber || 'No Lot No.'}
                          </span>
                        </label>

                        <div className="flex items-center gap-2">
                          {lot.uncertainFields.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <AlertTriangle className="h-3 w-3" />
                              <span>
                                Review highlighted fields ({lot.uncertainFields.join(', ')})
                              </span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setActiveCatalogueDraft({
                                ...activeCatalogueDraft,
                                lots: activeCatalogueDraft.lots.filter(
                                  (l) => l.tempId !== lot.tempId
                                ),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2 py-1 text-[11px] text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Lot Number
                          </label>
                          <input
                            type="text"
                            value={lot.lotNumber}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'lotNumber', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 font-mono text-xs ${
                              isUncertain('lotNumber', !lot.lotNumber)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Lot Title / Material Name *
                          </label>
                          <input
                            type="text"
                            value={lot.title}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'title', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 text-xs ${
                              isUncertain('title', !lot.title)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Category
                          </label>
                          <select
                            value={lot.categorySlug}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'categorySlug', e.target.value)
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.slug}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Material Description
                          </label>
                          <textarea
                            rows={2}
                            value={lot.materialDescription}
                            onChange={(e) =>
                              updateDraftLotField(
                                lot.tempId,
                                'materialDescription',
                                e.target.value
                              )
                            }
                            className={`mt-1 w-full rounded-lg border p-2 text-xs ${
                              isUncertain('materialDescription', !lot.materialDescription)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Quantity
                          </label>
                          <input
                            type="number"
                            value={lot.quantity ?? ''}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(
                                lot.tempId,
                                'quantity',
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 font-mono text-xs ${
                              isUncertain('quantity', lot.quantity === null)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Unit
                          </label>
                          <input
                            type="text"
                            value={lot.unit}
                            placeholder="MT / Unit / Lot"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'unit', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 text-xs ${
                              isUncertain('unit', !lot.unit)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            HSN Code
                          </label>
                          <input
                            type="text"
                            value={lot.hsnCode}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'hsnCode', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 font-mono text-xs ${
                              isUncertain('hsnCode', !lot.hsnCode)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            GST %
                          </label>
                          <input
                            type="number"
                            value={lot.gstPercent ?? ''}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(
                                lot.tempId,
                                'gstPercent',
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 font-mono text-xs ${
                              isUncertain('gstPercent', lot.gstPercent === null)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            TCS %
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={lot.tcsPercent ?? ''}
                            placeholder="e.g. 1"
                            onChange={(e) =>
                              updateDraftLotField(
                                lot.tempId,
                                'tcsPercent',
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 font-mono text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            EMD (INR)
                          </label>
                          <input
                            type="number"
                            value={lot.emdAmount ?? ''}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(
                                lot.tempId,
                                'emdAmount',
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 font-mono text-xs ${
                              isUncertain('emdAmount', lot.emdAmount === null)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Reserve Price (INR)
                          </label>
                          <input
                            type="number"
                            value={lot.startingPrice ?? ''}
                            placeholder="Optional / Missing"
                            onChange={(e) =>
                              updateDraftLotField(
                                lot.tempId,
                                'startingPrice',
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 font-mono text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Location
                          </label>
                          <input
                            type="text"
                            value={lot.location}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'location', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 text-xs ${
                              isUncertain('location', !lot.location)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#667085]">
                            Auction Date / Closing
                          </label>
                          <input
                            type="text"
                            value={lot.auctionDate}
                            placeholder="YYYY-MM-DD"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'auctionDate', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded-lg border px-2.5 font-mono text-xs ${
                              isUncertain('auctionDate', !lot.auctionDate)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[#E5EAF0] bg-white'
                            }`}
                          />
                        </div>

                        <div className="sm:col-span-3 flex flex-wrap items-center gap-3 rounded-lg border border-[#E5EAF0] bg-white px-3 py-2">
                          {lot.imageUrl ? (
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded border border-[#E5EAF0]">
                              <img
                                src={lot.imageUrl}
                                alt={lot.title || lot.lotNumber}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-dashed border-[#E5EAF0] bg-[#F5F7FA] text-[#667085]">
                              <ImagePlus className="h-4 w-4" />
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#10243A] hover:bg-slate-200">
                              <ImagePlus className="h-3.5 w-3.5 text-[#2457C5]" />
                              <span>
                                {uploadingLotPhotoId === lot.tempId
                                  ? 'Uploading...'
                                  : lot.imageUrl
                                    ? 'Replace Lot Photo'
                                    : 'Upload Lot Photo'}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={uploadingLotPhotoId === lot.tempId}
                                onChange={(e) => handleUploadLotPhoto(lot.tempId, e)}
                                className="hidden"
                              />
                            </label>
                            {lot.imageUrl && (
                              <button
                                type="button"
                                onClick={() => updateDraftLotField(lot.tempId, 'imageUrl', '')}
                                className="rounded border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                              >
                                Remove Photo
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Version History & Safe Restore Panel */}
              {showVersionHistory && (
                <div className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#10243A]">
                      <History className="h-4 w-4 text-[#2457C5]" />
                      <span>
                        Catalogue Version History &amp; Safe Restore (Current: v{activeCatalogueDraft.version || 1})
                      </span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowVersionHistory(false)}
                      className="text-xs font-semibold text-[#667085] hover:text-[#10243A]"
                    >
                      Close
                    </button>
                  </div>
                  {!activeCatalogueDraft.versions || activeCatalogueDraft.versions.length === 0 ? (
                    <p className="text-xs text-[#667085]">
                      Save a draft revision with an optional note to create your first version snapshot.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5EAF0] rounded-lg border border-[#E5EAF0] bg-white">
                      {activeCatalogueDraft.versions
                        .slice()
                        .sort((a, b) => b.version - a.version)
                        .map((ver) => (
                          <div
                            key={ver.version}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#10243A]">
                                <span className="font-mono text-[#2457C5]">v{ver.version}</span> ·{' '}
                                {ver.note || 'Catalogue revision'}
                              </p>
                              <p className="text-[11px] text-[#667085]">
                                Saved by {ver.updatedBy} · {formatDateTime(ver.updatedAt)} ·{' '}
                                {ver.lots.length} lot(s)
                              </p>
                            </div>
                            {ver.version !== (activeCatalogueDraft.version || 1) && (
                              <button
                                type="button"
                                disabled={restoringVersion === ver.version}
                                onClick={() => handleRestoreCatalogueVersion(ver.version)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#2457C5]/40 bg-[#2457C5]/5 px-3 py-1.5 text-xs font-semibold text-[#2457C5] hover:bg-[#2457C5] hover:text-white disabled:opacity-50"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>
                                  {restoringVersion === ver.version
                                    ? 'Restoring...'
                                    : `Restore v${ver.version}`}
                                </span>
                              </button>
                            )}
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* Supporting Documents Manager (PDF, Excel, STC, Inspection Reports, Images) */}
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#10243A]">
                      <Paperclip className="h-4 w-4 text-[#2457C5]" />
                      <span>
                        Supporting Auction Documents ({activeCatalogueDraft.supportingDocuments?.length || 0})
                      </span>
                    </h4>
                    <p className="text-[11px] text-[#667085]">
                      Attach Special Terms (STC), Inspection Reports, or PDF/Image sheets accessible on Auction Detail &amp; Buyer Portal.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as CatalogueDocument['docType'])}
                      aria-label="Supporting document type"
                      className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-semibold text-[#10243A]"
                    >
                      <option value="auction_stc">Auction STC / Terms</option>
                      <option value="inspection_report">Inspection Report</option>
                      <option value="catalogue_pdf">Catalogue PDF</option>
                      <option value="excel_sheet">Lot Sheet (DOCX/PDF)</option>
                      <option value="image">Yard Photo</option>
                    </select>
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#10243A] px-3 text-xs font-semibold text-white hover:bg-[#2457C5]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingSupportingDoc ? 'Uploading...' : 'Attach Document'}</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.jpg,.jpeg,.png,.webp"
                        disabled={uploadingSupportingDoc}
                        onChange={handleUploadSupportingDoc}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {activeCatalogueDraft.supportingDocuments &&
                  activeCatalogueDraft.supportingDocuments.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {activeCatalogueDraft.supportingDocuments.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate font-semibold text-[#2457C5] hover:underline"
                            >
                              {doc.name}
                            </a>
                            <p className="text-[10px] uppercase text-[#667085]">
                              {doc.docType.replace('_', ' ')} · {doc.uploadedBy}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteSupportingDoc(doc.id)}
                            className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                            aria-label={`Remove ${doc.name}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              {/* Approval Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAF0] pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-[#172B43]">Publish As:</label>
                  <select
                    value={publishStatus}
                    onChange={(e) => setPublishStatus(e.target.value as 'upcoming' | 'live')}
                    className="h-9 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold"
                  >
                    <option value="upcoming">Upcoming Official Auctions</option>
                    <option value="live">Live Official Auctions</option>
                  </select>
                  <input
                    type="text"
                    value={versionNote}
                    onChange={(e) => setVersionNote(e.target.value)}
                    placeholder="Revision note (e.g. Updated EMD & Qty)"
                    className="h-9 w-56 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {activeCatalogueDraft.status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleUnpublishCatalogue(activeCatalogueDraft)}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Unpublish Lots
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingDraft}
                    onClick={handleSaveCatalogueDraft}
                    className="rounded-lg border border-[#E5EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                  >
                    {savingDraft ? 'Saving Version...' : 'Save Draft Version'}
                  </button>
                  <button
                    type="button"
                    disabled={approvingCatalogue}
                    onClick={handleApproveAndPublishCatalogue}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {approvingCatalogue
                        ? 'Publishing Lots...'
                        : `Approve & Publish (${
                            activeCatalogueDraft.lots.filter((l) => l.include).length
                          } Lots)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Uploaded Catalogues History */}
          <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
            <h3 className="mb-4 font-display text-base font-bold text-[#10243A]">
              Official Auction Catalogues ({catalogues.length})
            </h3>
            {catalogues.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#667085]">
                No catalogues created or uploaded yet. Upload a DOC, DOCX, XLS, XLSX, or PDF catalogue or create one manually above.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5EAF0] text-xs text-[#667085]">
                      <th className="pb-2.5 font-medium">Original File</th>
                      <th className="pb-2.5 font-medium">Auction Title &amp; Company</th>
                      <th className="pb-2.5 font-medium">Lots</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {catalogues.map((cat) => (
                      <tr key={cat.id}>
                        <td className="py-3 pr-4">
                          <p className="text-xs font-semibold text-[#10243A]">
                            {cat.originalFileName}
                          </p>
                          <p className="text-[11px] text-[#667085]">
                            {formatDateTime(cat.createdAt)}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="text-xs font-medium text-[#10243A]">
                            {cat.auctionTitle || 'Untitled Auction'}{' '}
                            <span className="ml-1 font-mono text-[10px] font-bold text-[#2457C5]">
                              v{cat.version || 1}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#667085]">
                            {cat.companyName || 'Company pending review'} ·{' '}
                            {cat.auctionReferenceNo || 'No Ref'}
                            {cat.supportingDocuments && cat.supportingDocuments.length > 0
                              ? ` · ${cat.supportingDocuments.length} doc(s)`
                              : ''}
                          </p>
                        </td>
                        <td className="py-3 font-mono text-xs tabular-nums">{cat.lots.length}</td>
                        <td className="py-3 text-xs capitalize">
                          <span
                            className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${
                              cat.status === 'approved'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {cat.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setActiveCatalogueDraft(cat)}
                              className="rounded-lg border border-[#E5EAF0] px-2.5 py-1 text-xs font-medium text-[#10243A] hover:bg-[#F5F7FA]"
                            >
                              {cat.status === 'approved' ? 'Edit / Re-publish' : 'Review & Approve'}
                            </button>
                            {cat.status === 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleUnpublishCatalogue(cat)}
                                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                              >
                                Unpublish
                              </button>
                            )}
                            <a
                              href={cat.fileUrl}
                              download={cat.originalFileName}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#10243A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2457C5]"
                            >
                              <Download className="h-3 w-3" />
                              <span>File</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDeleteCatalogue(cat)}
                              className="inline-flex items-center rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                              aria-label="Move catalogue to recycle bin"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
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

      {/* ================= MODULE 1: ADMIN CONTACT CONFIGURATION & INQUIRIES ================= */}
      {effectiveTab === 'contact_inquiries' && (
        <div className="space-y-6">
          <AdminContactConfiguration
            initialConfig={adminContactInfo}
            onSave={updateContactInfo}
          />

          {/* Saved Business Inquiries Inbox */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#10243A]">
                  Buyer &amp; Business Inquiries ({businessInquiries.length})
                </h3>
                <p className="text-xs text-[#667085]">
                  Inquiries submitted via Homepage, Contact Us, Product Detail, or Auction Detail forms.
                </p>
              </div>
              <div className="flex gap-1.5">
                {(['all', 'new', 'reviewed', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setInquiryFilter(st)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize ${
                      inquiryFilter === st
                        ? 'border-[#10243A] bg-[#10243A] text-white'
                        : 'border-[#E5EAF0] bg-white text-[#667085]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {businessInquiries.filter((i) =>
              inquiryFilter === 'all' ? true : i.status === inquiryFilter
            ).length === 0 ? (
              <p className="py-10 text-center text-xs text-[#667085]">
                No inquiries matching this filter.
              </p>
            ) : (
              <div className="space-y-4">
                {businessInquiries
                  .filter((i) => (inquiryFilter === 'all' ? true : i.status === inquiryFilter))
                  .map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#10243A]">
                            {inq.name} · {inq.companyName || 'Individual / Firm'}
                          </p>
                          <p className="text-xs text-[#667085]">
                            <span className="font-mono">{inq.phone}</span> · {inq.email} · Material:{' '}
                            <strong>{inq.interestedMaterial || 'General'}</strong>
                            {inq.sourcePage ? ` · From ${inq.sourcePage}` : ''}
                            {inq.auctionCode ? ` · Lot ${inq.auctionCode}` : ''}
                            {inq.listingCode ? ` · Ad ${inq.listingCode}` : ''}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#667085]">
                            Submitted {formatDateTime(inq.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            inq.status === 'new'
                              ? 'border-[#2457C5]/30 bg-[#2457C5]/10 text-[#2457C5]'
                              : inq.status === 'reviewed'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {inq.status}
                        </span>
                      </div>

                      <p className="rounded-lg border border-[#E5EAF0] bg-white p-3 text-xs text-[#172B43]">
                        {inq.inquiryMessage}
                      </p>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={
                            inquiryNotes[inq.id] !== undefined
                              ? inquiryNotes[inq.id]
                              : inq.adminNotes || ''
                          }
                          onChange={(e) =>
                            setInquiryNotes((prev) => ({ ...prev, [inq.id]: e.target.value }))
                          }
                          placeholder="Internal admin follow-up notes..."
                          className="h-9 flex-1 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          {(['new', 'reviewed', 'resolved'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleInquiryStatusChange(inq, st)}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize ${
                                inq.status === st
                                  ? 'border-[#10243A] bg-[#10243A] text-white'
                                  : 'border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA]'
                              }`}
                            >
                              Mark {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= AUCTION LEADS CRM ================= */}
      {effectiveTab === 'auction_leads' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Sell Through Global E-Auction — Leads CRM ({adminAuctionLeads.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Review industrial liquidation proposals, assign account managers, and track inspection &amp; conversion status.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...AUCTION_LEAD_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLeadFilter(st)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    leadFilter === st
                      ? 'border-[#10243A] bg-[#10243A] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#667085] hover:border-[#2457C5]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {adminAuctionLeads.filter((l) => (leadFilter === 'All' ? true : l.status === leadFilter))
            .length === 0 ? (
            <p className="py-12 text-center text-xs text-[#667085]">
              No auction leads matching "{leadFilter}".
            </p>
          ) : (
            <div className="space-y-4">
              {adminAuctionLeads
                .filter((l) => (leadFilter === 'All' ? true : l.status === leadFilter))
                .map((lead) => {
                  const draft = getLeadDraft(lead);
                  return (
                    <div
                      key={lead.id}
                      className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#2457C5]">
                            {lead.leadCode} · {lead.materialCategory}
                          </span>
                          <p className="text-sm font-bold text-[#10243A]">
                            {lead.companyName} — {lead.contactPerson}
                          </p>
                          <p className="text-xs text-[#667085]">
                            <span className="font-mono">{lead.phone}</span> · {lead.email}
                            {lead.gstNumber ? ` · GST: ${lead.gstNumber}` : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block rounded-sm border border-[#2457C5]/20 bg-white px-2.5 py-0.5 text-xs font-semibold text-[#10243A]">
                            {lead.status}
                          </span>
                          <p className="mt-1 font-mono text-[11px] text-[#667085]">
                            {formatDateTime(lead.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#E5EAF0] bg-white p-3 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-[#667085]">Estimated Qty:</span>{' '}
                          <strong className="font-mono text-[#10243A]">
                            {lead.estimatedQuantity} {lead.unit}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#667085]">Location:</span>{' '}
                          <strong className="text-[#10243A]">{lead.location}</strong>
                        </div>
                        <div>
                          <span className="text-[#667085]">Expected Value:</span>{' '}
                          <strong className="font-mono text-[#10243A]">
                            {lead.expectedValue || 'On Inspection'}
                          </strong>
                        </div>
                        <div className="sm:col-span-3 pt-1 text-[#172B43]">
                          <strong>Description:</strong> {lead.materialDescription}
                          {lead.remarks ? ` · Remarks: ${lead.remarks}` : ''}
                        </div>
                        {lead.attachments.length > 0 && (
                          <div className="sm:col-span-3 flex flex-wrap gap-2 pt-1">
                            {lead.attachments.map((att, idx) => (
                              <a
                                key={`${lead.id}-att-${idx}`}
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-semibold text-[#2457C5] hover:underline"
                              >
                                <Download className="h-3 w-3" />
                                <span>{att.name}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                        <div className="sm:col-span-3">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setLeadEdits((prev) => ({
                                ...prev,
                                [lead.id]: {
                                  ...draft,
                                  status: e.target.value as AuctionLeadStatus,
                                },
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-semibold text-[#10243A]"
                          >
                            {AUCTION_LEAD_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="text"
                            value={draft.assignedTo}
                            onChange={(e) =>
                              setLeadEdits((prev) => ({
                                ...prev,
                                [lead.id]: { ...draft, assignedTo: e.target.value },
                              }))
                            }
                            placeholder="Assign team / manager..."
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            value={draft.adminNotes}
                            onChange={(e) =>
                              setLeadEdits((prev) => ({
                                ...prev,
                                [lead.id]: { ...draft, adminNotes: e.target.value },
                              }))
                            }
                            placeholder="Internal valuation / inspection notes..."
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => handleSaveAuctionLead(lead)}
                            className="h-9 w-full rounded-lg bg-[#2457C5] px-3 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                          >
                            Save Lead
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ================= BUSINESS VERIFICATIONS (KYC) ================= */}
      {effectiveTab === 'verifications' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Business KYC Verification Queue ({adminVerifications.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Verified Business badges only appear publicly after administrator approval of uploaded GST/company documents.
              </p>
            </div>
            <div className="flex gap-1.5">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setVerificationFilter(st)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize ${
                    verificationFilter === st
                      ? 'border-[#10243A] bg-[#10243A] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#667085]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {adminVerifications.filter((v) =>
            verificationFilter === 'all' ? true : v.status === verificationFilter
          ).length === 0 ? (
            <p className="py-12 text-center text-xs text-[#667085]">
              No verification submissions matching "{verificationFilter}".
            </p>
          ) : (
            <div className="space-y-4">
              {adminVerifications
                .filter((v) =>
                  verificationFilter === 'all' ? true : v.status === verificationFilter
                )
                .map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#10243A]">{ver.companyName}</p>
                        <p className="text-xs text-[#667085]">
                          GSTIN: <span className="font-mono font-semibold">{ver.gstin}</span> ·{' '}
                          {ver.userName || 'Account'} ({ver.userEmail || ver.userId})
                        </p>
                        <p className="mt-0.5 text-xs text-[#667085]">Address: {ver.address}</p>
                        <p className="mt-0.5 text-[11px] text-[#667085]">
                          Submitted {formatDateTime(ver.submittedAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-sm border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          ver.status === 'approved'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : ver.status === 'rejected'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {ver.status}
                      </span>
                    </div>

                    {ver.documentUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {ver.documentUrls.map((doc, idx) => (
                          <a
                            key={`${ver.id}-doc-${idx}`}
                            href={doc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#2457C5] hover:border-[#2457C5]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>{doc.label || 'KYC Document'}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={
                          verificationNotes[ver.id] !== undefined
                            ? verificationNotes[ver.id]
                            : ver.reviewNotes || ''
                        }
                        onChange={(e) =>
                          setVerificationNotes((prev) => ({
                            ...prev,
                            [ver.id]: e.target.value,
                          }))
                        }
                        placeholder="Verification remarks / rejection reason..."
                        className="h-9 flex-1 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewVerification(ver.id, ver.companyName, 'approved')
                          }
                          className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          Approve Verified
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewVerification(ver.id, ver.companyName, 'rejected')
                          }
                          className="rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ================= LOGISTICS & INSPECTION ================= */}
      {effectiveTab === 'logistics' && (
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Logistics &amp; Material Inspection Requests ({adminLogisticsRequests.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#667085]">
                Coordinate pre-bid plant inspections, crane/loading support, and industrial freight dispatches.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...LOGISTICS_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLogisticsFilter(st)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    logisticsFilter === st
                      ? 'border-[#10243A] bg-[#10243A] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#667085]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {adminLogisticsRequests.filter((r) =>
            logisticsFilter === 'All' ? true : r.status === logisticsFilter
          ).length === 0 ? (
            <p className="py-12 text-center text-xs text-[#667085]">
              No logistics or inspection requests matching "{logisticsFilter}".
            </p>
          ) : (
            <div className="space-y-4">
              {adminLogisticsRequests
                .filter((r) => (logisticsFilter === 'All' ? true : r.status === logisticsFilter))
                .map((req) => {
                  const draft = getLogisticsDraft(req);
                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#2457C5]">
                            {req.requestCode} · {req.serviceType}
                          </span>
                          <p className="text-sm font-bold text-[#10243A]">
                            {req.companyName} — {req.contactPerson}
                          </p>
                          <p className="text-xs text-[#667085]">
                            <span className="font-mono">{req.phone}</span> · {req.email}
                            {req.listingCode ? ` · Ad: ${req.listingCode}` : ''}
                            {req.auctionCode ? ` · Lot: ${req.auctionCode}` : ''}
                          </p>
                        </div>
                        <span className="rounded-sm border border-[#E5EAF0] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#10243A]">
                          {req.status}
                        </span>
                      </div>

                      <div className="rounded-lg border border-[#E5EAF0] bg-white p-3 text-xs text-[#172B43] space-y-1">
                        <p>
                          <strong>Pickup:</strong> {req.pickupLocation}
                          {req.deliveryLocation ? ` → Delivery: ${req.deliveryLocation}` : ''}
                          {req.preferredDate ? ` · Preferred Date: ${req.preferredDate}` : ''}
                        </p>
                        <p>
                          <strong>Material Details:</strong> {req.materialDetails}
                        </p>
                        {req.notes && (
                          <p className="text-[#667085]">
                            <strong>Client Notes:</strong> {req.notes}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                        <div className="sm:col-span-3">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setLogisticsEdits((prev) => ({
                                ...prev,
                                [req.id]: {
                                  ...draft,
                                  status: e.target.value as LogisticsRequestStatus,
                                },
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-semibold text-[#10243A]"
                          >
                            {LOGISTICS_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="text"
                            value={draft.assignedTo}
                            onChange={(e) =>
                              setLogisticsEdits((prev) => ({
                                ...prev,
                                [req.id]: { ...draft, assignedTo: e.target.value },
                              }))
                            }
                            placeholder="Assign inspector / transporter..."
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            value={draft.adminNotes}
                            onChange={(e) =>
                              setLogisticsEdits((prev) => ({
                                ...prev,
                                [req.id]: { ...draft, adminNotes: e.target.value },
                              }))
                            }
                            placeholder="Dispatch / inspection notes..."
                            className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => handleSaveLogistics(req)}
                            className="h-9 w-full rounded-lg bg-[#2457C5] px-3 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                          >
                            Update
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ================= FREE MARKETPLACE ADS MODERATION ================= */}
      {effectiveTab === 'marketplace_ads' && (() => {
        const q = adSearch.trim().toLowerCase();
        const nowMs = Date.now();
        const filteredAds = listings.filter((ad) => {
          if (ad.isDeleted) return false;
          const isExpired = Boolean(ad.expiresAt && Date.parse(ad.expiresAt) < nowMs);
          if (adModFilter === 'expired') {
            if (!isExpired) return false;
          } else if (adModFilter !== 'all') {
            if ((ad.moderationStatus || 'approved') !== adModFilter) return false;
          }
          if (adTypeFilter !== 'all' && ad.listingType !== adTypeFilter) return false;
          if (!q) return true;
          return (
            ad.listingCode.toLowerCase().includes(q) ||
            ad.title.toLowerCase().includes(q) ||
            ad.sellerCompany.toLowerCase().includes(q) ||
            ad.city.toLowerCase().includes(q)
          );
        });
        const adsPerPage = 15;
        const adTotalPages = Math.max(1, Math.ceil(filteredAds.length / adsPerPage));
        const safeAdPage = Math.min(adPage, adTotalPages);
        const visibleAds = filteredAds.slice(
          (safeAdPage - 1) * adsPerPage,
          safeAdPage * adsPerPage
        );
        return (
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#10243A]">
                  Buy &amp; Sell Marketplace Moderation ({filteredAds.length})
                </h2>
                <p className="text-xs text-[#667085]">
                  Approve new listings before public visibility, renew expiring ads, or move policy-violating listings to Recycle Bin.
                </p>
              </div>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2457C5] hover:underline"
              >
                <span>View Public Marketplace</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            {monetizationSettings.freeLaunchPhase && (
              <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-[#10243A]">
                <span className="font-semibold">100% Free Launch Active:</span> Paid sponsored/boost badges are automatically hidden on the public marketplace while free launch mode is enabled.
              </div>
            )}

            {/* Moderation Status Filter Pills */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Statuses' },
                  { id: 'pending', label: `Pending Approval (${pendingAdsCount})` },
                  { id: 'approved', label: 'Approved' },
                  { id: 'rejected', label: 'Rejected' },
                  { id: 'expired', label: 'Expired (30d+)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setAdModFilter(m.id);
                    setAdPage(1);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    adModFilter === m.id
                      ? m.id === 'pending'
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-[#2457C5] bg-[#2457C5] text-white'
                      : m.id === 'pending' && pendingAdsCount > 0
                        ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Types' },
                    { id: 'scrap', label: 'Scrap' },
                    { id: 'machinery', label: 'Machinery' },
                    { id: 'equipment', label: 'Equipment' },
                    { id: 'surplus', label: 'Surplus' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setAdTypeFilter(t.id);
                      setAdPage(1);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      adTypeFilter === t.id
                        ? 'border-[#10243A] bg-[#10243A] text-white'
                        : 'border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={adSearch}
                onChange={(e) => {
                  setAdSearch(e.target.value);
                  setAdPage(1);
                }}
                placeholder="Search code, title, seller, city..."
                className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none sm:w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5EAF0] text-xs text-[#667085]">
                    <th className="pb-3 font-medium">Code</th>
                    <th className="pb-3 font-medium">Title &amp; Seller</th>
                    <th className="pb-3 font-medium">Moderation</th>
                    <th className="pb-3 text-right font-medium">Price</th>
                    <th className="pb-3 text-right font-medium">Placement &amp; Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF0]">
                  {visibleAds.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-[#667085]">
                        No listings match the current moderation or asset type filter.
                      </td>
                    </tr>
                  ) : (
                    visibleAds.map((ad) => {
                      const modStatus = ad.moderationStatus || 'approved';
                      const isExpired = Boolean(ad.expiresAt && Date.parse(ad.expiresAt) < nowMs);
                      return (
                        <React.Fragment key={ad.id}>
                          <tr>
                            <td className="py-3 font-mono text-xs font-semibold text-[#2457C5]">
                              {ad.listingCode}
                            </td>
                            <td className="py-3 pr-4">
                              <Link
                                to={`/listing/${ad.id}`}
                                className="text-xs font-semibold text-[#10243A] hover:underline"
                              >
                                {ad.title}
                              </Link>
                              <p className="text-xs text-[#667085]">
                                {ad.sellerCompany} · {ad.city} · {ad.status}
                                {ad.expiresAt ? ` · Exp ${formatDateShort(ad.expiresAt)}` : ''}
                                {isExpired ? ' (Expired)' : ''}
                              </p>
                              {ad.moderationNote && (
                                <p className="mt-0.5 text-[11px] text-amber-800">
                                  Note: {ad.moderationNote}
                                </p>
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                                    modStatus === 'approved'
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : modStatus === 'rejected'
                                        ? 'border-red-200 bg-red-50 text-red-800'
                                        : 'border-amber-300 bg-amber-50 text-amber-900'
                                  }`}
                                >
                                  {modStatus}
                                </span>
                                {modStatus !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateListing(ad.id, {
                                        moderationStatus: 'approved',
                                        moderationNote: '',
                                      });
                                      notify(`${ad.listingCode} approved & published.`);
                                    }}
                                    className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                                  >
                                    Approve
                                  </button>
                                )}
                                {modStatus !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingAdId(rejectingAdId === ad.id ? null : ad.id);
                                      setRejectAdNote(ad.moderationNote || '');
                                    }}
                                    className="rounded border border-red-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                                  >
                                    Reject
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3 text-right font-mono text-xs font-semibold text-[#10243A] tabular-nums">
                              {formatINR(ad.price)}
                            </td>
                            <td className="py-3 text-right">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await renewListing(ad.id);
                                      notify(`${ad.listingCode} renewed for 30 days.`);
                                    } catch (err) {
                                      notifyError(
                                        (err as { message?: string }).message || 'Unable to renew.'
                                      );
                                    }
                                  }}
                                  className="rounded-lg border border-[#E5EAF0] px-2 py-1 text-xs font-medium text-[#172B43] hover:bg-[#F5F7FA]"
                                >
                                  Renew (+30d)
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateListing(ad.id, { featured: !ad.featured });
                                    notify(
                                      `${ad.listingCode} ${ad.featured ? 'unfeatured' : 'featured'}.`
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium ${
                                    ad.featured
                                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                                      : 'border-[#E5EAF0] text-[#667085]'
                                  }`}
                                >
                                  <Star className="h-3 w-3" />
                                  <span>{ad.featured ? 'Featured' : 'Feature'}</span>
                                </button>
                                {!monetizationSettings.freeLaunchPhase && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await updateListing(ad.id, { isSponsored: !ad.isSponsored });
                                        notify(
                                          `${ad.listingCode} sponsored status ${
                                            !ad.isSponsored ? 'enabled' : 'disabled'
                                          }.`
                                        );
                                      }}
                                      className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                                        ad.isSponsored
                                          ? 'border-[#2457C5]/40 bg-[#2457C5]/10 text-[#2457C5]'
                                          : 'border-[#E5EAF0] text-[#667085]'
                                      }`}
                                    >
                                      {ad.isSponsored ? 'Sponsored' : 'Sponsor'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await updateListing(ad.id, {
                                          isHomepagePromoted: !ad.isHomepagePromoted,
                                        });
                                        notify(
                                          `${ad.listingCode} homepage promotion ${
                                            !ad.isHomepagePromoted ? 'enabled' : 'disabled'
                                          }.`
                                        );
                                      }}
                                      className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                                        ad.isHomepagePromoted
                                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                          : 'border-[#E5EAF0] text-[#667085]'
                                      }`}
                                    >
                                      {ad.isHomepagePromoted ? 'Homepage On' : 'Homepage'}
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteListing(ad.id, false);
                                    notify(`${ad.listingCode} moved to Recycle Bin.`);
                                  }}
                                  className="inline-flex items-center rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                  aria-label="Move listing to recycle bin"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          {rejectingAdId === ad.id && (
                            <tr className="bg-[#F5F7FA]">
                              <td colSpan={5} className="p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={rejectAdNote}
                                    onChange={(e) => setRejectAdNote(e.target.value)}
                                    placeholder="Rejection reason visible to seller (e.g. incomplete specs or prohibited item)..."
                                    className="h-8 flex-1 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs text-[#172B43]"
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateListing(ad.id, {
                                        moderationStatus: 'rejected',
                                        moderationNote:
                                          rejectAdNote.trim() ||
                                          'Rejected during admin moderation review.',
                                      });
                                      setRejectingAdId(null);
                                      notify(`${ad.listingCode} rejected with review note.`);
                                    }}
                                    className="h-8 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                                  >
                                    Confirm Rejection
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRejectingAdId(null)}
                                    className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172B43]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {adTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-[#E5EAF0] pt-4 text-xs text-[#667085]">
                <span className="tabular-nums">
                  Page {safeAdPage} of {adTotalPages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={safeAdPage <= 1}
                    onClick={() => setAdPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-[#E5EAF0] px-3 py-1 font-medium text-[#172B43] disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safeAdPage >= adTotalPages}
                    onClick={() => setAdPage((p) => Math.min(adTotalPages, p + 1))}
                    className="rounded-lg border border-[#E5EAF0] px-3 py-1 font-medium text-[#172B43] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ================= PLANS, REQUESTS & PAYMENT GATEWAY CONFIG ================= */}
      {effectiveTab === 'plans_billing' && (
        <div className="space-y-6">
          {/* Create New Subscription / Commercial Plan */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10243A]">
                Create New Commercial Tier or Listing Package
              </h2>
              <p className="text-xs text-[#667085]">
                Add Seller Memberships, Buyer Memberships, Extra/Bulk Listing Credits, Ad Packages, or Enterprise Procurement plans live on /pricing.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newPlanForm.code.trim() || !newPlanForm.name.trim()) return;
                setCreatingPlan(true);
                try {
                  const created = await createAdminPlan({
                    code: newPlanForm.code.trim().toUpperCase(),
                    name: newPlanForm.name.trim(),
                    tagline: newPlanForm.tagline.trim() || 'Industrial marketplace commercial package.',
                    targetAudience: newPlanForm.targetAudience.trim(),
                    planCategory: newPlanForm.planCategory,
                    revenueType: newPlanForm.revenueType,
                    priceMonthlyINR: Number(newPlanForm.priceMonthlyINR) || 0,
                    billingLabel: newPlanForm.billingLabel.trim() || 'month',
                    durationDays: Number(newPlanForm.durationDays) || 30,
                    maxActiveListings: Number(newPlanForm.maxActiveListings) || 10,
                    featuredSlots: Number(newPlanForm.featuredSlots) || 0,
                    extraListingCredits: Number(newPlanForm.extraListingCredits) || 0,
                    features: newPlanForm.featuresText
                      .split(/\r?\n|,/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                    isActive: true,
                  });
                  setNewPlanForm({
                    ...newPlanForm,
                    code: '',
                    name: '',
                    tagline: '',
                    featuresText: '',
                  });
                  notify(`Created pricing plan "${created.name}" (${created.code}).`);
                } catch (err) {
                  notifyError((err as { message?: string }).message || 'Unable to create plan.');
                } finally {
                  setCreatingPlan(false);
                }
              }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Plan Code *</label>
                <input
                  type="text"
                  required
                  value={newPlanForm.code}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, code: e.target.value })}
                  placeholder="e.g. SELLER_GROWTH"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Plan Name *</label>
                <input
                  type="text"
                  required
                  value={newPlanForm.name}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                  placeholder="Growth Supplier Pack"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Category</label>
                <select
                  value={newPlanForm.planCategory}
                  onChange={(e) =>
                    setNewPlanForm({
                      ...newPlanForm,
                      planCategory: e.target.value as PlanCategory,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs"
                >
                  <option value="seller_membership">Seller Membership</option>
                  <option value="buyer_membership">Buyer Membership</option>
                  <option value="business_membership">Verified Business</option>
                  <option value="listing_package">Extra Listing Pack</option>
                  <option value="bulk_package">Bulk Listing Pack</option>
                  <option value="promotion">Promotion / Boost</option>
                  <option value="advertising">Advertising Pack</option>
                  <option value="enterprise">Enterprise Pack</option>
                  <option value="procurement">Custom Procurement</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Revenue Bucket</label>
                <select
                  value={newPlanForm.revenueType}
                  onChange={(e) =>
                    setNewPlanForm({
                      ...newPlanForm,
                      revenueType: e.target.value as RevenueType,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs"
                >
                  <option value="seller_subscription">Seller Subscription</option>
                  <option value="buyer_membership">Buyer Membership</option>
                  <option value="listing_package">Listing Package</option>
                  <option value="featured_listing">Featured Listing</option>
                  <option value="advertisement">Advertisement</option>
                  <option value="enterprise_package">Enterprise Package</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Price (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={newPlanForm.priceMonthlyINR}
                  onChange={(e) =>
                    setNewPlanForm({
                      ...newPlanForm,
                      priceMonthlyINR: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={newPlanForm.durationDays}
                  onChange={(e) =>
                    setNewPlanForm({ ...newPlanForm, durationDays: Number(e.target.value) || 30 })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Max Active Ads</label>
                <input
                  type="number"
                  min={0}
                  value={newPlanForm.maxActiveListings}
                  onChange={(e) =>
                    setNewPlanForm({
                      ...newPlanForm,
                      maxActiveListings: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-2.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#172B43]">Extra Credits / Featured</label>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={newPlanForm.extraListingCredits}
                    onChange={(e) =>
                      setNewPlanForm({
                        ...newPlanForm,
                        extraListingCredits: Number(e.target.value) || 0,
                      })
                    }
                    title="Extra listing credits"
                    className="h-9 rounded-lg border border-[#E5EAF0] px-2 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newPlanForm.featuredSlots}
                    onChange={(e) =>
                      setNewPlanForm({
                        ...newPlanForm,
                        featuredSlots: Number(e.target.value) || 0,
                      })
                    }
                    title="Featured slots"
                    className="h-9 rounded-lg border border-[#E5EAF0] px-2 font-mono text-xs"
                  />
                </div>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-[#172B43]">
                  Tagline &amp; Features (comma separated)
                </label>
                <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newPlanForm.tagline}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, tagline: e.target.value })}
                    placeholder="Concise tier tagline"
                    className="h-9 rounded-lg border border-[#E5EAF0] px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={newPlanForm.featuresText}
                    onChange={(e) =>
                      setNewPlanForm({ ...newPlanForm, featuresText: e.target.value })
                    }
                    placeholder="Priority support, GST badge, Bulk RFQ alerts"
                    className="h-9 rounded-lg border border-[#E5EAF0] px-2.5 text-xs"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={creatingPlan}
                  className="h-9 w-full rounded-lg bg-[#2457C5] px-4 text-xs font-semibold text-white hover:bg-[#1D46A3] disabled:opacity-60"
                >
                  {creatingPlan ? 'Creating...' : '+ Create Plan'}
                </button>
              </div>
            </form>
          </div>

          {/* Subscription Plans Manager */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Manage Pricing Plans &amp; Listing Packages ({plans.length})
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Edit pricing, quotas, duration days, or toggle visibility for all Seller, Buyer, Business, and Enterprise plans.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {plans.map((plan) => {
                const draft = getPlanDraft(plan);
                return (
                  <div
                    key={plan.id}
                    className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-[#2457C5]">
                          {plan.code} · {plan.planCategory || 'plan'}
                        </span>
                        <h3 className="text-sm font-bold text-[#10243A]">{plan.name}</h3>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172B43]">
                        <input
                          type="checkbox"
                          checked={draft.isActive}
                          onChange={(e) =>
                            setPlanEdits((prev) => ({
                              ...prev,
                              [plan.id]: { ...draft, isActive: e.target.checked },
                            }))
                          }
                          className="accent-[#2457C5]"
                        />
                        <span>Active</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#667085]">
                          Price (INR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.priceMonthlyINR}
                          onChange={(e) =>
                            setPlanEdits((prev) => ({
                              ...prev,
                              [plan.id]: {
                                ...draft,
                                priceMonthlyINR: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="mt-1 h-8 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#667085]">
                          Days
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={draft.durationDays}
                          onChange={(e) =>
                            setPlanEdits((prev) => ({
                              ...prev,
                              [plan.id]: {
                                ...draft,
                                durationDays: Number(e.target.value) || 30,
                              },
                            }))
                          }
                          className="mt-1 h-8 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#667085]">
                          Max Ads
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.maxActiveListings}
                          onChange={(e) =>
                            setPlanEdits((prev) => ({
                              ...prev,
                              [plan.id]: {
                                ...draft,
                                maxActiveListings: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="mt-1 h-8 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#667085]">
                          Extra Credits
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.extraListingCredits}
                          onChange={(e) =>
                            setPlanEdits((prev) => ({
                              ...prev,
                              [plan.id]: {
                                ...draft,
                                extraListingCredits: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="mt-1 h-8 w-full rounded-lg border border-[#E5EAF0] bg-white px-2 font-mono text-xs"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-[#667085]">
                          Tagline
                        </label>
                        <input
                          type="text"
                          value={draft.tagline}
                          onChange={(e) =>
                            setPlanEdits((prev) => ({
                              ...prev,
                              [plan.id]: { ...draft, tagline: e.target.value },
                            }))
                          }
                          className="mt-1 h-8 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#667085]">
                        Featured Slots: {draft.featuredSlots} · Billing / {plan.billingLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        {plan.id !== 'plan-free' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteAdminPlan(plan.id);
                                notify(`Removed plan "${plan.name}".`);
                              } catch (err) {
                                notifyError(
                                  (err as { message?: string }).message || 'Unable to delete plan.'
                                );
                              }
                            }}
                            className="rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSavePlan(plan)}
                          className="rounded-lg bg-[#10243A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
                        >
                          Save Tier
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Industrial Advertising Campaigns Moderation */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <div className="mb-3 flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#2457C5]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#10243A]">
                  Industrial Advertising Campaigns ({adminAdCampaigns.length})
                </h3>
                <p className="text-xs text-[#667085]">
                  Moderate Homepage Corporate Banners, Sponsored Category cards, and Featured Profile ads.
                </p>
              </div>
            </div>
            {adminAdCampaigns.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#667085]">
                No advertising campaigns created yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5EAF0] text-[#667085]">
                      <th className="pb-2 font-medium">Campaign</th>
                      <th className="pb-2 font-medium">Company &amp; Placement</th>
                      <th className="pb-2 text-right font-medium">Performance</th>
                      <th className="pb-2 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {adminAdCampaigns.map((camp: AdCampaign) => (
                      <tr key={camp.id}>
                        <td className="py-2.5 pr-3">
                          <span className="font-mono font-bold text-[#2457C5]">
                            {camp.campaignCode}
                          </span>
                          <p className="font-semibold text-[#10243A]">{camp.headline}</p>
                        </td>
                        <td className="py-2.5 pr-3 text-[#667085]">
                          {camp.companyName} · {camp.placement.replace(/_/g, ' ')}
                          {camp.categorySlug ? ` (${camp.categorySlug})` : ''}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {camp.impressions} imp · {camp.clicks} clicks
                        </td>
                        <td className="py-2.5 text-right">
                          <select
                            value={camp.status}
                            onChange={async (e) => {
                              await updateAdminAdCampaignStatus(
                                camp.id,
                                e.target.value as AdCampaign['status']
                              );
                              notify(`Campaign ${camp.campaignCode} status updated.`);
                            }}
                            className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs font-semibold"
                          >
                            <option value="pending_payment">Pending Payment</option>
                            <option value="active">Active</option>
                            <option value="paused">Paused</option>
                            <option value="expired">Expired</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Plan Activation Requests */}
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h3 className="font-display text-base font-bold text-[#10243A]">
              Seller Plan Activation Requests ({adminPlanRequests.length})
            </h3>
            <p className="mt-0.5 text-xs text-[#667085]">
              Verify NEFT/RTGS/UPI receipt before marking any commercial plan active.
            </p>
            {adminPlanRequests.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#667085]">
                No subscription or promotion requests received yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {adminPlanRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#10243A]">
                          {req.companyName} — {req.planName}
                        </p>
                        <p className="text-xs text-[#667085]">
                          {req.email} · {req.phone} ·{' '}
                          <span className="font-mono font-semibold text-[#10243A]">
                            {formatINR(req.amountINR)}
                          </span>{' '}
                          · {formatDateTime(req.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          req.status === 'active'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : req.status === 'cancelled'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {req.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={
                          planReqNotes[req.id] !== undefined
                            ? planReqNotes[req.id]
                            : req.notes || ''
                        }
                        onChange={(e) =>
                          setPlanReqNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="UTR / invoice reference or admin notes..."
                        className="h-9 flex-1 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdatePlanRequest(req, 'active')}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          Approve Active
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdatePlanRequest(req, 'cancelled')}
                          className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Gateway & Billing Settings */}
          <div className="max-w-3xl rounded-xl border border-[#E5EAF0] bg-white p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#10243A]">
                Payment Gateway &amp; GST Billing Configuration
              </h3>
              <p className="mt-0.5 text-xs text-[#667085]">
                Only public merchant identifiers, UPI handle, and official NEFT/bank instructions are exposed publicly on /pricing.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Billing / Gateway Provider
                </label>
                <select
                  value={paymentForm.provider}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      provider: e.target.value as PaymentGatewayConfig['provider'],
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold"
                >
                  {PAYMENT_PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={paymentForm.enabled}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, enabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#2457C5]"
                  />
                  <span>Enable Commercial Billing Instructions on /pricing</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Public Key / Merchant ID (No Private Secrets)
                </label>
                <input
                  type="text"
                  value={paymentForm.publicKeyOrMerchantId}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      publicKeyOrMerchantId: e.target.value,
                    })
                  }
                  placeholder="Optional public key / merchant reference"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Company UPI ID
                </label>
                <input
                  type="text"
                  value={paymentForm.upiId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, upiId: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">
                  Bank / NEFT / RTGS Account Details
                </label>
                <textarea
                  rows={2}
                  value={paymentForm.bankDetails}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, bankDetails: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5EAF0] p-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#172B43]">
                  GST Billing Note
                </label>
                <input
                  type="text"
                  value={paymentForm.gstBillingNote}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, gstBillingNote: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 text-xs"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={savingPaymentConfig}
              onClick={async () => {
                setSavingPaymentConfig(true);
                try {
                  await updateAdminPaymentConfig(paymentForm);
                  notify('Payment & GST billing configuration saved.');
                } catch (err) {
                  notifyError(
                    (err as { message?: string }).message || 'Unable to save payment settings.'
                  );
                } finally {
                  setSavingPaymentConfig(false);
                }
              }}
              className="rounded-lg bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D46A3]"
            >
              {savingPaymentConfig ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </div>
        </div>
      )}

      {/* ================= MONETIZATION & LAUNCH CONFIG ================= */}
      {effectiveTab === 'monetization' && (
        <div className="max-w-4xl rounded-xl border border-[#E5EAF0] bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Monetization Quotas, Promotion Pricing &amp; Auction Fee Controls
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Control free active listing quotas, promotion &amp; ad rates, transaction escrow service fee %, and Forward/Reverse/Scrap/Machinery auction fee rates.
            </p>
          </div>

          <div className="space-y-3 border-t border-[#E5EAF0] pt-4">
            {[
              {
                key: 'freeLaunchPhase' as const,
                label: 'Free Launch Phase Active (Free Seller Quotas Enabled)',
              },
              {
                key: 'listingFeesEnabled' as const,
                label: 'Enable Paid Extra Listing Packages Beyond Free Quota',
              },
              {
                key: 'subscriptionsEnabled' as const,
                label: 'Enable Commercial Seller & Buyer Subscriptions',
              },
              {
                key: 'commissionsEnabled' as const,
                label: 'Enable Marketplace Escrow & Transaction Fees',
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center justify-between rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-4 py-3 text-xs font-semibold text-[#10243A]"
              >
                <span>{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={monetizationForm[toggle.key]}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      [toggle.key]: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#2457C5]"
                />
              </label>
            ))}

            <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Free Seller Listing Limit (Active Ads)
                </label>
                <input
                  type="number"
                  min={1}
                  value={monetizationForm.freeListingLimit ?? 10}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      freeListingLimit: Number(e.target.value) || 1,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Transaction Escrow Fee (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={monetizationForm.transactionFeePercent ?? 1.5}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      transactionFeePercent: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Future Commission Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={monetizationForm.commissionRatePercent}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      commissionRatePercent: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Boost to Top Price (INR)
                </label>
                <input
                  type="number"
                  value={monetizationForm.boostToTopPriceINR ?? 499}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      boostToTopPriceINR: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Boost Duration (Days)
                </label>
                <input
                  type="number"
                  value={monetizationForm.boostDurationDays ?? 7}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      boostDurationDays: Number(e.target.value) || 1,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Featured Listing Price (INR)
                </label>
                <input
                  type="number"
                  value={monetizationForm.featuredListingPriceINR ?? 999}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      featuredListingPriceINR: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Featured Duration (Days)
                </label>
                <input
                  type="number"
                  value={monetizationForm.featuredDurationDays ?? 14}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      featuredDurationDays: Number(e.target.value) || 1,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Sponsored Search Price (INR)
                </label>
                <input
                  type="number"
                  value={monetizationForm.sponsoredSearchPriceINR ?? 1999}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      sponsoredSearchPriceINR: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Ad Banner Campaign Price (INR)
                </label>
                <input
                  type="number"
                  value={monetizationForm.adBannerPriceINR ?? 7500}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      adBannerPriceINR: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Forward Auction Fee (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={monetizationForm.forwardAuctionFeePercent ?? 2.5}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      forwardAuctionFeePercent: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Reverse Auction Fee (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={monetizationForm.reverseAuctionFeePercent ?? 1.5}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      reverseAuctionFeePercent: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Scrap Auction Fee (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={monetizationForm.scrapAuctionFeePercent ?? 2.0}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      scrapAuctionFeePercent: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Machinery Auction Fee (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={monetizationForm.machineryAuctionFeePercent ?? 3.0}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      machineryAuctionFeePercent: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Auction Setup Fee (INR)
                </label>
                <input
                  type="number"
                  value={monetizationForm.auctionListingSetupFeeINR ?? 2500}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      auctionListingSetupFeeINR: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Future Standard Listing Fee (INR)
                </label>
                <input
                  type="number"
                  value={monetizationForm.standardListingFee}
                  onChange={(e) =>
                    setMonetizationForm({
                      ...monetizationForm,
                      standardListingFee: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={savingMonetization}
              onClick={async () => {
                setSavingMonetization(true);
                try {
                  await updateMonetizationSettings(monetizationForm);
                  notify('All monetization quotas, promotion fees, and auction rates saved.');
                } finally {
                  setSavingMonetization(false);
                }
              }}
              className="rounded-lg bg-[#10243A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
            >
              {savingMonetization ? 'Saving...' : 'Save Monetization Settings'}
            </button>
          </div>
        </div>
      )}

      {/* ================= USERS & PERMISSIONS ================= */}
      {effectiveTab === 'users' && (
        <AdminUsersPermissionsTab
          users={users}
          currentUserRole={user?.role}
          onUpdateStatus={updateUserAccountStatus}
          onUpdateRoleAndPermissions={updateUserRoleAndPermissions}
          onNotify={notify}
          onError={notifyError}
        />
      )}

      {/* ================= OFFICIAL AUCTION LOTS ================= */}
      {(effectiveTab === 'approvals' || effectiveTab === 'products') && (() => {
        const baseLots = effectiveTab === 'approvals' ? pendingApprovalLots : auctions;
        const liveCount = auctions.filter((a) => a.status === 'live').length;
        const upcomingCount = auctions.filter((a) => a.status === 'upcoming').length;
        const pendingLotCount = auctions.filter((a) => a.status === 'pending_approval').length;
        const completedCount = auctions.filter((a) => a.status === 'completed').length;
        const lq = lotSearch.trim().toLowerCase();
        const filteredLots = baseLots.filter((lot) => {
          if (effectiveTab === 'products' && lotStatusFilter !== 'all' && lot.status !== lotStatusFilter) {
            return false;
          }
          if (!lq) return true;
          return (
            lot.auctionCode.toLowerCase().includes(lq) ||
            lot.title.toLowerCase().includes(lq) ||
            lot.sellerName.toLowerCase().includes(lq) ||
            lot.location.toLowerCase().includes(lq)
          );
        });
        return (
          <div className="space-y-4">
            {/* Official Auction Status Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { id: 'all' as const, label: 'Total Official Lots', count: auctions.length, tone: 'text-[#10243A]' },
                { id: 'live' as const, label: 'Live Now', count: liveCount, tone: 'text-emerald-700' },
                { id: 'upcoming' as const, label: 'Upcoming', count: upcomingCount, tone: 'text-[#2457C5]' },
                { id: 'pending_approval' as const, label: 'Pending Approval', count: pendingLotCount, tone: 'text-amber-700' },
                { id: 'completed' as const, label: 'Completed', count: completedCount, tone: 'text-[#667085]' },
              ].map((stat) => {
                const isSelected = effectiveTab === 'products' && lotStatusFilter === stat.id;
                return (
                  <button
                    key={stat.id}
                    type="button"
                    onClick={() => {
                      if (effectiveTab === 'products') setLotStatusFilter(stat.id);
                    }}
                    className={`rounded-md border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#2457C5] bg-blue-50/40'
                        : 'border-[#E5EAF0] bg-white hover:border-[#2457C5]/50'
                    }`}
                  >
                    <p className="text-[11px] font-medium text-[#667085]">{stat.label}</p>
                    <p className={`mt-1 font-mono text-xl font-bold tabular-nums ${stat.tone}`}>
                      {stat.count}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#10243A]">
                    {effectiveTab === 'approvals'
                      ? `Official Auction Approval Queue (${filteredLots.length})`
                      : `All Official Auction Lots (${filteredLots.length})`}
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Approve pending lots to Live or Upcoming, hold with a rejection note, close active lots, or inspect lot bid trails.
                  </p>
                </div>
                <input
                  type="text"
                  value={lotSearch}
                  onChange={(e) => setLotSearch(e.target.value)}
                  placeholder="Search lot code, title, seller..."
                  className="h-9 w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none sm:w-64"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5EAF0] text-xs text-[#667085]">
                      <th className="pb-3 font-medium">Lot Code</th>
                      <th className="pb-3 font-medium">Title &amp; Company</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 text-right font-medium">Reserve / Bid</th>
                      <th className="pb-3 text-right font-medium">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {filteredLots.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-[#667085]">
                          No Official Auction lots in this view.
                        </td>
                      </tr>
                    ) : (
                      filteredLots.map((lot) => (
                        <React.Fragment key={lot.id}>
                          <tr>
                            <td className="py-3 font-mono text-xs font-semibold text-[#2457C5]">
                              {lot.auctionCode}
                            </td>
                            <td className="py-3 pr-4">
                              <Link
                                to={`/auction/${lot.id}`}
                                className="text-xs font-semibold text-[#10243A] hover:underline"
                              >
                                {lot.title}
                              </Link>
                              <p className="text-xs text-[#667085]">
                                {lot.sellerName} · {lot.location}
                              </p>
                              {lot.rejectionReason && (
                                <p className="mt-1 text-[11px] font-medium text-red-700">
                                  Hold Note: {lot.rejectionReason}
                                </p>
                              )}
                            </td>
                            <td className="py-3 text-xs">
                              <span
                                className={`inline-block rounded-sm border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                  lot.status === 'live'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                    : lot.status === 'upcoming'
                                    ? 'border-[#2457C5]/25 bg-blue-50 text-[#2457C5]'
                                    : lot.status === 'pending_approval'
                                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                                    : 'border-[#E5EAF0] bg-[#F5F7FA] text-[#667085]'
                                }`}
                              >
                                {lot.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3 text-right font-mono text-xs font-semibold text-[#10243A] tabular-nums">
                              {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'Catalogue Price'}
                              <p className="text-[11px] font-normal text-[#667085]">
                                {lot.totalBids} bid(s)
                              </p>
                            </td>
                            <td className="py-3 text-right">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                {lot.status !== 'upcoming' && lot.status !== 'completed' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await approveAuctionLot(lot.id, 'upcoming');
                                      notify(`${lot.auctionCode} moved to Upcoming.`);
                                    }}
                                    className="rounded-md border border-[#E5EAF0] px-2.5 py-1 text-xs font-medium text-[#172B43] hover:bg-[#F5F7FA]"
                                  >
                                    Set Upcoming
                                  </button>
                                )}
                                {lot.status !== 'live' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await approveAuctionLot(lot.id, 'live');
                                      notify(`${lot.auctionCode} set to Live.`);
                                    }}
                                    className="rounded-md bg-[#2457C5] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#1D46A3]"
                                  >
                                    Set Live
                                  </button>
                                )}
                                {lot.status === 'live' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await approveAuctionLot(lot.id, 'completed');
                                      notify(`${lot.auctionCode} marked Completed.`);
                                    }}
                                    className="rounded-md border border-[#E5EAF0] px-2.5 py-1 text-xs font-medium text-[#172B43]"
                                  >
                                    Close
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingLotId(rejectingLotId === lot.id ? null : lot.id);
                                    setRejectReasonText(lot.rejectionReason || '');
                                  }}
                                  className="rounded-md border border-[#E5EAF0] px-2.5 py-1 text-xs font-medium text-[#667085] hover:bg-[#F5F7FA]"
                                >
                                  Hold / Note
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectBidsLot(inspectBidsLot?.id === lot.id ? null : lot)
                                  }
                                  className="rounded-md border border-[#E5EAF0] px-2.5 py-1 text-xs font-medium text-[#2457C5] hover:bg-blue-50"
                                >
                                  View Bids ({lot.bidHistory.length})
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteAuctionLot(lot.id);
                                    notify(`${lot.auctionCode} removed.`);
                                  }}
                                  className="inline-flex items-center rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                  aria-label="Delete lot"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          {rejectingLotId === lot.id && (
                            <tr className="bg-[#F5F7FA]">
                              <td colSpan={5} className="p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={rejectReasonText}
                                    onChange={(e) => setRejectReasonText(e.target.value)}
                                    placeholder="Enter reason for holding/pending lot (visible to operations)..."
                                    className="h-8 flex-1 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs text-[#172B43]"
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await approveAuctionLot(
                                        lot.id,
                                        'pending_approval',
                                        rejectReasonText.trim()
                                      );
                                      setRejectingLotId(null);
                                      notify(`${lot.auctionCode} placed on hold with review note.`);
                                    }}
                                    className="h-8 rounded-lg bg-[#10243A] px-3 text-xs font-semibold text-white"
                                  >
                                    Save Hold Note
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {inspectBidsLot && (
              <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#10243A]">
                      Bid History Inspector: {inspectBidsLot.auctionCode}
                    </h3>
                    <p className="text-xs text-[#667085]">{inspectBidsLot.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectBidsLot(null)}
                    className="rounded-lg border border-[#E5EAF0] px-3 py-1 text-xs font-medium text-[#172B43]"
                  >
                    Close
                  </button>
                </div>
                {inspectBidsLot.bidHistory.length === 0 ? (
                  <p className="text-xs text-[#667085]">No bids placed on this lot yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5EAF0] text-[#667085]">
                          <th className="pb-2 font-medium">Bidder Code</th>
                          <th className="pb-2 font-medium">Company</th>
                          <th className="pb-2 text-right font-medium">Amount</th>
                          <th className="pb-2 text-right font-medium">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5EAF0]">
                        {inspectBidsLot.bidHistory.map((b, idx) => (
                          <tr key={b.id}>
                            <td className="py-2 font-mono font-semibold text-[#10243A]">
                              {b.bidderCode} {idx === 0 ? '(H1)' : ''}
                            </td>
                            <td className="py-2 text-[#172B43]">{b.bidderCompany}</td>
                            <td className="py-2 text-right font-mono font-semibold text-[#2457C5] tabular-nums">
                              {formatINR(b.amount)}
                            </td>
                            <td className="py-2 text-right font-mono text-[#667085] tabular-nums">
                              {formatDateTime(b.timestamp)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* ================= REPORTED LISTINGS ================= */}
      {effectiveTab === 'reported_listings' && (
        <AdminReportedListingsTab
          reports={listingReports}
          onUpdateReport={updateListingReport}
          onRefresh={refreshAdminReportsAndTrash}
          onNotify={notify}
          onError={notifyError}
        />
      )}

      {/* ================= CATEGORIES ================= */}
      {effectiveTab === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-md border border-[#E5EAF0] bg-white p-6 lg:col-span-8">
            <h2 className="mb-1 font-display text-lg font-bold text-[#10243A]">
              Industrial Categories &amp; Subcategories ({categories.length})
            </h2>
            <p className="mb-4 text-xs text-[#667085]">
              Organize primary category groups, HSN chapters, and featured subcategories shown in marketplace filters.
            </p>
            <div className="divide-y divide-[#E5EAF0]">
              {categories.map((cat: Category) => {
                const isEditing = editingCatId === cat.id;
                const editGroupOptions = Array.from(
                  new Set([
                    ...PRIMARY_CATEGORY_GROUPS,
                    ...(editCatForm.primaryGroup ? [editCatForm.primaryGroup] : []),
                  ])
                );
                return (
                  <div key={cat.id} className="py-3 text-sm">
                    {isEditing ? (
                      <div className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-3.5 space-y-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#172B43]">
                              Name
                            </label>
                            <input
                              type="text"
                              value={editCatForm.name}
                              onChange={(e) =>
                                setEditCatForm({ ...editCatForm, name: e.target.value })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-[#E5EAF0] bg-white px-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#172B43]">
                              Primary Group
                            </label>
                            <select
                              value={editCatForm.primaryGroup}
                              onChange={(e) =>
                                setEditCatForm({ ...editCatForm, primaryGroup: e.target.value })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-[#E5EAF0] bg-white px-2 text-xs"
                            >
                              {editGroupOptions.map((grp) => (
                                <option key={grp} value={grp}>
                                  {grp}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#172B43]">
                              Listing Type
                            </label>
                            <select
                              value={editCatForm.listingType}
                              onChange={(e) =>
                                setEditCatForm({
                                  ...editCatForm,
                                  listingType: e.target.value as ListingType,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-[#E5EAF0] bg-white px-2 text-xs"
                            >
                              <option value="machinery">Machinery</option>
                              <option value="scrap">Scrap</option>
                              <option value="equipment">Equipment</option>
                              <option value="surplus">Surplus</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#172B43]">
                              HSN Chapter
                            </label>
                            <input
                              type="text"
                              value={editCatForm.hsnChapter}
                              onChange={(e) =>
                                setEditCatForm({ ...editCatForm, hsnChapter: e.target.value })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-[#E5EAF0] bg-white px-2.5 font-mono text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-[#172B43]">
                              Subcategories (comma separated)
                            </label>
                            <input
                              type="text"
                              value={editCatForm.featuredSubcategoriesText}
                              onChange={(e) =>
                                setEditCatForm({
                                  ...editCatForm,
                                  featuredSubcategoriesText: e.target.value,
                                })
                              }
                              placeholder="e.g. CRCA Bundles, MS Plate Offcuts, MS Turnings"
                              className="mt-1 h-8 w-full rounded-md border border-[#E5EAF0] bg-white px-2.5 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-[#172B43]">
                              Description
                            </label>
                            <input
                              type="text"
                              value={editCatForm.shortDesc}
                              onChange={(e) =>
                                setEditCatForm({ ...editCatForm, shortDesc: e.target.value })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-[#E5EAF0] bg-white px-2.5 text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="rounded-md border border-[#E5EAF0] bg-white px-3 py-1 text-xs font-semibold text-[#172B43]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingCategory}
                            onClick={async () => {
                              setSavingCategory(true);
                              try {
                                const parsedSubs = editCatForm.featuredSubcategoriesText
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                await updateCategory(cat.id, {
                                  name: editCatForm.name,
                                  primaryGroup: editCatForm.primaryGroup,
                                  listingType: editCatForm.listingType,
                                  hsnChapter: editCatForm.hsnChapter,
                                  shortDesc: editCatForm.shortDesc,
                                  featuredSubcategories:
                                    parsedSubs.length > 0 ? parsedSubs : cat.featuredSubcategories,
                                });
                                setEditingCatId(null);
                                notify(`Updated category "${editCatForm.name}".`);
                              } catch (err) {
                                notifyError(
                                  (err as { message?: string }).message ||
                                    'Unable to update category.'
                                );
                              } finally {
                                setSavingCategory(false);
                              }
                            }}
                            className="rounded-md bg-[#2457C5] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1D46A3] disabled:opacity-50"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#10243A]">{cat.name}</p>
                            {cat.primaryGroup && (
                              <span className="rounded-sm border border-[#E5EAF0] bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#172B43]">
                                {cat.primaryGroup}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#667085]">
                            HSN {cat.hsnChapter} · {cat.listingType} · {cat.shortDesc}
                          </p>
                          {cat.featuredSubcategories && cat.featuredSubcategories.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {cat.featuredSubcategories.map((sub) => (
                                <span
                                  key={sub}
                                  className="rounded-sm border border-[#E5EAF0] bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] font-medium text-[#172B43]"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#2457C5] tabular-nums">
                            {cat.lotCount} lots
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditCatForm({
                                name: cat.name,
                                primaryGroup: cat.primaryGroup || PRIMARY_CATEGORY_GROUPS[5],
                                listingType: cat.listingType,
                                hsnChapter: cat.hsnChapter,
                                shortDesc: cat.shortDesc,
                                featuredSubcategoriesText: (cat.featuredSubcategories || []).join(
                                  ', '
                                ),
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] px-2 py-1 text-xs font-medium text-[#10243A] hover:bg-[#F5F7FA]"
                            aria-label="Edit category"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteCategory(cat.id);
                                notify(`Deleted category "${cat.name}".`);
                              } catch (err) {
                                notifyError(
                                  (err as { message?: string }).message ||
                                    'Unable to delete category.'
                                );
                              }
                            }}
                            className="inline-flex items-center rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                            aria-label="Delete category"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="h-fit rounded-md border border-[#E5EAF0] bg-white p-6 lg:col-span-4">
            <h3 className="font-display text-base font-bold text-[#10243A]">Add Category</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                setSavingCategory(true);
                try {
                  const parsedSubs = newCatSubcategories
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  await addCategory({
                    name: newCatName.trim(),
                    slug: newCatName
                      .trim()
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, ''),
                    primaryGroup: newCatGroup,
                    hsnChapter: newCatHsn.trim() || '8479',
                    shortDesc: newCatDesc.trim() || 'Specialized industrial asset category.',
                    motif: newCatType === 'scrap' ? 'ferrous' : 'machinery',
                    listingType: newCatType,
                    featuredSubcategories:
                      parsedSubs.length > 0 ? parsedSubs : ['Industrial Lots'],
                  });
                  setNewCatName('');
                  setNewCatHsn('');
                  setNewCatDesc('');
                  setNewCatSubcategories('');
                  notify('New category saved to database.');
                } catch (err) {
                  notifyError(
                    (err as { message?: string }).message || 'Unable to create category.'
                  );
                } finally {
                  setSavingCategory(false);
                }
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Primary Group
                </label>
                <select
                  value={newCatGroup}
                  onChange={(e) => setNewCatGroup(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] bg-white px-3 text-sm"
                >
                  {PRIMARY_CATEGORY_GROUPS.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Listing Type
                </label>
                <select
                  value={newCatType}
                  onChange={(e) => setNewCatType(e.target.value as ListingType)}
                  className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] bg-white px-3 text-sm"
                >
                  <option value="machinery">Machinery</option>
                  <option value="scrap">Scrap</option>
                  <option value="equipment">Equipment</option>
                  <option value="surplus">Surplus</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  HSN Chapter
                </label>
                <input
                  type="text"
                  value={newCatHsn}
                  onChange={(e) => setNewCatHsn(e.target.value)}
                  placeholder="e.g. 7204"
                  className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Subcategories (comma separated)
                </label>
                <input
                  type="text"
                  value={newCatSubcategories}
                  onChange={(e) => setNewCatSubcategories(e.target.value)}
                  placeholder="e.g. Vertical Machining Center, 5-Axis CNC"
                  className="mt-1 h-9 w-full rounded-md border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5EAF0] p-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingCategory}
                className="w-full rounded-md bg-[#10243A] py-2 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-50"
              >
                {savingCategory ? 'Saving...' : 'Create Category'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= EMD & PAYMENTS ================= */}
      {effectiveTab === 'emd_payments' && (
        <AdminEmdPaymentsTab
          emdRecords={emdRecords}
          transactions={transactions}
          onUpdateEmdStatus={updateEmdStatus}
          onNotify={notify}
          onError={notifyError}
        />
      )}

      {/* ================= BID AUDIT LOG ================= */}
      {effectiveTab === 'bid_audit' && (
        <AdminBidAuditTab bids={adminBids} onRefresh={refreshAdminAuditData} />
      )}

      {/* ================= ACTIVITY LOGS ================= */}
      {effectiveTab === 'activity_logs' && (
        <AdminActivityLogsTab logs={activityLogs} onRefresh={refreshAdminAuditData} />
      )}

      {/* ================= REPORTS & EXCEL EXPORTS ================= */}
      {effectiveTab === 'reports' && (
        <div className="space-y-6">
          <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#10243A]">
                  Enterprise Reports &amp; Excel (.XLSX) Exports
                </h2>
                <p className="mt-1 text-xs text-[#667085]">
                  Download structured Excel workbooks for listings, registered businesses, auction leads, inquiries, and official auction lots.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-md border border-[#E5EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                >
                  <Printer className="h-4 w-4 text-[#2457C5]" />
                  <span>Print / Save PDF Summary</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'global-e-auction-report.csv',
                      exportSalesReportCSV(auctions),
                      'text/csv;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-md border border-[#E5EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#10243A] hover:bg-[#F5F7FA]"
                >
                  <Download className="h-4 w-4 text-[#2457C5]" />
                  <span>Download Auctions CSV</span>
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    listings.map((l) => ({
                      ListingCode: l.listingCode,
                      Title: l.title,
                      Category: l.categoryName,
                      Subcategory: l.subcategory || '',
                      Condition: l.condition,
                      PriceINR: l.price,
                      PriceUnit: l.priceUnit,
                      Quantity: l.quantity,
                      Unit: l.unit,
                      City: l.city,
                      State: l.state,
                      SellerCompany: l.sellerCompany,
                      Verified: l.sellerVerified ? 'Yes' : 'No',
                      Featured: l.featured ? 'Yes' : 'No',
                      Sponsored: l.isSponsored ? 'Yes' : 'No',
                      Moderation: l.moderationStatus || 'approved',
                      Status: l.status,
                      CreatedAt: l.createdAt,
                    })),
                    'Listings',
                    'GEA-Marketplace-Listings.xlsx'
                  )
                }
                className="flex items-center justify-between rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <div>
                  <p className="text-xs font-bold text-[#10243A]">Marketplace Listings (.xlsx)</p>
                  <p className="text-[11px] text-[#667085]">{listings.length} product records</p>
                </div>
                <FileSpreadsheet className="h-5 w-5 text-[#2457C5]" />
              </button>

              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    users.map((u) => ({
                      Company: u.companyName,
                      ContactName: u.name,
                      Email: u.email,
                      Phone: u.phone,
                      Role: u.role,
                      GSTIN: u.gstin,
                      City: u.city,
                      State: u.state,
                      AccountStatus: u.status,
                      VerificationStatus: u.verificationStatus || 'unverified',
                      JoinedDate: u.joinedDate,
                    })),
                    'Users',
                    'GEA-Users-KYC.xlsx'
                  )
                }
                className="flex items-center justify-between rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <div>
                  <p className="text-xs font-bold text-[#10243A]">Users &amp; KYC (.xlsx)</p>
                  <p className="text-[11px] text-[#667085]">{users.length} business accounts</p>
                </div>
                <FileSpreadsheet className="h-5 w-5 text-[#2457C5]" />
              </button>

              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    adminAuctionLeads.map((l) => ({
                      LeadCode: l.leadCode,
                      CompanyName: l.companyName,
                      ContactPerson: l.contactPerson,
                      Phone: l.phone,
                      Email: l.email,
                      Category: l.materialCategory,
                      EstimatedQty: `${l.estimatedQuantity} ${l.unit}`,
                      Location: l.location,
                      ExpectedValue: l.expectedValue || '',
                      Status: l.status,
                      AssignedTo: l.assignedTo || '',
                      CreatedAt: l.createdAt,
                    })),
                    'AuctionLeads',
                    'GEA-Auction-Leads.xlsx'
                  )
                }
                className="flex items-center justify-between rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <div>
                  <p className="text-xs font-bold text-[#10243A]">Auction Leads CRM (.xlsx)</p>
                  <p className="text-[11px] text-[#667085]">
                    {adminAuctionLeads.length} liquidation leads
                  </p>
                </div>
                <FileSpreadsheet className="h-5 w-5 text-[#2457C5]" />
              </button>

              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    businessInquiries.map((i) => ({
                      Name: i.name,
                      Company: i.companyName,
                      Phone: i.phone,
                      Email: i.email,
                      MaterialInterest: i.interestedMaterial,
                      Message: i.inquiryMessage,
                      SourcePage: i.sourcePage || '',
                      Status: i.status,
                      CreatedAt: i.createdAt,
                    })),
                    'Inquiries',
                    'GEA-Business-Inquiries.xlsx'
                  )
                }
                className="flex items-center justify-between rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <div>
                  <p className="text-xs font-bold text-[#10243A]">Business Inquiries (.xlsx)</p>
                  <p className="text-[11px] text-[#667085]">
                    {businessInquiries.length} inquiries
                  </p>
                </div>
                <FileSpreadsheet className="h-5 w-5 text-[#2457C5]" />
              </button>

              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    auctions.map((a) => ({
                      AuctionCode: a.auctionCode,
                      Title: a.title,
                      Category: a.categoryName,
                      Seller: a.sellerName,
                      Location: a.location,
                      Quantity: `${a.quantity} ${a.unit}`,
                      StartingPrice: a.startingPrice,
                      CurrentBid: a.currentBid,
                      EMD: a.preBidEmd,
                      HSN: a.hsnCode,
                      Status: a.status,
                      ClosingDate: a.closingDate,
                    })),
                    'OfficialAuctions',
                    'GEA-Official-Auctions.xlsx'
                  )
                }
                className="flex items-center justify-between rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <div>
                  <p className="text-xs font-bold text-[#10243A]">Official Auction Lots (.xlsx)</p>
                  <p className="text-[11px] text-[#667085]">{auctions.length} auction lots</p>
                </div>
                <FileSpreadsheet className="h-5 w-5 text-[#2457C5]" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
            <h3 className="mb-3 font-display text-base font-bold text-[#10243A]">
              Individual Official Lot Specification Sheets
            </h3>
            <div className="divide-y divide-[#E5EAF0]">
              {auctions.map((lot) => (
                <div key={lot.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-[#10243A]">
                      <span className="font-mono text-[#2457C5]">{lot.auctionCode}</span> ·{' '}
                      {lot.title}
                    </p>
                    <p className="text-xs text-[#667085]">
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] px-3 py-1.5 text-xs font-medium text-[#10243A] hover:bg-[#F5F7FA]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Summary Sheet</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= NOTIFICATIONS ================= */}
      {effectiveTab === 'notifications' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-[#10243A]">
              Broadcast System Notification
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!broadcastTitle.trim() || !broadcastBody.trim()) return;
                await broadcastNotification(broadcastTitle.trim(), broadcastBody.trim());
                setBroadcastTitle('');
                setBroadcastBody('');
                notify('Persisted notification broadcast to portals.');
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Title</label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E5EAF0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B43]">Message</label>
                <textarea
                  rows={3}
                  required
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5EAF0] p-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#2457C5] py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
              >
                Send Broadcast
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-[#E5EAF0] bg-white p-6 lg:col-span-7">
            <h2 className="mb-3 font-display text-base font-bold text-[#10243A]">
              Recent Platform Alerts ({notifications.length})
            </h2>
            <div className="divide-y divide-[#E5EAF0]">
              {notifications.map((n) => (
                <div key={n.id} className="py-3">
                  <p className="text-xs font-semibold text-[#10243A]">{n.title}</p>
                  <p className="mt-0.5 text-xs text-[#667085]">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= CMS BANNER ================= */}
      {effectiveTab === 'cms' && (
        <div className="max-w-2xl rounded-xl border border-[#E5EAF0] bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#10243A]">
            Website Launch Notice CMS
          </h2>
          <p className="mt-1 text-xs text-[#667085]">
            Update the informational notice displayed across public and dashboard views.
          </p>
          <div className="mt-4 space-y-3">
            <textarea
              rows={2}
              value={cmsInput}
              onChange={(e) => setCmsInput(e.target.value)}
              className="w-full rounded-lg border border-[#E5EAF0] p-3 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                await updateMonetizationSettings({ siteBannerText: cmsInput });
                notify('Website banner notice saved.');
              }}
              className="rounded-lg bg-[#10243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]"
            >
              Publish Notice
            </button>
          </div>
        </div>
      )}

      {/* ================= SETTINGS & SOURCE ZIP ================= */}
      {effectiveTab === 'settings' && (
        <div className="space-y-6">
          <div className="rounded-md border border-[#E5EAF0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Enterprise Platform Settings Hub
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Centralized shortcuts for company contact details, notice banner CMS, monetization pricing, user access roles, and system audit logs.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <button
                type="button"
                onClick={() => setActiveTab('contact_inquiries')}
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <Phone className="h-4 w-4 text-[#2457C5]" />
                <p className="mt-2 text-xs font-bold text-[#10243A]">Company Contact &amp; Office Info</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Update corporate email, registered address, and inquiry desks.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cms')}
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <Megaphone className="h-4 w-4 text-[#2457C5]" />
                <p className="mt-2 text-xs font-bold text-[#10243A]">Website Notice Banner CMS</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Edit the launch and platform announcement bar.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('monetization')}
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <Sliders className="h-4 w-4 text-[#2457C5]" />
                <p className="mt-2 text-xs font-bold text-[#10243A]">Monetization &amp; Launch Phase</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Configure free launch mode and membership slot quotas.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <Users className="h-4 w-4 text-[#2457C5]" />
                <p className="mt-2 text-xs font-bold text-[#10243A]">Users, Staff &amp; RBAC Matrix</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Manage 9 staff &amp; business roles and granular permissions.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('activity_logs')}
                className="rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-4 text-left hover:border-[#2457C5]"
              >
                <History className="h-4 w-4 text-[#2457C5]" />
                <p className="mt-2 text-xs font-bold text-[#10243A]">Audit &amp; Activity Logs</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Inspect administrative changes and security audit trails.
                </p>
              </button>
            </div>
          </div>

          <div className="max-w-2xl space-y-5 rounded-md border border-[#E5EAF0] bg-white p-6">
            <div>
              <h3 className="font-display text-base font-bold text-[#10243A]">
                Complete Source Code Archive (VS Code &amp; GitHub)
              </h3>
              <p className="mt-1 text-xs text-[#667085]">
                Export the full React + TypeScript + Express project source code as a ready-to-run ZIP file (excluding build artifacts and secrets).
              </p>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#E5EAF0] pt-4">
              <a
                href="/api/export-zip"
                download="global-e-auction-source.zip"
                className="inline-flex items-center gap-2 rounded-md bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D46A3]"
              >
                <Gavel className="h-4 w-4" />
                <span>Download Full Source ZIP</span>
              </a>
            </div>
          </div>
        </div>
      )}
      {/* ================= RECYCLE BIN ================= */}
      {effectiveTab === 'recycle_bin' && (
        <AdminRecycleBinTab
          recycleBin={recycleBin}
          onRestore={restoreFromRecycleBin}
          onPurge={purgeFromRecycleBin}
          onRefresh={refreshAdminReportsAndTrash}
          onNotify={notify}
          onError={notifyError}
        />
      )}

      {/* ================= CATALOGUE PREVIEW MODAL ================= */}
      {showCataloguePreview && activeCatalogueDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-4xl rounded-xl border border-[#E5EAF0] bg-white p-6 space-y-5 shadow-xl">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAF0] pb-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-[#2457C5]">
                  GLOBAL E-AUCTION PRIVATE LIMITED · Official Catalogue Preview
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#10243A]">
                  {activeCatalogueDraft.auctionTitle || 'Untitled Official Auction'}
                </h3>
                <p className="mt-1 text-xs text-[#667085]">
                  Seller: {activeCatalogueDraft.companyName || 'Pending'} · Ref:{' '}
                  {activeCatalogueDraft.auctionReferenceNo || 'Pending'} · Location:{' '}
                  {activeCatalogueDraft.location || 'TBD'} · Auction Date:{' '}
                  {activeCatalogueDraft.auctionDate || 'TBD'} · Closing:{' '}
                  {activeCatalogueDraft.closingDate || 'TBD'}
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2457C5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D46A3]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCataloguePreview(false)}
                  className="rounded-lg border border-[#E5EAF0] p-2 text-[#667085] hover:bg-[#F5F7FA]"
                  aria-label="Close catalogue preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5EAF0] text-[#667085]">
                    <th className="pb-2 font-medium">Photo</th>
                    <th className="pb-2 font-medium">Lot No. &amp; Material</th>
                    <th className="pb-2 font-medium">Qty / HSN</th>
                    <th className="pb-2 font-medium">GST / TCS</th>
                    <th className="pb-2 text-right font-medium">Pre-Bid EMD</th>
                    <th className="pb-2 text-right font-medium">Reserve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF0]">
                  {activeCatalogueDraft.lots
                    .filter((l) => l.include)
                    .map((lot) => (
                      <tr key={lot.tempId}>
                        <td className="py-2.5 pr-3">
                          {lot.imageUrl ? (
                            <img
                              src={lot.imageUrl}
                              alt={lot.title}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 rounded border border-[#E5EAF0] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded border border-[#E5EAF0] bg-[#F5F7FA] text-[10px] text-[#667085]">
                              No Photo
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="font-mono font-semibold text-[#2457C5]">
                            {lot.lotNumber}
                          </p>
                          <p className="font-semibold text-[#10243A]">{lot.title || 'Untitled'}</p>
                          {lot.materialDescription && (
                            <p className="text-[11px] text-[#667085] line-clamp-2">
                              {lot.materialDescription}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-[#172B43]">
                          {lot.quantity ?? '—'} {lot.unit}
                          <p className="text-[11px] text-[#667085]">HSN {lot.hsnCode || '—'}</p>
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-[#172B43]">
                          GST {lot.gstPercent ?? 18}% · TCS {lot.tcsPercent ?? 1}%
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#10243A]">
                          {lot.emdAmount ? formatINR(lot.emdAmount) : '—'}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-[#172B43]">
                          {lot.startingPrice ? formatINR(lot.startingPrice) : 'Catalogue Price'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
