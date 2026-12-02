import { AuctionLot, Category } from '../types';
import { INDUSTRIAL_CATEGORIES } from '../data/categories';
import { API_CONFIG, apiClient } from './apiClient';

export const productService = {
  async listCategories(): Promise<Category[]> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.get<Category[]>('/categories');
      return data;
    }
    return INDUSTRIAL_CATEGORIES;
  },

  async createAssetLot(payload: Partial<AuctionLot>): Promise<AuctionLot> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.post<AuctionLot>('/products', payload);
      return data;
    }
    return payload as AuctionLot;
  },

  async updateAssetStatus(id: string, status: AuctionLot['status']): Promise<void> {
    if (!API_CONFIG.useMockApi) {
      await apiClient.patch(`/products/${id}/status`, { status });
    }
  },
};
