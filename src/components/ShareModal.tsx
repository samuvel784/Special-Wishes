import { useState, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Download, 
  Share2, 
  MessageCircle, 
  Facebook, 
  Twitter,
  Check,
  ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';

interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shareUrl: string;
  title: string;
  recipientName: string;
}

const ShareModal = ({ open, onOpenChange, shareUrl, title, recipientName }: ShareModalProps) => {
  const [swiped, setSwiped] = useState(false);
  const [swipeProgress, setSwipeProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);

  useEffect(() => {
    if (!open) {
      setSwiped(false);
      setSwipeProgress(0);
      setIsDragging(false);
    }
  }, [open]);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    startXRef.current = clientX;
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !sliderRef.current || swiped) return;
    
    e.preventDefault();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const sliderWidth = sliderRef.current.offsetWidth;
    const diff = clientX - startXRef.current;
    
    // Only allow swiping right (positive diff)
    const progress = diff > 0 ? Math.min(100, (diff / sliderWidth) * 100) : 0;
    
    setSwipeProgress(progress);

    if (progress >= 100) {
      handleComplete();
    }
  };

  const handleEnd = () => {
    if (!swiped) {
      setIsDragging(false);
      setSwipeProgress(0);
    }
  };

  const handleComplete = async () => {
    setIsDragging(false);
    setSwiped(true);
    
    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard!');
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        toast.success('Link copied to clipboard!');
      }
    } catch {
      toast.error('Failed to copy link. Please copy manually.');
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById('share-qr-code');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 40;
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20);
        
        const link = document.createElement('a');
        link.download = `special-wish-${title.toLowerCase().replace(/\s+/g, '-')}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    };
    
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
    toast.success('QR Code downloaded!');
  };

  const shareToWhatsApp = () => {
    const text = `🎁 Special Wish for ${recipientName}!\n\n${title}\n\nOpen this link: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareToFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const shareToTwitter = () => {
    const text = `🎁 I created a special wish for ${recipientName}! Check it out:`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Special Wish for ${recipientName}`,
          text: title,
          url: shareUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Share failed:', err);
        }
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share Your Wish</DialogTitle>
          <DialogDescription>
            Share this special wish with {recipientName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* QR Code - Responsive size */}
          <div className="flex justify-center p-2 sm:p-4 bg-white rounded-xl border">
            <QRCodeSVG
              id="share-qr-code"
              value={shareUrl}
              size={Math.min(180, Math.max(120, typeof window !== 'undefined' ? window.innerWidth - 160 : 150))}
              level="M"
              includeMargin
              imageSettings={{
                src: '/heart.ico',
                height: 20,
                width: 20,
                excavate: true,
              }}
            />
          </div>

          {/* Download QR Button */}
          <Button 
            variant="outline" 
            className="w-full"
            onClick={handleDownloadQR}
          >
            <Download className="w-4 h-4 mr-2" />
            Download QR Code
          </Button>

          {/* Swipe to Copy */}
          <div className="space-y-2">
            <p className="text-sm text-center text-muted-foreground">
              {swiped ? 'Link copied!' : 'Swipe right to copy link'}
            </p>
            <div 
              ref={sliderRef}
              className="relative h-14 bg-muted rounded-full overflow-hidden cursor-grab active:cursor-grabbing select-none"
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
            >
              {/* Background Track */}
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-coral/20" />
              
              {/* Progress Fill */}
              <div 
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-coral transition-all duration-75"
                style={{ width: `${swipeProgress}%` }}
              />
              
              {/* Thumb */}
              <div 
                className="absolute top-1 bottom-1 w-12 bg-white rounded-full shadow-lg flex items-center justify-center transition-transform duration-75"
                style={{ 
                  left: `calc(${swipeProgress}% - 24px)`,
                  transform: `scale(${isDragging ? 1.1 : 1})`
                }}
              >
                {swiped ? (
                  <Check className="w-6 h-6 text-green-500" />
                ) : (
                  <ArrowRight className="w-6 h-6 text-primary" />
                )}
              </div>
              
              {/* Text Overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {!swiped && (
                  <span className="text-sm font-medium text-foreground/70">
                    ← Swipe to copy link
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Social Share Buttons */}
          <div className="grid grid-cols-4 gap-2">
            <Button
              variant="outline"
              className="flex flex-col h-auto py-3 gap-1"
              onClick={handleNativeShare}
            >
              <Share2 className="w-5 h-5" />
              <span className="text-xs">Share</span>
            </Button>
            <Button
              variant="outline"
              className="flex flex-col h-auto py-3 gap-1 hover:bg-green-50 hover:border-green-300"
              onClick={shareToWhatsApp}
            >
              <MessageCircle className="w-5 h-5 text-green-500" />
              <span className="text-xs">WhatsApp</span>
            </Button>
            <Button
              variant="outline"
              className="flex flex-col h-auto py-3 gap-1 hover:bg-blue-50 hover:border-blue-300"
              onClick={shareToFacebook}
            >
              <Facebook className="w-5 h-5 text-blue-600" />
              <span className="text-xs">Facebook</span>
            </Button>
            <Button
              variant="outline"
              className="flex flex-col h-auto py-3 gap-1 hover:bg-sky-50 hover:border-sky-300"
              onClick={shareToTwitter}
            >
              <Twitter className="w-5 h-5 text-sky-500" />
              <span className="text-xs">Twitter</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ShareModal;