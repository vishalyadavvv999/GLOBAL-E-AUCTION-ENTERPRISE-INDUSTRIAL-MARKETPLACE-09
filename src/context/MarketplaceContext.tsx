import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminContactInfo,
  AuctionLot,
  AuctionStatus,
  BusinessInquiry,
  CatalogueImport,
  Category,
  CategoryPriceAlert,
  EmdRecord,
  MarketplaceListing,
  MonetizationSettings,
  NotificationItem,
  PriceAlertCondition,
  ProductInquiry,
  TransactionRecord,
  User,
} from '../types';
import { INITIAL_AUCTIONS } from '../data/mockAuctions';
import { INITIAL_LISTINGS } from '../data/mockListings';
import { INDUSTRIAL_CATEGORIES } from '../data/categories';
import {
  INITIAL_EMD_RECORDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
} from '../data/mockUsers';
import { useAuth } from './AuthContext';
import { listingService, CreateListingPayload } from '../services/listingService';
import { inquiryService, CreateInquiryPayload } from '../services/inquiryService';
import { auctionService } from '../services/auctionService';
import { adminService } from '../services/adminService';
import { contactService, SubmitBusinessInquiryPayload } from '../services/contactService';
import { catalogueService } from '../services/catalogueService';

interface MarketplaceContextValue {
  // Free OLX-style Buy & Sell Marketplace
  listings: MarketplaceListing[];
  listingsLoading: boolean;
  sentInquiries: ProductInquiry[];
  receivedInquiries: ProductInquiry[];
  monetizationSettings: MonetizationSettings;
  refreshListings: () => Promise<void>;
  refreshInquiries: () => Promise<void>;
  createListing: (payload: CreateListingPayload) => Promise<MarketplaceListing>;
  updateListing: (
    id: string,
    updates: Partial<
      Pick<MarketplaceListing, 'title' | 'description' | 'price' | 'negotiable' | 'status' | 'featured'>
    >
  ) => Promise<MarketplaceListing>;
  deleteListing: (id: string) => Promise<void>;
  sendInquiry: (payload: CreateInquiryPayload) => Promise<ProductInquiry>;
  replyToInquiry: (
    id: string,
    replyMessage: string,
    status?: 'replied' | 'closed'
  ) => Promise<ProductInquiry>;
  updateMonetizationSettings: (
    updates: Partial<MonetizationSettings>
  ) => Promise<MonetizationSettings>;
  searchListings: (query: string) => MarketplaceListing[];

  // Official Global E-Auction integration (strictly separate from free marketplace)
  auctions: AuctionLot[];
  categories: Category[];
  users: User[];
  watchlist: string[];
  compareIds: string[];
  compareLimitNotice: string | null;
  dismissCompareLimitNotice: () => void;
  isCompared: (itemId: string) => boolean;
  toggleCompare: (itemId: string) => { ok: boolean; added: boolean; message?: string };
  removeFromCompare: (itemId: string) => void;
  clearCompare: () => void;
  registeredAuctionIds: string[];
  emdRecords: EmdRecord[];
  transactions: TransactionRecord[];
  notifications: NotificationItem[];
  latestOutbidAlert: NotificationItem | null;
  latestPriceAlert: NotificationItem | null;
  priceAlerts: CategoryPriceAlert[];
  liveFeedEnabled: boolean;
  setLiveFeedEnabled: (enabled: boolean) => void;
  dismissOutbidAlert: () => void;
  dismissPriceAlert: () => void;
  addPriceAlert: (input: {
    categorySlug: string;
    condition: PriceAlertCondition;
    targetPrice: number;
  }) => CategoryPriceAlert;
  togglePriceAlert: (id: string) => void;
  deletePriceAlert: (id: string) => void;
  simulateCategoryPriceChange: (categorySlug: string) => NotificationItem | null;
  getBuyerLotStanding: (lotId: string) => 'leading' | 'outbid' | 'eligible';
  siteBannerText: string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchAuctions: (query: string) => AuctionLot[];
  setSiteBannerText: (text: string) => void;
  toggleWatchlist: (itemId: string) => void;
  isWatched: (itemId: string) => boolean;
  isRegisteredForAuction: (auctionId: string) => boolean;
  registerForAuction: (auctionId: string) => Promise<{ ok: boolean; message: string }>;
  placeBid: (auctionId: string, amount: number) => Promise<{ ok: boolean; message: string }>;
  createAuctionLot: (
    lot: Omit<
      AuctionLot,
      'id' | 'auctionCode' | 'bidHistory' | 'totalBids' | 'registeredBidders' | 'isSampleData'
    >
  ) => Promise<AuctionLot>;
  approveAuctionLot: (auctionId: string, nextStatus: AuctionStatus) => Promise<void>;
  deleteAuctionLot: (auctionId: string) => Promise<void>;
  updateUserAccountStatus: (userId: string, status: User['status']) => Promise<void>;
  addCategory: (cat: Omit<Category, 'id' | 'lotCount'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  broadcastNotification: (title: string, message: string) => void;

  // Admin Contact Info & Business Inquiries (Module 1)
  contactInfo: AdminContactInfo;
  adminContactInfo: AdminContactInfo;
  businessInquiries: BusinessInquiry[];
  updateContactInfo: (updates: Partial<AdminContactInfo>) => Promise<AdminContactInfo>;
  submitBusinessInquiry: (payload: SubmitBusinessInquiryPayload) => Promise<BusinessInquiry>;
  updateBusinessInquiryStatus: (
    id: string,
    payload: { status?: BusinessInquiry['status']; adminNotes?: string }
  ) => Promise<BusinessInquiry>;

  // Catalogue Reader Imports (Module 2)
  catalogues: CatalogueImport[];
  refreshCatalogues: () => Promise<void>;
  refreshAuctions: () => Promise<void>;
  registerCatalogueDraft: (cat: CatalogueImport) => void;
  registerPublishedCatalogue: (cat: CatalogueImport, publishedLots: AuctionLot[]) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | undefined>(undefined);

const MAX_COMPARE_ITEMS = 4;

const STORAGE_KEYS = {
  watchlist: 'gea_marketplace_watchlist',
  registrations: 'gea_auction_registrations',
  priceAlerts: 'gea_price_alerts',
  compareIds: 'gea_compare_ids',
};

const DEFAULT_MONETIZATION: MonetizationSettings = {
  freeLaunchPhase: true,
  listingFeesEnabled: false,
  subscriptionsEnabled: false,
  commissionsEnabled: false,
  standardListingFee: 0,
  commissionRatePercent: 0,
  siteBannerText:
    'FREE Launch Phase: Zero listing fees, zero commissions — Buy & Sell Industrial Machinery & Scrap directly across India',
};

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

const INITIAL_PRICE_ALERTS: CategoryPriceAlert[] = [
  {
    id: 'palert-1',
    categorySlug: 'machinery',
    categoryName: 'Machinery',
    condition: 'below_or_equal',
    targetPrice: 2800000,
    enabled: true,
    createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
  },
  {
    id: 'palert-2',
    categorySlug: 'copper',
    categoryName: 'Copper',
    condition: 'any_change',
    targetPrice: 760000,
    enabled: true,
    createdAt: new Date(Date.now() - 43200 * 1000).toISOString(),
  },
  {
    id: 'palert-3',
    categorySlug: 'hms-scrap',
    categoryName: 'HMS',
    condition: 'below_or_equal',
    targetPrice: 36000,
    enabled: true,
    createdAt: new Date(Date.now() - 21600 * 1000).toISOString(),
  },
];

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const [listings, setListings] = useState<MarketplaceListing[]>(INITIAL_LISTINGS);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [sentInquiries, setSentInquiries] = useState<ProductInquiry[]>([]);
  const [receivedInquiries, setReceivedInquiries] = useState<ProductInquiry[]>([]);
  const [monetizationSettings, setMonetizationSettings] =
    useState<MonetizationSettings>(DEFAULT_MONETIZATION);

  const [auctions, setAuctions] = useState<AuctionLot[]>(INITIAL_AUCTIONS);
  const [categories, setCategories] = useState<Category[]>(INDUSTRIAL_CATEGORIES);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [emdRecords, setEmdRecords] = useState<EmdRecord[]>(INITIAL_EMD_RECORDS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [latestOutbidAlert, setLatestOutbidAlert] = useState<NotificationItem | null>(null);
  const [latestPriceAlert, setLatestPriceAlert] = useState<NotificationItem | null>(null);
  const [liveFeedEnabled, setLiveFeedEnabled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactInfo, setContactInfo] = useState<AdminContactInfo>(DEFAULT_CONTACT_INFO);
  const [adminContactInfo, setAdminContactInfo] =
    useState<AdminContactInfo>(DEFAULT_CONTACT_INFO);
  const [businessInquiries, setBusinessInquiries] = useState<BusinessInquiry[]>([]);
  const [catalogues, setCatalogues] = useState<CatalogueImport[]>([]);

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.watchlist);
      return saved ? (JSON.parse(saved) as string[]) : ['lst-101', 'lst-102'];
    } catch {
      return ['lst-101', 'lst-102'];
    }
  });

  const [registeredAuctionIds, setRegisteredAuctionIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.registrations);
      return saved ? (JSON.parse(saved) as string[]) : ['lot-201'];
    } catch {
      return ['lot-201'];
    }
  });

  const [priceAlerts, setPriceAlerts] = useState<CategoryPriceAlert[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.priceAlerts);
      return saved ? (JSON.parse(saved) as CategoryPriceAlert[]) : INITIAL_PRICE_ALERTS;
    } catch {
      return INITIAL_PRICE_ALERTS;
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.compareIds);
      return saved ? (JSON.parse(saved) as string[]).slice(0, MAX_COMPARE_ITEMS) : [];
    } catch {
      return [];
    }
  });
  const [compareLimitNotice, setCompareLimitNotice] = useState<string | null>(null);

  const refreshListings = useCallback(async () => {
    try {
      const data = await listingService.list({ status: 'all' });
      setListings(data);
    } catch {
      // Keep initial fallback if offline
    } finally {
      setListingsLoading(false);
    }
  }, []);

  const refreshInquiries = useCallback(async () => {
    if (!user) {
      setSentInquiries([]);
      setReceivedInquiries([]);
      return;
    }
    try {
      const [sent, received] = await Promise.all([
        inquiryService.listSent(),
        inquiryService.listReceived(),
      ]);
      setSentInquiries(sent);
      setReceivedInquiries(received);
    } catch {
      // Non-fatal
    }
  }, [user]);

  const refreshAuctions = useCallback(async () => {
    try {
      const bundle = await auctionService.listBundle();
      setAuctions(bundle.auctions);
      setEmdRecords(bundle.emdRecords);
      setTransactions(bundle.transactions);
    } catch {
      // Non-fatal
    }
  }, []);

  const refreshCatalogues = useCallback(async () => {
    if (user?.role !== 'admin') return;
    try {
      const list = await catalogueService.list();
      setCatalogues(list);
    } catch {
      // Non-fatal
    }
  }, [user?.role]);

  // Initial load from Express/MongoDB backend
  useEffect(() => {
    refreshListings();
    refreshAuctions();

    adminService
      .getSettings()
      .then((cfg) => setMonetizationSettings(cfg))
      .catch(() => {});

    contactService
      .getContactInfo()
      .then((info) => setContactInfo(info))
      .catch(() => {});
  }, [refreshListings, refreshAuctions]);

  // Refresh user-specific inquiries & admin data on login
  useEffect(() => {
    refreshInquiries();
    if (user?.role === 'admin') {
      adminService
        .listUsers()
        .then((u) => setUsers(u))
        .catch(() => {});
      contactService
        .getAdminContactInfo()
        .then((info) => setAdminContactInfo(info))
        .catch(() => {});
      contactService
        .listBusinessInquiries()
        .then((inqs) => setBusinessInquiries(inqs))
        .catch(() => {});
      refreshCatalogues();
    }
  }, [user, refreshInquiries, refreshCatalogues]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(registeredAuctionIds));
  }, [registeredAuctionIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.priceAlerts, JSON.stringify(priceAlerts));
  }, [priceAlerts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.compareIds, JSON.stringify(compareIds));
  }, [compareIds]);

  const searchListings = useCallback(
    (query: string): MarketplaceListing[] => {
      const q = query.trim().toLowerCase();
      const active = listings.filter((l) => l.status === 'active');
      if (!q) return active;
      return active.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.categoryName.toLowerCase().includes(q) ||
          l.categorySlug.toLowerCase().includes(q) ||
          l.listingCode.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q) ||
          l.state.toLowerCase().includes(q) ||
          l.sellerCompany.toLowerCase().includes(q)
      );
    },
    [listings]
  );

  const searchAuctions = useCallback(
    (query: string): AuctionLot[] => {
      const q = query.trim().toLowerCase();
      const visible = auctions.filter((lot) => lot.status !== 'pending_approval');
      if (!q) return visible;
      return visible.filter(
        (lot) =>
          lot.title.toLowerCase().includes(q) ||
          lot.categoryName.toLowerCase().includes(q) ||
          lot.categorySlug.toLowerCase().includes(q) ||
          lot.id.toLowerCase().includes(q) ||
          lot.auctionCode.toLowerCase().includes(q)
      );
    },
    [auctions]
  );

  const createListing = async (payload: CreateListingPayload): Promise<MarketplaceListing> => {
    const created = await listingService.create(payload);
    setListings((prev) => [created, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-lst-${Date.now()}`,
        title: `Free Ad Published · ${created.listingCode}`,
        message: `${created.title} is now live on the free Buy & Sell Industrial Marketplace.`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'system',
        targetRoute: `/listing/${created.id}`,
      },
      ...prev,
    ]);
    return created;
  };

  const updateListing: MarketplaceContextValue['updateListing'] = async (id, updates) => {
    const updated = await listingService.update(id, updates);
    setListings((prev) => prev.map((l) => (l.id === id ? updated : l)));
    return updated;
  };

  const deleteListing = async (id: string): Promise<void> => {
    await listingService.remove(id);
    setListings((prev) => prev.filter((l) => l.id !== id));
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
  };

  const sendInquiry = async (payload: CreateInquiryPayload): Promise<ProductInquiry> => {
    const inquiry = await inquiryService.send(payload);
    setSentInquiries((prev) => [inquiry, ...prev]);
    setListings((prev) =>
      prev.map((l) =>
        l.id === payload.listingId ? { ...l, inquiriesCount: (l.inquiriesCount || 0) + 1 } : l
      )
    );
    setNotifications((prev) => [
      {
        id: `notif-inq-${Date.now()}`,
        title: `Inquiry Sent · ${inquiry.listingCode}`,
        message: `Your message regarding "${inquiry.listingTitle}" was delivered to ${inquiry.sellerCompany}.`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'inquiry',
        targetRoute: `/listing/${inquiry.listingId}`,
      },
      ...prev,
    ]);
    return inquiry;
  };

  const replyToInquiry: MarketplaceContextValue['replyToInquiry'] = async (
    id,
    replyMessage,
    status = 'replied'
  ) => {
    const updated = await inquiryService.reply(id, { replyMessage, status });
    setReceivedInquiries((prev) => prev.map((inq) => (inq.id === id ? updated : inq)));
    setSentInquiries((prev) => prev.map((inq) => (inq.id === id ? updated : inq)));
    return updated;
  };

  const updateMonetizationSettings = async (
    updates: Partial<MonetizationSettings>
  ): Promise<MonetizationSettings> => {
    const updated = await adminService.updateSettings(updates);
    setMonetizationSettings(updated);
    return updated;
  };

  const setSiteBannerText = (text: string) => {
    setMonetizationSettings((prev) => ({ ...prev, siteBannerText: text }));
  };

  const dismissCompareLimitNotice = () => setCompareLimitNotice(null);
  const isCompared = (itemId: string) => compareIds.includes(itemId);

  const toggleCompare = (
    itemId: string
  ): { ok: boolean; added: boolean; message?: string } => {
    if (compareIds.includes(itemId)) {
      setCompareIds((prev) => prev.filter((id) => id !== itemId));
      setCompareLimitNotice(null);
      return { ok: true, added: false };
    }
    if (compareIds.length >= MAX_COMPARE_ITEMS) {
      const msg = `You can compare up to ${MAX_COMPARE_ITEMS} items side-by-side. Remove an item to add another.`;
      setCompareLimitNotice(msg);
      return { ok: false, added: false, message: msg };
    }
    setCompareIds((prev) => [...prev, itemId]);
    setCompareLimitNotice(null);
    return { ok: true, added: true };
  };

  const removeFromCompare = (itemId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== itemId));
    setCompareLimitNotice(null);
  };

  const clearCompare = () => {
    setCompareIds([]);
    setCompareLimitNotice(null);
  };

  const dismissOutbidAlert = () => setLatestOutbidAlert(null);
  const dismissPriceAlert = () => setLatestPriceAlert(null);

  const addPriceAlert: MarketplaceContextValue['addPriceAlert'] = ({
    categorySlug,
    condition,
    targetPrice,
  }) => {
    const category = categories.find((c) => c.slug === categorySlug);
    const created: CategoryPriceAlert = {
      id: `palert-${Date.now()}`,
      categorySlug,
      categoryName: category?.name || categorySlug,
      condition,
      targetPrice: Math.max(0, Math.round(targetPrice)),
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    setPriceAlerts((prev) => [created, ...prev]);
    return created;
  };

  const togglePriceAlert = (id: string) => {
    setPriceAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const deletePriceAlert = (id: string) => {
    setPriceAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const simulateCategoryPriceChange = (categorySlug: string): NotificationItem | null => {
    const alert = priceAlerts.find((a) => a.categorySlug === categorySlug && a.enabled);
    const cat = categories.find((c) => c.slug === categorySlug);
    if (!cat) return null;
    const sampleListing = listings.find((l) => l.categorySlug === categorySlug && l.status === 'active');
    const newPrice = alert?.targetPrice || sampleListing?.price || 50000;
    const notif: NotificationItem = {
      id: `notif-price-${Date.now()}`,
      title: `Price Watch · ${cat.name}`,
      message: sampleListing
        ? `${sampleListing.title} is listed at ₹${sampleListing.price.toLocaleString('en-IN')} (${sampleListing.priceUnit}) in ${sampleListing.city}.`
        : `New listing activity matching your ${cat.name} threshold of ₹${newPrice.toLocaleString('en-IN')}.`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'price_alert',
      targetRoute: sampleListing
        ? `/listing/${sampleListing.id}`
        : `/marketplace?category=${categorySlug}`,
      categorySlug,
      targetPrice: newPrice,
    };
    setNotifications((prev) => [notif, ...prev]);
    setLatestPriceAlert(notif);
    return notif;
  };

  const getBuyerLotStanding = (lotId: string): 'leading' | 'outbid' | 'eligible' => {
    const lot = auctions.find((a) => a.id === lotId);
    if (!lot || !user) return 'eligible';
    const sorted = [...lot.bidHistory].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    if (sorted.length === 0) return 'eligible';
    if (sorted[0].bidderId === user.id || sorted[0].bidderCompany === user.companyName) {
      return 'leading';
    }
    return sorted.some((b) => b.bidderId === user.id) ? 'outbid' : 'eligible';
  };

  const toggleWatchlist = (itemId: string) => {
    setWatchlist((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const isWatched = (itemId: string) => watchlist.includes(itemId);
  const isRegisteredForAuction = (auctionId: string) =>
    registeredAuctionIds.includes(auctionId);

  const registerForAuction = async (
    auctionId: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!user) {
      return { ok: false, message: 'Please sign in before registering for an official auction.' };
    }
    if (registeredAuctionIds.includes(auctionId)) {
      return { ok: true, message: 'You are already registered for this official auction.' };
    }
    try {
      const { auction, emdRecord } = await auctionService.registerWithEmd(auctionId);
      setRegisteredAuctionIds((prev) => [...prev, auctionId]);
      setAuctions((prev) => prev.map((a) => (a.id === auctionId ? auction : a)));
      setEmdRecords((prev) => [emdRecord, ...prev]);
      return {
        ok: true,
        message: `Official auction registration submitted. EMD reference ${emdRecord.referenceNo} issued.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: (err as { message?: string }).message || 'Unable to register for auction.',
      };
    }
  };

  const placeBid = async (
    auctionId: string,
    amount: number
  ): Promise<{ ok: boolean; message: string }> => {
    if (!user) {
      return { ok: false, message: 'Please sign in before participating in an official auction.' };
    }
    try {
      const { auction } = await auctionService.placeBid(auctionId, amount);
      setAuctions((prev) => prev.map((a) => (a.id === auctionId ? auction : a)));
      return {
        ok: true,
        message: `Official bid of ₹${amount.toLocaleString('en-IN')} recorded.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: (err as { message?: string }).message || 'Unable to place bid.',
      };
    }
  };

  const createAuctionLot: MarketplaceContextValue['createAuctionLot'] = async (lotInput) => {
    const created = await auctionService.createAuction(lotInput);
    setAuctions((prev) => [created, ...prev]);
    return created;
  };

  const approveAuctionLot = async (auctionId: string, nextStatus: AuctionStatus) => {
    const updated = await auctionService.updateStatus(auctionId, nextStatus);
    setAuctions((prev) => prev.map((a) => (a.id === auctionId ? updated : a)));
  };

  const deleteAuctionLot = async (auctionId: string) => {
    await auctionService.remove(auctionId);
    setAuctions((prev) => prev.filter((a) => a.id !== auctionId));
  };

  const updateUserAccountStatus = async (userId: string, status: User['status']) => {
    const updated = await adminService.updateUserStatus(userId, status);
    setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
  };

  const addCategory = (cat: Omit<Category, 'id' | 'lotCount'>) => {
    setCategories((prev) => [...prev, { ...cat, id: `cat-${Date.now()}`, lotCount: 0 }]);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const broadcastNotification = (title: string, message: string) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title,
        message,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'system',
      },
      ...prev,
    ]);
  };

  const updateContactInfo = async (
    updates: Partial<AdminContactInfo>
  ): Promise<AdminContactInfo> => {
    const updated = await contactService.updateContactInfo(updates);
    setAdminContactInfo(updated);
    setContactInfo(
      updated.isApproved
        ? {
            ...updated,
            phone: updated.enablePhone ? updated.phone : '',
            whatsappNumber: updated.enableWhatsapp ? updated.whatsappNumber : '',
            email: updated.enableEmail ? updated.email : '',
          }
        : {
            ...updated,
            phone: '',
            whatsappNumber: '',
            email: '',
            enablePhone: false,
            enableWhatsapp: false,
            enableEmail: false,
          }
    );
    return updated;
  };

  const submitBusinessInquiry = async (
    payload: SubmitBusinessInquiryPayload
  ): Promise<BusinessInquiry> => {
    const created = await contactService.submitBusinessInquiry(payload);
    if (user?.role === 'admin') {
      contactService
        .listBusinessInquiries()
        .then((inqs) => setBusinessInquiries(inqs))
        .catch(() => {});
    }
    return created;
  };

  const updateBusinessInquiryStatus: MarketplaceContextValue['updateBusinessInquiryStatus'] =
    async (id, payload) => {
      const updated = await contactService.updateBusinessInquiry(id, payload);
      setBusinessInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
      return updated;
    };

  const registerCatalogueDraft = (cat: CatalogueImport) => {
    setCatalogues((prev) => {
      const exists = prev.some((c) => c.id === cat.id);
      return exists ? prev.map((c) => (c.id === cat.id ? cat : c)) : [cat, ...prev];
    });
  };

  const registerPublishedCatalogue = (cat: CatalogueImport, publishedLots: AuctionLot[]) => {
    setCatalogues((prev) => prev.map((c) => (c.id === cat.id ? cat : c)));
    setAuctions((prev) => [...publishedLots, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-cat-${Date.now()}`,
        title: `Catalogue Published · ${publishedLots.length} Official Lot(s)`,
        message: `${cat.auctionTitle || cat.originalFileName} approved and published to Global E-Auction Upcoming & Materials catalogue.`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'approval',
        targetRoute: '/upcoming-auctions',
      },
      ...prev,
    ]);
  };

  return (
    <MarketplaceContext.Provider
      value={{
        listings,
        listingsLoading,
        sentInquiries,
        receivedInquiries,
        monetizationSettings,
        refreshListings,
        refreshInquiries,
        createListing,
        updateListing,
        deleteListing,
        sendInquiry,
        replyToInquiry,
        updateMonetizationSettings,
        searchListings,
        auctions,
        categories,
        users,
        watchlist,
        compareIds,
        compareLimitNotice,
        dismissCompareLimitNotice,
        isCompared,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        registeredAuctionIds,
        emdRecords,
        transactions,
        notifications,
        latestOutbidAlert,
        latestPriceAlert,
        priceAlerts,
        liveFeedEnabled,
        setLiveFeedEnabled,
        dismissOutbidAlert,
        dismissPriceAlert,
        addPriceAlert,
        togglePriceAlert,
        deletePriceAlert,
        simulateCategoryPriceChange,
        getBuyerLotStanding,
        siteBannerText: monetizationSettings.siteBannerText,
        searchQuery,
        setSearchQuery,
        searchAuctions,
        setSiteBannerText,
        toggleWatchlist,
        isWatched,
        isRegisteredForAuction,
        registerForAuction,
        placeBid,
        createAuctionLot,
        approveAuctionLot,
        deleteAuctionLot,
        updateUserAccountStatus,
        addCategory,
        markNotificationRead,
        markAllNotificationsRead,
        broadcastNotification,
        contactInfo,
        adminContactInfo,
        businessInquiries,
        updateContactInfo,
        submitBusinessInquiry,
        updateBusinessInquiryStatus,
        catalogues,
        refreshCatalogues,
        refreshAuctions,
        registerCatalogueDraft,
        registerPublishedCatalogue,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used within MarketplaceProvider');
  return ctx;
}
