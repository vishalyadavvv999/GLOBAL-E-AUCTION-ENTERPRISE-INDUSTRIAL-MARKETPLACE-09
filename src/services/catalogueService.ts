import { AuctionLot, CatalogueImport, ExtractedCatalogueLot } from '../types';
import { apiClient } from './apiClient';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read catalogue file.'));
    reader.readAsDataURL(file);
  });
}

export const catalogueService = {
  async list(): Promise<CatalogueImport[]> {
    const { data } = await apiClient.get<{ catalogues: CatalogueImport[] }>(
      '/admin/catalogues'
    );
    return data.catalogues;
  },

  async uploadAndParse(file: File): Promise<CatalogueImport> {
    if (file.size > 12 * 1024 * 1024) {
      throw new Error('Catalogue file must be 12 MB or smaller.');
    }
    const dataBase64 = await readFileAsBase64(file);
    const { data } = await apiClient.post<{ catalogue: CatalogueImport }>(
      '/admin/catalogues/parse',
      {
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        dataBase64,
      },
      { timeout: 60000 }
    );
    return data.catalogue;
  },

  async updateDraft(
    id: string,
    payload: {
      auctionTitle: string;
      companyName: string;
      auctionReferenceNo: string;
      auctionDate: string;
      closingDate: string;
      location: string;
      lots: ExtractedCatalogueLot[];
    }
  ): Promise<CatalogueImport> {
    const { data } = await apiClient.put<{ catalogue: CatalogueImport }>(
      `/admin/catalogues/${encodeURIComponent(id)}`,
      payload
    );
    return data.catalogue;
  },

  async approveAndPublish(
    id: string,
    payload: {
      auctionTitle: string;
      companyName: string;
      auctionReferenceNo: string;
      auctionDate: string;
      closingDate: string;
      location: string;
      lots: ExtractedCatalogueLot[];
      publishStatus: 'upcoming' | 'live';
    }
  ): Promise<{ catalogue: CatalogueImport; publishedLots: AuctionLot[] }> {
    const { data } = await apiClient.post<{
      catalogue: CatalogueImport;
      publishedLots: AuctionLot[];
    }>(`/admin/catalogues/${encodeURIComponent(id)}/approve`, payload);
    return data;
  },
};
