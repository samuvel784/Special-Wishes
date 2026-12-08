import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Heart, Send } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks';
import { Button } from '@/components/ui/button';
import { occasions } from '@/types/greeting';
import { REPLY_CODE_RE, loadReplyContext, setAfterAuth } from '@/lib/replyApi';

/**
 * Entry point for "Send a Greeting Back". Signed-in people go straight into the creation flow; signed-out people get one
 * clear step (Google sign-in) and are brought back here afterwards, so nothing they were doing is lost.
 * Deliberately has no advertisements, like the other sign-in pages.
 */
const ReplyLanding = () => {
  const { code = '' } = useParams<{ code: string }>();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ctx = REPLY_CODE_RE.test(code) ? loadReplyContext(code) : null;

  useEffect(() => { document.title = 'Send a Greeting Back · Special Wishes'; }, []);

  if (!REPLY_CODE_RE.test(code)) return <Navigate to="/" replace />;
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" /></div>;
  }
  if (user) {
    // Only an occasion that really exists may be suggested; anything else falls back to the general one.
    const occ = occasions.find((o) => o.id === ctx?.occasion)?.id ?? 'general';
    return <Navigate to={`/?occasion=${occ}&reply=${code}`} replace />;
  }

  const who = ctx?.senderName?.trim() || 'your friend';
  const signIn = async () => {
    setBusy(true);
    setError('');
    setAfterAuth(`/reply/${code}`);
    const { error: authError } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (authError) { setError('Sign-in could not start. Please try again.'); setBusy(false); }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-cream to-champagne/30 px-4 py-10">
      <section aria-labelledby="reply-heading" className="w-full max-w-md rounded-3xl border border-border bg-white/90 dark:bg-slate-900/80 p-6 text-center shadow-elevated sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-coral text-white">
          <Heart className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 id="reply-heading" className="font-display text-2xl font-bold sm:text-3xl">Send a greeting back to {who}</h1>
        <p className="mt-3 text-muted-foreground">
          Make a greeting of your own with photos, a message and an animation, then share the link with {who}.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Every account gets a free daily creation. You never need an account just to view a greeting.</p>
        <Button type="button" variant="gradient" size="lg" className="mt-6 w-full" onClick={signIn} disabled={busy}>
          <Send aria-hidden="true" /> {busy ? 'Opening Google…' : 'Continue with Google'}
        </Button>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <Link to="/" className="mt-5 inline-block text-sm font-medium text-primary underline underline-offset-2">No thanks, take me to Special Wishes</Link>
      </section>
    </main>
  );
};
export default ReplyLanding;
