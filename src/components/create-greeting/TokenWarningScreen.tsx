import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';
import { formatReset } from '@/lib/quota';

interface TokenWarningScreenProps {
  onBack: () => void;
  onClose: () => void;
  /** ISO time of the next 3:00 AM IST free-creation reset (from the server), when known. */
  nextResetAt?: string;
}

export function TokenWarningScreen({ onBack, onClose, nextResetAt }: TokenWarningScreenProps) {
  const navigate = useNavigate();
  const reset = nextResetAt ? formatReset(nextResetAt) : null;
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 py-4 px-3 sm:py-8 sm:px-4 flex items-center justify-center">
      <div className="max-w-md w-full glass-card rounded-2xl p-6 sm:p-8 text-center animate-fade-up">
        <div className="w-16 h-16 mx-auto mb-5 bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-400/20 dark:to-amber-500/10 rounded-full flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-amber-600 dark:text-amber-300" />
        </div>
      
        <h2 className="text-xl sm:text-2xl font-display font-bold text-foreground mb-3">
          No creations available right now
        </h2>

        <p className="text-muted-foreground mb-4 text-sm sm:text-base leading-relaxed">
          You have used today&apos;s free creation and have no plan allowance or tokens left to use.
          Editing your existing greetings is still free.
        </p>

        {reset && (
          <div className="bg-amber-50/50 dark:bg-amber-400/10 border border-transparent dark:border-amber-400/20 rounded-xl p-4 mb-6" data-testid="next-reset">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
              Your next free creation unlocks at {reset.ist}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300/80 mt-1">({reset.local} in your time zone)</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <Button
            onClick={() => navigate('/premium')}
            variant="gradient"
            className="w-full py-3"
          >
            Get tokens or a plan
          </Button>
        
          <Button
            onClick={() => {
              onClose();
              onBack();
            }}
            variant="outline"
            className="w-full"
          >
            Maybe Later
          </Button>
        </div>
      </div>
    </div>
  );
}
