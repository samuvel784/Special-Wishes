import { ImageIcon, Upload, X } from 'lucide-react';
import { Label } from '@/components/ui/label';

interface ImagesSectionProps {
  images: File[];
  imagePreview: string[];
  existingImages: string[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeImage: (index: number) => void;
}

export function ImagesSection({ images, imagePreview, existingImages, handleImageUpload, removeImage }: ImagesSectionProps) {
  return (
    <>
      {/* Images */}
      <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <Label className="text-sm sm:text-base font-medium flex items-center gap-2">
          <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          Upload Images 📸 (max 5) *
        </Label>
  
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-4">
          {imagePreview.map((img, index) => (
            <div key={index} className="relative aspect-square rounded-lg sm:rounded-xl overflow-hidden group shadow-lg">
              <img src={img} alt={`Upload ${index + 1}`} className="w-full h-full object-cover"/>
              <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 sm:top-2 sm:right-2 w-5 h-5 sm:w-7 sm:h-7 bg-destructive text-white rounded-full flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-lg"
              >
                <X className="w-3 h-3 sm:w-4 sm:h-4" />
              </button>
              <div className="absolute bottom-1 left-1 sm:bottom-2 sm:left-2 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full bg-black/50 text-white text-[10px] sm:text-xs">
                {index + 1}
              </div>
            </div>
          ))}
    
          {images.length + existingImages.length < 5 && (
            <label className="aspect-square rounded-lg sm:rounded-xl border-2 border-dashed border-primary/30 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all duration-300 group p-2">
              <Upload className="w-5 h-5 sm:w-8 sm:h-8 text-muted-foreground mb-1 sm:mb-2 group-hover:text-primary transition-colors" />
              <span className="text-[10px] sm:text-sm text-muted-foreground group-hover:text-primary transition-colors text-center">Add Photo</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          )}
        </div>
  
        <p className="text-xs sm:text-sm text-muted-foreground">
          Images will be shown in a beautiful Ken Burns slideshow
        </p>
      </div>
    </>
  );
}
