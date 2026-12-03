import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Gavel,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Package,
  PhoneCall,
  PlusCircle,
  Send,
  Settings,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import {
  downloadTextFile,
  exportSalesReportCSV,
  formatDateTime,
  formatINR,
  generateAuctionCatalogueText,
} from '../../utils/formatters';

type SellerTab =
  | 'overview'
  | 'my_listings'
  | 'inquiries'
  | 'add_asset'
  | 'inventory'
  | 'active'
  | 'upcoming'
  | 'bidders'
  | 'analytics'
  | 'reports'
  | 'documents'
  | 'settings';

export const SellerDashboard: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const {
    listings,
    receivedInquiries,
    updateListing,
    deleteListing,
    replyToInquiry,
    auctions,
    categories,
    createAuctionLot,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<SellerTab>('overview');
  const [createdNotice, setCreatedNotice] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState<'all' | 'active' | 'sold' | 'paused'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySendingId, setReplySendingId] = useState<string | null>(null);

  const myListings = useMemo(
    () =>
      listings.filter(
        (l) => l.sellerId === user?.id || l.sellerCompany === user?.companyName
      ),
    [listings, user?.id, user?.companyName]
  );

  const filteredMyListings = useMemo(
    () =>
      listingStatusFilter === 'all'
        ? myListings
        : myListings.filter((l) => l.status === listingStatusFilter),
    [myListings, listingStatusFilter]
  );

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
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Seller Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'my_listings',
      label: 'My Free Product Ads',
      icon: <Store className="h-4 w-4" />,
      badge: myListings.length,
    },
    {
      id: 'inquiries',
      label: 'Buyer Inquiries',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: newInquiriesCount || receivedInquiries.length,
    },
    { id: 'add_asset', label: 'Request Official Auction', icon: <PlusCircle className="h-4 w-4" /> },
    {
      id: 'inventory',
      label: 'Official Auction Lots',
      icon: <Package className="h-4 w-4" />,
      badge: sellerLots.length,
    },
    {
      id: 'active',
      label: 'Live E-Auctions',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeLots.length,
    },
    {
      id: 'upcoming',
      label: 'Upcoming E-Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length,
    },
    { id: 'bidders', label: 'Bidder Activity', icon: <Users className="h-4 w-4" /> },
    { id: 'analytics', label: 'Auction Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'reports', label: 'Sales Reports CSV', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'documents', label: 'Lot Catalogues', icon: <FileText className="h-4 w-4" /> },
    { id: 'settings', label: 'Business Profile Settings', icon: <Settings className="h-4 w-4" /> },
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
    setCreatedNotice('Marketplace listing removed.');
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
      sellerId: user?.id || 'seller-1',
      sellerName: user?.companyName || 'Verified Seller',
      sellerVerified: true,
      description: newAsset.description.trim(),
      specifications: [
        { label: 'Category', value: cat.name },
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
      portalTitle="Seller Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as SellerTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          <Link
            to="/post-ad"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Post Free Ad (₹0)</span>
          </Link>
          {user && (
            <Link
              to={`/seller/${user.id}`}
              className="hidden sm:inline-flex h-9 items-center gap-1 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">My Free Marketplace Ads</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {myListings.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Buyer Inquiries Received</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                {receivedInquiries.length}{' '}
                <span className="text-xs font-normal text-amber-700">
                  ({newInquiriesCount} new)
                </span>
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total Listing Views</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {totalViews}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Official Auction Lots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {sellerLots.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* My Free Ads Summary */}
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Recent Free Buy &amp; Sell Ads
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('my_listings')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Manage All Ads
                </button>
              </div>
              {myListings.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-slate-500">
                    No free product ads posted yet. Publish machinery or scrap for ₹0.
                  </p>
                  <Link
                    to="/post-ad"
                    className="mt-3 inline-flex rounded-md bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Post First Free Ad
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myListings.slice(0, 5).map((ad) => (
                    <div key={ad.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/listing/${ad.id}`}
                          className="truncate block text-xs font-semibold text-[#0F172A] hover:text-[#2563EB]"
                        >
                          {ad.title}
                        </Link>
                        <p className="text-[11px] text-slate-500">
                          {ad.categoryName} · {ad.city} · {ad.views} views · {ad.inquiriesCount}{' '}
                          inquiries
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatINR(ad.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Buyer Inquiries */}
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Latest Buyer Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('inquiries')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open Inbox
                </button>
              </div>
              {receivedInquiries.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Buyers who inquire on your listings will appear here with direct phone and email.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {receivedInquiries.slice(0, 5).map((inq) => (
                    <div key={inq.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0F172A]">
                          {inq.buyerName} ({inq.buyerCompany})
                        </p>
                        <span className="rounded-sm border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-blue-800">
                          {inq.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{inq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'my_listings' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                My Free Marketplace Product Ads ({myListings.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                100% Free listings — manage availability, mark sold, or post new photos anytime.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'active', 'sold', 'paused'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setListingStatusFilter(st)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold capitalize ${
                    listingStatusFilter === st
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
              <Link
                to="/post-ad"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Post Free Ad</span>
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
                    <th className="pb-3 font-medium">Product Title &amp; City</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 text-right font-medium">Price</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMyListings.map((ad) => (
                    <tr key={ad.id}>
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
                        </p>
                      </td>
                      <td className="py-3 text-xs text-slate-600">{ad.categoryName}</td>
                      <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatINR(ad.price)}
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                            ad.status === 'active'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : ad.status === 'sold'
                              ? 'border-slate-300 bg-slate-100 text-slate-700'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {ad.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {ad.status !== 'sold' && (
                            <button
                              type="button"
                              onClick={() => handleToggleListingStatus(ad.id, 'sold')}
                              className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Mark Sold
                            </button>
                          )}
                          {ad.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => handleToggleListingStatus(ad.id, 'paused')}
                              className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Pause
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleListingStatus(ad.id, 'active')}
                              className="rounded bg-[#2563EB] px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                            >
                              Reactivate
                            </button>
                          )}
                          {confirmDeleteId === ad.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteAd(ad.id)}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ad.id)}
                              className="inline-flex items-center rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                              aria-label="Delete listing"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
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
            </div>

            <button
              type="submit"
              disabled={settingsSaving}
              className="rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {settingsSaving ? 'Saving...' : 'Save Business Profile'}
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};
