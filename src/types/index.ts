export type UserRole = 'buyer' | 'seller' | 'admin';

export type AccountStatus = 'verified' | 'pending' | 'suspended';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  gstin: string;
  pan: string;
  city: string;
  state: string;
  role: UserRole;
  status: AccountStatus;
  joinedDate: string;
  emdBalance: number;
}

export type AuctionStatus = 'live' | 'upcoming' | 'completed' | 'pending_approval';

export type VisualMotif =
  | 'machinery'
  | 'ferrous'
  | 'copper'
  | 'aluminium'
  | 'stainless'
  | 'ewaste'
  | 'electrical'
  | 'plant'
  | 'surplus'
  | 'bank'
  | 'property'
  | 'vehicles'
  | 'logistics'
  | 'plastic'
  | 'cable';

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortDesc: string;
  hsnChapter: string;
  lotCount: number;
  motif: VisualMotif;
  featuredSubcategories: string[];
}

export interface SpecificationItem {
  label: string;
  value: string;
}

export interface BidEntry {
  id: string;
  auctionId: string;
  bidderId: string;
  bidderCompany: string;
  bidderCode: string;
  amount: number;
  timestamp: string;
  isDemo?: boolean;
}

export interface AuctionLot {
  id: string;
  auctionCode: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  sellerId: string;
  sellerName: string;
  sellerVerified: boolean;
  description: string;
  specifications: SpecificationItem[];
  quantity: number;
  unit: string;
  location: string;
  inspectionDetails: string;
  startingPrice: number;
  currentBid: number;
  minIncrement: number;
  preBidEmd: number;
  gstPercent: number;
  tcsPercent: number;
  hsnCode: string;
  startDate: string;
  closingDate: string;
  status: AuctionStatus;
  featured?: boolean;
  imageUrl?: string;
  gallery?: string[];
  visualMotif: VisualMotif;
  bidHistory: BidEntry[];
  terms: string[];
  totalBids: number;
  registeredBidders: number;
  winnerBidderId?: string;
  isSampleData: boolean;
}

export interface EmdRecord {
  id: string;
  referenceNo: string;
  userId: string;
  companyName: string;
  auctionId: string;
  auctionCode: string;
  auctionTitle: string;
  amount: number;
  paymentMode: 'NEFT / RTGS' | 'Virtual Account' | 'Bank Guarantee' | 'Demo Wallet';
  status: 'Verified' | 'Pending' | 'Refunded' | 'Adjusted';
  date: string;
  isDemo: boolean;
}

export interface TransactionRecord {
  id: string;
  invoiceNo: string;
  userId: string;
  companyName: string;
  auctionCode: string;
  assetTitle: string;
  baseAmount: number;
  gstAmount: number;
  tcsAmount: number;
  totalAmount: number;
  status: 'Paid (Demo)' | 'Pending Settlement' | 'EMD Adjusted';
  date: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'bid' | 'approval' | 'emd' | 'system';
  targetRoute?: string;
}

export interface SupportInquiry {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  expiresAt: string;
}

export interface ApiError {
  status: number;
  message: string;
  code?: string;
}
