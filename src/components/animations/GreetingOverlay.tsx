import { cn } from '@/lib/utils';
import type { AnimationProps } from './animationTypes';

type Props = Pick<AnimationProps, 'recipientName' | 'senderName' | 'title' | 'message'> & {
  /** Where the text sits inside the animation stage. */
  placement?: 'center' | 'bottom';
  className?: string;
};

/**
 * Foreground greeting text. Real DOM text (selectable, screen-reader friendly, wraps any language)
 * over a soft scrim for contrast. Long messages scroll instead of being clipped.
 */
export function GreetingOverlay({ recipientName, senderName, title, message, placement = 'center', className }: Props) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center px-4 text-center',
        placement === 'center' ? 'inset-y-0 justify-center' : 'bottom-0 justify-end pb-4 sm:pb-6',
        className,
      )}
    >
      <div className="max-h-full max-w-2xl rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.55),rgba(0,0,0,0.0)_72%)] px-4 py-6 sm:px-8">
        <p className="text-sm font-medium text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">For {recipientName}</p>
        <h2 className="mt-1 break-words font-display text-3xl font-bold leading-tight text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.85)] sm:text-5xl">
          {title}
        </h2>
        {message && (
          <p className="pointer-events-auto mx-auto mt-3 max-h-[28vh] max-w-xl overflow-y-auto whitespace-pre-line break-words text-base leading-relaxed text-white/95 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)] sm:text-lg">
            {message}
          </p>
        )}
        <p className="mt-3 font-display text-lg italic text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">With love, {senderName}</p>
      </div>
    </div>
  );
}
