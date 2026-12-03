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
  businessType?: string;
  yearEstablished?: string;
  aboutCompany?: string;
  categoriesHandled?: string[];
}

export type ListingType = 'scrap' | 'machinery' | 'equipment' | 'surplus';

export type ListingCondition =
  | 'New / Unused'
  | 'Used Operational'
  | 'Refurbished'
  | 'Industrial Scrap / Arising';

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
  | 'cable'
  | 'paper'
  | 'battery';

export interface SpecificationItem {
  label: string;
  value: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortDesc: string;
  hsnChapter: string;
  lotCount: number;
  motif: VisualMotif;
  listingType: ListingType;
  featuredSubcategories: string[];
}

export interface MarketplaceListing {
  id: string;
  listingCode: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  listingType: ListingType;
  condition: ListingCondition;
  price: number;
  priceUnit: string;
  negotiable: boolean;
  quantity: number;
  unit: string;
  city: string;
  state: string;
  location: string;
  hsnCode?: string;
  description: string;
  specifications: SpecificationItem[];
  images: string[];
  visualMotif: VisualMotif;
  sellerId: string;
  sellerName: string;
  sellerCompany: string;
  sellerCity: string;
  sellerPhone: string;
  sellerEmail: string;
  sellerVerified: boolean;
  featured?: boolean;
  status: 'active' | 'sold' | 'paused';
  views: number;
  inquiriesCount: number;
  isFreeListing: boolean;
  createdAt: string;
}

export interface ProductInquiry {
  id: string;
  listingId: string;
  listingCode: string;
  listingTitle: string;
  sellerId: string;
  sellerCompany: string;
  buyerId: string;
  buyerName: string;
  buyerCompany: string;
  buyerPhone: string;
  buyerEmail: string;
  quantityRequired?: string;
  offerPrice?: number;
  message: string;
  replyMessage?: string;
  status: 'new' | 'replied' | 'closed';
  createdAt: string;
}

export interface SellerPublicProfile {
  id: string;
  name: string;
  companyName: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  gstin: string;
  status: AccountStatus;
  joinedDate: string;
  businessType: string;
  yearEstablished: string;
  aboutCompany: string;
  categoriesHandled: string[];
}

export interface MonetizationSettings {
  freeLaunchPhase: boolean;
  listingFeesEnabled: boolean;
  subscriptionsEnabled: boolean;
  commissionsEnabled: boolean;
  standardListingFee: number;
  commissionRatePercent: number;
  siteBannerText: string;
}

export type AuctionStatus = 'live' | 'upcoming' | 'completed' | 'pending_approval';

export type AuctionFormat =
  | 'Forward Auction (FA)'
  | 'Reverse Auction (RA)'
  | 'Rank Auction'
  | 'Sealed E-Tender'
  | 'E-Property / SARFAESI';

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
  auctionFormat?: AuctionFormat;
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
  lotNumber?: string;
  catalogueImportId?: string;
  catalogueFileUrl?: string;
  catalogueFileName?: string;
}

export interface AdminContactInfo {
  contactPersonName: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  operatingHours: string;
  enablePhone: boolean;
  enableWhatsapp: boolean;
  enableEmail: boolean;
  isApproved: boolean;
  updatedAt: string;
}

export interface BusinessInquiry {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  email: string;
  interestedMaterial: string;
  inquiryMessage: string;
  sourcePage?: string;
  auctionCode?: string;
  listingCode?: string;
  status: 'new' | 'reviewed' | 'resolved';
  adminNotes?: string;
  createdAt: string;
}

export interface ExtractedCatalogueLot {
  tempId: string;
  lotNumber: string;
  title: string;
  materialDescription: string;
  categorySlug: string;
  quantity: number | null;
  unit: string;
  hsnCode: string;
  gstPercent: number | null;
  emdAmount: number | null;
  startingPrice: number | null;
  minIncrement: number | null;
  location: string;
  auctionDate: string;
  closingDate: string;
  uncertainFields: string[];
  include: boolean;
}

export interface CatalogueImport {
  id: string;
  originalFileName: string;
  storedFileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  auctionTitle: string;
  companyName: string;
  auctionReferenceNo: string;
  auctionDate: string;
  closingDate: string;
  location: string;
  extractionMethod: 'gemini-ai' | 'structured-parser';
  extractionWarning?: string;
  lots: ExtractedCatalogueLot[];
  status: 'draft_review' | 'approved' | 'rejected';
  publishedLotIds: string[];
  createdAt: string;
  approvedAt?: string;
}

export interface OfficialAuctionService {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  ctaLabel: string;
  targetRoute: string;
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

export type PriceAlertCondition = 'below_or_equal' | 'above_or_equal' | 'any_change';

export interface CategoryPriceAlert {
  id: string;
  categorySlug: string;
  categoryName: string;
  condition: PriceAlertCondition;
  targetPrice: number;
  enabled: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'outbid' | 'price_alert' | 'inquiry' | 'bid' | 'approval' | 'emd' | 'system';
  targetRoute?: string;
  auctionId?: string;
  auctionCode?: string;
  categorySlug?: string;
  targetPrice?: number;
  newBidAmount?: number;
  previousBidAmount?: number;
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
