import { AuctionLot, BidEntry } from '../types';
import { INITIAL_AUCTIONS } from '../data/mockAuctions';
import { API_CONFIG, apiClient } from './apiClient';

export interface AuctionQueryParams {
  category?: string;
  status?: string;
  search?: string;
  sort?: 'closing_soon' | 'highest_bid' | 'lowest_start' | 'most_bids';
}

export const auctionService = {
  async listAuctions(params?: AuctionQueryParams): Promise<AuctionLot[]> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.get<AuctionLot[]>('/auctions', { params });
      return data;
    }
    return INITIAL_AUCTIONS;
  },

  async getAuctionById(id: string): Promise<AuctionLot | undefined> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.get<AuctionLot>(`/auctions/${id}`);
      return data;
    }
    return INITIAL_AUCTIONS.find((a) => a.id === id || a.auctionCode === id);
  },

  async placeBid(auctionId: string, amount: number): Promise<BidEntry> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.post<BidEntry>(`/auctions/${auctionId}/bids`, { amount });
      return data;
    }

    return {
      id: `demo-bid-${Date.now()}`,
      auctionId,
      bidderId: 'demo-user',
      bidderCompany: 'Demo Enterprise Bidder',
      bidderCode: 'DEMO-BID',
      amount,
      timestamp: new Date().toISOString(),
      isDemo: true,
    };
  },
};
