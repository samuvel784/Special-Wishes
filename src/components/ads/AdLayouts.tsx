import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { DESKTOP_RAILS_QUERY } from '@/config/ads';
import { useMediaQuery } from '@/hooks/use-media-query';
import { AdSlot } from './AdSlot';
import { useAdFree } from './ad-free-context';

/**
 * Desktop: [160x600 | page content | 160x600]. Both long rails stick to the top of the viewport while the
 * page scrolls, so the sides stay covered all the way to the bottom and the content stays centred between
 * them. The left rail reuses the supplied right-side 160x600 key under a separate slot id (owner request).
 * Below 1200px the rails are not rendered at all (the content just fills the width).
 * The content wrapper keeps the same position in the tree at every size so resizing never remounts the page.
 *
 * `stickyTopClass` lets pages with a fixed/sticky header push the rails below it.
 */
export function AdRailsLayout({
  children,
  className,
  stickyTopClass = 'top-6',
}: {
  children: ReactNode;
  className?: string;
  stickyTopClass?: string;
}) {
  const isDesktop = useMediaQuery(DESKTOP_RAILS_QUERY);
  const { status } = useAdFree();
  const rails = isDesktop && status !== 'active';

  return (
    <div className={cn('w-full', rails && 'mx-auto grid max-w-[1440px] grid-cols-[160px_minmax(0,1fr)_160px] gap-6 px-4', className)}>
      <aside aria-label="Advertisement, left" className={cn('relative z-30 justify-center pt-6', rails ? 'flex' : 'hidden')}>
        {rails && (
          <div className={cn('sticky self-start', stickyTopClass)}>
            <AdSlot unitId="desktopLeft160x600" />
          </div>
        )}
      </aside>
      <div className="min-w-0">{children}</div>
      <aside aria-label="Advertisement, right" className={cn('relative z-30 justify-center pt-6', rails ? 'flex' : 'hidden')}>
        {rails && (
          <div className={cn('sticky self-start', stickyTopClass)}>
            <AdSlot unitId="desktopRight160x600" />
          </div>
        )}
      </aside>
    </div>
  );
}

/** 320x50 for non-desktop widths, in normal flow (never sticky), outside the editor controls. */
export function MobileAdBanner({ className }: { className?: string }) {
  const isDesktop = useMediaQuery(DESKTOP_RAILS_QUERY);
  const { status } = useAdFree();
  // An ad-free viewer should not see even the reserved strip.
  if (isDesktop || status === 'active') return null;
  return (
    <div className={cn('mx-auto flex w-full justify-center py-2', className)}>
      <AdSlot unitId="mobile320x50" />
    </div>
  );
}
