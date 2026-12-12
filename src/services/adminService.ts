import {
  AccountStatus,
  ActivityLog,
  AdminBidEntry,
  AuctionLot,
  CatalogueImport,
  Category,
  EmdRecord,
  ListingReport,
  MarketplaceListing,
  MonetizationSettings,
  User,
  UserRole,
} from '../types';
import { apiClient } from './apiClient';

export interface AdminOverviewStats {
  totalUsers: number;
  registeredCompanies: number;
  verifiedCompanies: number;
  pendingProductApprovals: number;
  pendingAuctionApprovals: number;
  unreviewedBusinessEnquiries: number;
  pendingUserApprovals: number;
  publishedActiveProducts: number;
  liveAuctionWindows: number;
  upcomingAuctionWindows: number;
  businessInquiriesCount: number;
  buyersCount: number;
  sellersCount: number;
  verifiedBusinesses: number;
  activeListings: number;
  totalListings: number;
  totalInquiries: number;
  totalQuotations: number;
  upcomingAuctions: number;
  liveAuctions: number;
  completedAuctions: number;
  auctionLeadsTotal: number;
  auctionLeadsNew: number;
  pendingVerifications: number;
  logisticsPending: number;
  premiumMembers: number;
}

export interface AdminActivityDay {
  date: string;
  registrations: number;
  listings: number;
  enquiries: number;
  auctions: number;
}

export interface AdminOverviewResponse {
  activitySeries: AdminActivityDay[];
  stats: AdminOverviewStats;
  categoryDistribution: { category: string; count: number }[];
}

export interface RecycleBinBundle {
  catalogues: CatalogueImport[];
  auctions: AuctionLot[];
  listings: MarketplaceListing[];
}

export const adminService = {
  async getSettings(): Promise<MonetizationSettings> {
    const { data } = await apiClient.get<{ settings: MonetizationSettings }>('/settings');
    return data.settings;
  },

  async updateSettings(updates: Partial<MonetizationSettings>): Promise<MonetizationSettings> {
    const { data } = await apiClient.put<{ settings: MonetizationSettings }>(
      '/admin/settings',
      updates
    );
    return data.settings;
  },

  async getOverview(): Promise<AdminOverviewResponse> {
    const { data } = await apiClient.get<AdminOverviewResponse>('/admin/overview');
    return data;
  },

  async listUsers(): Promise<User[]> {
    const { data } = await apiClient.get<{ users: User[] }>('/admin/users');
    return data.users;
  },

  async updateUserStatus(userId: string, status: AccountStatus): Promise<User> {
    const { data } = await apiClient.patch<{ user: User }>(
      `/admin/users/${encodeURIComponent(userId)}/status`,
      { status }
    );
    return data.user;
  },

  async updateUserRoleAndPermissions(
    userId: string,
    role: UserRole,
    permissions: string[]
  ): Promise<User> {
    const { data } = await apiClient.patch<{ user: User }>(
      `/admin/users/${encodeURIComponent(userId)}/role`,
      { role, permissions }
    );
    return data.user;
  },

  async updateEmdStatus(
    emdId: string,
    status: EmdRecord['status'],
    notes?: string
  ): Promise<EmdRecord> {
    const { data } = await apiClient.patch<{ emdRecord: EmdRecord }>(
      `/admin/emd/${encodeURIComponent(emdId)}`,
      { status, notes }
    );
    return data.emdRecord;
  },

  async listBids(): Promise<AdminBidEntry[]> {
    const { data } = await apiClient.get<{ bids: AdminBidEntry[] }>('/admin/bids');
    return data.bids;
  },

  async listActivityLogs(limit = 200): Promise<ActivityLog[]> {
    const { data } = await apiClient.get<{ logs: ActivityLog[] }>(
      `/admin/activity-logs?limit=${limit}`
    );
    return data.logs;
  },

  async listCategories(): Promise<Category[]> {
    const { data } = await apiClient.get<{ categories: Category[] }>('/categories');
    return data.categories;
  },

  async createCategory(payload: Omit<Category, 'id' | 'lotCount'> & { lotCount?: number }): Promise<Category> {
    const { data } = await apiClient.post<{ category: Category }>('/admin/categories', payload);
    return data.category;
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
    const { data } = await apiClient.patch<{ category: Category }>(
      `/admin/categories/${encodeURIComponent(id)}`,
      updates
    );
    return data.category;
  },

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/admin/categories/${encodeURIComponent(id)}`);
  },

  async listListingReports(): Promise<ListingReport[]> {
    const { data } = await apiClient.get<{ reports: ListingReport[] }>('/admin/listing-reports');
    return data.reports;
  },

  async updateListingReport(
    id: string,
    payload: {
      status: ListingReport['status'];
      adminNotes?: string;
      rejectListing?: boolean;
      pauseListing?: boolean;
    }
  ): Promise<ListingReport> {
    const { data } = await apiClient.patch<{ report: ListingReport }>(
      `/admin/listing-reports/${encodeURIComponent(id)}`,
      payload
    );
    return data.report;
  },

  async getRecycleBin(): Promise<RecycleBinBundle> {
    const { data } = await apiClient.get<RecycleBinBundle>('/admin/recycle-bin');
    return data;
  },

  async restoreFromRecycleBin(
    type: 'catalogue' | 'auction' | 'listing',
    id: string
  ): Promise<void> {
    await apiClient.post('/admin/recycle-bin/restore', { type, id });
  },

  async purgeFromRecycleBin(
    type: 'catalogue' | 'auction' | 'listing',
    id: string
  ): Promise<void> {
    await apiClient.delete(
      `/admin/recycle-bin/${encodeURIComponent(type)}/${encodeURIComponent(id)}`
    );
  },
};
