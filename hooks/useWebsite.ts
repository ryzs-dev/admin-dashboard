import useSWR from 'swr';
import { getWebsite, getWebsiteProducts } from '@/lib/api/website';

export function useWebsite() {
  const { data, error, isLoading, mutate } = useSWR('website', getWebsite, { refreshInterval: 60_000 });
  return { status: data, isLoading, isError: !!error, refresh: mutate };
}

export function useWebsiteProducts(enabled: boolean) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? 'website-products' : null, getWebsiteProducts);
  return { products: data, isLoading, isError: !!error, refresh: mutate };
}
