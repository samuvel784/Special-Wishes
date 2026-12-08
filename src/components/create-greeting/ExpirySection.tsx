import { Button } from '@/components/ui/button';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Calendar } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface ExpirySectionProps {
  expiresAt: Date | undefined;
  setExpiresAt: (d: Date | undefined) => void;
}

export function ExpirySection({ expiresAt, setExpiresAt }: ExpirySectionProps) {
  return (
    <>
      {/* Expiry Date */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '300ms' }}>
        <Label className="text-sm sm:text-base font-medium flex items-center gap-2">
          <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
          Expiry Date 📅 *
        </Label>
  
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal h-10 sm:h-12 text-sm sm:text-base",
                !expiresAt && "text-muted-foreground"
              )}
            >
              <Calendar className="mr-2 h-4 w-4 shrink-0" />
              <span className="truncate">
                {expiresAt ? format(expiresAt, "PPP") : "Select expiry date"}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <CalendarComponent
              mode="single"
              selected={expiresAt}
              onSelect={setExpiresAt}
              disabled={(date) => date < new Date()}
              initialFocus
              className="p-3 pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
  
        <p className="text-xs sm:text-sm text-muted-foreground">
          The greeting link will no longer work after this date
        </p>
      </div>
    </>
  );
}
