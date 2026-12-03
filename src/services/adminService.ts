import { AccountStatus, MonetizationSettings, User } from '../types';
import { apiClient } from './apiClient';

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
};
