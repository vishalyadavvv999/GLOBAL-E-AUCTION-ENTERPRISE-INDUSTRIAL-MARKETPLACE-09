import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ImagePlus,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';
import { INDUSTRIAL_HUB_CITIES } from '../../data/categories';
import { uploadService } from '../../services/uploadService';
import { ListingCondition, SpecificationItem } from '../../types';

export const PostListingPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { categories, createListing } = useMarketplace();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug || 'machinery');
  const [condition, setCondition] = useState<ListingCondition>('Used Operational');
  const [price, setPrice] = useState('');
  const [priceUnit, setPriceUnit] = useState('Total Lot');
  const [negotiable, setNegotiable] = useState(true);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('Unit');
  const [city, setCity] = useState(user?.city || 'Pune');
  const [state, setState] = useState(user?.state || 'Maharashtra');
  const [location, setLocation] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [specs, setSpecs] = useState<SpecificationItem[]>([
    { label: 'Make / Brand', value: '' },
    { label: 'Year / Grade', value: '' },
  ]);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-xl px-4">
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              Post Your Product Ad — 100% Free
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Sign in or create a free Buyer / Seller account to upload product photos, list
              machinery or scrap, and receive direct buyer inquiries with ₹0 listing fees.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                state={{ from: '/post-ad' }}
                className="rounded-md bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Sign In to Post Free Ad
              </Link>
              <Link
                to="/register"
                className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Free Business Registration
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numericPrice = Number(price);
    const numericQty = Number(quantity);

    if (!title.trim() || title.trim().length < 6) {
      setError('Enter a descriptive product title (minimum 6 characters).');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Enter a valid positive asking price in INR.');
      return;
    }
    if (!description.trim() || description.trim().length < 15) {
      setError('Provide clear product details (minimum 15 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createListing({
        title: title.trim(),
        categorySlug,
        condition,
        price: numericPrice,
        priceUnit,
        negotiable,
        quantity: Number.isFinite(numericQty) && numericQty > 0 ? numericQty : 1,
        unit: unit.trim() || 'Unit',
        city: city.trim(),
        state: state.trim(),
        location: location.trim() || `${city.trim()}, ${state.trim()}`,
        hsnCode: hsnCode.trim(),
        description: description.trim(),
        specifications: specs.filter((s) => s.label.trim() && s.value.trim()),
        images,
      });
      navigate(`/listing/${created.id}`);
    } catch (err) {
      setError((err as { message?: string }).message || 'Failed to publish listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 border-b border-slate-200 pb-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>FREE MARKETPLACE LAUNCH · ₹0 Listing Fee · Zero Commission</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Post a Free Industrial Product Ad
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish machinery, scrap metals, electrical equipment, or surplus material directly to verified buyers.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {/* Product Core Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Product / Material Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Kirloskar 150 Ton Hydraulic Press or Bright Copper Wire Scrap (10 MT)"
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Category (16 Verticals) *
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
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
                Condition *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="New / Unused">New / Unused</option>
                <option value="Used Operational">Used Operational</option>
                <option value="Refurbished">Refurbished</option>
                <option value="Industrial Scrap / Arising">Industrial Scrap / Arising</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Asking Price (INR ₹) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 450000"
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Price Basis</label>
              <select
                value={priceUnit}
                onChange={(e) => setPriceUnit(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="Total Lot">Total Lot</option>
                <option value="Total Machine">Total Machine</option>
                <option value="Per MT">Per MT</option>
                <option value="Per Kg">Per Kg</option>
                <option value="Per Unit">Per Unit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Quantity *</label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Unit *</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Unit / MT / Kg / Set"
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">City *</label>
              <input
                list="hub-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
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
              <label className="block text-xs font-semibold text-slate-700">State *</label>
              <input
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Industrial Area / Yard Address
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. MIDC Bhosari, Pune"
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                HSN Code (Optional)
              </label>
              <input
                type="text"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                placeholder="e.g. 74040012"
                className="mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 font-mono text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={negotiable}
              onChange={(e) => setNegotiable(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
            />
            <span>Price is Negotiable with Serious Buyers</span>
          </label>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Material / Machine Description *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe working condition, purity, loading terms, GST availability, and inspection hours..."
              className="mt-1.5 w-full rounded-md border border-slate-300 p-3 text-sm"
            />
          </div>

          {/* Photo Upload */}
          <div className="rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#0F172A]">
                  Upload Product Photos (Up to 6 · JPEG / PNG / WebP · Max 5 MB)
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Real machine or scrap yard photographs increase buyer inquiries significantly.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]">
                <UploadCloud className="h-4 w-4" />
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
                    className="group relative aspect-square overflow-hidden rounded border border-slate-200 bg-white"
                  >
                    <img src={url} alt={`Upload ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 rounded bg-slate-900/80 p-1 text-white hover:bg-red-600"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <ImagePlus className="h-4 w-4" />
                <span>No photos added yet — a technical specification graphic will be shown if left empty.</span>
              </div>
            )}
          </div>

          {/* Specifications */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Technical Specifications (Optional)
              </label>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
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
                    className="col-span-5 h-9 rounded-md border border-slate-300 px-2.5 text-xs"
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
                    className="col-span-6 h-9 rounded-md border border-slate-300 px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:text-red-600"
                    aria-label="Remove row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
            <p className="text-xs text-slate-500">
              Free launch phase: publishing this listing costs ₹0 with zero commissions.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center rounded-md bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Publishing Ad...' : 'Publish Free Product Ad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
