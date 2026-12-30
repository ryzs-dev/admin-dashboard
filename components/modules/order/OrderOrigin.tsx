import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Order, OrderSource } from './types';

const CHANNELS: Record<OrderSource, string> = {
  whatsapp: 'WhatsApp',
  messenger: 'Messenger',
  instagram: 'Instagram',
  shopee: 'Shopee',
  lazada: 'Lazada',
  website: 'Website',
};

/** The channel's own logo. Decorative: always shown beside its name. */
export function ChannelLogo({ channel, size = 24 }: { channel: OrderSource; size?: number }) {
  return (
    <Image
      src={`/images/integrations/${channel}.png`}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-[22%]"
    />
  );
}

/** A channel's logo and name on one line, for menus. */
export function ChannelOption({ channel, label }: { channel: OrderSource; label?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <ChannelLogo channel={channel} size={18} />
      <span className="truncate">{label ?? CHANNELS[channel]}</span>
    </span>
  );
}

// Orders typed on the WhatsApp order line don't say which Page the customer wrote to.
function pageLine(order: Pick<Order, 'source' | 'page_name'>) {
  if (order.page_name) return order.page_name;
  return !order.source || order.source === 'whatsapp' ? 'Typed by staff' : null;
}

/** Where an order came from: the channel, and the Page or number it came in on. */
export function OrderOrigin({ order, inline }: { order: Pick<Order, 'source' | 'page_name'>; inline?: boolean }) {
  const channel: OrderSource = order.source && order.source in CHANNELS ? order.source : 'whatsapp';
  const page = pageLine(order);
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <ChannelLogo channel={channel} size={inline ? 20 : 24} />
      <div className={cn('min-w-0', inline && 'flex items-center gap-2')}>
        <p className="text-sm font-medium text-foreground">{CHANNELS[channel]}</p>
        {page && (
          <p title={page} className="truncate text-xs text-muted-foreground">
            {page}
          </p>
        )}
      </div>
    </div>
  );
}
