import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    gstin: { type: String, default: '', trim: true },
    pan: { type: String, default: '', trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    role: { type: String, enum: ['buyer', 'seller', 'admin'], required: true },
    status: { type: String, enum: ['verified', 'pending', 'suspended'], default: 'verified' },
    joinedDate: { type: String, required: true },
    emdBalance: { type: Number, default: 0 },
    businessType: { type: String, default: 'Industrial Manufacturer & Trader' },
    yearEstablished: { type: String, default: '2018' },
    aboutCompany: { type: String, default: '' },
    categoriesHandled: { type: [String], default: [] },
    passwordHash: { type: String, default: '' },
    passwordSalt: { type: String, default: '' },
  },
  { timestamps: true }
);

const SpecSchema = new Schema(
  {
    label: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false }
);

const ListingSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    listingCode: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    categorySlug: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    listingType: {
      type: String,
      enum: ['scrap', 'machinery', 'equipment', 'surplus'],
      required: true,
      index: true,
    },
    condition: {
      type: String,
      enum: ['New / Unused', 'Used Operational', 'Refurbished', 'Industrial Scrap / Arising'],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    priceUnit: { type: String, default: 'Total Lot' },
    negotiable: { type: Boolean, default: true },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    city: { type: String, required: true, index: true },
    state: { type: String, required: true },
    location: { type: String, required: true },
    hsnCode: { type: String, default: '' },
    description: { type: String, required: true },
    specifications: { type: [SpecSchema], default: [] },
    images: { type: [String], default: [] },
    visualMotif: { type: String, default: 'machinery' },
    sellerId: { type: String, required: true, index: true },
    sellerName: { type: String, required: true },
    sellerCompany: { type: String, required: true },
    sellerCity: { type: String, required: true },
    sellerPhone: { type: String, required: true },
    sellerEmail: { type: String, required: true },
    sellerVerified: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'sold', 'paused'], default: 'active', index: true },
    views: { type: Number, default: 0 },
    inquiriesCount: { type: Number, default: 0 },
    isFreeListing: { type: Boolean, default: true },
    createdAt: { type: String, required: true },
  },
  { timestamps: false }
);

const InquirySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    listingId: { type: String, required: true, index: true },
    listingCode: { type: String, required: true },
    listingTitle: { type: String, required: true },
    sellerId: { type: String, required: true, index: true },
    sellerCompany: { type: String, required: true },
    buyerId: { type: String, required: true, index: true },
    buyerName: { type: String, required: true },
    buyerCompany: { type: String, required: true },
    buyerPhone: { type: String, required: true },
    buyerEmail: { type: String, required: true },
    quantityRequired: { type: String, default: '' },
    offerPrice: { type: Number, default: 0 },
    message: { type: String, required: true },
    replyMessage: { type: String, default: '' },
    status: { type: String, enum: ['new', 'replied', 'closed'], default: 'new' },
    createdAt: { type: String, required: true },
  },
  { timestamps: false }
);

const AuctionLotSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    auctionCode: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    categorySlug: { type: String, required: true },
    categoryName: { type: String, required: true },
    auctionFormat: {
      type: String,
      enum: ['Forward Auction (FA)', 'Reverse Auction (RA)', 'Rank Auction', 'Sealed E-Tender', 'E-Property / SARFAESI'],
      default: 'Forward Auction (FA)',
    },
    sellerId: { type: String, required: true },
    sellerName: { type: String, required: true },
    sellerVerified: { type: Boolean, default: true },
    description: { type: String, required: true },
    specifications: { type: [SpecSchema], default: [] },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    location: { type: String, required: true },
    inspectionDetails: { type: String, required: true },
    startingPrice: { type: Number, required: true },
    currentBid: { type: Number, required: true },
    minIncrement: { type: Number, required: true },
    preBidEmd: { type: Number, required: true },
    gstPercent: { type: Number, default: 18 },
    tcsPercent: { type: Number, default: 1 },
    hsnCode: { type: String, default: '' },
    startDate: { type: String, required: true },
    closingDate: { type: String, required: true },
    status: {
      type: String,
      enum: ['live', 'upcoming', 'completed', 'pending_approval'],
      default: 'upcoming',
    },
    featured: { type: Boolean, default: false },
    imageUrl: { type: String, default: '' },
    gallery: { type: [String], default: [] },
    visualMotif: { type: String, default: 'machinery' },
    bidHistory: { type: [Schema.Types.Mixed], default: [] },
    terms: { type: [String], default: [] },
    totalBids: { type: Number, default: 0 },
    registeredBidders: { type: Number, default: 0 },
    winnerBidderId: { type: String, default: '' },
    isSampleData: { type: Boolean, default: false },
    lotNumber: { type: String, default: '' },
    catalogueImportId: { type: String, default: '' },
    catalogueFileUrl: { type: String, default: '' },
    catalogueFileName: { type: String, default: '' },
  },
  { timestamps: true }
);

const PlatformConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    siteBannerText: { type: String, required: true },
    freeLaunchPhase: { type: Boolean, default: true },
    listingFeesEnabled: { type: Boolean, default: false },
    subscriptionsEnabled: { type: Boolean, default: false },
    commissionsEnabled: { type: Boolean, default: false },
    standardListingFee: { type: Number, default: 0 },
    commissionRatePercent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const ContactConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    contactPersonName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    phone: { type: String, required: true, trim: true, minlength: 8, maxlength: 40 },
    whatsappNumber: { type: String, required: true, trim: true, minlength: 10, maxlength: 40 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, minlength: 5, maxlength: 320 },
    operatingHours: { type: String, default: '', trim: true, maxlength: 120 },
    enablePhone: { type: Boolean, default: true },
    enableWhatsapp: { type: Boolean, default: true },
    enableEmail: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: true },
    updatedAt: { type: String, required: true },
  },
  { timestamps: false, strict: true }
);

const BusinessInquirySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    companyName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    interestedMaterial: { type: String, required: true },
    inquiryMessage: { type: String, required: true },
    sourcePage: { type: String, default: 'Website' },
    auctionCode: { type: String, default: '' },
    listingCode: { type: String, default: '' },
    status: { type: String, enum: ['new', 'reviewed', 'resolved'], default: 'new' },
    adminNotes: { type: String, default: '' },
    createdAt: { type: String, required: true },
  },
  { timestamps: false }
);

const CatalogueImportSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    originalFileName: { type: String, required: true },
    storedFileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, required: true },
    mimeType: { type: String, required: true },
    auctionTitle: { type: String, default: '' },
    companyName: { type: String, default: '' },
    auctionReferenceNo: { type: String, default: '' },
    auctionDate: { type: String, default: '' },
    closingDate: { type: String, default: '' },
    location: { type: String, default: '' },
    extractionMethod: {
      type: String,
      enum: ['gemini-ai', 'structured-parser'],
      default: 'structured-parser',
    },
    extractionWarning: { type: String, default: '' },
    lots: { type: [Schema.Types.Mixed], default: [] },
    status: {
      type: String,
      enum: ['draft_review', 'approved', 'rejected'],
      default: 'draft_review',
    },
    publishedLotIds: { type: [String], default: [] },
    createdAt: { type: String, required: true },
    approvedAt: { type: String, default: '' },
  },
  { timestamps: false }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const ListingModel = mongoose.models.Listing || mongoose.model('Listing', ListingSchema);
export const InquiryModel = mongoose.models.Inquiry || mongoose.model('Inquiry', InquirySchema);
export const AuctionLotModel =
  mongoose.models.AuctionLot || mongoose.model('AuctionLot', AuctionLotSchema);
export const PlatformConfigModel =
  mongoose.models.PlatformConfig || mongoose.model('PlatformConfig', PlatformConfigSchema);
export const ContactConfigModel =
  mongoose.models.ContactConfig || mongoose.model('ContactConfig', ContactConfigSchema);
export const BusinessInquiryModel =
  mongoose.models.BusinessInquiry ||
  mongoose.model('BusinessInquiry', BusinessInquirySchema);
export const CatalogueImportModel =
  mongoose.models.CatalogueImport ||
  mongoose.model('CatalogueImport', CatalogueImportSchema);
