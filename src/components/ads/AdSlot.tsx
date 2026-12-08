import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { resolveAdUnit, type AdUnitId } from '@/config/ads';
import { buildAdFrameSrc, AD_IFRAME_SANDBOX } from './adDocument';
import { useAdFree } from './ad-free-context';

// One live instance per unit: guards against the same placement being mounted twice
// (e.g. accidental double render). React StrictMode's mount/unmount/mount is handled by the cleanup.
const claimed = new Map<AdUnitId, symbol>();
const LABEL_HEIGHT = 18;

interface AdSlotProps {
  unitId: AdUnitId;
  className?: string;
}

/**
 * Renders one Adsterra unit. Guarantees:
 *  - disabled/unconfigured unit  -> renders nothing
 *  - ad-free viewer              -> renders nothing: no iframe, no script, no live container
 *  - entitlement unknown         -> empty reserved box only (no script) so layout does not jump
 *  - ads allowed                 -> "Advertisement" label OUTSIDE the creative + sandboxed iframe of exact size
 *  - provider blocked/failed     -> slot collapses; the greeting page is unaffected
 */
export function AdSlot({ unitId, className }: AdSlotProps) {
  const unit = useMemo(() => resolveAdUnit(unitId), [unitId]);
  const { status, canShowAds } = useAdFree();
  const [duplicate, setDuplicate] = useState(false);
  const [failed, setFailed] = useState(false);
  const owner = useRef(Symbol(unitId));
  const nonce = useRef(Math.random().toString(36).slice(2, 12));
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!unit) return;
    const me = owner.current;
    const holder = claimed.get(unitId);
    if (holder && holder !== me) {
      console.warn(`[ads] "${unitId}" is already mounted; skipping the duplicate.`);
      setDuplicate(true);
      return;
    }
    claimed.set(unitId, me);
    return () => { if (claimed.get(unitId) === me) claimed.delete(unitId); };
  }, [unit, unitId]);

  useEffect(() => {
    if (!unit || !canShowAds) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { sw?: string; n?: string; ok?: boolean } | null;
      if (d && d.sw === 'ad' && d.n === nonce.current) setFailed(d.ok === false);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [unit, canShowAds]);

  const frameSrc = useMemo(() => (unit ? buildAdFrameSrc(unit, nonce.current) : ''), [unit]);

  if (!unit || duplicate || failed || status === 'active') return null;

  if (!canShowAds) {
    // status === 'loading': reserve the exact space, load nothing.
    return <div aria-hidden="true" data-ad-reserved={unitId} style={{ width: unit.width, height: unit.height + LABEL_HEIGHT, maxWidth: '100%' }} />;
  }

  return (
    <div className={cn('flex flex-col items-center', className)} data-ad-slot={unitId}>
      <span className="mb-1 block rounded bg-neutral-800 px-1.5 text-[10px] font-medium uppercase tracking-wider text-neutral-100" style={{ height: LABEL_HEIGHT - 4, lineHeight: `${LABEL_HEIGHT - 4}px` }}>
        Advertisement
      </span>
      <div className="max-w-full overflow-hidden rounded-md bg-muted/30" style={{ width: unit.width, height: unit.height }}>
        <iframe
          ref={frame}
          title={`Advertisement ${unit.width}x${unit.height}`}
          width={unit.width}
          height={unit.height}
          src={frameSrc}
          sandbox={AD_IFRAME_SANDBOX}
          loading="lazy"
          scrolling="no"
          style={{ border: 0, display: 'block', width: unit.width, height: unit.height, maxWidth: '100%' }}
        />
      </div>
    </div>
  );
}
