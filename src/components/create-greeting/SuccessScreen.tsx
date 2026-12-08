import { Button } from '@/components/ui/button';
import { Check, Copy, Mail, MessageCircle, Send, SendHorizontal } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';

interface SuccessScreenProps {
  expiresAt: Date | undefined;
  generatedLink: string;
  copied: boolean;
  shareUrls: { whatsapp: string; telegram: string; email: string };
  handleCopyLink: () => void;
  handleNativeShare: () => void;
  onBack: () => void;
  /** Set when this greeting answers another one: who it is for (the original sender). */
  replyToName?: string;
}

export function SuccessScreen({ expiresAt, generatedLink, copied, shareUrls, handleCopyLink, handleNativeShare, onBack, replyToName }: SuccessScreenProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 py-6 px-3 sm:py-8 sm:px-4 flex items-center justify-center">
      <div className="max-w-md w-full glass-card rounded-2xl p-5 sm:p-8 text-center space-y-5 sm:space-y-6 animate-fade-up">
        <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-gradient-to-br from-primary to-coral rounded-full flex items-center justify-center">
          <Check className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
        </div>
      
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-foreground mb-2">
            Your Greeting is Ready! 🎉
          </h2>
          {replyToName && (
            <p className="mb-2 text-sm font-medium text-foreground" data-testid="reply-share-hint">
              Share this link with {replyToName} so it reaches them. Special Wishes does not send it for you.
            </p>
          )}
          <p className="text-sm sm:text-base text-muted-foreground">
            Share this unique link with your loved one
          </p>
        </div>

        <div className="bg-muted/50 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Input
            value={generatedLink}
            readOnly
            className="flex-1 bg-transparent border-0 text-center font-mono text-xs sm:text-sm"
          />
          <Button
            onClick={handleCopyLink}
            variant="gradient"
            size="sm"
            className="w-full sm:w-auto shrink-0"
          >
            {copied ? (
              <span className="flex items-center gap-2">
                <Check className="w-4 h-4" />
                Copied!
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Copy className="w-4 h-4" />
                Copy Link
              </span>
            )}
          </Button>
        </div>

        <div className="text-sm text-muted-foreground">
          <p>Expires on: {expiresAt && format(expiresAt, 'PPP')}</p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">
            Share your creation with loved ones!
          </p>

          <div className="flex justify-center gap-3 flex-wrap">
            <Button
              size="icon"
              variant="outline"
              onClick={handleNativeShare}
              title="Share"
            >
              <Send className="w-5 h-5" />
            </Button>

            <Button
              size="icon"
              variant="outline"
              onClick={() => window.open(shareUrls.email, "_blank", "noopener,noreferrer")}
              title="Share via Email"
            >
              <Mail className="w-5 h-5" />
            </Button>

            <Button
              size="icon"
              variant="outline"
              onClick={() => window.open(shareUrls.whatsapp, "_blank", "noopener,noreferrer")}
              title="Share via WhatsApp"
            >
              <MessageCircle className="w-5 h-5 text-green-500" />
            </Button>

            <Button
              size="icon"
              variant="outline"
              onClick={() => window.open(shareUrls.telegram, "_blank", "noopener,noreferrer")}
              title="Share via Telegram"
            >
              <SendHorizontal className="w-5 h-5 text-sky-500" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onBack}
            >
              Create Another
            </Button>

            <Button
              variant="gradient"
              className="flex-1"
              onClick={() => window.open(generatedLink, "_blank", "noopener,noreferrer")}
            >
              Preview
            </Button>
          </div>

          <p className="text-xs text-red-600 font-semibold">
            NOTE: This link cannot be recovered if it is lost, so please save it somewhere safe or share it quickly.
          </p>
        </div>
      </div>
    </div>
  );
}
