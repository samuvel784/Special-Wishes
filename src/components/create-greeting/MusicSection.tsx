import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Music, Upload, X } from 'lucide-react';

interface MusicSectionProps {
  musicFile: File | null;
  handleMusicUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeMusicFile: () => void;
}

export function MusicSection({ musicFile, handleMusicUpload, removeMusicFile }: MusicSectionProps) {
  return (
    <>
      {/* Music Upload */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '250ms' }}>
        <Label className="text-sm sm:text-base font-medium flex items-center gap-2">
          <Music className="w-4 h-4 sm:w-5 sm:h-5" />
          Background Music 🎵
        </Label>
  
        {musicFile ? (
          <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-muted/50 rounded-lg sm:rounded-xl">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-coral rounded-full flex items-center justify-center shrink-0">
              <Music className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate text-sm sm:text-base">{musicFile.name}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {(musicFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={removeMusicFile}
              className="text-destructive hover:text-destructive/80 p-1 sm:p-2"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center p-5 sm:p-8 border-2 border-dashed border-primary/30 rounded-lg sm:rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-all duration-300 group">
            <Upload className="w-8 h-8 sm:w-10 sm:h-10 text-muted-foreground mb-2 sm:mb-3 group-hover:text-primary transition-colors" />
            <span className="text-sm sm:text-base font-medium text-muted-foreground group-hover:text-primary transition-colors text-center">
              Upload Music File
            </span>
            <span className="text-xs sm:text-sm text-muted-foreground mt-1 text-center">
              MP3, WAV, OGG (max 10MB)
            </span>
            <input
              type="file"
              accept="audio/*"
              onChange={handleMusicUpload}
              className="hidden"
            />
          </label>
        )}
  
        <p className="text-xs sm:text-sm text-muted-foreground">
          Music starts automatically when the envelope opens!
        </p>
      </div>
    </>
  );
}
