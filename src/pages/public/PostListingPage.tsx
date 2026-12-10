import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Gavel,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES } from '../../data/categories';
import { uploadService } from '../../services/uploadService';
import { AttachmentFile, ListingCondition, SpecificationItem } from '../../types';
import { getDashboardPath, hasPermission, isStaffRole, ROLE_LABELS } from '../../utils/rbac';

export const PostListingPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const {
    categories,
    createListing,
    entitlements,
    refreshMonetizationData,
    monetizationSettings,
  } = useMarketplace();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug || 'machinery');
  const [subcategory, setSubcategory] = useState('');
  const [materialType, setMaterialType] = useState('');
  const [condition, setCondition] = useState<ListingCondition>('Used Operational');
  const [price, setPrice] = useState('');
  const [priceUnit, setPriceUnit] = useState('Total Lot');
  const [negotiable, setNegotiable] = useState(true);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('Unit');
  const [sku, setSku] = useState('');
  const [minStockAlert, setMinStockAlert] = useState('2');
  const [city, setCity] = useState(user?.city || 'Pune');
  const [state, setState] = useState(user?.state || 'Maharashtra');
  const [location, setLocation] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [gstNumber, setGstNumber] = useState(user?.gstin || '');
  const [gstApplicable, setGstApplicable] = useState(true);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [documents, setDocuments] = useState<AttachmentFile[]>([]);
  const [specs, setSpecs] = useState<SpecificationItem[]>([
    { label: 'Make / Brand', value: '' },
    { label: 'Year / Grade', value: '' },
  ]);
  const [showPhonePublicly, setShowPhonePublicly] = useState(user?.showPhonePublicly !== false);
  const [showEmailPublicly, setShowEmailPublicly] = useState(user?.showEmailPublicly !== false);
  const [allowWhatsappContact, setAllowWhatsappContact] = useState(
    user?.allowWhatsappContact !== false
  );

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittingMode, setSubmittingMode] = useState<'active' | 'draft' | null>(null);
  const [error, setError] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-xl px-4">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-8 text-center shadow-sm">
            <h1 className="font-display text-2xl font-bold text-[#10243A]">
              Post Your Product Ad — 100% Free
            </h1>
            <p className="mt-2 text-sm text-[#667085]">
              Sign in or create a free Seller or Buyer + Seller account to upload product photos, list
              machinery or scrap, and receive direct buyer inquiries with ₹0 listing fees.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                state={{ from: '/post-ad' }}
                className="rounded-lg bg-[#2457C5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3]"
              >
                Sign In to Post Free Ad
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-[#E5EAF0] bg-white px-5 py-2.5 text-sm font-semibold text-[#172B43] transition-colors hover:bg-[#F5F7FA]"
              >
                Free Business Registration
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const canPostMarketplace = Boolean(
    user &&
      (user.role === 'seller' ||
        user.role === 'both' ||
        user.role === 'admin' ||
        (isStaffRole(user.role) && hasPermission(user, 'moderate_listings')))
  );

  if (!canPostMarketplace) {
    const portalPath = getDashboardPath(user?.role);
    return (
      <div className="min-h-screen bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-xl px-4">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-8 text-center shadow-sm">
            <p className="font-mono text-xs font-bold uppercase text-[#2457C5]">
              {user ? ROLE_LABELS[user.role] : 'Account'} Role Restriction
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#10243A]">
              Seller Account Required to Publish Ads
            </h1>
            <p className="mt-2 text-sm text-[#667085]">
              {user?.role === 'buyer'
                ? 'Your account is currently registered as a Buyer-only profile. Product classifieds can only be published from a Seller or Buyer + Seller account.'
                : 'This staff profile does not hold listing moderation permissions to publish marketplace ads.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to={portalPath}
                className="rounded-lg bg-[#10243A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2457C5]"
              >
                Return to My Portal
              </Link>
              <Link
                to="/marketplace"
                className="rounded-lg border border-[#E5EAF0] bg-white px-5 py-2.5 text-sm font-semibold text-[#172B43] transition-colors hover:bg-[#F5F7FA]"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploadingPhoto(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, 6 - images.length)) {
        const url = await uploadService.uploadImage(file);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 6));
    } catch (err) {
      setError((err as { message?: string }).message || 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleDocSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploadingDoc(true);
    try {
      const uploadedDocs: AttachmentFile[] = [];
      for (const file of files.slice(0, 6 - documents.length)) {
        const doc = await uploadService.uploadAttachment(file);
        uploadedDocs.push(doc);
      }
      setDocuments((prev) => [...prev, ...uploadedDocs].slice(0, 6));
    } catch (err) {
      setError((err as { message?: string }).message || 'Technical document upload failed.');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const submitListing = async (targetStatus: 'active' | 'draft') => {
    setError('');
    const numericPrice = Number(price || 0);
    const numericQty = Number(quantity);
    const numericMinStock = Math.max(0, Math.round(Number(minStockAlert || 2)));

    if (!title.trim() || title.trim().length < 6) {
      setError('Enter a descriptive product title (minimum 6 characters).');
      return;
    }
    if (targetStatus === 'active' && (!Number.isFinite(numericPrice) || numericPrice <= 0)) {
      setError('Enter a valid positive asking price in INR.');
      return;
    }
    if (!description.trim() || description.trim().length < 15) {
      setError('Provide clear product details (minimum 15 characters).');
      return;
    }

    setSubmittingMode(targetStatus);
    try {
      const created = await createListing({
        title: title.trim(),
        categorySlug,
        subcategory: subcategory.trim() || undefined,
        materialType: materialType.trim() || undefined,
        condition,
        price: Number.isFinite(numericPrice) && numericPrice >= 0 ? numericPrice : 0,
        priceUnit,
        negotiable,
        quantity: Number.isFinite(numericQty) && numericQty >= 0 ? numericQty : 1,
        unit: unit.trim() || 'Unit',
        sku: sku.trim() || undefined,
        minStockAlert: numericMinStock,
        city: city.trim(),
        state: state.trim(),
        location: location.trim() || `${city.trim()}, ${state.trim()}`,
        hsnCode: hsnCode.trim(),
        gstNumber: gstNumber.trim() || undefined,
        gstApplicable,
        showPhonePublicly,
        showEmailPublicly,
        allowWhatsappContact,
        status: targetStatus,
        description: description.trim(),
        specifications: specs.filter((s) => s.label.trim() && s.value.trim()),
        images,
        documents,
      });
      await refreshMonetizationData();
      if (targetStatus === 'draft') {
        navigate('/dashboard/seller?tab=my_listings');
      } else {
        navigate(`/listing/${created.id}`);
      }
    } catch (err) {
      setError((err as { message?: string }).message || 'Failed to save listing.');
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitListing('active');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E5EAF0] pb-5 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>FREE MARKETPLACE LAUNCH · ₹0 Listing Fee · Zero Commission</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#10243A]">
              Post a Free Industrial Product Ad
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Publish machinery, scrap metals, electrical equipment, or surplus material directly to verified buyers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/bulk-upload"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B43] hover:border-[#2457C5] hover:text-[#2457C5]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#2457C5]" />
              <span>Bulk Excel Upload</span>
            </Link>
            <Link
              to="/sell-through-global"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1A3554]"
            >
              <Gavel className="h-3.5 w-3.5 text-[#F29D38]" />
              <span>Sell Through Global E-Auction</span>
            </Link>
          </div>
        </div>

        {!monetizationSettings.freeLaunchPhase && entitlements && !isStaffRole(user?.role) && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-white px-5 py-3.5 text-xs shadow-2xs">
            <div>
              <span className="font-semibold text-[#172B43]">
                Active Listing Quota ({entitlements.subscriptionPlanName}):
              </span>{' '}
              <span className="font-mono font-bold text-[#10243A] tabular-nums">
                {entitlements.activeListingsCount} / {entitlements.totalAllowedListings} Used
              </span>
              {entitlements.remainingListings === 0 && (
                <span className="ml-2 font-semibold text-amber-700">
                  Limit reached — upgrade plan or add Extra Listing Package.
                </span>
              )}
            </div>
            <Link
              to="/pricing"
              className="rounded-lg border border-[#2457C5] bg-[#2457C5]/5 px-3 py-1.5 font-semibold text-[#2457C5] hover:bg-[#2457C5] hover:text-white"
            >
              Upgrade / Add Listing Pack →
            </Link>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-sm sm:p-8"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
              {error.toLowerCase().includes('quota') && (
                <Link to="/pricing" className="ml-2 font-bold underline">
                  View Seller Memberships &amp; Extra Listing Packs →
                </Link>
              )}
            </div>
          )}

          {/* Product Core Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#172B43]">
                Product / Material Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Kirloskar 150 Ton Hydraulic Press or Bright Copper Wire Scrap (10 MT)"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Category ({categories.length} Verticals) *
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Subcategory (Optional)
              </label>
              <input
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder="e.g., CNC Lathes, CRCA Bundles"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Material Type / Grade (Optional)
              </label>
              <input
                type="text"
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                placeholder="e.g., SS 316L, Copper 99.9%, Mild Steel"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Condition *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              >
                <option value="New / Unused">New / Unused</option>
                <option value="Used Operational">Used Operational</option>
                <option value="Refurbished">Refurbished</option>
                <option value="Industrial Scrap / Arising">Industrial Scrap / Arising</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Asking Price (INR ₹) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 450000"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">Price Basis</label>
              <select
                value={priceUnit}
                onChange={(e) => setPriceUnit(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              >
                <option value="Total Lot">Total Lot</option>
                <option value="Total Machine">Total Machine</option>
                <option value="Per MT">Per MT</option>
                <option value="Per Kg">Per Kg</option>
                <option value="Per Unit">Per Unit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">Quantity *</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">Unit *</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Unit / MT / Kg / Set"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Seller SKU / Stock Code (Optional)
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. CNC-FANUC-2019"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Low Stock Alert Threshold
              </label>
              <input
                type="number"
                min={0}
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">City *</label>
              <input
                list="hub-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
              <datalist id="hub-cities">
                {INDUSTRIAL_HUB_CITIES.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}, {c.state}
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">State *</label>
              <input
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Industrial Area / Yard Address
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. MIDC Bhosari, Pune"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                HSN Code (Optional)
              </label>
              <input
                type="text"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                placeholder="e.g. 74040012"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172B43]">
                Seller GSTIN (Optional)
              </label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                placeholder="e.g. 27AAAAA0000A1Z5"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-3 font-mono text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E5EAF0] bg-[#F5F7FA] p-4">
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                />
                <span>Price is Negotiable with Serious Buyers</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                <input
                  type="checkbox"
                  checked={gstApplicable}
                  onChange={(e) => setGstApplicable(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                />
                <span>GST Tax Invoice Applicable</span>
              </label>
            </div>
            <div className="border-t border-[#E5EAF0] pt-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#10243A]">
                Buyer Contact &amp; Privacy Settings
              </p>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={showPhonePublicly}
                    onChange={(e) => setShowPhonePublicly(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                  />
                  <span>Show Phone Number to Signed-In Buyers</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={showEmailPublicly}
                    onChange={(e) => setShowEmailPublicly(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                  />
                  <span>Show Business Email Publicly</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#172B43]">
                  <input
                    type="checkbox"
                    checked={allowWhatsappContact}
                    onChange={(e) => setAllowWhatsappContact(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E5EAF0] text-[#2457C5]"
                  />
                  <span>Enable Direct WhatsApp Button</span>
                </label>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#172B43]">
              Material / Machine Description *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe working condition, purity, loading terms, GST availability, and inspection hours..."
              className="mt-1.5 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] p-3 text-sm text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Photo Upload */}
          <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F5F7FA] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#10243A]">
                  Upload Product Photos (Up to 6 · JPEG / PNG / WebP · Max 5 MB)
                </p>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Real machine or scrap yard photographs increase buyer inquiries significantly.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1A3554]">
                <UploadCloud className="h-4 w-4 text-[#F29D38]" />
                <span>{uploadingPhoto ? 'Uploading...' : 'Select Photos'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploadingPhoto || images.length >= 6}
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
            </div>

            {images.length > 0 ? (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
                {images.map((url, idx) => (
                  <div
                    key={url}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[#E5EAF0] bg-white"
                  >
                    <img
                      src={url}
                      alt={`Upload ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 rounded bg-[#10243A]/85 p-1 text-white hover:bg-red-600"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 text-xs text-[#667085]">
                <ImagePlus className="h-4 w-4" />
                <span>No photos added yet — a technical specification graphic will be shown if left empty.</span>
              </div>
            )}
          </div>

          {/* Specifications */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#172B43]">
                Technical Specifications (Optional)
              </label>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2457C5] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Specification</span>
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {specs.map((spec, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={spec.label}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s))
                      )
                    }
                    placeholder="Attribute (e.g. Capacity)"
                    className="col-span-5 h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={spec.value}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                      )
                    }
                    placeholder="Value (e.g. 250 Ton)"
                    className="col-span-6 h-9 rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] px-2.5 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex items-center justify-center rounded-lg border border-[#E5EAF0] text-[#667085] hover:text-red-600"
                    aria-label="Remove row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Spec Sheets / Certificates Upload */}
          <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F5F7FA] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#10243A]">
                  Technical Datasheets &amp; Test Certificates (Optional · PDF / DOCX / Image)
                </p>
                <p className="mt-0.5 text-xs text-[#667085]">
                  Attach machine manuals, metallurgy lab reports, or inspection sheets (up to 6 files).
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#10243A] transition-colors hover:border-[#2457C5] hover:text-[#2457C5]">
                <FileText className="h-4 w-4 text-[#2457C5]" />
                <span>{uploadingDoc ? 'Uploading...' : 'Attach Document'}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploadingDoc || documents.length >= 6}
                  onChange={handleDocSelect}
                  className="hidden"
                />
              </label>
            </div>
            {documents.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {documents.map((doc, idx) => (
                  <li
                    key={`${doc.url}-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-[#10243A] truncate">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#2457C5]" />
                      <span className="truncate">{doc.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                      className="ml-2 text-[#667085] hover:text-red-600"
                      aria-label="Remove document"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5EAF0] pt-5">
            <p className="text-xs text-[#667085]">
              {isStaffRole(user?.role)
                ? 'Free launch phase: publishing this listing costs ₹0 with zero commissions.'
                : 'Free launch phase (₹0 fee · 30-day validity). Save as Draft or submit live.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={submittingMode !== null || uploadingPhoto || uploadingDoc}
                onClick={() => submitListing('draft')}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-5 text-sm font-semibold text-[#10243A] transition-colors hover:border-[#2457C5] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>{submittingMode === 'draft' ? 'Saving Draft...' : 'Save as Draft'}</span>
              </button>
              <button
                type="submit"
                disabled={submittingMode !== null || uploadingPhoto || uploadingDoc}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#2457C5] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3] disabled:opacity-60"
              >
                {submittingMode === 'active'
                  ? 'Submitting Ad...'
                  : isStaffRole(user?.role)
                  ? 'Publish Free Product Ad'
                  : 'Submit Free Ad for Review'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
