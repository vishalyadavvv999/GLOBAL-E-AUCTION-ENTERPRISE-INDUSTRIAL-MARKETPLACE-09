import { ListingCondition, ListingType, MarketplaceListing, SpecificationItem } from '../types';
import { apiClient } from './apiClient';

export interface ListingFilterParams {
  q?: string;
  category?: string;
  city?: string;
  state?: string;
  listingType?: string;
  condition?: string;
  sellerId?: string;
  featured?: boolean;
  status?: 'active' | 'sold' | 'paused' | 'all';
  maxPrice?: number;
  sort?: 'latest' | 'price_asc' | 'price_desc' | 'most_viewed';
}

export interface CreateListingPayload {
  title: string;
  categorySlug: string;
  listingType?: ListingType;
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
}

export const listingService = {
  async list(params?: ListingFilterParams): Promise<MarketplaceListing[]> {
    const { data } = await apiClient.get<{ listings: MarketplaceListing[] }>('/listings', {
      params,
    });
    return data.listings;
  },

  async getById(id: string, trackView = true): Promise<MarketplaceListing> {
    const { data } = await apiClient.get<{ listing: MarketplaceListing }>(
      `/listings/${encodeURIComponent(id)}`,
      { params: { trackView: trackView ? 'true' : 'false' } }
    );
    return data.listing;
  },

  async create(payload: CreateListingPayload): Promise<MarketplaceListing> {
    const { data } = await apiClient.post<{ listing: MarketplaceListing }>('/listings', payload);
    return data.listing;
  },

  async update(
    id: string,
    updates: Partial<Pick<MarketplaceListing, 'title' | 'description' | 'price' | 'negotiable' | 'status' | 'featured'>>
  ): Promise<MarketplaceListing> {
    const { data } = await apiClient.patch<{ listing: MarketplaceListing }>(
      `/listings/${encodeURIComponent(id)}`,
      updates
    );
    return data.listing;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/listings/${encodeURIComponent(id)}`);
  },
};
