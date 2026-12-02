import { AuthResponse, User, UserRole } from '../types';
import { INITIAL_USERS } from '../data/mockUsers';
import { API_CONFIG, apiClient } from './apiClient';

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
  role: 'buyer' | 'seller';
  password: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
      return data;
    }

    // Demo-only simulated login (no real credential server)
    const matched =
      INITIAL_USERS.find(
        (u) => u.email.toLowerCase() === payload.email.toLowerCase()
      ) ||
      INITIAL_USERS.find((u) => u.role === (payload.role || 'buyer')) ||
      INITIAL_USERS[0];

    const demoToken = btoa(
      JSON.stringify({ sub: matched.id, role: matched.role, demo: true, iat: Date.now() })
    );

    return {
      token: demoToken,
      user: matched,
      expiresAt: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    };
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
      return data;
    }

    const newUser: User = {
      id: `${payload.role}-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      companyName: payload.companyName,
      gstin: payload.gstin.toUpperCase(),
      pan: payload.pan.toUpperCase(),
      city: payload.city,
      state: payload.state,
      role: payload.role,
      status: 'verified', // Instant demo access; Admin portal also manages pending queue
      joinedDate: new Date().toISOString().slice(0, 10),
      emdBalance: payload.role === 'buyer' ? 500000 : 0,
    };

    const demoToken = btoa(
      JSON.stringify({ sub: newUser.id, role: newUser.role, demo: true, iat: Date.now() })
    );

    return {
      token: demoToken,
      user: newUser,
      expiresAt: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    };
  },

  async getCurrentSession(): Promise<User | null> {
    const rawUser = localStorage.getItem(API_CONFIG.userStorageKey);
    if (!rawUser) return null;
    try {
      return JSON.parse(rawUser) as User;
    } catch {
      return null;
    }
  },

  logout(): void {
    localStorage.removeItem(API_CONFIG.tokenStorageKey);
    localStorage.removeItem(API_CONFIG.userStorageKey);
  },
};
