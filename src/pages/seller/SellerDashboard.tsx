import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Gavel,
  LayoutDashboard,
  Package,
  PlusCircle,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { DemoBanner } from '../../components/common/DemoBanner';
import {
  downloadTextFile,
  exportSalesReportCSV,
  formatINR,
  generateAuctionCatalogueText,
} from '../../utils/formatters';

type SellerTab =
  | 'overview'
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
  const { auctions, categories, createAuctionLot } = useMarketplace();
  const [activeTab, setActiveTab] = useState<SellerTab>('overview');
  const [createdNotice, setCreatedNotice] = useState('');

  const [newAsset, setNewAsset] = useState({
    title: '',
    categorySlug: 'industrial-machinery',
    location: 'Chakan MIDC, Pune, Maharashtra',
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
    submitMode: 'upcoming' as 'upcoming' | 'pending_approval',
  });

  const sellerLots = useMemo(() => {
    const owned = auctions.filter(
      (a) => a.sellerId === user?.id || a.sellerName === user?.companyName
    );
    return owned.length > 0 ? owned : auctions.slice(0, 6);
  }, [auctions, user?.id, user?.companyName]);

  const activeLots = sellerLots.filter((a) => a.status === 'live');
  const upcomingLots = sellerLots.filter((a) => a.status === 'upcoming');
  const totalRealizationValue = sellerLots.reduce((sum, l) => sum + l.currentBid, 0);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Seller Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'add_asset', label: 'Add Asset / Request', icon: <PlusCircle className="h-4 w-4" /> },
    {
      id: 'inventory',
      label: 'Manage Inventory',
      icon: <Package className="h-4 w-4" />,
      badge: sellerLots.length,
    },
    {
      id: 'active',
      label: 'Active Auctions',
      icon: <Gavel className="h-4 w-4" />,
      badge: activeLots.length,
    },
    {
      id: 'upcoming',
      label: 'Upcoming Auctions',
      icon: <Calendar className="h-4 w-4" />,
      badge: upcomingLots.length,
    },
    { id: 'bidders', label: 'Bidder Management', icon: <Users className="h-4 w-4" /> },
    { id: 'analytics', label: 'Auction Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'reports', label: 'Sales Reports', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'documents', label: 'Document Management', icon: <FileText className="h-4 w-4" /> },
    { id: 'settings', label: 'Company Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsset.title.trim() || !newAsset.description.trim()) return;

    const cat = categories.find((c) => c.slug === newAsset.categorySlug) || categories[0];
    const now = Date.now();
    const startPrice = Number(newAsset.startingPrice) || 1000000;

    const created = createAuctionLot({
      title: newAsset.title.trim(),
      categorySlug: cat.slug,
      categoryName: cat.name,
      sellerId: user?.id || 'seller-1',
      sellerName: user?.companyName || 'Bharat Precision Components Pvt. Ltd.',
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
      `Sample asset ${created.auctionCode} submitted (${created.status}).`
    );
    setNewAsset({ ...newAsset, title: '', description: '' });
    setActiveTab('inventory');
  };

  const [companyForm, setCompanyForm] = useState({
    companyName: user?.companyName || '',
    city: user?.city || '',
    phone: user?.phone || '',
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  return (
    <DashboardLayout
      portalTitle="Seller Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as SellerTab)}
      primaryAction={
        <button
          type="button"
          onClick={() => setActiveTab('add_asset')}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Add New Asset</span>
        </button>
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
              <p className="text-xs font-medium text-slate-500">Listed Inventory Lots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {sellerLots.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Live Auctions</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                {activeLots.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Pipeline Bid Value</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                {formatINR(totalRealizationValue)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Registered Bidders</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {sellerLots.reduce((s, l) => s + l.registeredBidders, 0)}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-display text-base font-bold text-[#0F172A]">
              Active &amp; Upcoming Seller Lots
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 font-medium">Lot Code</th>
                    <th className="pb-2.5 font-medium">Asset Title</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 text-right font-medium">Bids</th>
                    <th className="pb-2.5 text-right font-medium">Current Bid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sellerLots.map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-mono text-xs font-semibold text-[#2563EB]">
                        {lot.auctionCode}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#0F172A]">
                        <Link to={`/auction/${lot.id}`} className="hover:underline">
                          {lot.title}
                        </Link>
                      </td>
                      <td className="py-3 text-xs capitalize text-slate-600">
                        {lot.status.replace('_', ' ')}
                      </td>
                      <td className="py-3 text-right font-mono text-xs tabular-nums">
                        {lot.totalBids}
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatINR(lot.currentBid)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'add_asset' && (
        <div className="max-w-3xl rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            Add Industrial Asset &amp; Request Auction
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Submit lot specifications for Admin approval or immediate demo scheduling.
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
                <label className="block text-xs font-semibold text-slate-700">
                  Category
                </label>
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
                  HSN Code
                </label>
                <input
                  type="text"
                  value={newAsset.hsnCode}
                  onChange={(e) => setNewAsset({ ...newAsset, hsnCode: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Quantity
                </label>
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

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Submission Mode
                </label>
                <select
                  value={newAsset.submitMode}
                  onChange={(e) =>
                    setNewAsset({
                      ...newAsset,
                      submitMode: e.target.value as 'upcoming' | 'pending_approval',
                    })
                  }
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="pending_approval">
                    Submit to Admin Approval Queue
                  </option>
                  <option value="upcoming">
                    Publish Directly to Upcoming Schedule (Demo)
                  </option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="rounded-md bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Submit Auction Request
            </button>
          </form>
        </div>
      )}

      {(activeTab === 'inventory' || activeTab === 'active' || activeTab === 'upcoming') && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            {navItems.find((n) => n.id === activeTab)?.label}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Code</th>
                  <th className="pb-3 font-medium">Asset</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Current Bid</th>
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
                      {formatINR(lot.currentBid)}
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
        </div>
      )}

      {activeTab === 'bidders' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#0F172A]">
            Registered Bidders &amp; Top Bid Activity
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
                    <td className="py-3 pr-4 text-xs font-medium text-[#0F172A]">
                      {lot.title}
                    </td>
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
            Reserve vs. Current Bid Realization Analytics (Sample Data)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Comparison of reserve price against highest active bid across your sample lots.
          </p>

          <div className="mt-6 space-y-4">
            {sellerLots.slice(0, 6).map((lot) => {
              const uplift =
                lot.startingPrice > 0
                  ? Math.round(((lot.currentBid - lot.startingPrice) / lot.startingPrice) * 100)
                  : 0;
              const barWidth = Math.min(100, Math.max(25, 65 + uplift * 2));
              return (
                <div key={lot.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-[#0F172A]">
                      <span className="font-mono text-[#2563EB]">{lot.auctionCode}</span> ·{' '}
                      {lot.title}
                    </span>
                    <span className="ml-4 shrink-0 font-mono font-semibold text-emerald-700 tabular-nums">
                      +{uplift}% over reserve ({formatINR(lot.currentBid)})
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded bg-slate-100">
                    <div
                      className="h-full rounded bg-[#2563EB]"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Sales &amp; Auction Realization Reports
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Export complete lot pricing, bid counts, and status metrics as CSV.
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
            Asset Catalogues &amp; Statutory Documents
          </h2>
          <div className="divide-y divide-slate-100">
            {sellerLots.map((lot) => (
              <div
                key={lot.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">{lot.title}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {lot.auctionCode} · HSN {lot.hsnCode}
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
        <div className="max-w-xl rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Seller Company Settings
          </h2>
          {settingsSaved && (
            <div className="mt-4 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              Company profile updated in demo session.
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProfile(companyForm);
              setSettingsSaved(true);
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Organization Name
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
              <label className="block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                value={companyForm.city}
                onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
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
            <button
              type="submit"
              className="rounded-md bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              Save Settings
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};
