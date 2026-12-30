import { Store } from 'lucide-react';
import { cn } from '@/lib/utils';

// Marks an order (or its customer) as CleanMe's. LUNAA's own orders carry no mark.
export function CleanMeBadge({ label = 'CleanMe', className }: { label?: string; className?: string }) {
  return (
    <span
      title="Sold by CleanMe, not LUNAA. Counted separately and in none of LUNAA's figures."
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-teal-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white',
        className
      )}
    >
      <Store className="h-3 w-3" />
      {label}
    </span>
  );
}
