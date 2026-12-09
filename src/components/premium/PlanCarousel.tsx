import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';

interface PlanCarouselProps {
  children: ReactNode[];
  labels: string[];
  ariaLabel: string;
}

/**
 * Centre-mode price carousel: the active card is sharp and interactive, the neighbours are blurred
 * and faded on both sides. Move with the arrows, a drag/swipe, or the dots. Inactive slides are
 * `inert`, so nobody can click a blurred Buy button by accident.
 */
export function PlanCarousel({ children, labels, ariaLabel }: PlanCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0);

  const onSelect = useCallback((carousel: CarouselApi) => {
    if (carousel) setActive(carousel.selectedScrollSnap());
  }, []);

  useEffect(() => {
    if (!api) return;
    onSelect(api);
    api.on('select', onSelect);
    api.on('reInit', onSelect);
    return () => {
      api.off('select', onSelect);
      api.off('reInit', onSelect);
    };
  }, [api, onSelect]);

  const setSlideRef = (index: number) => (el: HTMLDivElement | null) => {
    if (el) (el as HTMLDivElement & { inert: boolean }).inert = index !== active;
  };

  return (
    <div className="relative mx-auto w-full max-w-4xl">
      <Carousel
        opts={{ align: 'center', loop: true, containScroll: false }}
        setApi={setApi}
        aria-label={ariaLabel}
        className="px-2 sm:px-10"
      >
        <CarouselContent className="items-stretch">
          {children.map((child, index) => (
            <CarouselItem key={labels[index] ?? index} className="basis-[78%] py-2 sm:basis-[54%] lg:basis-[44%]">
              <div
                ref={setSlideRef(index)}
                aria-hidden={index !== active}
                className={cn(
                  'h-full transition-all duration-300 ease-out',
                  index === active
                    ? 'scale-100 opacity-100'
                    : 'pointer-events-none scale-90 opacity-35 blur-[2px]',
                )}
              >
                {child}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        <CarouselPrevious
          aria-label="Previous plan"
          className="left-0 top-1/2 h-10 w-10 border-white/20 bg-black/50 text-white backdrop-blur hover:bg-black/70 sm:-left-3"
        />
        <CarouselNext
          aria-label="Next plan"
          className="right-0 top-1/2 h-10 w-10 border-white/20 bg-black/50 text-white backdrop-blur hover:bg-black/70 sm:-right-3"
        />
      </Carousel>

      {children.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2" aria-label={`${ariaLabel} pages`}>
          {children.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-current={index === active ? 'true' : undefined}
              aria-label={`Show ${labels[index] ?? `item ${index + 1}`}`}
              onClick={() => api?.scrollTo(index)}
              className={cn(
                'h-2 rounded-full transition-all',
                index === active ? 'w-6 bg-white' : 'w-2 bg-white/35 hover:bg-white/60',
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
