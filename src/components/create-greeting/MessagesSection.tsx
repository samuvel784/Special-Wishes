import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface MessagesSectionProps {
  messages: string[];
  addMessage: () => void;
  removeMessage: (index: number) => void;
  updateMessage: (index: number, value: string) => void;
}

export function MessagesSection({ messages, addMessage, removeMessage, updateMessage }: MessagesSectionProps) {
  return (
    <>
      {/* Messages */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '150ms' }}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <Label className="text-sm sm:text-base font-medium">
            Your Messages 💌 * (max 5)
          </Label>
          {messages.length < 5 && (
            <Button 
              type="button" 
              variant="ghost" 
              size="sm" 
              onClick={addMessage}
              className="text-primary hover:text-primary/80 text-xs sm:text-sm"
            >
              <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              Add
            </Button>
          )}
        </div>
  
        <div className="space-y-3 sm:space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className="relative group">
              <div className="flex items-start gap-2">
                <div className={cn(
                  "flex-shrink-0 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium",
                  "bg-gradient-to-br from-primary to-coral text-white"
                )}>
                  {index + 1}
                </div>
                <div className="flex-1">
                  <Textarea
                    value={msg}
                    onChange={(e) => updateMessage(index, e.target.value)}
                    placeholder={`Write your ${index === 0 ? 'heartfelt' : 'next'} message here...`}
                    className="min-h-[80px] sm:min-h-[100px] resize-none text-sm sm:text-base"
                    maxLength={500}
                  />
                  <div className="flex justify-end mt-1">
                    <span className={cn(
                      "text-xs",
                      msg.length >= 450 ? "text-amber-500" : "",
                      msg.length >= 500 ? "text-red-500 font-medium" : "text-muted-foreground"
                    )}>
                      {msg.length} / 500
                    </span>
                  </div>
                </div>
                {messages.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeMessage(index)}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive/80 p-1 sm:p-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
  
        <p className="text-xs sm:text-sm text-muted-foreground">
          Each message will animate separately with beautiful slide effects
        </p>
      </div>
    </>
  );
}
