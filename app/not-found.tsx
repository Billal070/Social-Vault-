import Link from 'next/link';
import { ArrowLeft, Search, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sv-outline-variant bg-sv-surface-container text-sv-primary">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-widest text-sv-primary">
        Error 404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-sv-on-surface sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-sv-on-surface-variant">
        The page or product listing you requested could not be found. It may have moved or the URL
        may be incorrect.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to Homepage
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/catalog">
            <Search className="h-4 w-4" />
            Browse Catalog
          </Link>
        </Button>
      </div>
    </main>
  );
}
