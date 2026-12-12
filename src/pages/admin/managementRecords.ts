import type { AccountStatus, CatalogueImport, Category, MarketplaceListing, User, VerificationRequest } from '../../types';
import { apiClient } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import { catalogueService } from '../../services/catalogueService';
import { enterpriseService } from '../../services/enterpriseService';
import { listingService, type UpdateListingPayload } from '../../services/listingService';

export const MANAGEMENT_TITLES = {
  buyers: 'Buyer Management', sellers: 'Seller Management', companies: 'Company Management',
  kyc_desk: 'KYC Verification', product_desk: 'Product Management',
  category_desk: 'Category & Subcategory Management', catalogue_desk: 'Catalogue Management',
};
export type ManagementModule = keyof typeof MANAGEMENT_TITLES;
type Value = string | number | undefined;
type Field = { key: string; label: string; type?: 'number' | 'textarea' | 'lines' | 'specifications'; required?: boolean; readOnly?: boolean };
type Detail = [string, Value];
export type RecordAction = { label: string; reason?: boolean; input?: string; run: (value: string) => Promise<unknown> };
export type ManagementRecord = {
  id: string; title: string; reference: string; status: string; group: string; date?: string;
  scope: string; auditId: string; secondaryStatus?: string; fields?: Field[]; values?: Record<string, Value>; details: Detail[];
  images?: string[]; documents?: { label: string; url: string }[]; actions: RecordAction[];
  save?: (values: Record<string, string>) => Promise<unknown>;
};
const fields = (entries: [string, string, Field['type']?, boolean?][]): Field[] =>
  entries.map(([key, label, type, required]) => ({ key, label, type, required }));

const accountFields = fields([
  ['name', 'Contact name', undefined, true], ['companyName', 'Company name', undefined, true], ['phone', 'Phone'],
  ['city', 'City'], ['state', 'State'], ['businessType', 'Business type'], ['yearEstablished', 'Year established'],
  ['gstin', 'GSTIN / registration ID'], ['pan', 'PAN'], ['aboutCompany', 'About the company', 'textarea'],
]);
const catalogueFields = fields([
  ['auctionTitle', 'Catalogue title', undefined, true], ['companyName', 'Company'], ['auctionReferenceNo', 'Auction reference'],
  ['auctionDate', 'Auction date'], ['closingDate', 'Closing date'], ['location', 'Location'],
]);
const productFields = fields([
  ['title', 'Listing title', undefined, true], ['categorySlug', 'Category', undefined, true], ['subcategory', 'Subcategory'],
  ['quantity', 'Quantity', 'number', true], ['unit', 'Unit', undefined, true], ['price', 'Price (INR)', 'number', true],
  ['priceUnit', 'Price unit'], ['city', 'City'], ['state', 'State'], ['location', 'Location'],
  ['description', 'Description', 'textarea'], ['specifications', 'Specifications (label: value)', 'specifications'],
  ['images', 'Image URLs (one per line)', 'lines'],
]);

function accountRecord(user: User, module: ManagementModule): ManagementRecord {
  const locked = user.status === 'verified' || ['approved', 'pending'].includes(user.verificationStatus || '');
  const actions = ([
    ['verified', 'Approve account'], ['suspended', 'Suspend account'], ['pending', 'Return to pending'],
  ] as [AccountStatus, string][]).filter(([status]) => status !== user.status).map(([status, label]) => ({
    label, reason: true,
    run: (reason: string) => apiClient.patch(`/admin/users/${encodeURIComponent(user.id)}/status`, { status, reason, marketplaceOnly: true }),
  }));
  return {
    id: user.id, title: module === 'companies' ? user.companyName || user.name : user.name,
    reference: module === 'companies' ? user.email : user.companyName || user.email, status: user.status,
    group: user.role, secondaryStatus: user.verificationStatus || (user.status === 'verified' ? 'approved' : 'unverified'), date: user.joinedDate, scope: 'accounts', auditId: user.id, actions,
    details: [['Email', user.email], ['Company', user.companyName], ['Contact', user.name], ['Phone', user.phone],
      ['Role', user.role], ['Verification', user.verificationStatus], ['Business type', user.businessType],
      ['Established', user.yearEstablished], ['GSTIN / registration ID', user.gstin], ['PAN', user.pan],
      ['City', user.city], ['State', user.state], ['About', user.aboutCompany]],
    values: Object.fromEntries(accountFields.map(({ key }) => [key, user[key as keyof User] as Value])),
    fields: accountFields.map((field) => ({ ...field, readOnly: locked && ['gstin', 'pan'].includes(field.key) })),
    save: (updates) => apiClient.patch(`/admin/management/accounts/${encodeURIComponent(user.id)}`, updates),
  };
}

function verificationRecord(record: VerificationRequest): ManagementRecord {
  return {
    id: record.id, title: record.companyName, reference: record.userEmail || record.id, status: record.status,
    group: 'Business verification', date: record.submittedAt, scope: 'kyc', auditId: record.id,
    documents: record.documentUrls,
    details: [['Contact', record.userName], ['Email', record.userEmail], ['GSTIN / registration ID', record.gstin],
      ['Address', record.address], ['Reviewed', record.reviewedAt], ['Review notes', record.reviewNotes]],
    actions: record.status === 'pending' ? (['approved', 'rejected'] as const).map((status) => ({
      label: status === 'approved' ? 'Approve verification' : 'Reject verification', reason: true,
      run: (reviewNotes) => enterpriseService.reviewAdminVerification(record.id, { status, reviewNotes }),
    })) : [],
  };
}

function productRecord(record: MarketplaceListing): ManagementRecord {
  const status = record.moderationStatus || 'approved';
  const specifications = record.specifications || [];
  const images = record.images || [];
  return {
    id: record.id, title: record.title, reference: record.listingCode, status, group: record.categoryName,
    date: record.createdAt, secondaryStatus: record.status, scope: 'products', auditId: record.listingCode, images,
    fields: productFields,
    values: {
      ...Object.fromEntries(productFields.map(({ key }) => [key, record[key as keyof MarketplaceListing] as Value])),
      images: images.join('\n'), specifications: specifications.map(({ label, value }) => `${label}: ${value}`).join('\n'),
    },
    details: [['Seller', record.sellerCompany || record.sellerName], ['Seller verification', record.sellerVerified ? 'Verified' : 'Unverified'],
      ['Listing availability', record.status], ['Category', record.categoryName], ['Subcategory', record.subcategory],
      ['Quantity', `${record.quantity} ${record.unit}`], ['Price', record.price > 0 ? `INR ${record.price.toLocaleString('en-IN')} / ${record.priceUnit}` : 'Price on request'],
      ['Location', record.location || [record.city, record.state].filter(Boolean).join(', ')], ['Description', record.description],
      ['Moderation note', record.moderationNote], ...specifications.map(({ label, value }): Detail => [label, value])],
    actions: [...(['approved', 'rejected', 'pending'] as const).filter((next) => next !== status).map((next) => ({
      label: { approved: 'Approve listing', rejected: 'Reject listing', pending: 'Return to review' }[next], reason: true,
      run: (moderationNote: string) => listingService.update(record.id, { moderationStatus: next, moderationNote }),
    })), { label: 'Move to Recycle Bin', run: () => listingService.remove(record.id) }],
    save: ({ price, quantity, specifications: specs, images: imageLines, ...rest }) => {
      const updates: UpdateListingPayload = { ...rest };
      if (price !== undefined) updates.price = Number(price);
      if (quantity !== undefined) updates.quantity = Number(quantity);
      if (imageLines !== undefined) updates.images = lines(imageLines);
      if (specs !== undefined) updates.specifications = lines(specs).map((line) => {
        const separator = line.indexOf(':');
        if (separator < 1 || !line.slice(separator + 1).trim()) throw new Error('Enter each specification as label: value.');
        return { label: line.slice(0, separator).trim(), value: line.slice(separator + 1).trim() };
      });
      return listingService.update(record.id, updates);
    },
  };
}

function lines(value: string) {
  return [...new Set(value.split('\n').map((line) => line.trim()).filter(Boolean))];
}

function categoryRecord(record: Category, createdAt?: string): ManagementRecord {
  return {
    id: record.id, title: record.name, reference: record.slug, status: '', group: record.primaryGroup || record.listingType,
    date: createdAt, scope: 'categories', auditId: record.slug, images: record.imageUrl ? [record.imageUrl] : [],
    details: [['Classification', record.listingType], ['HSN chapter', record.hsnChapter],
      ['Description', record.shortDesc], ['Subcategories', record.featuredSubcategories.join(', ')]],
    fields: fields([['name', 'Category name', undefined, true], ['primaryGroup', 'Primary group'], ['hsnChapter', 'HSN chapter'],
      ['shortDesc', 'Description', 'textarea'], ['featuredSubcategories', 'Subcategories (one per line)', 'lines']]),
    values: { name: record.name, primaryGroup: record.primaryGroup, hsnChapter: record.hsnChapter,
      shortDesc: record.shortDesc, featuredSubcategories: record.featuredSubcategories.join('\n') },
    actions: [{ label: 'Change primary group', input: 'Primary group', run: (primaryGroup) => adminService.updateCategory(record.id, { primaryGroup }) }],
    save: ({ featuredSubcategories, ...updates }) => adminService.updateCategory(record.id, {
      ...updates, ...(featuredSubcategories === undefined ? {} : { featuredSubcategories: lines(featuredSubcategories) }),
    }),
  };
}

function catalogueRecord(record: CatalogueImport): ManagementRecord {
  return {
    id: record.id, title: record.auctionTitle || record.originalFileName, reference: record.auctionReferenceNo || record.id,
    status: record.status, group: record.companyName || '—', date: record.createdAt, scope: 'catalogues', auditId: record.id,
    fields: catalogueFields, values: Object.fromEntries(catalogueFields.map(({ key }) => [key, record[key as keyof CatalogueImport] as Value])),
    documents: [{ label: record.storedFileName ? 'Download original catalogue' : 'Download catalogue summary',
      url: `/api/catalogues/${encodeURIComponent(record.id)}/download` }],
    details: [['Company', record.companyName], ['Auction date', record.auctionDate], ['Closing date', record.closingDate],
      ['Location', record.location], ['Version', record.version], ['Source filename', record.originalFileName],
      ['Lots', record.lots.length], ['Published lots', record.publishedLotIds.length], ['Extraction warning', record.extractionWarning]],
    actions: record.status === 'draft_review' ? [{
      label: 'Reject draft', reason: true,
      run: (reason) => apiClient.post(`/admin/catalogues/${encodeURIComponent(record.id)}/reject-draft`, { reason }),
    }] : record.status === 'rejected' ? [{
      label: 'Return to review', reason: true,
      run: (reason) => apiClient.post(`/admin/catalogues/${encodeURIComponent(record.id)}/return-to-review`, { reason }),
    }] : [],
    save: (updates) => apiClient.put(`/admin/catalogues/${encodeURIComponent(record.id)}`, updates),
  };
}

export async function loadManagementRecords(module: ManagementModule): Promise<ManagementRecord[]> {
  switch (module) {
    case 'buyers': case 'sellers': case 'companies':
      return (await adminService.listUsers()).filter(({ role }) =>
        role === 'both' || (module === 'companies' ? ['buyer', 'seller'].includes(role) : role === (module === 'buyers' ? 'buyer' : 'seller'))
      ).map((user) => accountRecord(user, module));
    case 'kyc_desk': return (await enterpriseService.listAdminVerifications()).map(verificationRecord);
    case 'category_desk': {
      const { data } = await apiClient.get<{ records: { category: Category; createdAt?: string }[] }>('/admin/management/categories');
      return data.records.map(({ category, createdAt }) => categoryRecord(category, createdAt));
    }
    case 'catalogue_desk': return (await catalogueService.list()).filter((record) => !record.isDeleted).map(catalogueRecord);
    case 'product_desk': {
      const { data } = await apiClient.get<{ listings: MarketplaceListing[] }>('/admin/management/products');
      return data.listings.map(productRecord);
    }
  }
}
