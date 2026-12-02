import { SupportInquiry, User } from '../types';
import { INITIAL_USERS } from '../data/mockUsers';
import { API_CONFIG, apiClient } from './apiClient';

export const userService = {
  async listUsers(): Promise<User[]> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.get<User[]>('/users');
      return data;
    }
    return INITIAL_USERS;
  },

  async updateUserStatus(userId: string, status: User['status']): Promise<void> {
    if (!API_CONFIG.useMockApi) {
      await apiClient.patch(`/users/${userId}/status`, { status });
    }
  },

  async submitContactInquiry(inquiry: Omit<SupportInquiry, 'id' | 'createdAt'>): Promise<SupportInquiry> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.post<SupportInquiry>('/support/inquiries', inquiry);
      return data;
    }
    return {
      ...inquiry,
      id: `inq-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
  },
};
