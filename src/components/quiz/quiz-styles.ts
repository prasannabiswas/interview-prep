import { cn } from '@/lib/utils';

export const panel = 'border-border bg-card rounded-[20px] border';

export const pill = (on: boolean) =>
  cn(
    'h-11 rounded-full border px-[18px] text-sm font-medium transition-colors',
    on ? 'border-foreground bg-foreground text-background' : 'border-border bg-transparent text-foreground hover:bg-accent'
  );
