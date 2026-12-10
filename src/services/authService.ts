import { ActivityLog, AuthResponse, MarketplaceListing, SellerPublicProfile, User, UserRole } from '../types';
import { apiClient, setAccessToken } from './apiClient';

export interface LoginPayload {
  email: string;
  password: string;
  role?: UserRole;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  companyName: string;
  gstin: string;
  pan: string;
  city: string;
  state: string;
  role: 'buyer' | 'seller' | 'both';
  password: string;
  businessType?: string;
}

export interface VerifiedSellerSummary {
  id: string;
  name: string;
  companyName: string;
  city: string;
  state: string;
  gstin: string;
  status: string;
  role: UserRole;
  isFeaturedProfile?: boolean;
  subscriptionPlanName?: string;
  joinedDate: string;
  businessType: string;
  yearEstablished: string;
  aboutCompany: string;
  categoriesHandled: string[];
  activeListingsCount: number;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    setAccessToken(data.token);
    return data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    setAccessToken(data.token);
    return data;
  },

  async demoSignIn(role: UserRole): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/demo-role', { role });
    setAccessToken(data.token);
    return data;
  },

  async getCurrentSession(): Promise<User | null> {
    try {
      const { data } = await apiClient.get<{ user: User }>('/auth/me');
      return data.user;
    } catch {
      return null;
    }
  },

  async updateProfile(updates: Partial<User>): Promise<User> {
    const { data } = await apiClient.put<{ user: User }>('/users/profile', updates);
    return data.user;
  },

  async updateBankAccount(payload: {
    accountHolderName: string;
    bankName: string;
    accountNumber?: string;
    ifscCode: string;
    branchName?: string;
    accountType: 'current' | 'savings';
    upiId?: string;
  }): Promise<User> {
    const { data } = await apiClient.put<{ user: User }>('/users/bank-account', payload);
    return data.user;
  },

  async getMyActivity(): Promise<ActivityLog[]> {
    const { data } = await apiClient.get<{ activity: ActivityLog[] }>('/auth/activity');
    return data.activity;
  },

  async getSellerPublicProfile(
    sellerId: string
  ): Promise<{ seller: SellerPublicProfile; listings: MarketplaceListing[] }> {
    const { data } = await apiClient.get<{
      seller: SellerPublicProfile;
      listings: MarketplaceListing[];
    }>(`/sellers/${encodeURIComponent(sellerId)}`);
    return data;
  },

  async listVerifiedSellers(): Promise<VerifiedSellerSummary[]> {
    const { data } = await apiClient.get<{ sellers: VerifiedSellerSummary[] }>('/sellers');
    return data.sellers;
  },

  async logout(): Promise<void> {
    setAccessToken(null);
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors during logout cleanup
    }
  },
};
