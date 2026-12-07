'use client';

import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import useSWR from 'swr';
import { ChevronDown, ClipboardList, MessageCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getSurveyResponses, SurveyResponse } from '@/lib/api/survey';
import { formatCurrency } from '@/lib/utils/currency';
import { formatPhone } from '@/lib/utils/phone';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 50;
const SURVEY_URL = 'https://survey.lunaawomencare.com';

const LEVEL_STYLE: Record<string, string> = {
  明显: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  中度: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  轻度: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

function formatWhen(value: string) {
  const date = new Date(value);
  return {
    day: date.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }),
    time: date.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' }),
  };
}

function Details({ row }: { row: SurveyResponse }) {
  const source = Object.entries(row.source ?? {});
  return (
    <div className="grid gap-6 bg-muted/30 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <ol className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {row.answers.map((answer, i) => (
          <li key={i} className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {i + 1}. {answer.q}
            </p>
            <p className="mt-0.5 text-sm">{answer.a.length ? answer.a.join('、') : '—'}</p>
          </li>
        ))}
      </ol>
      <div className="space-y-4">
        <div>
          <p className="text-xs text-muted-foreground">Recommended</p>
          <ul className="mt-1 space-y-0.5 text-sm">
            {row.recommended.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        {source.length > 0 && (
          <div>
            <p className="text-xs text-muted-foreground">Came from</p>
            <ul className="mt-1 space-y-0.5 text-sm">
              {source.map(([key, value]) => (
                <li key={key} className="break-all">
                  <span className="text-muted-foreground">{key}:</span> {value}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SurveyPage() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(0), [debounced]);

  const { data, isLoading, error } = useSWR(
    ['survey-responses', debounced, page],
    () => getSurveyResponses({ offset: page * PAGE_SIZE, limit: PAGE_SIZE, search: debounced || undefined }),
    { keepPreviousData: true, refreshInterval: 60_000 }
  );
  const rows = data?.data ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-background p-6 lg:h-svh lg:min-h-0 lg:overflow-hidden lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:h-full">
        <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Survey</h1>
            <a
              href={SURVEY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground hover:text-foreground hover:underline"
            >
              survey.lunaawomencare.com
            </a>
          </div>
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name or phone"
              aria-label="Search survey answers"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-xl bg-card pl-11 text-[15px]"
            />
          </div>
        </div>

        <Card className="flex h-[75svh] flex-col gap-0 overflow-hidden rounded-xl py-0 lg:h-auto lg:min-h-0 lg:flex-1">
          <div className="flex min-h-14 shrink-0 items-center border-b px-5 py-2.5 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{total.toLocaleString()}</span>
            &nbsp;{total === 1 ? 'person' : 'people'} filled it in
          </div>

          <div className="min-h-0 flex-1 overflow-auto">
            {error ? (
              <p className="p-12 text-center text-sm text-red-600">Couldn&apos;t load answers. Refresh to try again.</p>
            ) : isLoading && !data ? (
              <p className="p-12 text-center text-sm text-muted-foreground">Loading…</p>
            ) : rows.length === 0 ? (
              <div className="px-6 py-20 text-center">
                <ClipboardList className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <p className="text-sm font-medium">{debounced ? 'No one matches' : 'No answers yet'}</p>
              </div>
            ) : (
              <table className="w-full min-w-[760px] table-fixed text-sm">
                <colgroup>
                  <col />
                  <col className="w-[220px]" />
                  <col className="w-[200px]" />
                  <col className="w-[150px]" />
                  <col className="w-[52px]" />
                </colgroup>
                <thead className="sticky top-0 z-10 bg-card shadow-[0_1px_0_var(--border)]">
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Person</th>
                    <th className="px-4 py-3 font-medium">Result</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 text-right font-medium">Filled in</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const when = formatWhen(row.created_at);
                    const isOpen = open === row.id;
                    const orders = row.customer?.total_purchase_count ?? 0;
                    return (
                      <Fragment key={row.id}>
                        <tr
                          className={cn('cursor-pointer border-b transition-colors hover:bg-muted/40', isOpen && 'bg-muted/40')}
                          onClick={() => setOpen(isOpen ? null : row.id)}
                        >
                          <td className="px-5 py-4">
                            <p className="truncate font-medium">{row.name}</p>
                            <p className="flex items-center gap-2 text-xs text-muted-foreground">
                              {row.phone_number ? formatPhone(row.phone_number) : row.phone}
                              {row.phone_number && (
                                <a
                                  href={`https://wa.me/${row.phone_number}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 text-[#1d7a46] hover:underline"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WhatsApp
                                </a>
                              )}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <p className="truncate">{row.result_type ?? '—'}</p>
                            {row.level && (
                              <span
                                className={cn(
                                  'mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                                  LEVEL_STYLE[row.level] ?? 'bg-gray-100 text-gray-600 ring-gray-500/20'
                                )}
                              >
                                {row.level}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            {row.customer ? (
                              <Link
                                href={`/customers/${row.customer.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="hover:underline"
                              >
                                {orders} {orders === 1 ? 'order' : 'orders'}
                                <span className="block text-xs text-muted-foreground">
                                  {formatCurrency(Number(row.customer.total_amount_spent ?? 0))} spent
                                </span>
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">Not bought yet</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right">
                            {when.day}
                            <span className="block text-xs text-muted-foreground">{when.time}</span>
                          </td>
                          <td className="pr-4 text-right">
                            <ChevronDown
                              className={cn('ml-auto h-4 w-4 text-muted-foreground transition-transform', isOpen && 'rotate-180')}
                            />
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="border-b">
                            <td colSpan={5} className="p-0">
                              <Details row={row} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {total > PAGE_SIZE && (
            <div className="flex shrink-0 items-center justify-between border-t px-5 py-3">
              <p className="text-sm text-muted-foreground">
                Page {page + 1} of {pages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((n) => n - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => setPage((n) => n + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
