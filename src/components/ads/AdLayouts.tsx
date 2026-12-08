import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { DESKTOP_RAILS_QUERY } from '@/config/ads';
import { useMediaQuery } from '@/hooks/use-media-query';
import { AdSlot } from './AdSlot';
import { useAdFree } from './ad-free-context';

/**
 * Desktop: [300x250 | page content | 160x600]. Static (not sticky/floating), outside the content column,
 * so ads can never overlap the greeting, its images, animations or music controls.
 * Below 1200px the rails are not rendered at all (the content just fills the width).
 * The content wrapper keeps the same position in the tree at every size so resizing never remounts the page.
 */
export function AdRailsLayout({ children, className }: { children: ReactNode; className?: string }) {
  const isDesktop = useMediaQuery(DESKTOP_RAILS_QUERY);
  const { status } = useAdFree();
  const rails = isDesktop && status !== 'active';

  return (
    <div className={cn('w-full', rails && 'grid grid-cols-[300px_minmax(0,1fr)_160px] gap-6 px-4', className)}>
      <aside aria-label="Advertisement, left" className={cn('relative z-[60] justify-center pt-6', rails ? 'flex' : 'hidden')}>
        {rails && <AdSlot unitId="desktopLeft300x250" />}
      </aside>
      <div className="min-w-0">{children}</div>
      <aside aria-label="Advertisement, right" className={cn('relative z-[60] justify-center pt-6', rails ? 'flex' : 'hidden')}>
        {rails && <AdSlot unitId="desktopRight160x600" />}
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
