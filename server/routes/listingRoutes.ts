import express from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { store } from '../db/store';
import { INDUSTRIAL_CATEGORIES } from '../../src/data/categories';
import type { ListingCondition, ListingType, MarketplaceListing } from '../../src/types';

export const listingRouter = express.Router();

const VALID_TYPES = new Set<ListingType>(['scrap', 'machinery', 'equipment', 'surplus']);
const VALID_CONDITIONS = new Set<ListingCondition>([
  'New / Unused',
  'Used Operational',
  'Refurbished',
  'Industrial Scrap / Arising',
]);

listingRouter.get('/listings', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim().toLowerCase();
  const city = String(req.query.city || '').trim().toLowerCase();
  const state = String(req.query.state || '').trim().toLowerCase();
  const listingType = String(req.query.listingType || '').trim().toLowerCase();
  const condition = String(req.query.condition || '').trim();
  const sellerId = String(req.query.sellerId || '').trim();
  const featured = String(req.query.featured || '').trim();
  const status = String(req.query.status || 'active').trim().toLowerCase();
  const maxPrice = Number(req.query.maxPrice || 0);
  const sort = String(req.query.sort || 'latest').trim();

  let items = await store.listListings();

  if (status && status !== 'all') {
    items = items.filter((l) => l.status === status);
  }
  if (q) {
    items = items.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.categoryName.toLowerCase().includes(q) ||
        l.listingCode.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q) ||
        l.sellerCompany.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q)
    );
  }
  if (category && category !== 'all') {
    items = items.filter((l) => l.categorySlug.toLowerCase() === category);
  }
  if (city && city !== 'all') {
    items = items.filter(
      (l) => l.city.toLowerCase().includes(city) || l.location.toLowerCase().includes(city)
    );
  }
  if (state && state !== 'all') {
    items = items.filter((l) => l.state.toLowerCase() === state);
  }
  if (listingType && listingType !== 'all') {
    items = items.filter((l) => l.listingType === listingType);
  }
  if (condition && condition !== 'all') {
    items = items.filter((l) => l.condition === condition);
  }
  if (sellerId) {
    items = items.filter((l) => l.sellerId === sellerId);
  }
  if (featured === 'true') {
    items = items.filter((l) => Boolean(l.featured));
  }
  if (maxPrice > 0) {
    items = items.filter((l) => l.price <= maxPrice);
  }

  if (sort === 'price_asc') {
    items.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    items.sort((a, b) => b.price - a.price);
  } else if (sort === 'most_viewed') {
    items.sort((a, b) => (b.views || 0) - (a.views || 0));
  } else {
    items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  res.json({ listings: items, total: items.length });
});

listingRouter.get('/listings/:id', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const trackView = String(req.query.trackView || 'true') !== 'false';
  const listing = trackView
    ? await store.incrementListingViews(id)
    : await store.findListingById(id);

  if (!listing) {
    res.status(404).json({ message: 'Product listing not found.' });
    return;
  }
  res.json({ listing });
});

listingRouter.post('/listings', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const user = await store.findUserById(req.authUser.sub);
  if (!user) {
    res.status(401).json({ message: 'Account not found.' });
    return;
  }

  const settings = await store.getSettings();
  const isFree = settings.freeLaunchPhase || !settings.listingFeesEnabled;

  const title = String(req.body?.title || '').trim();
  const categorySlug = String(req.body?.categorySlug || 'machinery').trim().toLowerCase();
  const matchedCat =
    INDUSTRIAL_CATEGORIES.find((c) => c.slug === categorySlug) || INDUSTRIAL_CATEGORIES[0];

  const rawType = String(req.body?.listingType || matchedCat.listingType) as ListingType;
  const listingType: ListingType = VALID_TYPES.has(rawType) ? rawType : matchedCat.listingType;

  const rawCond = String(req.body?.condition || 'Used Operational') as ListingCondition;
  const condition: ListingCondition = VALID_CONDITIONS.has(rawCond)
    ? rawCond
    : 'Used Operational';

  const price = Number(req.body?.price || 0);
  const quantity = Math.max(1, Number(req.body?.quantity || 1));
  const priceUnit = String(req.body?.priceUnit || 'Total Lot').trim();
  const unit = String(req.body?.unit || 'Unit').trim();
  const negotiable = req.body?.negotiable !== false;
  const city = String(req.body?.city || user.city || 'Pune').trim();
  const state = String(req.body?.state || user.state || 'Maharashtra').trim();
  const location =
    String(req.body?.location || '').trim() || `${city}, ${state}`;
  const hsnCode = String(req.body?.hsnCode || matchedCat.hsnChapter.slice(0, 2) + '00').trim();
  const description = String(req.body?.description || '').trim();

  if (!title || title.length < 6) {
    res.status(400).json({ message: 'Please provide a clear product title (at least 6 characters).' });
    return;
  }
  if (!Number.isFinite(price) || price <= 0) {
    res.status(400).json({ message: 'Please enter a valid positive asking price.' });
    return;
  }
  if (!description || description.length < 15) {
    res.status(400).json({ message: 'Please provide product details (at least 15 characters).' });
    return;
  }

  const rawSpecs = Array.isArray(req.body?.specifications) ? req.body.specifications : [];
  const specifications = rawSpecs
    .filter(
      (s: unknown) =>
        s &&
        typeof s === 'object' &&
        typeof (s as { label?: unknown }).label === 'string' &&
        typeof (s as { value?: unknown }).value === 'string'
    )
    .map((s: { label: string; value: string }) => ({
      label: s.label.trim().slice(0, 60),
      value: s.value.trim().slice(0, 120),
    }))
    .filter((s: { label: string; value: string }) => s.label && s.value)
    .slice(0, 10);

  const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
  const images = rawImages
    .map((img: unknown) => String(img).trim())
    .filter(
      (img: string) =>
        img.startsWith('/uploads/') ||
        img.startsWith('/src/assets/images/')
    )
    .slice(0, 6);

  const allListings = await store.listListings();
  const seq = 101 + allListings.length + Math.floor(Math.random() * 50);

  const created: MarketplaceListing = {
    id: `lst-${Date.now()}`,
    listingCode: `GEA-MKT-${seq}`,
    title,
    categorySlug: matchedCat.slug,
    categoryName: matchedCat.name,
    listingType,
    condition,
    price: Math.round(price),
    priceUnit,
    negotiable,
    quantity,
    unit,
    city,
    state,
    location,
    hsnCode,
    description,
    specifications,
    images,
    visualMotif: matchedCat.motif,
    sellerId: user.id,
    sellerName: user.name,
    sellerCompany: user.companyName,
    sellerCity: user.city,
    sellerPhone: user.phone,
    sellerEmail: user.email,
    sellerVerified: user.status === 'verified',
    featured: false,
    status: 'active',
    views: 0,
    inquiriesCount: 0,
    isFreeListing: isFree,
    createdAt: new Date().toISOString(),
  };

  await store.createListing(created);
  res.status(201).json({ listing: created });
});

listingRouter.patch('/listings/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const existing = await store.findListingById(id);
  if (!existing) {
    res.status(404).json({ message: 'Listing not found.' });
    return;
  }

  if (existing.sellerId !== req.authUser.sub && req.authUser.role !== 'admin') {
    res.status(403).json({ message: 'You can only modify your own listings.' });
    return;
  }

  const updates: Partial<MarketplaceListing> = {};
  if (typeof req.body?.title === 'string' && req.body.title.trim()) {
    updates.title = req.body.title.trim();
  }
  if (typeof req.body?.description === 'string' && req.body.description.trim()) {
    updates.description = req.body.description.trim();
  }
  if (typeof req.body?.price === 'number' && req.body.price > 0) {
    updates.price = Math.round(req.body.price);
  }
  if (typeof req.body?.negotiable === 'boolean') {
    updates.negotiable = req.body.negotiable;
  }
  if (
    req.body?.status === 'active' ||
    req.body?.status === 'sold' ||
    req.body?.status === 'paused'
  ) {
    updates.status = req.body.status;
  }
  if (typeof req.body?.featured === 'boolean' && req.authUser.role === 'admin') {
    updates.featured = req.body.featured;
  }

  const updated = await store.updateListing(id, updates);
  res.json({ listing: updated });
});

listingRouter.delete('/listings/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const existing = await store.findListingById(id);
  if (!existing) {
    res.status(404).json({ message: 'Listing not found.' });
    return;
  }
  if (existing.sellerId !== req.authUser.sub && req.authUser.role !== 'admin') {
    res.status(403).json({ message: 'You can only delete your own listings.' });
    return;
  }

  await store.deleteListing(id);
  res.json({ ok: true });
});
