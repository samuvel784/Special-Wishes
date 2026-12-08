import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';

interface SubmitSectionProps {
  isSubmitting: boolean;
  /** What will pay for this creation (free / plan / tokens), or that editing is free. */
  hint?: string;
}

export function SubmitSection({ isSubmitting, hint }: SubmitSectionProps) {
  return (
    <>
      {/* Submit Button - Full Width */}
      <div className="animate-fade-up" style={{ animationDelay: '400ms' }}>
        <Button
          type="submit"
          variant="gradient"
          size="xl"
          className="w-full shadow-xl text-base sm:text-lg py-4 sm:py-5"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Creating Magic...</span>
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Generate Shareable Link</span>
            </span>
          )}
        </Button>
        {hint && <p className="mt-2 text-center text-xs sm:text-sm text-muted-foreground" data-testid="submit-hint">{hint}</p>}
      </div>
    </>
  );
}
