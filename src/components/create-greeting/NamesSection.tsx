import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Dispatch, SetStateAction } from 'react';
import type { GreetingFormData } from './types';

interface NamesSectionProps {
  formData: GreetingFormData;
  setFormData: Dispatch<SetStateAction<GreetingFormData>>;
}

export function NamesSection({ formData, setFormData }: NamesSectionProps) {
  return (
    <>
      {/* Names */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div>
            <Label htmlFor="senderName" className="text-sm sm:text-base font-medium">
              Your Name 💕 *
            </Label>
            <Input
              id="senderName"
              value={formData.senderName}
              onChange={(e) => setFormData(prev => ({ ...prev, senderName: e.target.value }))}
              placeholder="Your Name"
              className="mt-2 h-10 sm:h-11"
              required
            />
          </div>
          <div>
            <Label htmlFor="recipientName" className="text-sm sm:text-base font-medium">
              Recipient Name 💖 *
            </Label>
            <Input
              id="recipientName"
              value={formData.recipientName}
              onChange={(e) => setFormData(prev => ({ ...prev, recipientName: e.target.value }))}
              placeholder="Who is this for?"
              className="mt-2 h-10 sm:h-11"
              required
            />
          </div>
        </div>
      </div>
    </>
  );
}
