'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { ArrowLeft, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getCustomerSpending,
  getCustomerSpendingList,
  SpendingBand,
  SpendingPeriod,
} from '@/lib/api/customer';
import { formatCurrency } from '@/lib/utils/currency';
import { formatPhone } from '@/lib/utils/phone';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 50;

const rm = (n: number) => `RM ${Math.round(n).toLocaleString('en-MY')}`;

type GroupBy = 'spend' | 'orders';

const spendLabel = (b: Pick<SpendingBand, 'min' | 'max'>) =>
  b.max == null ? `${rm(b.min)}+` : b.min === 0 ? `Under ${rm(b.max)}` : `${rm(b.min)} – ${rm(b.max)}`;

// Order bands are [min, max): 6–10 means 6 to 9 orders.
const ordersLabel = (b: Pick<SpendingBand, 'min' | 'max'>) =>
  b.max == null
    ? `${b.min}+ orders`
    : b.max - b.min === 1
      ? `${b.min} ${b.min === 1 ? 'order' : 'orders'}`
      : `${b.min}–${b.max - 1} orders`;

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

export default function CustomerSpendingPage() {
  const [period, setPeriod] = useState<SpendingPeriod>('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('spend');
  const [bandMin, setBandMin] = useState<number | null>(null);
  const [page, setPage] = useState(0);

  const { data: summary } = useSWR(['customer-spending', period], () => getCustomerSpending(period), {
    revalidateOnFocus: false,
  });
  const bands = (groupBy === 'spend' ? summary?.bands : summary?.order_bands) ?? [];
  const bandLabel = groupBy === 'spend' ? spendLabel : ordersLabel;

  // Start on the top band; keep the chosen band when switching period.
  useEffect(() => {
    const top = (groupBy === 'spend' ? summary?.bands : summary?.order_bands)?.at(-1);
    if (bandMin == null && top) setBandMin(top.min);
  }, [summary, groupBy, bandMin]);

  const band = bands.find((b) => b.min === bandMin);
  const { data: list, isLoading: listLoading } = useSWR(
    band ? ['customer-spending-list', period, groupBy, band.min, band.max, page] : null,
    () =>
      getCustomerSpendingList({
        period,
        min: groupBy === 'spend' ? band!.min : 0,
        max: groupBy === 'spend' ? band!.max : null,
        minOrders: groupBy === 'orders' ? band!.min : 1,
        maxOrders: groupBy === 'orders' ? band!.max : null,
        offset: page * PAGE_SIZE,
        limit: PAGE_SIZE,
      }),
    { keepPreviousData: true }
  );

  const mostCustomers = Math.max(1, ...bands.map((b) => b.customers));
  const totalSpent = summary?.spent || 1;
  const total = list?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="space-y-3">
          <Link
            href="/customers"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Customers
          </Link>
          <PageHeader title="Spending" description="How much each customer has spent with Lunaa.">
            <Tabs
              value={period}
              onValueChange={(value) => {
                setPeriod(value as SpendingPeriod);
                setPage(0);
              }}
            >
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
          <Tabs
            value={groupBy}
            onValueChange={(value) => {
              setGroupBy(value as GroupBy);
              setBandMin(null);
              setPage(0);
            }}
            className="mb-3"
          >
            <TabsList>
              <TabsTrigger value="spend">By spend</TabsTrigger>
              <TabsTrigger value="orders">By orders</TabsTrigger>
            </TabsList>
          </Tabs>
          {(summary ? [...bands].reverse() : []).map((b) => {
            const active = b.min === bandMin;
            return (
              <button
                key={b.min}
                type="button"
                onClick={() => {
                  setBandMin(b.min);
                  setPage(0);
                }}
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

        {band && (
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-baseline justify-between border-b px-5 py-4">
              <h2 className="font-semibold">{bandLabel(band)}</h2>
              <span className="text-sm text-muted-foreground">{total.toLocaleString()} customers</span>
            </div>
            {listLoading && !list ? (
              <p className="px-5 py-10 text-sm text-muted-foreground">Loading…</p>
            ) : !list?.customers.length ? (
              <div className="px-5 py-14 text-center">
                <Wallet className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm font-medium">No customers here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-5 py-2.5 font-medium">Customer</th>
                      <th className="px-3 py-2.5 text-right font-medium">Orders</th>
                      <th className="px-3 py-2.5 text-right font-medium">Spent</th>
                      <th className="px-5 py-2.5 text-right font-medium">Last order</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.customers.map((c) => (
                      <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="px-5 py-3">
                          <Link href={`/customers/${c.id}`} className="font-medium hover:underline">
                            {c.name || 'Unnamed customer'}
                          </Link>
                          <p className="text-xs text-muted-foreground">{formatPhone(c.phone_number)}</p>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">{c.orders}</td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums">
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
        )}
      </div>
    </div>
  );
}
