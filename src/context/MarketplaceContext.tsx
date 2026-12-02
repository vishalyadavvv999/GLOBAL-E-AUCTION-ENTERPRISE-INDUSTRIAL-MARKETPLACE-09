import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AuctionLot,
  Category,
  EmdRecord,
  NotificationItem,
  TransactionRecord,
  User,
} from '../types';
import { INITIAL_AUCTIONS } from '../data/mockAuctions';
import { INDUSTRIAL_CATEGORIES } from '../data/categories';
import {
  INITIAL_EMD_RECORDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
} from '../data/mockUsers';
import { useAuth } from './AuthContext';

interface PlaceBidResult {
  ok: boolean;
  message: string;
}

interface MarketplaceContextValue {
  auctions: AuctionLot[];
  categories: Category[];
  users: User[];
  watchlist: string[];
  registeredAuctionIds: string[];
  emdRecords: EmdRecord[];
  transactions: TransactionRecord[];
  notifications: NotificationItem[];
  siteBannerText: string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchAuctions: (query: string) => AuctionLot[];
  setSiteBannerText: (text: string) => void;
  toggleWatchlist: (auctionId: string) => void;
  isWatched: (auctionId: string) => boolean;
  isRegisteredForAuction: (auctionId: string) => boolean;
  registerForAuction: (auctionId: string) => { ok: boolean; message: string };
  placeBid: (auctionId: string, amount: number) => PlaceBidResult;
  createAuctionLot: (lot: Omit<AuctionLot, 'id' | 'auctionCode' | 'bidHistory' | 'totalBids' | 'registeredBidders' | 'isSampleData'>) => AuctionLot;
  approveAuctionLot: (auctionId: string, nextStatus: 'live' | 'upcoming' | 'completed') => void;
  deleteAuctionLot: (auctionId: string) => void;
  updateUserAccountStatus: (userId: string, status: User['status']) => void;
  addCategory: (cat: Omit<Category, 'id' | 'lotCount'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  broadcastNotification: (title: string, message: string) => void;
  resetDemoState: () => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  watchlist: 'gea_demo_watchlist',
  registrations: 'gea_demo_registrations',
};

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [auctions, setAuctions] = useState<AuctionLot[]>(INITIAL_AUCTIONS);
  const [categories, setCategories] = useState<Category[]>(INDUSTRIAL_CATEGORIES);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [emdRecords, setEmdRecords] = useState<EmdRecord[]>(INITIAL_EMD_RECORDS);
  const [transactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [siteBannerText, setSiteBannerText] = useState(
    'Sample Marketplace Demonstration · Simulated bidding & EMD workflow for enterprise evaluation'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const searchAuctions = (query: string): AuctionLot[] => {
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
  };

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.watchlist);
      return saved ? (JSON.parse(saved) as string[]) : ['lot-101', 'lot-104', 'lot-109'];
    } catch {
      return ['lot-101', 'lot-104'];
    }
  });

  const [registeredAuctionIds, setRegisteredAuctionIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.registrations);
      return saved ? (JSON.parse(saved) as string[]) : ['lot-101', 'lot-102', 'lot-105'];
    } catch {
      return ['lot-101', 'lot-102'];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(registeredAuctionIds));
  }, [registeredAuctionIds]);

  const toggleWatchlist = (auctionId: string) => {
    setWatchlist((prev) =>
      prev.includes(auctionId) ? prev.filter((id) => id !== auctionId) : [...prev, auctionId]
    );
  };

  const isWatched = (auctionId: string) => watchlist.includes(auctionId);

  const isRegisteredForAuction = (auctionId: string) => registeredAuctionIds.includes(auctionId);

  const registerForAuction = (auctionId: string): { ok: boolean; message: string } => {
    if (!user) {
      return { ok: false, message: 'Please sign in as a Buyer to register for this auction.' };
    }
    const lot = auctions.find((a) => a.id === auctionId);
    if (!lot) return { ok: false, message: 'Auction lot not found.' };

    if (registeredAuctionIds.includes(auctionId)) {
      return { ok: true, message: 'Already registered for this lot.' };
    }

    setRegisteredAuctionIds((prev) => [...prev, auctionId]);
    setAuctions((prev) =>
      prev.map((a) =>
        a.id === auctionId ? { ...a, registeredBidders: a.registeredBidders + 1 } : a
      )
    );

    const newEmd: EmdRecord = {
      id: `emd-${Date.now()}`,
      referenceNo: `DEMO-EMD-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: user.id,
      companyName: user.companyName,
      auctionId: lot.id,
      auctionCode: lot.auctionCode,
      auctionTitle: lot.title,
      amount: lot.preBidEmd,
      paymentMode: 'Demo Wallet',
      status: 'Verified',
      date: new Date().toISOString(),
      isDemo: true,
    };

    setEmdRecords((prev) => [newEmd, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `Demo Registration Confirmed · ${lot.auctionCode}`,
        message: `Simulated EMD of ₹${lot.preBidEmd.toLocaleString('en-IN')} recorded for ${lot.title}.`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'emd',
        targetRoute: `/auction/${lot.id}`,
      },
      ...prev,
    ]);

    return {
      ok: true,
      message: `Demo registration confirmed. Simulated EMD reference ${newEmd.referenceNo} issued.`,
    };
  };

  const placeBid = (auctionId: string, amount: number): PlaceBidResult => {
    if (!user) {
      return { ok: false, message: 'Sign in required before placing a demo bid.' };
    }
    const lot = auctions.find((a) => a.id === auctionId);
    if (!lot) return { ok: false, message: 'Auction lot not found.' };
    if (lot.status !== 'live') {
      return { ok: false, message: 'Bidding is only permitted on Live auctions.' };
    }
    if (!registeredAuctionIds.includes(auctionId)) {
      return {
        ok: false,
        message: 'Complete pre-bid EMD registration for this lot before placing a bid.',
      };
    }

    const minRequired = lot.currentBid + lot.minIncrement;
    if (amount < minRequired) {
      return {
        ok: false,
        message: `Bid must be at least ₹${minRequired.toLocaleString('en-IN')} (Current + Min Increment).`,
      };
    }

    const newBid = {
      id: `bid-${Date.now()}`,
      auctionId: lot.id,
      bidderId: user.id,
      bidderCompany: user.companyName,
      bidderCode: `BID-${user.id.slice(-4).toUpperCase()}`,
      amount,
      timestamp: new Date().toISOString(),
      isDemo: true,
    };

    setAuctions((prev) =>
      prev.map((a) =>
        a.id === auctionId
          ? {
              ...a,
              currentBid: amount,
              totalBids: a.totalBids + 1,
              bidHistory: [newBid, ...a.bidHistory],
            }
          : a
      )
    );

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `Demo Bid Recorded · ${lot.auctionCode}`,
        message: `Your simulated bid of ₹${amount.toLocaleString('en-IN')} is currently H1 on ${lot.title}.`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'bid',
        targetRoute: `/auction/${lot.id}`,
      },
      ...prev,
    ]);

    return {
      ok: true,
      message: `Demo bid of ₹${amount.toLocaleString('en-IN')} placed successfully.`,
    };
  };

  const createAuctionLot: MarketplaceContextValue['createAuctionLot'] = (lotInput) => {
    const num = 200 + auctions.length + 1;
    const created: AuctionLot = {
      ...lotInput,
      id: `lot-${Date.now()}`,
      auctionCode: `GEA-2026-${num}`,
      bidHistory: [],
      totalBids: 0,
      registeredBidders: 0,
      isSampleData: true,
    };
    setAuctions((prev) => [created, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `New Lot Submitted · ${created.auctionCode}`,
        message: `${created.title} submitted by ${created.sellerName} (${created.status}).`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'approval',
        targetRoute: `/auction/${created.id}`,
      },
      ...prev,
    ]);
    return created;
  };

  const approveAuctionLot = (
    auctionId: string,
    nextStatus: 'live' | 'upcoming' | 'completed'
  ) => {
    setAuctions((prev) =>
      prev.map((a) => (a.id === auctionId ? { ...a, status: nextStatus } : a))
    );
  };

  const deleteAuctionLot = (auctionId: string) => {
    setAuctions((prev) => prev.filter((a) => a.id !== auctionId));
  };

  const updateUserAccountStatus = (userId: string, status: User['status']) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
  };

  const addCategory = (cat: Omit<Category, 'id' | 'lotCount'>) => {
    const newCat: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
      lotCount: 0,
    };
    setCategories((prev) => [...prev, newCat]);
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

  const resetDemoState = () => {
    setAuctions(INITIAL_AUCTIONS);
    setCategories(INDUSTRIAL_CATEGORIES);
    setUsers(INITIAL_USERS);
    setEmdRecords(INITIAL_EMD_RECORDS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setWatchlist(['lot-101', 'lot-104', 'lot-109']);
    setRegisteredAuctionIds(['lot-101', 'lot-102', 'lot-105']);
  };

  return (
    <MarketplaceContext.Provider
      value={{
        auctions,
        categories,
        users,
        watchlist,
        registeredAuctionIds,
        emdRecords,
        transactions,
        notifications,
        siteBannerText,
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
        resetDemoState,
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
