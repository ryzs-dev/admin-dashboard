import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/website`,
  headers: { 'Content-Type': 'application/json' },
});

export type WebsiteSyncResult = {
  read: number;
  created: number;
  adopted: number;
  merged?: number;
  removed: number;
  unmatched: { order_no: string; buyer: string | null; items: string[] }[];
  finished_at: string;
};

export type WebsiteStatus = {
  configured: boolean;
  setupRequired: boolean;
  connected: boolean;
  storeName?: string | null;
  connectedAt?: string | null;
  lastSyncedAt?: string | null;
  lastSyncError?: string | null;
  lastResult?: WebsiteSyncResult | null;
  syncing?: boolean;
  orders: number;
  toCheck: { id: string; order_number: string | null; buyer_name: string | null; remark: string | null; order_date: string }[];
};

export type WebsiteProduct = {
  id: string;
  name: string;
  option: string | null;
  active: boolean;
  price: number;
  crmProduct: string | null;
};

export async function getWebsite() {
  const { data } = await api.get<WebsiteStatus>('/');
  return data;
}

export async function syncWebsite() {
  const { data } = await api.post<WebsiteSyncResult>('/sync');
  return data;
}

export async function disconnectWebsite() {
  await api.delete('/');
}

export async function getWebsiteProducts() {
  const { data } = await api.get<{ products: WebsiteProduct[] }>('/products');
  return data.products;
}

// Full-page redirect: NEWPAGES sends the person back to this origin after they approve.
export function websiteConnectUrl() {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${API_BASE_URL}/api/website/connect?return=${encodeURIComponent(origin)}`;
}
