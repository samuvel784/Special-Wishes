import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Dispatch, SetStateAction } from 'react';
import type { GreetingFormData } from './types';

interface TitleSectionProps {
  formData: GreetingFormData;
  setFormData: Dispatch<SetStateAction<GreetingFormData>>;
}

export function TitleSection({ formData, setFormData }: TitleSectionProps) {
  return (
    <>
      {/* Title */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up">
        <div>
          <Label htmlFor="title" className="text-sm sm:text-base font-medium">
            Greeting Title ✨
          </Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Enter a beautiful title..."
            className="mt-2 h-10 sm:h-12 text-base sm:text-lg"
          />
        </div>
      </div>
    </>
  );
}
