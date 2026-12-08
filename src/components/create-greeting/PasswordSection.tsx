import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { GreetingFormData } from './types';

interface PasswordSectionProps {
  formData: GreetingFormData;
  setFormData: Dispatch<SetStateAction<GreetingFormData>>;
  isEditing: boolean;
  hasExistingPassword: boolean;
  removePassword: boolean;
  setRemovePassword: Dispatch<SetStateAction<boolean>>;
}

export function PasswordSection({ formData, setFormData, isEditing, hasExistingPassword, removePassword, setRemovePassword }: PasswordSectionProps) {
  return (
    <>
      {/* Password Protection */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '350ms' }}>
        <Label htmlFor="password" className="text-sm sm:text-base font-medium flex items-center gap-2">
          <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
          Password Protection 🔐 (optional)
        </Label>
        <Input
          id="password"
          type="password"
          value={formData.password}
          onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
          placeholder={hasExistingPassword ? (removePassword ? 'Password will be removed when you save' : 'Leave blank to keep the current password') : 'Set a password for privacy'}
          className="mt-2 h-10 sm:h-11"
          disabled={removePassword}
          autoComplete="new-password"
              spellCheck={false}
        />
        <p className="text-xs sm:text-sm text-muted-foreground">
          Only people with the password can view your greeting. It is stored securely (hashed) and cannot be shown again.
        </p>
        {isEditing && hasExistingPassword && (
          <Button type="button" variant="outline" size="sm" onClick={() => { setRemovePassword((r) => !r); setFormData(prev => ({ ...prev, password: '' })); }} aria-pressed={removePassword}>
            {removePassword ? 'Keep the current password' : 'Remove password'}
          </Button>
        )}
      </div>
    </>
  );
}
