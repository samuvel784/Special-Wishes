import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** Friendly "this greeting no longer exists" body used by the read-only library pages. */
export function NotFoundBody() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 px-4 py-16">
      <div className="glass-card mx-auto max-w-md rounded-2xl p-8 text-center">
        <span aria-hidden="true" className="text-4xl">💌</span>
        <h1 className="mt-3 font-display text-2xl font-bold">Greeting not found</h1>
        <p className="mt-2 text-muted-foreground">
          This ready-to-share greeting may have been renamed or removed. There are plenty more to browse.
        </p>
        <Link
          to="/ready-to-share"
          className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-coral px-5 text-sm font-semibold text-white shadow hover:opacity-95"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the library
        </Link>
      </div>
    </div>
  );
}
