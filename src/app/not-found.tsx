import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { LogoMark } from '@/components/layout/logo';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <LogoMark />
      <h1 className="font-display text-3xl font-bold">Page not found</h1>
      <p className="text-muted-foreground">That page isn’t in the deck. Head back to the overview and pick a subject.</p>
      <Button asChild size="lg">
        <Link href="/">Go to overview</Link>
      </Button>
    </main>
  );
}
