import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Gavel,
  Globe,
  LayoutDashboard,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Settings,
  ShieldAlert,
  Sliders,
  Star,
  Store,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useMarketplace } from '../../context/MarketplaceContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import { AdminContactConfiguration } from '../../components/admin/AdminContactConfiguration';
import { catalogueService } from '../../services/catalogueService';
import { BusinessInquiry, CatalogueImport, ExtractedCatalogueLot } from '../../types';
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
  | 'catalogue_reader'
  | 'contact_inquiries'
  | 'marketplace_ads'
  | 'monetization'
  | 'users'
  | 'approvals'
  | 'products'
  | 'categories'
  | 'emd_payments'
  | 'reports'
  | 'notifications'
  | 'cms'
  | 'settings';

export const AdminDashboard: React.FC = () => {
  const {
    listings,
    updateListing,
    deleteListing,
    monetizationSettings,
    updateMonetizationSettings,
    auctions,
    categories,
    users,
    emdRecords,
    transactions,
    notifications,
    siteBannerText,
    approveAuctionLot,
    deleteAuctionLot,
    updateUserAccountStatus,
    addCategory,
    broadcastNotification,
    adminContactInfo,
    updateContactInfo,
    businessInquiries,
    updateBusinessInquiryStatus,
    catalogues,
    registerCatalogueDraft,
    registerPublishedCatalogue,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [statusNotice, setStatusNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');

  // Module 1: Business Inquiries State
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'reviewed' | 'resolved'>('all');
  const [inquiryNotes, setInquiryNotes] = useState<Record<string, string>>({});

  // Module 2: Automatic Auction Catalogue Reader State
  const [uploadingCatalogue, setUploadingCatalogue] = useState(false);
  const [activeCatalogueDraft, setActiveCatalogueDraft] = useState<CatalogueImport | null>(null);
  const [publishStatus, setPublishStatus] = useState<'upcoming' | 'live'>('upcoming');
  const [savingDraft, setSavingDraft] = useState(false);
  const [approvingCatalogue, setApprovingCatalogue] = useState(false);

  // Monetization Config State
  const [monetizationForm, setMonetizationForm] = useState(monetizationSettings);
  const [savingMonetization, setSavingMonetization] = useState(false);

  useEffect(() => {
    setMonetizationForm(monetizationSettings);
  }, [monetizationSettings]);

  // Categories / Broadcast / CMS State
  const [newCatName, setNewCatName] = useState('');
  const [newCatHsn, setNewCatHsn] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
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
  const newBusinessInquiries = businessInquiries.filter((i) => i.status === 'new').length;
  const draftCataloguesCount = catalogues.filter((c) => c.status === 'draft_review').length;

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Admin Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'catalogue_reader',
      label: 'Catalogue Reader (DOC/XLS/PDF)',
      icon: <FileSpreadsheet className="h-4 w-4" />,
      badge: draftCataloguesCount || catalogues.length,
    },
    {
      id: 'contact_inquiries',
      label: 'Contact Config & Inquiries',
      icon: <Phone className="h-4 w-4" />,
      badge: newBusinessInquiries || businessInquiries.length,
    },
    {
      id: 'marketplace_ads',
      label: 'Free Buy & Sell Ads',
      icon: <Store className="h-4 w-4" />,
      badge: listings.length,
    },
    {
      id: 'monetization',
      label: 'Launch & Monetization',
      icon: <Sliders className="h-4 w-4" />,
    },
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
      label: 'Official Auction Lots',
      icon: <Package className="h-4 w-4" />,
      badge: auctions.length,
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: <FolderTree className="h-4 w-4" />,
      badge: categories.length,
    },
    { id: 'emd_payments', label: 'EMD & Payments', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
    { id: 'cms', label: 'Banner CMS', icon: <Globe className="h-4 w-4" /> },
    { id: 'settings', label: 'Source ZIP & Settings', icon: <Settings className="h-4 w-4" /> },
  ];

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
      gstPercent: null,
      emdAmount: null,
      startingPrice: null,
      minIncrement: null,
      location: activeCatalogueDraft.location || '',
      auctionDate: activeCatalogueDraft.auctionDate || '',
      closingDate: activeCatalogueDraft.closingDate || '',
      uncertainFields: ['title', 'quantity', 'hsnCode', 'emdAmount', 'location'],
      include: true,
    };
    setActiveCatalogueDraft({
      ...activeCatalogueDraft,
      lots: [...activeCatalogueDraft.lots, newRow],
    });
  };

  const handleSaveCatalogueDraft = async () => {
    if (!activeCatalogueDraft) return;
    setSavingDraft(true);
    try {
      const updated = await catalogueService.updateDraft(activeCatalogueDraft.id, {
        auctionTitle: activeCatalogueDraft.auctionTitle,
        companyName: activeCatalogueDraft.companyName,
        auctionReferenceNo: activeCatalogueDraft.auctionReferenceNo,
        auctionDate: activeCatalogueDraft.auctionDate,
        closingDate: activeCatalogueDraft.closingDate,
        location: activeCatalogueDraft.location,
        lots: activeCatalogueDraft.lots,
      });
      registerCatalogueDraft(updated);
      setActiveCatalogueDraft(updated);
      notify('Catalogue review draft saved.');
    } catch (err) {
      notifyError((err as { message?: string }).message || 'Unable to save draft.');
    } finally {
      setSavingDraft(false);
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

  return (
    <DashboardLayout
      portalTitle="Admin Operations"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as AdminTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          <a
            href="/api/export-zip"
            download="global-e-auction-source.zip"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Export ZIP</span>
          </a>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                'global-e-auction-master-report.csv',
                exportSalesReportCSV(auctions),
                'text/csv;charset=utf-8'
              )
            }
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 text-xs font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      }
    >
      <DemoBanner className="mb-6 rounded-md" />

      {statusNotice && (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{statusNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{errorNotice}</span>
        </div>
      )}

      {/* ================= OVERVIEW ================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Free Marketplace Ads</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {listings.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Business Inquiries</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                {businessInquiries.length}{' '}
                <span className="text-xs font-normal text-amber-700">
                  ({newBusinessInquiries} new)
                </span>
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Uploaded Catalogues</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {catalogues.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Official Auction Lots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {auctions.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Quick Action Cards */}
            <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Enterprise Modules &amp; Operations
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('catalogue_reader')}
                  className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4 text-left hover:border-[#2563EB]"
                >
                  <FileSpreadsheet className="h-5 w-5 text-[#2563EB]" />
                  <p className="mt-2 text-sm font-bold text-[#0F172A]">
                    Automatic Catalogue Reader
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Upload DOC, DOCX, XLS, XLSX, or PDF &amp; review extracted auction lots.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('contact_inquiries')}
                  className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4 text-left hover:border-[#2563EB]"
                >
                  <Phone className="h-5 w-5 text-[#2563EB]" />
                  <p className="mt-2 text-sm font-bold text-[#0F172A]">
                    Admin Contact &amp; Inquiries
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Edit phone, WhatsApp, email, address &amp; manage buyer inquiries.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('monetization')}
                  className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4 text-left hover:border-[#2563EB]"
                >
                  <Sliders className="h-5 w-5 text-[#2563EB]" />
                  <p className="mt-2 text-sm font-bold text-[#0F172A]">
                    Free Launch Controls
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Currently: {monetizationSettings.freeLaunchPhase ? '100% Free Launch' : 'Configured'}.
                  </p>
                </button>

                <a
                  href="/api/export-zip"
                  download="global-e-auction-source.zip"
                  className="rounded-md border border-slate-200 bg-[#0F172A] p-4 text-left text-white hover:bg-[#1E293B]"
                >
                  <Archive className="h-5 w-5 text-blue-400" />
                  <p className="mt-2 text-sm font-bold">Export Source ZIP</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Download complete VS Code &amp; GitHub ready frontend + backend archive.
                  </p>
                </a>
              </div>
            </div>

            {/* Pending KYC Queue */}
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Pending Buyer &amp; Seller KYC ({pendingUsers.length})
              </h2>
              {pendingUsers.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  All registered accounts have been reviewed.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {pendingUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{u.companyName}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {u.role.toUpperCase()} · {u.gstin || 'No GSTIN'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateUserAccountStatus(u.id, 'verified');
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
          </div>
        </div>
      )}

      {/* ================= MODULE 2: AUTOMATIC AUCTION CATALOGUE READER ================= */}
      {activeTab === 'catalogue_reader' && (
        <div className="space-y-6">
          {/* Upload Box */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="inline-block rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                  AI-Assisted Document Parsing · Zero Auto-Fabrication
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-[#0F172A]">
                  Automatic Auction Catalogue Reader
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Upload Word (DOC / DOCX), Excel (XLS / XLSX / CSV), or PDF catalogues. Original files are preserved for download. Missing or uncertain fields are highlighted in amber and never invented.
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#2563EB] px-5 py-3 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap">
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

          {/* Editable Review Screen */}
          {activeCatalogueDraft && (
            <div className="rounded-lg border-2 border-[#2563EB]/30 bg-white p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#0F172A]">
                      Editable Review Screen — {activeCatalogueDraft.originalFileName}
                    </h3>
                    <span className="rounded-sm border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      {activeCatalogueDraft.extractionMethod === 'gemini-ai'
                        ? 'AI + Document Parser'
                        : 'Structured Parser'}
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

                <a
                  href={activeCatalogueDraft.fileUrl}
                  download={activeCatalogueDraft.originalFileName}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>Download Original File</span>
                </a>
              </div>

              {/* Header Details */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className={`mt-1 h-9 w-full rounded-md border px-3 text-xs ${
                      !activeCatalogueDraft.auctionTitle
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className={`mt-1 h-9 w-full rounded-md border px-3 text-xs ${
                      !activeCatalogueDraft.companyName
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className={`mt-1 h-9 w-full rounded-md border px-3 font-mono text-xs ${
                      !activeCatalogueDraft.auctionReferenceNo
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className={`mt-1 h-9 w-full rounded-md border px-3 text-xs ${
                      !activeCatalogueDraft.location
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className={`mt-1 h-9 w-full rounded-md border px-3 font-mono text-xs ${
                      !activeCatalogueDraft.auctionDate
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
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
                    className={`mt-1 h-9 w-full rounded-md border px-3 font-mono text-xs ${
                      !activeCatalogueDraft.closingDate
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* Multi-Lot Editable Cards */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    Extracted Lots ({activeCatalogueDraft.lots.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddEmptyLotRow}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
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
                      className={`rounded-lg border p-4 space-y-3 ${
                        lot.include
                          ? 'border-slate-200 bg-[#F8FAFC]'
                          : 'border-slate-200 bg-slate-100 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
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
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Lot Number
                          </label>
                          <input
                            type="text"
                            value={lot.lotNumber}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'lotNumber', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded border px-2.5 font-mono text-xs ${
                              isUncertain('lotNumber', !lot.lotNumber)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Lot Title / Material Name *
                          </label>
                          <input
                            type="text"
                            value={lot.title}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'title', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded border px-2.5 text-xs ${
                              isUncertain('title', !lot.title)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Category
                          </label>
                          <select
                            value={lot.categorySlug}
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'categorySlug', e.target.value)
                            }
                            className="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-2 text-xs"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.slug}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-600">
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
                            className={`mt-1 w-full rounded border p-2 text-xs ${
                              isUncertain('materialDescription', !lot.materialDescription)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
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
                            className={`mt-1 h-9 w-full rounded border px-2.5 font-mono text-xs ${
                              isUncertain('quantity', lot.quantity === null)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Unit
                          </label>
                          <input
                            type="text"
                            value={lot.unit}
                            placeholder="MT / Unit / Lot"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'unit', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded border px-2.5 text-xs ${
                              isUncertain('unit', !lot.unit)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            HSN Code
                          </label>
                          <input
                            type="text"
                            value={lot.hsnCode}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'hsnCode', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded border px-2.5 font-mono text-xs ${
                              isUncertain('hsnCode', !lot.hsnCode)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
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
                            className={`mt-1 h-9 w-full rounded border px-2.5 font-mono text-xs ${
                              isUncertain('gstPercent', lot.gstPercent === null)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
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
                            className={`mt-1 h-9 w-full rounded border px-2.5 font-mono text-xs ${
                              isUncertain('emdAmount', lot.emdAmount === null)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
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
                            className="mt-1 h-9 w-full rounded border border-slate-300 bg-white px-2.5 font-mono text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Location
                          </label>
                          <input
                            type="text"
                            value={lot.location}
                            placeholder="Missing"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'location', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded border px-2.5 text-xs ${
                              isUncertain('location', !lot.location)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Auction Date / Closing
                          </label>
                          <input
                            type="text"
                            value={lot.auctionDate}
                            placeholder="YYYY-MM-DD"
                            onChange={(e) =>
                              updateDraftLotField(lot.tempId, 'auctionDate', e.target.value)
                            }
                            className={`mt-1 h-9 w-full rounded border px-2.5 font-mono text-xs ${
                              isUncertain('auctionDate', !lot.auctionDate)
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-slate-300 bg-white'
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Approval Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-slate-700">Publish As:</label>
                  <select
                    value={publishStatus}
                    onChange={(e) => setPublishStatus(e.target.value as 'upcoming' | 'live')}
                    className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="upcoming">Upcoming Official Auctions</option>
                    <option value="live">Live Official Auctions</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={savingDraft}
                    onClick={handleSaveCatalogueDraft}
                    className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    {savingDraft ? 'Saving Draft...' : 'Save Draft'}
                  </button>
                  <button
                    type="button"
                    disabled={approvingCatalogue}
                    onClick={handleApproveAndPublishCatalogue}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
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
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="mb-4 font-display text-base font-bold text-[#0F172A]">
              Uploaded Official Auction Catalogues ({catalogues.length})
            </h3>
            {catalogues.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No catalogues uploaded yet. Upload a DOC, DOCX, XLS, XLSX, or PDF catalogue above.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="pb-2.5 font-medium">Original File</th>
                      <th className="pb-2.5 font-medium">Auction Title &amp; Company</th>
                      <th className="pb-2.5 font-medium">Lots</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {catalogues.map((cat) => (
                      <tr key={cat.id}>
                        <td className="py-3 pr-4">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            {cat.originalFileName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTime(cat.createdAt)}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="text-xs font-medium text-[#0F172A]">
                            {cat.auctionTitle || 'Untitled Auction'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {cat.companyName || 'Company pending review'} ·{' '}
                            {cat.auctionReferenceNo || 'No Ref'}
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
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveCatalogueDraft(cat)}
                              className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                            >
                              {cat.status === 'approved' ? 'Inspect' : 'Review & Approve'}
                            </button>
                            <a
                              href={cat.fileUrl}
                              download={cat.originalFileName}
                              className="inline-flex items-center gap-1 rounded bg-[#0F172A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2563EB]"
                            >
                              <Download className="h-3 w-3" />
                              <span>Original</span>
                            </a>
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
      {activeTab === 'contact_inquiries' && (
        <div className="space-y-6">
          <AdminContactConfiguration
            initialConfig={adminContactInfo}
            onSave={updateContactInfo}
          />

          {/* Saved Business Inquiries Inbox */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  Buyer &amp; Business Inquiries ({businessInquiries.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Inquiries submitted via Homepage, Contact Us, Product Detail, or Auction Detail forms.
                </p>
              </div>
              <div className="flex gap-1.5">
                {(['all', 'new', 'reviewed', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setInquiryFilter(st)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold capitalize ${
                      inquiryFilter === st
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-white text-slate-600'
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
              <p className="py-10 text-center text-xs text-slate-500">
                No inquiries matching this filter.
              </p>
            ) : (
              <div className="space-y-4">
                {businessInquiries
                  .filter((i) => (inquiryFilter === 'all' ? true : i.status === inquiryFilter))
                  .map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#0F172A]">
                            {inq.name} · {inq.companyName || 'Individual / Firm'}
                          </p>
                          <p className="text-xs text-slate-600">
                            <span className="font-mono">{inq.phone}</span> · {inq.email} · Material:{' '}
                            <strong>{inq.interestedMaterial || 'General'}</strong>
                            {inq.sourcePage ? ` · From ${inq.sourcePage}` : ''}
                            {inq.auctionCode ? ` · Lot ${inq.auctionCode}` : ''}
                            {inq.listingCode ? ` · Ad ${inq.listingCode}` : ''}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Submitted {formatDateTime(inq.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            inq.status === 'new'
                              ? 'border-blue-200 bg-blue-50 text-blue-800'
                              : inq.status === 'reviewed'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {inq.status}
                        </span>
                      </div>

                      <p className="rounded border border-slate-200 bg-white p-3 text-xs text-slate-700">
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
                          className="h-9 flex-1 rounded border border-slate-300 bg-white px-3 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          {(['new', 'reviewed', 'resolved'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleInquiryStatusChange(inq, st)}
                              className={`rounded border px-2.5 py-1.5 text-xs font-semibold capitalize ${
                                inq.status === st
                                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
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

      {/* ================= FREE MARKETPLACE ADS MODERATION ================= */}
      {activeTab === 'marketplace_ads' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Free Buy &amp; Sell Marketplace Listings ({listings.length})
              </h2>
              <p className="text-xs text-slate-500">
                Feature high-quality listings or moderate marketplace ads.
              </p>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <span>View Public Marketplace</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Code</th>
                  <th className="pb-3 font-medium">Title &amp; Seller</th>
                  <th className="pb-3 font-medium">City</th>
                  <th className="pb-3 text-right font-medium">Price</th>
                  <th className="pb-3 text-right font-medium">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listings.map((ad) => (
                  <tr key={ad.id}>
                    <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                      {ad.listingCode}
                    </td>
                    <td className="py-3 pr-4">
                      <Link
                        to={`/listing/${ad.id}`}
                        className="text-xs font-semibold text-[#0F172A] hover:underline"
                      >
                        {ad.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {ad.sellerCompany} · {ad.status}
                      </p>
                    </td>
                    <td className="py-3 text-xs text-slate-600">{ad.city}</td>
                    <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatINR(ad.price)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateListing(ad.id, { featured: !ad.featured });
                            notify(
                              `${ad.listingCode} ${ad.featured ? 'unfeatured' : 'featured on homepage'}.`
                            );
                          }}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium ${
                            ad.featured
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          <Star className="h-3 w-3" />
                          <span>{ad.featured ? 'Featured' : 'Feature'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteListing(ad.id);
                            notify(`${ad.listingCode} deleted.`);
                          }}
                          className="inline-flex items-center rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                          aria-label="Delete listing"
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
        </div>
      )}

      {/* ================= MONETIZATION & LAUNCH CONFIG ================= */}
      {activeTab === 'monetization' && (
        <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Future Monetization &amp; Free Launch Controls
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              During launch phase, the Buy &amp; Sell marketplace stays 100% Free with zero listing fees, subscriptions, or commissions. Configure toggles here for future phases.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            {[
              {
                key: 'freeLaunchPhase' as const,
                label: 'Free Launch Phase Active (100% Free Buy & Sell)',
              },
              {
                key: 'listingFeesEnabled' as const,
                label: 'Enable Paid Listing Fees (Future Phase)',
              },
              {
                key: 'subscriptionsEnabled' as const,
                label: 'Enable Seller Subscriptions (Future Phase)',
              },
              {
                key: 'commissionsEnabled' as const,
                label: 'Enable Marketplace Commission (Future Phase)',
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#0F172A]"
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
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
            ))}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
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
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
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
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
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
                  notify('Monetization configuration saved.');
                } finally {
                  setSavingMonetization(false);
                }
              }}
              className="rounded-md bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2563EB]"
            >
              {savingMonetization ? 'Saving...' : 'Save Launch Settings'}
            </button>
          </div>
        </div>
      )}

      {/* ================= USERS & KYC ================= */}
      {activeTab === 'users' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            User Management &amp; KYC Approvals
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
                    <td className="py-3 font-mono text-xs text-slate-600">{u.gstin || '—'}</td>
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
                            onClick={async () => {
                              await updateUserAccountStatus(u.id, 'verified');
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
                            onClick={async () => {
                              await updateUserAccountStatus(u.id, 'suspended');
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

      {/* ================= OFFICIAL AUCTION LOTS ================= */}
      {(activeTab === 'approvals' || activeTab === 'products') && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            {activeTab === 'approvals'
              ? 'Official Auction Approval Queue'
              : 'All Official Auction Lots'}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Lot Code</th>
                  <th className="pb-3 font-medium">Title &amp; Company</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Reserve / Bid</th>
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
                      <Link
                        to={`/auction/${lot.id}`}
                        className="text-xs font-semibold text-[#0F172A] hover:underline"
                      >
                        {lot.title}
                      </Link>
                      <p className="text-xs text-slate-500">{lot.sellerName}</p>
                    </td>
                    <td className="py-3 text-xs capitalize text-slate-700">
                      {lot.status.replace('_', ' ')}
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {lot.currentBid > 0 ? formatINR(lot.currentBid) : 'Catalogue Price'}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {lot.status !== 'live' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await approveAuctionLot(lot.id, 'live');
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
                            onClick={async () => {
                              await approveAuctionLot(lot.id, 'completed');
                              notify(`${lot.auctionCode} marked Completed.`);
                            }}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAuctionLot(lot.id);
                            notify(`${lot.auctionCode} removed.`);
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
          </div>
        </div>
      )}

      {/* ================= CATEGORIES ================= */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
              Industrial Categories ({categories.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{cat.name}</p>
                    <p className="text-xs text-slate-500">
                      HSN {cat.hsnChapter} · {cat.shortDesc}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                    {cat.lotCount} listings
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">Add Category</h3>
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
                  listingType: 'scrap',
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

      {/* ================= EMD & PAYMENTS ================= */}
      {activeTab === 'emd_payments' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
              Official Auction EMD Records Ledger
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
                      <td className="py-3 font-mono text-xs font-semibold">{r.referenceNo}</td>
                      <td className="py-3 text-xs">{r.companyName}</td>
                      <td className="py-3 font-mono text-xs text-[#2563EB]">{r.auctionCode}</td>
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
              Invoice Settlements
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
                      <td className="py-3 font-mono text-xs font-semibold">{t.invoiceNo}</td>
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

      {/* ================= REPORTS ================= */}
      {activeTab === 'reports' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Enterprise Reports &amp; Lot Catalogues
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Export official auction lots CSV or individual lot specification sheets.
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
          <div className="mt-6 divide-y divide-slate-100">
            {auctions.map((lot) => (
              <div key={lot.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#0F172A]">
                    <span className="font-mono text-[#2563EB]">{lot.auctionCode}</span> · {lot.title}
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
                  <FileText className="h-3.5 w-3.5" />
                  <span>Summary Sheet</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= NOTIFICATIONS ================= */}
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
                <label className="block text-xs font-semibold text-slate-700">Title</label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Message</label>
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

      {/* ================= CMS BANNER ================= */}
      {activeTab === 'cms' && (
        <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Website Launch Notice CMS
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Update the informational notice displayed across public and dashboard views.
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
              onClick={async () => {
                await updateMonetizationSettings({ siteBannerText: cmsInput });
                notify('Website banner notice saved.');
              }}
              className="rounded-md bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
            >
              Publish Notice
            </button>
          </div>
        </div>
      )}

      {/* ================= SETTINGS & SOURCE ZIP ================= */}
      {activeTab === 'settings' && (
        <div className="max-w-2xl space-y-6 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Complete Source Code Archive (VS Code &amp; GitHub)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Export the full React + TypeScript + Express + MongoDB project source code as a ready-to-run ZIP file (excluding build artifacts and secrets).
            </p>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <a
              href="/api/export-zip"
              download="global-e-auction-source.zip"
              className="inline-flex items-center gap-2 rounded-md bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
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
