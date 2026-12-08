import { useRef, useState } from 'react';
import { BadgeCheck, Clock, Coins, Megaphone, ShieldOff } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAdFree } from './ad-free-context';

interface Props {
  tokens: number;
  onTokensChange: (next: number) => void;
}

const fmt = (iso: string) =>
  // dateStyle/timeStyle cannot be combined with timeZoneName (throws), so spell the parts out.
  new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(iso));

const ERRORS: Record<string, string> = {
  insufficient_tokens: 'You do not have enough tokens for this. Buy more tokens and try again.',
  ad_free_not_configured: 'Ad-free access is not available yet.',
  not_authenticated: 'Please sign in again.',
  profile_not_found: 'We could not find your account. Please sign in again.',
};

/**
 * Spend existing tokens on temporary ad-free access. Cost and duration are displayed from the server
 * (they are not editable here) and the actual charge happens inside the redeem_ad_free RPC.
 */
export function AdFreeSection({ tokens, onTokensChange }: Props) {
  const { status, expiresAt, configured, tokenCost, durationDays, refresh } = useAdFree();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // One key per confirmation dialog: a double-click or a retry of the same confirmation can never charge twice.
  const keyRef = useRef<string | null>(null);

  const active = status === 'active';
  const loading = status === 'loading';
  const enough = tokenCost != null && tokens >= tokenCost;
  const canRedeem = configured && enough && !busy && !loading;

  const askConfirm = () => { keyRef.current = crypto.randomUUID(); setOpen(true); };

  const redeem = async () => {
    if (!keyRef.current || busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('redeem_ad_free', { p_idempotency_key: keyRef.current });
      if (error) {
        const code = Object.keys(ERRORS).find((k) => (error.message || '').includes(k));
        toast.error(code ? ERRORS[code] : 'Could not redeem right now. You have not been charged. Please try again.');
        return;
      }
      const result = data as { balance?: number; expires_at?: string; replayed?: boolean };
      if (typeof result.balance === 'number') onTokensChange(result.balance);
      await refresh();
      keyRef.current = null;
      toast.success(result.replayed ? 'Already applied. You were not charged again.' : 'Ad-free access activated.');
    } catch {
      toast.error('Network problem. You have not been charged. Please try again.');
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  return (
    <section aria-labelledby="adfree-heading" className="space-y-3">
      <h3 id="adfree-heading" className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <ShieldOff className="h-4 w-4" aria-hidden="true" /> Ad-Free Access
      </h3>

      <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/5 to-coral/5 p-4">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="flex items-center gap-1 text-muted-foreground"><Coins className="h-3.5 w-3.5" aria-hidden="true" /> Token balance</dt>
            <dd className="text-xl font-bold text-primary" data-testid="adfree-balance">{tokens}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-muted-foreground"><Megaphone className="h-3.5 w-3.5" aria-hidden="true" /> Advertisements</dt>
            <dd className="font-semibold" data-testid="adfree-status">
              {loading ? 'Checking…' : active ? (
                <span className="inline-flex items-center gap-1 text-emerald-700"><BadgeCheck className="h-4 w-4" aria-hidden="true" /> Ad-free active</span>
              ) : 'Ads are shown'}
            </dd>
          </div>
          {active && expiresAt && (
            <div className="col-span-2">
              <dt className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> Ad-free until</dt>
              <dd className="font-medium" data-testid="adfree-expiry">{fmt(expiresAt)}</dd>
            </div>
          )}
        </dl>

        <div className="mt-3 border-t border-primary/10 pt-3 text-sm">
          {configured ? (
            <p className="text-muted-foreground" data-testid="adfree-offer">
              <strong className="text-foreground">{tokenCost} tokens</strong> for <strong className="text-foreground">{durationDays} day{durationDays === 1 ? '' : 's'}</strong> without advertisements.
              {active && ' Redeeming again adds the time on top of your current ad-free period.'}
            </p>
          ) : (
            <p className="text-muted-foreground" data-testid="adfree-unavailable">Ad-free access is not available yet. Check back soon.</p>
          )}
        </div>

        <Button type="button" variant="gradient" className="mt-4 w-full" disabled={!canRedeem} onClick={askConfirm}>
          {active ? 'Extend ad-free access' : 'Go ad-free with tokens'}
        </Button>
        {configured && !enough && !loading && (
          <p className="mt-2 text-xs text-muted-foreground">You need {tokenCost! - tokens} more token{tokenCost! - tokens === 1 ? '' : 's'}. Use “Buy Tokens” above.</p>
        )}
      </div>

      <AlertDialog open={open} onOpenChange={(o) => { if (!busy) setOpen(o); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Spend {tokenCost} tokens?</AlertDialogTitle>
            <AlertDialogDescription>
              This turns off advertisements for {durationDays} day{durationDays === 1 ? '' : 's'}. Your balance goes from {tokens} to {tokens - (tokenCost ?? 0)} tokens.
              {active ? ' The time is added after your current ad-free period.' : ''} Tokens spent are not refundable.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-[hsl(350_82%_42%)] text-white hover:bg-[hsl(350_82%_36%)]" disabled={busy} onClick={(e) => { e.preventDefault(); void redeem(); }}>
              {busy ? 'Working…' : `Spend ${tokenCost} tokens`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
