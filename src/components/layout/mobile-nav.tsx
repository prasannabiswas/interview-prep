'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

/** Opens the subject sidebar as a sheet below the lg breakpoint; any navigation closes it. */
export function MobileNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <Sheet open={open} onOpenChange={(next) => setOpenOn(next ? pathname : null)}>
      <SheetTrigger
        aria-label="Open subjects"
        className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card hover:bg-accent lg:hidden"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="bg-background p-0">
        <div className="border-b border-border px-5 py-4 pr-16">
          <SheetTitle>Subjects</SheetTitle>
          <SheetDescription>Pick a subject to study</SheetDescription>
        </div>
        <div className="flex-1 scrollbar-thin overflow-y-auto px-4 pb-6">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
