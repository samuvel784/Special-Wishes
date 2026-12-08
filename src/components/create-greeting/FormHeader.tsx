import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Occasion } from '@/types/greeting';

interface FormHeaderProps {
  isEditing: boolean;
  currentOccasion?: Occasion;
  onBack: () => void;
}

export function FormHeader({ isEditing, currentOccasion, onBack }: FormHeaderProps) {
  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-2 sm:gap-4 mb-6 sm:mb-8">
        <Button variant="ghost" onClick={onBack} className="group shrink-0 px-2 sm:px-4">
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-2 group-hover:-translate-x-1 transition-transform" />
          <span className="hidden sm:inline">Back</span>
        </Button>
        <div className="flex-1 text-center">
          <span className="text-3xl sm:text-4xl">{currentOccasion?.icon ?? '✨'}</span>
          <h2 className="text-lg sm:text-2xl font-display font-bold text-foreground mt-1 sm:mt-2">
            {isEditing
              ? 'Edit Greeting'
              : currentOccasion
                ? `Create ${currentOccasion.name} Greeting`
                : 'Create a Greeting'}
          </h2>
        </div>
        <div className="w-10 sm:w-20" />
      </div>
    </>
  );
}
