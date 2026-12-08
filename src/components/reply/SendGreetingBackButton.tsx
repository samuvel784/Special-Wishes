import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { REPLY_CODE_RE, recordReplyEvent, saveReplyContext, type ReplyPlacement } from '@/lib/replyApi';

interface Props {
  /** The PUBLIC share code of the greeting being answered. */
  code: string;
  occasion?: string;
  senderName?: string;
  placement: ReplyPlacement;
  className?: string;
}

/**
 * "Send a Greeting Back": starts a brand-new greeting for the person who sent this one. It never touches the original:
 * it only navigates to /reply/<code>, where the normal creation flow (with its normal allowance/token rules) takes over.
 * Reusable on any public greeting page (including the future static library).
 */
export function SendGreetingBackButton({ code, occasion, senderName, placement, className }: Props) {
  const navigate = useNavigate();
  const valid = REPLY_CODE_RE.test(code);

  useEffect(() => {
    if (!valid) return;
    saveReplyContext({ code, occasion, senderName });
    recordReplyEvent('impression', code, placement);
  }, [valid, code, occasion, senderName, placement]);

  if (!valid) return null;
  return (
    <div className={cn('flex flex-col items-center gap-1.5', className)} data-testid="send-greeting-back">
      <Button
        type="button"
        variant="gradient"
        size="lg"
        className="rounded-full px-8 text-base font-bold shadow-lg"
        onClick={() => {
          recordReplyEvent('click', code, placement);
          navigate(`/reply/${code}`);
        }}
      >
        <Send aria-hidden="true" /> Send a Greeting Back
      </Button>
      <p className="rounded-full bg-neutral-900/80 px-3 py-1 text-xs font-medium text-white">
        {senderName ? `Make one for ${senderName} in a minute.` : 'Make one in a minute.'}
      </p>
    </div>
  );
}
