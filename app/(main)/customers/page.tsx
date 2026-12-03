'use client';

import CustomerFilterPanel from '@/components/modules/customer/CustomerFilterPanel';
import CustomerResults from '@/components/modules/customer/CustomerResults';
import {
  ORDER_RANGES,
  ordersLabel,
  SPEND_RANGES,
  spendLabel,
} from '@/components/modules/customer/spending';
import {
  COUNTRY_LABELS,
  CountryFilter,
  CustomerSortField,
  CustomerTypeFilter,
  FilterType,
} from '@/components/modules/customer/types';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const LIMIT = 25;

const LAST_ORDER_LABELS: Record<FilterType, string> = {
  all: 'Any time',
  today: 'Ordered today',
  week: 'Ordered this week',
  month: 'Ordered this month',
};

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [sortBy, setSortBy] = useState<CustomerSortField>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [lastOrder, setLastOrder] = useState<FilterType>('all');
  const [customerType, setCustomerType] = useState<CustomerTypeFilter>('all');
  const [country, setCountry] = useState<CountryFilter>('all');
  const [spendMin, setSpendMin] = useState<number | null>(null);
  const [ordersMin, setOrdersMin] = useState<number | null>(null);
  const [total, setTotal] = useState<number | null>(null);

  const spendRange = SPEND_RANGES.find((r) => r.min === spendMin);
  const ordersRange = ORDER_RANGES.find((r) => r.min === ordersMin);
  const range = {
    minSpent: spendRange?.min,
    maxSpent: spendRange?.max ?? undefined,
    minOrders: ordersRange?.min,
    maxOrders: ordersRange?.max ?? undefined,
  };

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, lastOrder, customerType, country, sortBy, sortOrder, spendMin, ordersMin]);

  const sortBySpend = () => {
    setSortBy('total_amount_spent');
    setSortOrder('desc');
  };

  // Picking a spend or order group shows the biggest spenders in it first.
  const pickGroup = (set: (min: number | null) => void) => (min: number | null) => {
    set(min);
    if (min != null) sortBySpend();
  };

  const selectType = (type: CustomerTypeFilter) => {
    setCustomerType(type);
    if (type === 'returning') {
      setSortBy('total_purchase_count');
      setSortOrder('desc');
    }
  };

  const chips: { key: string; label: string; clear: () => void }[] = [
    customerType !== 'all' && {
      key: 'type',
      label: customerType === 'returning' ? 'Returning' : 'New',
      clear: () => setCustomerType('all'),
    },
    spendRange && { key: 'spend', label: `Spent ${spendLabel(spendRange)}`, clear: () => setSpendMin(null) },
    ordersRange && { key: 'orders', label: ordersLabel(ordersRange), clear: () => setOrdersMin(null) },
    country !== 'all' && { key: 'country', label: COUNTRY_LABELS[country], clear: () => setCountry('all') },
    lastOrder !== 'all' && { key: 'last', label: LAST_ORDER_LABELS[lastOrder], clear: () => setLastOrder('all') },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const clearAll = () => {
    setCustomerType('all');
    setSpendMin(null);
    setOrdersMin(null);
    setCountry('all');
    setLastOrder('all');
    setSearch('');
  };

  return (
    // On a laptop the page fits the window: the filter panel and the table
    // scroll inside themselves. On a phone it scrolls as one page.
    <div className="min-h-screen bg-background p-6 lg:h-svh lg:min-h-0 lg:overflow-hidden lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:h-full">
        <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name, phone or email"
              aria-label="Search customers"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-xl bg-card pl-11 text-[15px]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:min-h-0 lg:flex-1 lg:flex-row">
          <CustomerFilterPanel
            type={customerType}
            onTypeChange={selectType}
            spendMin={spendMin}
            onSpendChange={pickGroup(setSpendMin)}
            ordersMin={ordersMin}
            onOrdersChange={pickGroup(setOrdersMin)}
            country={country}
            onCountryChange={setCountry}
            lastOrder={lastOrder}
            onLastOrderChange={setLastOrder}
          />

          <main className="flex min-w-0 flex-1 flex-col lg:min-h-0">
            <Card className="flex h-[70svh] flex-col gap-0 overflow-hidden rounded-xl py-0 lg:h-auto lg:min-h-0 lg:flex-1">
              <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b px-5 py-2.5">
                <span className="mr-2 text-sm text-muted-foreground">
                  {total == null ? '' : (
                    <>
                      <span className="font-semibold text-foreground">{total.toLocaleString()}</span>{' '}
                      {total === 1 ? 'customer' : 'customers'}
                    </>
                  )}
                </span>
                {chips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#662d91] py-1 pl-3 pr-1 text-sm font-medium text-white"
                  >
                    {chip.label}
                    <button
                      type="button"
                      onClick={chip.clear}
                      aria-label={`Remove ${chip.label}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                {(chips.length > 0 || search) && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="ml-auto px-1 text-sm font-medium text-[#662d91] hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <CustomerResults
                limit={LIMIT}
                page={page}
                search={debouncedSearch}
                sortBy={sortBy}
                sortOrder={sortOrder}
                filter={lastOrder}
                type={customerType}
                country={country}
                range={range}
                setPage={setPage}
                onTotal={setTotal}
                onSortChange={(field) => {
                  if (sortBy === field) {
                    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                  } else {
                    setSortBy(field);
                    setSortOrder(field === 'name' ? 'asc' : 'desc');
                  }
                }}
              />
            </Card>
          </main>
        </div>
      </div>
    </div>
  );
}
