import React, { useEffect, useState } from 'react';
import {
  FileText,
  ImagePlus,
  Plus,
  Save,
  Send,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES } from '../../data/categories';
import { uploadService } from '../../services/uploadService';
import {
  AttachmentFile,
  ListingCondition,
  MarketplaceListing,
  SpecificationItem,
} from '../../types';

export interface ListingPrefillData {
  title?: string;
  categorySlug?: string;
  quantity?: number;
  unit?: string;
  city?: string;
  state?: string;
  description?: string;
  price?: number;
}

interface SellerListingModalProps {
  isOpen: boolean;
  editingListing?: MarketplaceListing | null;
  prefill?: ListingPrefillData | null;
  onClose: () => void;
  onSaved: (listing: MarketplaceListing) => void;
}

export const SellerListingModal: React.FC<SellerListingModalProps> = ({
  isOpen,
  editingListing,
  prefill,
  onClose,
  onSaved,
}) => {
  const { user } = useAuth();
  const { categories, createListing, updateListing, refreshMonetizationData } =
    useMarketplace();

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
  const [gstApplicable, setGstApplicable] = useState(true);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [documents, setDocuments] = useState<AttachmentFile[]>([]);
  const [specs, setSpecs] = useState<SpecificationItem[]>([
    { label: 'Make / Brand', value: '' },
    { label: 'Year / Grade', value: '' },
  ]);
  const [showPhonePublicly, setShowPhonePublicly] = useState(true);
  const [showEmailPublicly, setShowEmailPublicly] = useState(true);
  const [allowWhatsappContact, setAllowWhatsappContact] = useState(true);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittingMode, setSubmittingMode] = useState<'active' | 'draft' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingListing) {
      setTitle(editingListing.title);
      setCategorySlug(editingListing.categorySlug);
      setSubcategory(editingListing.subcategory || '');
      setMaterialType(editingListing.materialType || '');
      setCondition(editingListing.condition);
      setPrice(String(editingListing.price || ''));
      setPriceUnit(editingListing.priceUnit || 'Total Lot');
      setNegotiable(editingListing.negotiable !== false);
      setQuantity(String(editingListing.quantity ?? 1));
      setUnit(editingListing.unit || 'Unit');
      setSku(editingListing.sku || '');
      setMinStockAlert(String(editingListing.minStockAlert ?? 2));
      setCity(editingListing.city || user?.city || 'Pune');
      setState(editingListing.state || user?.state || 'Maharashtra');
      setLocation(editingListing.location || '');
      setHsnCode(editingListing.hsnCode || '');
      setGstApplicable(editingListing.gstApplicable !== false);
      setDescription(editingListing.description || '');
      setImages(editingListing.images || []);
      setDocuments(editingListing.documents || []);
      setSpecs(
        editingListing.specifications && editingListing.specifications.length > 0
          ? editingListing.specifications
          : [{ label: 'Make / Brand', value: '' }]
      );
      setShowPhonePublicly(editingListing.showPhonePublicly !== false);
      setShowEmailPublicly(editingListing.showEmailPublicly !== false);
      setAllowWhatsappContact(editingListing.allowWhatsappContact !== false);
    } else {
      setTitle(prefill?.title || '');
      setCategorySlug(prefill?.categorySlug || categories[0]?.slug || 'machinery');
      setSubcategory('');
      setMaterialType('');
      setCondition('Used Operational');
      setPrice(prefill?.price ? String(prefill.price) : '');
      setPriceUnit('Total Lot');
      setNegotiable(true);
      setQuantity(prefill?.quantity ? String(prefill.quantity) : '1');
      setUnit(prefill?.unit || 'Unit');
      setSku('');
      setMinStockAlert('2');
      setCity(prefill?.city || user?.city || 'Pune');
      setState(prefill?.state || user?.state || 'Maharashtra');
      setLocation('');
      setHsnCode('');
      setGstApplicable(true);
      setDescription(prefill?.description || '');
      setImages([]);
      setDocuments([]);
      setSpecs([
        { label: 'Make / Brand', value: '' },
        { label: 'Year / Grade', value: '' },
      ]);
      setShowPhonePublicly(user?.showPhonePublicly !== false);
      setShowEmailPublicly(user?.showEmailPublicly !== false);
      setAllowWhatsappContact(user?.allowWhatsappContact !== false);
    }
  }, [isOpen, editingListing, prefill, user, categories]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploadingPhoto(true);
    try {
      const urls: string[] = [];
      for (const file of files.slice(0, 6 - images.length)) {
        const url = await uploadService.uploadImage(file);
        urls.push(url);
      }
      setImages((prev) => [...prev, ...urls].slice(0, 6));
    } catch (err) {
      setError((err as { message?: string }).message || 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploadingDoc(true);
    try {
      const uploaded: AttachmentFile[] = [];
      for (const file of files.slice(0, 6 - documents.length)) {
        const doc = await uploadService.uploadAttachment(file);
        uploaded.push(doc);
      }
      setDocuments((prev) => [...prev, ...uploaded].slice(0, 6));
    } catch (err) {
      setError((err as { message?: string }).message || 'Document upload failed.');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleSave = async (targetStatus: 'active' | 'draft') => {
    setError('');
    const numericPrice = Number(price || 0);
    const numericQty = Math.max(0, Number(quantity || 0));
    const numericMinStock = Math.max(0, Math.round(Number(minStockAlert || 2)));

    if (!title.trim() || title.trim().length < 5) {
      setError('Product title must be at least 5 characters.');
      return;
    }
    if (targetStatus === 'active') {
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        setError('Asking price must be a positive number to publish live.');
        return;
      }
      if (!description.trim() || description.trim().length < 10) {
        setError('Product description must be at least 10 characters to publish.');
        return;
      }
    }

    setSubmittingMode(targetStatus);
    try {
      const cleanSpecs = specs.filter((s) => s.label.trim() && s.value.trim());
      if (editingListing) {
        const updated = await updateListing(editingListing.id, {
          title: title.trim(),
          categorySlug,
          subcategory: subcategory.trim(),
          materialType: materialType.trim(),
          condition,
          price: Math.round(Math.max(0, numericPrice)),
          priceUnit,
          negotiable,
          quantity: numericQty,
          unit: unit.trim() || 'Unit',
          sku: sku.trim().toUpperCase(),
          minStockAlert: numericMinStock,
          city: city.trim(),
          state: state.trim(),
          location: location.trim() || `${city.trim()}, ${state.trim()}`,
          hsnCode: hsnCode.trim(),
          gstApplicable,
          showPhonePublicly,
          showEmailPublicly,
          allowWhatsappContact,
          description: description.trim() || `${title.trim()} — draft specification`,
          specifications: cleanSpecs,
          images,
          documents,
          status: targetStatus,
        });
        await refreshMonetizationData();
        onSaved(updated);
      } else {
        const created = await createListing({
          title: title.trim(),
          categorySlug,
          subcategory: subcategory.trim() || undefined,
          materialType: materialType.trim() || undefined,
          condition,
          price: Math.round(Math.max(0, numericPrice)),
          priceUnit,
          negotiable,
          quantity: numericQty,
          unit: unit.trim() || 'Unit',
          sku: sku.trim().toUpperCase() || undefined,
          minStockAlert: numericMinStock,
          city: city.trim(),
          state: state.trim(),
          location: location.trim() || `${city.trim()}, ${state.trim()}`,
          hsnCode: hsnCode.trim() || undefined,
          gstNumber: user?.gstin || undefined,
          gstApplicable,
          showPhonePublicly,
          showEmailPublicly,
          allowWhatsappContact,
          description: description.trim() || `${title.trim()} — draft specification`,
          specifications: cleanSpecs,
          images,
          documents,
          status: targetStatus,
        });
        await refreshMonetizationData();
        onSaved(created);
      }
    } catch (err) {
      setError((err as { message?: string }).message || 'Unable to save product listing.');
    } finally {
      setSubmittingMode(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091729]/65 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-listing-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#0F233C] px-6 py-4 text-white">
          <div>
            <h2 id="seller-listing-modal-title" className="font-display text-lg font-bold">
              {editingListing
                ? `Edit Product Listing · ${editingListing.listingCode}`
                : 'Add New Industrial Product / Lot'}
            </h2>
            <p className="mt-0.5 text-xs text-[#CBD5E1]">
              Save as a private draft or publish directly to the Marketplace catalogue.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-white/20 p-1.5 text-white hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0F233C]">
                Product / Material Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Mazak VTC-800 CNC Machining Center"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">
                Internal SKU Code
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="e.g. CNC-MAZ-800"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">Category *</label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">Subcategory</label>
              <input
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder="e.g. CNC Vertical Mills"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">Condition *</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              >
                <option value="New / Unused">New / Unused</option>
                <option value="Used Operational">Used Operational</option>
                <option value="Refurbished">Refurbished</option>
                <option value="Industrial Scrap / Arising">Industrial Scrap / Arising</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">
                Asking Price (INR ₹) *
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 1250000"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">Price Basis</label>
              <select
                value={priceUnit}
                onChange={(e) => setPriceUnit(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              >
                <option value="Total Lot">Total Lot</option>
                <option value="Total Machine">Total Machine</option>
                <option value="Per MT">Per MT</option>
                <option value="Per Kg">Per Kg</option>
                <option value="Per Unit">Per Unit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">
                Material Grade / Type
              </label>
              <input
                type="text"
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                placeholder="e.g. SS 316L / Copper"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">
                Stock Quantity *
              </label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">Unit *</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Unit / MT / Kg / Set"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">
                Low Stock Threshold
              </label>
              <input
                type="number"
                min={0}
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">City *</label>
              <input
                list="seller-modal-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
              <datalist id="seller-modal-cities">
                {INDUSTRIAL_HUB_CITIES.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}, {c.state}
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">State *</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F233C]">
                HSN / SAC Code
              </label>
              <input
                type="text"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                placeholder="e.g. 8457"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 font-mono text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#0F233C]">
                Yard / Industrial Area Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. MIDC Chakan Phase II, Pune, Maharashtra"
                className="mt-1 h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F233C]">
              Technical Overview &amp; Commercial Terms *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include operating condition, calibration status, weighbridge/loading terms, and GST invoice availability..."
              className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] p-3 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-5 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-4 py-3 text-xs text-[#0F233C]">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
                className="h-4 w-4 rounded border-[#E2E8F0] text-[#1E4FD6]"
              />
              <span>Negotiable Price</span>
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={gstApplicable}
                onChange={(e) => setGstApplicable(e.target.checked)}
                className="h-4 w-4 rounded border-[#E2E8F0] text-[#1E4FD6]"
              />
              <span>GST Tax Invoice Applicable</span>
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={showPhonePublicly}
                onChange={(e) => setShowPhonePublicly(e.target.checked)}
                className="h-4 w-4 rounded border-[#E2E8F0] text-[#1E4FD6]"
              />
              <span>Show Phone Publicly</span>
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={showEmailPublicly}
                onChange={(e) => setShowEmailPublicly(e.target.checked)}
                className="h-4 w-4 rounded border-[#E2E8F0] text-[#1E4FD6]"
              />
              <span>Show Email Publicly</span>
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={allowWhatsappContact}
                onChange={(e) => setAllowWhatsappContact(e.target.checked)}
                className="h-4 w-4 rounded border-[#E2E8F0] text-[#1E4FD6]"
              />
              <span>WhatsApp Contact</span>
            </label>
          </div>

          {/* Photos & Spec Documents Side-by-Side */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Photos */}
            <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F4F6F9] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0F233C]">
                    Product Photos ({images.length}/6)
                  </p>
                  <p className="text-[11px] text-[#64748B]">JPEG, PNG, WebP · Max 5 MB</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F233C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E4FD6]">
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Add Photos'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingPhoto || images.length >= 6}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {images.length > 0 ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative aspect-square overflow-hidden rounded-lg border border-[#E2E8F0] bg-white"
                    >
                      <img
                        src={url}
                        alt={`Product ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove image"
                        className="absolute right-1 top-1 rounded bg-[#0F233C]/85 p-1 text-white hover:bg-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>No photos uploaded yet.</span>
                </p>
              )}
            </div>

            {/* Technical Documents */}
            <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F4F6F9] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0F233C]">
                    Datasheets &amp; Test Reports ({documents.length}/6)
                  </p>
                  <p className="text-[11px] text-[#64748B]">PDF, DOCX, Image · Max 10 MB</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F233C] hover:border-[#1E4FD6] hover:text-[#1E4FD6]">
                  <FileText className="h-3.5 w-3.5 text-[#1E4FD6]" />
                  <span>{uploadingDoc ? 'Uploading...' : 'Attach Docs'}</span>
                  <input
                    type="file"
                    accept=".pdf,.docx,image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingDoc || documents.length >= 6}
                    onChange={handleDocUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {documents.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {documents.map((doc, idx) => (
                    <li
                      key={`${doc.url}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate font-medium text-[#0F233C]">{doc.name}</span>
                      <button
                        type="button"
                        onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove document"
                        className="text-[#64748B] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Attach inspection certificate, brochure, or assay sheet.</span>
                </p>
              )}
            </div>
          </div>

          {/* Specifications */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#0F233C]">
                Technical Specifications
              </label>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4FD6] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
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
                    placeholder="Attribute (e.g. Spindle Power)"
                    className="col-span-5 h-8 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={spec.value}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                      )
                    }
                    placeholder="Value (e.g. 22 kW)"
                    className="col-span-6 h-8 rounded-lg border border-[#E2E8F0] bg-[#F4F6F9] px-2.5 text-xs text-[#0F172A] focus:border-[#1E4FD6] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-red-600"
                    aria-label="Delete specification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F4F6F9] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0F233C] hover:bg-[#F8FAFC]"
          >
            Cancel
          </button>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={submittingMode !== null}
              onClick={() => handleSave('draft')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0F233C] bg-white px-4 text-xs font-semibold text-[#0F233C] hover:bg-[#0F233C]/5 disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{submittingMode === 'draft' ? 'Saving Draft...' : 'Save as Draft'}</span>
            </button>
            <button
              type="button"
              disabled={submittingMode !== null}
              onClick={() => handleSave('active')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1E4FD6] px-5 text-xs font-semibold text-white hover:bg-[#183FA8] disabled:opacity-60 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {submittingMode === 'active'
                  ? 'Publishing...'
                  : editingListing
                  ? 'Save & Publish Live'
                  : 'Publish Product Ad'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
