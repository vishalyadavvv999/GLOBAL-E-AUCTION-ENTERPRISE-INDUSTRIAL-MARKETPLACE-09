import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { ENV } from '../config/env';
import {
  AuctionLotModel,
  BusinessInquiryModel,
  CatalogueImportModel,
  ContactConfigModel,
  InquiryModel,
  ListingModel,
  PlatformConfigModel,
  UserModel,
} from '../models/mongooseModels';
import { hashPassword } from '../middleware/auth';
import { INITIAL_USERS, INITIAL_EMD_RECORDS, INITIAL_TRANSACTIONS } from '../../src/data/mockUsers';
import { INITIAL_LISTINGS, INITIAL_INQUIRIES } from '../../src/data/mockListings';
import { INITIAL_AUCTIONS } from '../../src/data/mockAuctions';
import type {
  AdminContactInfo,
  AuctionLot,
  BusinessInquiry,
  CatalogueImport,
  EmdRecord,
  MarketplaceListing,
  MonetizationSettings,
  ProductInquiry,
  TransactionRecord,
  User,
} from '../../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

export interface StoredUser extends User {
  passwordHash: string;
  passwordSalt: string;
}

interface LocalStoreState {
  users: StoredUser[];
  listings: MarketplaceListing[];
  inquiries: ProductInquiry[];
  auctions: AuctionLot[];
  emdRecords: EmdRecord[];
  transactions: TransactionRecord[];
  monetizationSettings: MonetizationSettings;
  contactInfo: AdminContactInfo;
  businessInquiries: BusinessInquiry[];
  catalogues: CatalogueImport[];
}

const DEFAULT_CONTACT_INFO: AdminContactInfo = {
  contactPersonName: 'GLOBAL E-AUCTION Support Desk',
  phone: '9650516701',
  whatsappNumber: '919650516701',
  email: 'globaleauction47@gmail.com',
  address: 'GLOBAL E-AUCTION PRIVATE LIMITED, Bandra Kurla Complex, Mumbai 400051, Maharashtra, India',
  operatingHours: 'Monday – Saturday, 09:30 AM to 06:30 PM IST',
  enablePhone: true,
  enableWhatsapp: true,
  enableEmail: true,
  isApproved: true,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_SETTINGS: MonetizationSettings = {
  freeLaunchPhase: ENV.freeMarketplaceLaunch,
  listingFeesEnabled: false,
  subscriptionsEnabled: false,
  commissionsEnabled: false,
  standardListingFee: 0,
  commissionRatePercent: 0,
  siteBannerText:
    'FREE Launch Phase: Zero listing fees, zero commissions — Buy & Sell Industrial Machinery & Scrap directly across India',
};

let dbMode: 'mongodb' | 'local-store' = 'local-store';
let localState: LocalStoreState | null = null;

export function sanitizeUser(user: StoredUser | User): User {
  const {
    id,
    name,
    email,
    phone,
    companyName,
    gstin,
    pan,
    city,
    state,
    role,
    status,
    joinedDate,
    emdBalance,
    businessType,
    yearEstablished,
    aboutCompany,
    categoriesHandled,
  } = user;
  return {
    id,
    name,
    email,
    phone,
    companyName,
    gstin,
    pan,
    city,
    state,
    role,
    status,
    joinedDate,
    emdBalance,
    businessType,
    yearEstablished,
    aboutCompany,
    categoriesHandled,
  };
}

function buildInitialSeed(): LocalStoreState {
  const defaultCreds = hashPassword('Global@2026');
  const users: StoredUser[] = INITIAL_USERS.map((u) => ({
    ...u,
    passwordHash: defaultCreds.hash,
    passwordSalt: defaultCreds.salt,
  }));
  return {
    users,
    listings: INITIAL_LISTINGS.map((l) => ({ ...l })),
    inquiries: INITIAL_INQUIRIES.map((i) => ({ ...i })),
    auctions: INITIAL_AUCTIONS.map((a) => ({ ...a })),
    emdRecords: INITIAL_EMD_RECORDS.map((e) => ({ ...e })),
    transactions: INITIAL_TRANSACTIONS.map((t) => ({ ...t })),
    monetizationSettings: { ...DEFAULT_SETTINGS },
    contactInfo: { ...DEFAULT_CONTACT_INFO },
    businessInquiries: [],
    catalogues: [],
  };
}

function saveLocalStore(): void {
  if (!localState) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(localState, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_FILE);
}

function loadLocalStore(): LocalStoreState {
  if (localState) return localState;
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<LocalStoreState>;
      const seed = buildInitialSeed();
      const rawContact = raw.contactInfo as Partial<AdminContactInfo> | undefined;
      const isLegacyPlaceholder =
        !rawContact || rawContact.email === 'desk@globaleauctions.in';
      const normalizedContactInfo: AdminContactInfo = isLegacyPlaceholder
        ? { ...seed.contactInfo }
        : {
            contactPersonName:
              rawContact.contactPersonName || seed.contactInfo.contactPersonName,
            phone: rawContact.phone || seed.contactInfo.phone,
            whatsappNumber: rawContact.whatsappNumber || seed.contactInfo.whatsappNumber,
            email: rawContact.email || seed.contactInfo.email,
            address: rawContact.address || seed.contactInfo.address,
            operatingHours: rawContact.operatingHours || seed.contactInfo.operatingHours,
            enablePhone:
              typeof rawContact.enablePhone === 'boolean' ? rawContact.enablePhone : true,
            enableWhatsapp:
              typeof rawContact.enableWhatsapp === 'boolean' ? rawContact.enableWhatsapp : true,
            enableEmail:
              typeof rawContact.enableEmail === 'boolean' ? rawContact.enableEmail : true,
            isApproved:
              typeof rawContact.isApproved === 'boolean' ? rawContact.isApproved : true,
            updatedAt: rawContact.updatedAt || seed.contactInfo.updatedAt,
          };
      localState = {
        users: Array.isArray(raw.users) && raw.users.length > 0 ? raw.users : seed.users,
        listings: Array.isArray(raw.listings) && raw.listings.length > 0 ? raw.listings : seed.listings,
        inquiries: Array.isArray(raw.inquiries) ? raw.inquiries : seed.inquiries,
        auctions: Array.isArray(raw.auctions) && raw.auctions.length > 0 ? raw.auctions : seed.auctions,
        emdRecords: Array.isArray(raw.emdRecords) ? raw.emdRecords : seed.emdRecords,
        transactions: Array.isArray(raw.transactions) ? raw.transactions : seed.transactions,
        monetizationSettings: raw.monetizationSettings || seed.monetizationSettings,
        contactInfo: normalizedContactInfo,
        businessInquiries: Array.isArray(raw.businessInquiries)
          ? raw.businessInquiries
          : [],
        catalogues: Array.isArray(raw.catalogues) ? raw.catalogues : [],
      };
      if (isLegacyPlaceholder) {
        saveLocalStore();
      }
      return localState;
    } catch {
      localState = buildInitialSeed();
      saveLocalStore();
      return localState;
    }
  }
  localState = buildInitialSeed();
  saveLocalStore();
  return localState;
}

export async function initDatabase(): Promise<'mongodb' | 'local-store'> {
  loadLocalStore();
  if (!ENV.mongodbUri) {
    dbMode = 'local-store';
    return dbMode;
  }

  try {
    await mongoose.connect(ENV.mongodbUri, { serverSelectionTimeoutMS: 4500 });
    dbMode = 'mongodb';

    const userCount = await UserModel.countDocuments();
    if (userCount === 0) {
      const seed = buildInitialSeed();
      await UserModel.insertMany(seed.users);
      await ListingModel.insertMany(seed.listings);
      await InquiryModel.insertMany(seed.inquiries);
      await AuctionLotModel.insertMany(seed.auctions);
      await PlatformConfigModel.create({ key: 'default', ...seed.monetizationSettings });
      await ContactConfigModel.create({ key: 'default', ...seed.contactInfo });
    } else {
      const cfg = await PlatformConfigModel.findOne({ key: 'default' });
      if (!cfg) {
        await PlatformConfigModel.create({ key: 'default', ...DEFAULT_SETTINGS });
      }
      const contactCfg = await ContactConfigModel.findOne({ key: 'default' });
      if (!contactCfg) {
        await ContactConfigModel.create({ key: 'default', ...DEFAULT_CONTACT_INFO });
      }
    }
    return dbMode;
  } catch (err) {
    console.warn(
      'MongoDB unavailable, continuing with local JSON store persistence:',
      err instanceof Error ? err.message : String(err)
    );
    dbMode = 'local-store';
    return dbMode;
  }
}

export function getDbMode(): 'mongodb' | 'local-store' {
  return dbMode;
}

function stripDoc<T>(doc: Record<string, unknown>): T {
  const copy = { ...doc };
  delete copy._id;
  delete copy.__v;
  return copy as T;
}

export const store = {
  async listUsers(): Promise<StoredUser[]> {
    if (dbMode === 'mongodb') {
      const docs = await UserModel.find({}).lean();
      return docs.map((d) => stripDoc<StoredUser>(d as Record<string, unknown>));
    }
    return loadLocalStore().users;
  },

  async findUserById(id: string): Promise<StoredUser | null> {
    if (dbMode === 'mongodb') {
      const doc = await UserModel.findOne({ id: String(id) }).lean();
      return doc ? stripDoc<StoredUser>(doc as Record<string, unknown>) : null;
    }
    return loadLocalStore().users.find((u) => u.id === id) || null;
  },

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const normalized = String(email).trim().toLowerCase();
    if (dbMode === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? stripDoc<StoredUser>(doc as Record<string, unknown>) : null;
    }
    return (
      loadLocalStore().users.find((u) => u.email.toLowerCase() === normalized) || null
    );
  },

  async createUser(user: StoredUser): Promise<StoredUser> {
    if (dbMode === 'mongodb') {
      await UserModel.create(user);
      return user;
    }
    const s = loadLocalStore();
    s.users.push(user);
    saveLocalStore();
    return user;
  },

  async updateUser(id: string, updates: Partial<StoredUser>): Promise<StoredUser | null> {
    if (dbMode === 'mongodb') {
      const doc = await UserModel.findOneAndUpdate(
        { id: String(id) },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? stripDoc<StoredUser>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    s.users[idx] = { ...s.users[idx], ...updates };
    saveLocalStore();
    return s.users[idx];
  },

  async listListings(): Promise<MarketplaceListing[]> {
    if (dbMode === 'mongodb') {
      const docs = await ListingModel.find({}).sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripDoc<MarketplaceListing>(d as Record<string, unknown>));
    }
    return [...loadLocalStore().listings].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async findListingById(id: string): Promise<MarketplaceListing | null> {
    if (dbMode === 'mongodb') {
      const doc = await ListingModel.findOne({ id: String(id) }).lean();
      return doc ? stripDoc<MarketplaceListing>(doc as Record<string, unknown>) : null;
    }
    return loadLocalStore().listings.find((l) => l.id === id) || null;
  },

  async createListing(listing: MarketplaceListing): Promise<MarketplaceListing> {
    if (dbMode === 'mongodb') {
      await ListingModel.create(listing);
      return listing;
    }
    const s = loadLocalStore();
    s.listings.unshift(listing);
    saveLocalStore();
    return listing;
  },

  async updateListing(
    id: string,
    updates: Partial<MarketplaceListing>
  ): Promise<MarketplaceListing | null> {
    if (dbMode === 'mongodb') {
      const doc = await ListingModel.findOneAndUpdate(
        { id: String(id) },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? stripDoc<MarketplaceListing>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.listings.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    s.listings[idx] = { ...s.listings[idx], ...updates };
    saveLocalStore();
    return s.listings[idx];
  },

  async incrementListingViews(id: string): Promise<MarketplaceListing | null> {
    if (dbMode === 'mongodb') {
      const doc = await ListingModel.findOneAndUpdate(
        { id: String(id) },
        { $inc: { views: 1 } },
        { new: true }
      ).lean();
      return doc ? stripDoc<MarketplaceListing>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.listings.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    s.listings[idx] = { ...s.listings[idx], views: (s.listings[idx].views || 0) + 1 };
    saveLocalStore();
    return s.listings[idx];
  },

  async deleteListing(id: string): Promise<boolean> {
    if (dbMode === 'mongodb') {
      const res = await ListingModel.deleteOne({ id: String(id) });
      return res.deletedCount > 0;
    }
    const s = loadLocalStore();
    const before = s.listings.length;
    s.listings = s.listings.filter((l) => l.id !== id);
    saveLocalStore();
    return s.listings.length < before;
  },

  async listInquiries(): Promise<ProductInquiry[]> {
    if (dbMode === 'mongodb') {
      const docs = await InquiryModel.find({}).sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripDoc<ProductInquiry>(d as Record<string, unknown>));
    }
    return [...loadLocalStore().inquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async findInquiryById(id: string): Promise<ProductInquiry | null> {
    if (dbMode === 'mongodb') {
      const doc = await InquiryModel.findOne({ id: String(id) }).lean();
      return doc ? stripDoc<ProductInquiry>(doc as Record<string, unknown>) : null;
    }
    return loadLocalStore().inquiries.find((i) => i.id === id) || null;
  },

  async createInquiry(inquiry: ProductInquiry): Promise<ProductInquiry> {
    if (dbMode === 'mongodb') {
      await InquiryModel.create(inquiry);
      await ListingModel.updateOne(
        { id: String(inquiry.listingId) },
        { $inc: { inquiriesCount: 1 } }
      );
      return inquiry;
    }
    const s = loadLocalStore();
    s.inquiries.unshift(inquiry);
    const lIdx = s.listings.findIndex((l) => l.id === inquiry.listingId);
    if (lIdx !== -1) {
      s.listings[lIdx] = {
        ...s.listings[lIdx],
        inquiriesCount: (s.listings[lIdx].inquiriesCount || 0) + 1,
      };
    }
    saveLocalStore();
    return inquiry;
  },

  async updateInquiry(
    id: string,
    updates: Partial<ProductInquiry>
  ): Promise<ProductInquiry | null> {
    if (dbMode === 'mongodb') {
      const doc = await InquiryModel.findOneAndUpdate(
        { id: String(id) },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? stripDoc<ProductInquiry>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.inquiries.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    s.inquiries[idx] = { ...s.inquiries[idx], ...updates };
    saveLocalStore();
    return s.inquiries[idx];
  },

  async listAuctions(): Promise<AuctionLot[]> {
    if (dbMode === 'mongodb') {
      const docs = await AuctionLotModel.find({}).lean();
      return docs.map((d) => stripDoc<AuctionLot>(d as Record<string, unknown>));
    }
    return loadLocalStore().auctions;
  },

  async findAuctionById(id: string): Promise<AuctionLot | null> {
    if (dbMode === 'mongodb') {
      const doc = await AuctionLotModel.findOne({ id: String(id) }).lean();
      return doc ? stripDoc<AuctionLot>(doc as Record<string, unknown>) : null;
    }
    return loadLocalStore().auctions.find((a) => a.id === id) || null;
  },

  async createAuction(lot: AuctionLot): Promise<AuctionLot> {
    if (dbMode === 'mongodb') {
      await AuctionLotModel.create(lot);
      return lot;
    }
    const s = loadLocalStore();
    s.auctions.unshift(lot);
    saveLocalStore();
    return lot;
  },

  async updateAuction(id: string, updates: Partial<AuctionLot>): Promise<AuctionLot | null> {
    if (dbMode === 'mongodb') {
      const doc = await AuctionLotModel.findOneAndUpdate(
        { id: String(id) },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? stripDoc<AuctionLot>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.auctions.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    s.auctions[idx] = { ...s.auctions[idx], ...updates };
    saveLocalStore();
    return s.auctions[idx];
  },

  async deleteAuction(id: string): Promise<boolean> {
    if (dbMode === 'mongodb') {
      const res = await AuctionLotModel.deleteOne({ id: String(id) });
      return res.deletedCount > 0;
    }
    const s = loadLocalStore();
    const before = s.auctions.length;
    s.auctions = s.auctions.filter((a) => a.id !== id);
    saveLocalStore();
    return s.auctions.length < before;
  },

  async listEmdRecords(): Promise<EmdRecord[]> {
    return loadLocalStore().emdRecords;
  },

  async addEmdRecord(record: EmdRecord): Promise<EmdRecord> {
    const s = loadLocalStore();
    s.emdRecords.unshift(record);
    saveLocalStore();
    return record;
  },

  async listTransactions(): Promise<TransactionRecord[]> {
    return loadLocalStore().transactions;
  },

  async getSettings(): Promise<MonetizationSettings> {
    if (dbMode === 'mongodb') {
      const doc = await PlatformConfigModel.findOne({ key: 'default' }).lean();
      if (doc) {
        const clean = stripDoc<MonetizationSettings & { key?: string }>(
          doc as Record<string, unknown>
        );
        return {
          freeLaunchPhase: Boolean(clean.freeLaunchPhase),
          listingFeesEnabled: Boolean(clean.listingFeesEnabled),
          subscriptionsEnabled: Boolean(clean.subscriptionsEnabled),
          commissionsEnabled: Boolean(clean.commissionsEnabled),
          standardListingFee: Number(clean.standardListingFee) || 0,
          commissionRatePercent: Number(clean.commissionRatePercent) || 0,
          siteBannerText: String(clean.siteBannerText || DEFAULT_SETTINGS.siteBannerText),
        };
      }
    }
    return loadLocalStore().monetizationSettings;
  },

  async updateSettings(updates: Partial<MonetizationSettings>): Promise<MonetizationSettings> {
    const current = await this.getSettings();
    const next: MonetizationSettings = {
      freeLaunchPhase:
        typeof updates.freeLaunchPhase === 'boolean'
          ? updates.freeLaunchPhase
          : current.freeLaunchPhase,
      listingFeesEnabled:
        typeof updates.listingFeesEnabled === 'boolean'
          ? updates.listingFeesEnabled
          : current.listingFeesEnabled,
      subscriptionsEnabled:
        typeof updates.subscriptionsEnabled === 'boolean'
          ? updates.subscriptionsEnabled
          : current.subscriptionsEnabled,
      commissionsEnabled:
        typeof updates.commissionsEnabled === 'boolean'
          ? updates.commissionsEnabled
          : current.commissionsEnabled,
      standardListingFee:
        typeof updates.standardListingFee === 'number' && updates.standardListingFee >= 0
          ? updates.standardListingFee
          : current.standardListingFee,
      commissionRatePercent:
        typeof updates.commissionRatePercent === 'number' && updates.commissionRatePercent >= 0
          ? updates.commissionRatePercent
          : current.commissionRatePercent,
      siteBannerText:
        typeof updates.siteBannerText === 'string' && updates.siteBannerText.trim()
          ? updates.siteBannerText.trim().slice(0, 240)
          : current.siteBannerText,
    };

    if (dbMode === 'mongodb') {
      await PlatformConfigModel.findOneAndUpdate(
        { key: 'default' },
        { $set: next },
        { upsert: true }
      );
    }
    const s = loadLocalStore();
    s.monetizationSettings = next;
    saveLocalStore();
    return next;
  },

  async getContactInfo(): Promise<AdminContactInfo> {
    if (dbMode === 'mongodb') {
      const doc = await ContactConfigModel.findOne({ key: 'default' }).lean();
      if (doc) {
        const clean = stripDoc<AdminContactInfo & { key?: string }>(
          doc as Record<string, unknown>
        );
        return {
          contactPersonName: String(clean.contactPersonName || DEFAULT_CONTACT_INFO.contactPersonName),
          phone: String(clean.phone || DEFAULT_CONTACT_INFO.phone),
          whatsappNumber: String(clean.whatsappNumber || DEFAULT_CONTACT_INFO.whatsappNumber),
          email: String(clean.email || DEFAULT_CONTACT_INFO.email),
          address: String(clean.address || DEFAULT_CONTACT_INFO.address),
          operatingHours: String(clean.operatingHours || DEFAULT_CONTACT_INFO.operatingHours),
          enablePhone: typeof clean.enablePhone === 'boolean' ? clean.enablePhone : true,
          enableWhatsapp: typeof clean.enableWhatsapp === 'boolean' ? clean.enableWhatsapp : true,
          enableEmail: typeof clean.enableEmail === 'boolean' ? clean.enableEmail : true,
          isApproved: typeof clean.isApproved === 'boolean' ? clean.isApproved : true,
          updatedAt: String(clean.updatedAt || new Date().toISOString()),
        };
      }
    }
    return loadLocalStore().contactInfo;
  },

  async updateContactInfo(updates: Partial<AdminContactInfo>): Promise<AdminContactInfo> {
    const current = await this.getContactInfo();
    const next: AdminContactInfo = {
      contactPersonName:
        typeof updates.contactPersonName === 'string' && updates.contactPersonName.trim()
          ? updates.contactPersonName.trim().slice(0, 120)
          : current.contactPersonName,
      phone:
        typeof updates.phone === 'string' && updates.phone.trim()
          ? updates.phone.trim().slice(0, 40)
          : current.phone,
      whatsappNumber:
        typeof updates.whatsappNumber === 'string' && updates.whatsappNumber.trim()
          ? updates.whatsappNumber.trim().slice(0, 40)
          : current.whatsappNumber,
      email:
        typeof updates.email === 'string' && updates.email.trim()
          ? updates.email.trim().slice(0, 120)
          : current.email,
      address:
        typeof updates.address === 'string' && updates.address.trim()
          ? updates.address.trim().slice(0, 320)
          : current.address,
      operatingHours:
        typeof updates.operatingHours === 'string' && updates.operatingHours.trim()
          ? updates.operatingHours.trim().slice(0, 120)
          : current.operatingHours,
      enablePhone:
        typeof updates.enablePhone === 'boolean' ? updates.enablePhone : current.enablePhone,
      enableWhatsapp:
        typeof updates.enableWhatsapp === 'boolean'
          ? updates.enableWhatsapp
          : current.enableWhatsapp,
      enableEmail:
        typeof updates.enableEmail === 'boolean' ? updates.enableEmail : current.enableEmail,
      isApproved:
        typeof updates.isApproved === 'boolean' ? updates.isApproved : current.isApproved,
      updatedAt: new Date().toISOString(),
    };

    if (dbMode === 'mongodb') {
      await ContactConfigModel.findOneAndUpdate(
        { key: 'default' },
        { $set: next },
        { upsert: true, new: true, runValidators: true }
      );
    }
    const s = loadLocalStore();
    s.contactInfo = next;
    saveLocalStore();
    return next;
  },

  async listBusinessInquiries(): Promise<BusinessInquiry[]> {
    if (dbMode === 'mongodb') {
      const docs = await BusinessInquiryModel.find({}).sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripDoc<BusinessInquiry>(d as Record<string, unknown>));
    }
    return [...loadLocalStore().businessInquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async createBusinessInquiry(inq: BusinessInquiry): Promise<BusinessInquiry> {
    if (dbMode === 'mongodb') {
      await BusinessInquiryModel.create(inq);
      return inq;
    }
    const s = loadLocalStore();
    s.businessInquiries.unshift(inq);
    saveLocalStore();
    return inq;
  },

  async updateBusinessInquiry(
    id: string,
    updates: Partial<Pick<BusinessInquiry, 'status' | 'adminNotes'>>
  ): Promise<BusinessInquiry | null> {
    if (dbMode === 'mongodb') {
      const doc = await BusinessInquiryModel.findOneAndUpdate(
        { id: String(id) },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? stripDoc<BusinessInquiry>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.businessInquiries.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    s.businessInquiries[idx] = { ...s.businessInquiries[idx], ...updates };
    saveLocalStore();
    return s.businessInquiries[idx];
  },

  async listCatalogues(): Promise<CatalogueImport[]> {
    if (dbMode === 'mongodb') {
      const docs = await CatalogueImportModel.find({}).sort({ createdAt: -1 }).lean();
      return docs.map((d) => stripDoc<CatalogueImport>(d as Record<string, unknown>));
    }
    return [...loadLocalStore().catalogues].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async findCatalogueById(id: string): Promise<CatalogueImport | null> {
    if (dbMode === 'mongodb') {
      const doc = await CatalogueImportModel.findOne({ id: String(id) }).lean();
      return doc ? stripDoc<CatalogueImport>(doc as Record<string, unknown>) : null;
    }
    return loadLocalStore().catalogues.find((c) => c.id === id) || null;
  },

  async createCatalogue(cat: CatalogueImport): Promise<CatalogueImport> {
    if (dbMode === 'mongodb') {
      await CatalogueImportModel.create(cat);
      return cat;
    }
    const s = loadLocalStore();
    s.catalogues.unshift(cat);
    saveLocalStore();
    return cat;
  },

  async updateCatalogue(
    id: string,
    updates: Partial<CatalogueImport>
  ): Promise<CatalogueImport | null> {
    if (dbMode === 'mongodb') {
      const doc = await CatalogueImportModel.findOneAndUpdate(
        { id: String(id) },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? stripDoc<CatalogueImport>(doc as Record<string, unknown>) : null;
    }
    const s = loadLocalStore();
    const idx = s.catalogues.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    s.catalogues[idx] = { ...s.catalogues[idx], ...updates };
    saveLocalStore();
    return s.catalogues[idx];
  },
};
