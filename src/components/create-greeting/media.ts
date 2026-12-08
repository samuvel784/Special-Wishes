/**
 * Pure helpers for the greeting editor's media pickers. Extracted from CreateGreetingForm so the
 * component only wires state, and so the rules can be unit-tested without a DOM.
 */

export const MAX_IMAGES = 5;
export const MAX_IMAGE_MB = 3;
export const MAX_MUSIC_MB = 10;

export interface FilePartition {
  valid: File[];
  errors: string[];
}

/** Splits a picked file list into acceptable images and human-readable errors. Does not touch state. */
export function partitionImageFiles(files: FileList | File[], currentTotal: number, max = MAX_IMAGES): FilePartition {
  const list = Array.from(files);
  const valid: File[] = [];
  const errors: string[] = [];

  for (const file of list) {
    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > MAX_IMAGE_MB) {
      errors.push(`"${file.name}" exceeds ${MAX_IMAGE_MB}MB and will not be uploaded.`);
      continue;
    }
    if (!file.type.startsWith('image/')) {
      errors.push(`"${file.name}" is not a valid image file.`);
      continue;
    }
    valid.push(file);
  }

  if (valid.length > 0 && currentTotal + valid.length > max) {
    errors.push(`Maximum ${max} images allowed`);
    return { valid: [], errors };
  }

  return { valid, errors };
}

/** Reads picked images as data URLs (previews only; the files are uploaded on submit). */
export function readImagePreviews(files: File[]): Promise<string[]> {
  return Promise.all(
    files.map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => reject(reader.error ?? new Error('Could not read image'));
          reader.readAsDataURL(file);
        }),
    ),
  );
}

/** Returns an error message for an unacceptable music file, or null when it is fine. */
export function validateMusicFile(file: File): string | null {
  if (!file.type || !file.type.startsWith('audio/')) return 'Please upload a valid audio file';
  if (file.size > MAX_MUSIC_MB * 1024 * 1024) return `Music file must be less than ${MAX_MUSIC_MB}MB`;
  return null;
}
