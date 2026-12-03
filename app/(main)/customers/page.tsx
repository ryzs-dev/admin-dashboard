'use client';

import CustomerGroups from '@/components/modules/customer/CustomerGroups';
import CustomerResults from '@/components/modules/customer/CustomerResults';
import {
  ORDER_RANGES,
  ordersLabel,
  Range,
  SPEND_RANGES,
  spendLabel,
} from '@/components/modules/customer/spending';
import {
  COUNTRY_LABELS,
  CountryCode,
  CountryFilter,
  CustomerSortField,
  CustomerTypeFilter,
  FilterType,
} from '@/components/modules/customer/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCustomerSummary } from '@/hooks/useCustomer';
import { PageHeader } from '@/components/layout/PageHeader';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const LIMIT = 25;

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
      <SelectTrigger className="h-10 sm:w-[160px]">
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

function SummaryCard({
  label,
  value,
  hint,
  active,
  onClick,
}: {
  label: string;
  value?: number;
  hint?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="flex h-full w-full text-left">
      <Card
        className={cn(
          'h-full w-full gap-0 py-0 transition-colors hover:border-gray-300',
          active && 'border-[#662d91] ring-1 ring-[#662d91] hover:border-[#662d91]'
        )}
      >
        <CardContent className="p-5">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {value === undefined ? '—' : value.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">{hint ?? '\u00A0'}</p>
          </div>
        </CardContent>
      </Card>
    </button>
  );
}

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [sortBy, setSortBy] = useState<CustomerSortField>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [customerType, setCustomerType] = useState<CustomerTypeFilter>('all');
  const [country, setCountry] = useState<CountryFilter>('all');
  const [spendMin, setSpendMin] = useState<number | null>(null);
  const [ordersMin, setOrdersMin] = useState<number | null>(null);

  const spendRange = SPEND_RANGES.find((r) => r.min === spendMin);
  const ordersRange = ORDER_RANGES.find((r) => r.min === ordersMin);
  const range = {
    minSpent: spendRange?.min,
    maxSpent: spendRange?.max ?? undefined,
    minOrders: ordersRange?.min,
    maxOrders: ordersRange?.max ?? undefined,
  };

  const { summary } = useCustomerSummary();

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, activeFilter, customerType, country, sortBy, sortOrder, spendMin, ordersMin]);

  // Picking a group shows the biggest spenders in it first.
  const pickGroup = (set: (min: number | null) => void) => (min: number | null) => {
    set(min);
    if (min != null) {
      setSortBy('total_amount_spent');
      setSortOrder('desc');
    }
  };

  const selectType = (type: CustomerTypeFilter) => {
    setCustomerType(type);
    if (type === 'returning') {
      setSortBy('total_purchase_count');
      setSortOrder('desc');
    }
  };

  const returningShare =
    summary && summary.total > 0
      ? `${((summary.returning / summary.total) * 100).toFixed(1)}% of customers`
      : undefined;

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Customers"
          description="See who buys again and how many times they have ordered."
        >
          <Button variant="outline" asChild>
            <Link href="/customers/duplicates">Possible duplicates</Link>
          </Button>
        </PageHeader>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SummaryCard
            label="All customers"
            value={summary?.total}
            hint="All time"
            active={customerType === 'all'}
            onClick={() => selectType('all')}
          />
          <SummaryCard
            label="Returning customers"
            value={summary?.returning}
            hint={returningShare ? `2+ orders · ${returningShare}` : '2+ orders'}
            active={customerType === 'returning'}
            onClick={() => selectType('returning')}
          />
          <SummaryCard
            label="New customers"
            value={summary?.new}
            hint="1 order so far"
            active={customerType === 'new'}
            onClick={() => selectType('new')}
          />
        </div>

        <CustomerGroups
          spendMin={spendMin}
          ordersMin={ordersMin}
          onSpendChange={pickGroup(setSpendMin)}
          onOrdersChange={pickGroup(setOrdersMin)}
        />

        <Card className="gap-0 overflow-hidden py-0">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
            <Tabs
              value={customerType}
              onValueChange={(value) => selectType(value as CustomerTypeFilter)}
            >
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="returning">Returning</TabsTrigger>
                <TabsTrigger value="new">New</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search name, phone or email"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 pl-9"
                />
              </div>

              <Select
                value={country}
                onValueChange={(value) => setCountry(value as CountryFilter)}
              >
                <SelectTrigger className="h-10 sm:w-[170px]">
                  <SelectValue placeholder="Country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All countries</SelectItem>
                  {(Object.keys(COUNTRY_LABELS) as CountryCode[]).map((code) => (
                    <SelectItem key={code} value={code}>
                      {COUNTRY_LABELS[code]}
                      {summary?.countries && (
                        <span className="ml-1 text-muted-foreground">
                          ({summary.countries[code].toLocaleString()})
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={activeFilter}
                onValueChange={(value) => setActiveFilter(value as FilterType)}
              >
                <SelectTrigger className="h-10 sm:w-[180px]">
                  <SelectValue placeholder="Last purchase" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any time</SelectItem>
                  <SelectItem value="today">Bought today</SelectItem>
                  <SelectItem value="week">Bought this week</SelectItem>
                  <SelectItem value="month">Bought this month</SelectItem>
                </SelectContent>
              </Select>

              <RangeSelect
                value={spendMin}
                ranges={SPEND_RANGES}
                label={spendLabel}
                anyLabel="Any spend"
                onChange={pickGroup(setSpendMin)}
              />
              <RangeSelect
                value={ordersMin}
                ranges={ORDER_RANGES}
                label={ordersLabel}
                anyLabel="Any orders"
                onChange={pickGroup(setOrdersMin)}
              />
            </div>
          </div>

          <CustomerResults
            limit={LIMIT}
            page={page}
            search={debouncedSearch}
            sortBy={sortBy}
            sortOrder={sortOrder}
            filter={activeFilter}
            type={customerType}
            country={country}
            range={range}
            setPage={setPage}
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
      </div>
    </div>
  );
}
