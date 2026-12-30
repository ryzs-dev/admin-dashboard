import { cn } from '@/lib/utils';
import { Order, OrderSource } from './types';

const CHANNELS: Record<OrderSource, { label: string; className: string }> = {
  whatsapp: { label: 'WhatsApp', className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  messenger: { label: 'Messenger', className: 'bg-blue-50 text-blue-700 ring-blue-600/20' },
  instagram: { label: 'Instagram', className: 'bg-pink-50 text-pink-700 ring-pink-600/20' },
  shopee: { label: 'Shopee', className: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  lazada: { label: 'Lazada', className: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
  website: { label: 'Website', className: 'bg-gray-100 text-gray-700 ring-gray-500/20' },
};

// Orders typed on the WhatsApp order line don't say which Page the customer wrote to.
function pageLine(order: Pick<Order, 'source' | 'page_name'>) {
  if (order.page_name) return order.page_name;
  return !order.source || order.source === 'whatsapp' ? 'Typed by staff' : null;
}

/** Where an order came from: the channel, and the Page or number it came in on. */
export function OrderOrigin({ order, inline }: { order: Pick<Order, 'source' | 'page_name'>; inline?: boolean }) {
  const channel = CHANNELS[order.source ?? 'whatsapp'] ?? CHANNELS.whatsapp;
  const page = pageLine(order);
  return (
    <div className={cn('min-w-0', inline ? 'flex items-center gap-2' : 'space-y-1')}>
      <span
        className={cn(
          'inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
          channel.className
        )}
      >
        {channel.label}
      </span>
      {page && (
        <p title={page} className="truncate text-xs text-muted-foreground">
          {page}
        </p>
      )}
    </div>
  );
}
