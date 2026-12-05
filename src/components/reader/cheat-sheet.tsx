import { ChevronDown, Zap } from 'lucide-react';
import { Markdown } from '@/components/common/markdown';

export function CheatSheet({ source }: { source: string }) {
  return (
    <details className="group rounded-2xl border border-border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
          <Zap className="size-4" aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="block font-display font-semibold">Cheat sheet</span>
          <span className="block text-[13px] text-muted-foreground">One-line answers for last-minute revision</span>
        </span>
        <ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-border px-5 py-5">
        <Markdown source={source} />
      </div>
    </details>
  );
}
