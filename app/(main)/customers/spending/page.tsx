'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, Search, Wallet, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getCustomerSpending, getCustomerSpendingList, SpendingPeriod } from '@/lib/api/customer';
import { formatCurrency } from '@/lib/utils/currency';
import { formatPhone } from '@/lib/utils/phone';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 50;

type Range = { min: number; max: number | null };
type GroupBy = 'spend' | 'orders';
type SortField = 'spent' | 'orders' | 'last_order';

// Same groups as the database function get_customer_spending. [min, max)
const SPEND_RANGES: Range[] = [
  { min: 0, max: 200 },
  { min: 200, max: 400 },
  { min: 400, max: 600 },
  { min: 600, max: 1000 },
  { min: 1000, max: 1500 },
  { min: 1500, max: 2000 },
  { min: 2000, max: null },
];
const ORDER_RANGES: Range[] = [
  { min: 1, max: 2 },
  { min: 2, max: 3 },
  { min: 3, max: 4 },
  { min: 4, max: 5 },
  { min: 5, max: 6 },
  { min: 6, max: 10 },
  { min: 10, max: null },
];

const rm = (n: number) => `RM ${Math.round(n).toLocaleString('en-MY')}`;

const spendLabel = (r: Range) =>
  r.max == null ? `${rm(r.min)}+` : r.min === 0 ? `Under ${rm(r.max)}` : `${rm(r.min)} – ${rm(r.max)}`;

const ordersLabel = (r: Range) =>
  r.max == null
    ? `${r.min}+ orders`
    : r.max - r.min === 1
      ? `${r.min} ${r.min === 1 ? 'order' : 'orders'}`
      : `${r.min}–${r.max - 1} orders`;

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00+08:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Stat({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value ?? '—'}</p>
    </div>
  );
}

function SortHeader({
  label,
  field,
  sortBy,
  sortDir,
  onSort,
}: {
  label: string;
  field: SortField;
  sortBy: SortField;
  sortDir: 'asc' | 'desc';
  onSort: (field: SortField) => void;
}) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className="px-5 py-2.5 text-right font-medium">
      <button
        type="button"
        onClick={() => onSort(field)}
        className={cn(
          'inline-flex items-center gap-1.5 transition-colors hover:text-foreground',
          active && 'text-foreground'
        )}
      >
        {label}
        <Icon className={cn('h-3.5 w-3.5', !active && 'opacity-40')} />
      </button>
    </th>
  );
}

function RangeSelect({
  value,
  ranges,
  label,
  anyLabel,
  onChange,
}: {
  value: number | null;
  ranges: Range[];
  label: (r: Range) => string;
  anyLabel: string;
  onChange: (min: number | null) => void;
}) {
  return (
    <Select
      value={value == null ? 'any' : String(value)}
      onValueChange={(v) => onChange(v === 'any' ? null : Number(v))}
    >
      <SelectTrigger className="h-10 sm:w-[170px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="any">{anyLabel}</SelectItem>
        {[...ranges].reverse().map((r) => (
          <SelectItem key={r.min} value={String(r.min)}>
            {label(r)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function CustomerSpendingPage() {
  const [period, setPeriod] = useState<SpendingPeriod>('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('spend');
  const [spendMin, setSpendMin] = useState<number | null>(null);
  const [ordersMin, setOrdersMin] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('spent');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [period, spendMin, ordersMin, debouncedSearch, sortBy, sortDir]);

  const { data: summary } = useSWR(['customer-spending', period], () => getCustomerSpending(period), {
    revalidateOnFocus: false,
  });

  const spendRange = SPEND_RANGES.find((r) => r.min === spendMin) ?? null;
  const ordersRange = ORDER_RANGES.find((r) => r.min === ordersMin) ?? null;

  const { data: list, isLoading: listLoading } = useSWR(
    [
      'customer-spending-list',
      period,
      spendRange?.min,
      ordersRange?.min,
      debouncedSearch,
      sortBy,
      sortDir,
      page,
    ],
    () =>
      getCustomerSpendingList({
        period,
        min: spendRange?.min ?? 0,
        max: spendRange?.max ?? null,
        minOrders: ordersRange?.min ?? 1,
        maxOrders: ordersRange?.max ?? null,
        search: debouncedSearch || undefined,
        sortBy,
        sortDir,
        offset: page * PAGE_SIZE,
        limit: PAGE_SIZE,
      }),
    { keepPreviousData: true }
  );

  const bands = (groupBy === 'spend' ? summary?.bands : summary?.order_bands) ?? [];
  const bandLabel = groupBy === 'spend' ? spendLabel : ordersLabel;
  const selectedMin = groupBy === 'spend' ? spendMin : ordersMin;
  const selectBand = groupBy === 'spend' ? setSpendMin : setOrdersMin;

  const mostCustomers = Math.max(1, ...bands.map((b) => b.customers));
  const totalSpent = summary?.spent || 1;
  const total = list?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = spendRange || ordersRange || debouncedSearch;

  const title =
    [ordersRange && ordersLabel(ordersRange), spendRange && spendLabel(spendRange)].filter(Boolean).join(' · ') ||
    'All customers';

  const onSort = (field: SortField) => {
    if (sortBy === field) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="space-y-3">
          <Link
            href="/customers"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Customers
          </Link>
          <PageHeader title="Spending" description="How much each customer has spent with Lunaa.">
            <Tabs value={period} onValueChange={(value) => setPeriod(value as SpendingPeriod)}>
              <TabsList>
                <TabsTrigger value="all">All time</TabsTrigger>
                <TabsTrigger value="12m">Last 12 months</TabsTrigger>
              </TabsList>
            </Tabs>
          </PageHeader>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
          <Stat label="Customers" value={summary?.customers.toLocaleString()} />
          <Stat
            label="Ordered again"
            value={
              summary && summary.customers
                ? `${summary.repeat_customers.toLocaleString()} · ${Math.round((summary.repeat_customers / summary.customers) * 100)}%`
                : undefined
            }
          />
          <Stat label="Typical spend" value={summary?.median != null ? rm(summary.median) : undefined} />
          <Stat label="Top 10% spent" value={summary?.top10 != null ? `${rm(summary.top10)}+` : undefined} />
          <Stat label="Top 1% spent" value={summary?.top1 != null ? `${rm(summary.top1)}+` : undefined} />
        </div>

        <section className="space-y-1">
          <Tabs value={groupBy} onValueChange={(value) => setGroupBy(value as GroupBy)} className="mb-3">
            <TabsList>
              <TabsTrigger value="spend">By spend</TabsTrigger>
              <TabsTrigger value="orders">By orders</TabsTrigger>
            </TabsList>
          </Tabs>
          {(summary ? [...bands].reverse() : []).map((b) => {
            const active = b.min === selectedMin;
            return (
              <button
                key={b.min}
                type="button"
                onClick={() => selectBand(active ? null : b.min)}
                className={cn(
                  'grid w-full grid-cols-[7.5rem_1fr_auto] items-center gap-4 rounded-lg px-3 py-3 text-left transition-colors sm:grid-cols-[10rem_1fr_9rem_6rem]',
                  active ? 'bg-[#662d91]/[0.07]' : 'hover:bg-muted/60'
                )}
              >
                <span className={cn('text-sm font-medium', active && 'text-[#662d91]')}>{bandLabel(b)}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn('block h-full rounded-full', active ? 'bg-[#662d91]' : 'bg-[#662d91]/35')}
                    style={{ width: `${Math.max((b.customers / mostCustomers) * 100, b.customers ? 1.5 : 0)}%` }}
                  />
                </span>
                <span className="text-right text-sm tabular-nums">
                  <span className="font-semibold">{b.customers.toLocaleString()}</span>
                  <span className="text-muted-foreground"> customers</span>
                </span>
                <span className="hidden text-right text-sm tabular-nums text-muted-foreground sm:block">
                  {Math.round((b.spent / totalSpent) * 100)}% of sales
                </span>
              </button>
            );
          })}
          {!summary && <p className="px-3 py-10 text-sm text-muted-foreground">Loading…</p>}
        </section>

        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-baseline gap-3 px-1">
              <h2 className="font-semibold">{title}</h2>
              <span className="text-sm text-muted-foreground">{total.toLocaleString()} customers</span>
              {filtered && (
                <button
                  type="button"
                  onClick={() => {
                    setSpendMin(null);
                    setOrdersMin(null);
                    setSearch('');
                  }}
                  className="inline-flex items-center gap-1 text-sm text-[#662d91] hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search name or phone"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 pl-9"
                />
              </div>
              <RangeSelect
                value={spendMin}
                ranges={SPEND_RANGES}
                label={spendLabel}
                anyLabel="Any spend"
                onChange={setSpendMin}
              />
              <RangeSelect
                value={ordersMin}
                ranges={ORDER_RANGES}
                label={ordersLabel}
                anyLabel="Any orders"
                onChange={setOrdersMin}
              />
            </div>
          </div>

          {listLoading && !list ? (
            <p className="px-5 py-10 text-sm text-muted-foreground">Loading…</p>
          ) : !list?.customers.length ? (
            <div className="px-5 py-14 text-center">
              <Wallet className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
              <p className="text-sm font-medium">No customers match</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] table-fixed text-sm">
                <colgroup>
                  <col />
                  <col className="w-36" />
                  <col className="w-44" />
                  <col className="w-44" />
                </colgroup>
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-5 py-2.5 font-medium">Customer</th>
                    <SortHeader label="Orders" field="orders" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                    <SortHeader label="Spent" field="spent" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                    <SortHeader
                      label="Last order"
                      field="last_order"
                      sortBy={sortBy}
                      sortDir={sortDir}
                      onSort={onSort}
                    />
                  </tr>
                </thead>
                <tbody>
                  {list.customers.map((c) => (
                    <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="truncate px-5 py-3">
                        <Link href={`/customers/${c.id}`} className="font-medium hover:underline">
                          {c.name || 'Unnamed customer'}
                        </Link>
                        <p className="text-xs text-muted-foreground">{formatPhone(c.phone_number)}</p>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">{c.orders}</td>
                      <td className="px-5 py-3 text-right font-medium tabular-nums">
                        {formatCurrency(Number(c.spent))}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap text-muted-foreground">
                        {formatDate(c.last_order)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {total > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t px-5 py-3">
              <p className="text-xs text-muted-foreground">
                Page {page + 1} of {pages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((n) => n - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= pages}
                  onClick={() => setPage((n) => n + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
