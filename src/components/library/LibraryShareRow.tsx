import { useState } from 'react';
import { Check, Copy, Mail, MessageCircle, Share2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { copyText } from '@/lib/clipboard';

interface Props {
  url: string;
  title: string;
  className?: string;
}

/** Share controls for the read-only library. Nothing here creates or mutates a greeting. */
export function LibraryShareRow({ url, title, className }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const ok = await copyText(url);
    if (!ok) {
      toast.error('Could not copy the link. Please copy it from the address bar.');
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
    toast.success('Link copied');
  };

  const text = `${title} — a ready-to-share greeting from Special Wishes`;
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);

  const nativeShare = async () => {
    if (!navigator.share) {
      toast.error('Sharing is not supported on this device. Copy the link instead.');
      return;
    }
    try {
      await navigator.share({ title, text, url });
    } catch {
      /* dismissed by the user: nothing to report */
    }
  };

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="gradient" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? 'Copied' : 'Copy link'}
        </Button>
        <Button type="button" size="sm" variant="outline" asChild>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" /> WhatsApp
          </a>
        </Button>
        <Button type="button" size="sm" variant="outline" asChild>
          <a href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`} target="_blank" rel="noopener noreferrer">
            <Send aria-hidden="true" /> Telegram
          </a>
        </Button>
        <Button type="button" size="sm" variant="outline" asChild>
          <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n${url}`)}`}>
            <Mail aria-hidden="true" /> Email
          </a>
        </Button>
        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <Button type="button" size="sm" variant="ghost" onClick={nativeShare}>
            <Share2 aria-hidden="true" /> More
          </Button>
        )}
      </div>
    </div>
  );
}
