import { EmdRecord, TransactionRecord } from '../types';
import { INITIAL_EMD_RECORDS, INITIAL_TRANSACTIONS } from '../data/mockUsers';
import { API_CONFIG, apiClient } from './apiClient';

export const paymentService = {
  async listEmdRecords(): Promise<EmdRecord[]> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.get<EmdRecord[]>('/payments/emd');
      return data;
    }
    return INITIAL_EMD_RECORDS;
  },

  async listTransactions(): Promise<TransactionRecord[]> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.get<TransactionRecord[]>('/payments/transactions');
      return data;
    }
    return INITIAL_TRANSACTIONS;
  },

  async recordSimulatedEmd(payload: Omit<EmdRecord, 'id' | 'referenceNo' | 'date' | 'isDemo'>): Promise<EmdRecord> {
    if (!API_CONFIG.useMockApi) {
      const { data } = await apiClient.post<EmdRecord>('/payments/emd', payload);
      return data;
    }
    return {
      ...payload,
      id: `emd-${Date.now()}`,
      referenceNo: `DEMO-EMD-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString(),
      isDemo: true,
    };
  },
};
