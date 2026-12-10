// Shared helpers for global photo upload, compression, zoom/pan, and clock dial shapes

export const PHOTO_CUSTOMIZABLE_CATEGORIES = new Set([
  'acrylic-photos',
  'aluminium-framed-acrylic',
  'backlit-frames',
  'canvas-prints',
  'wall-clocks',
  'photobooks',
  'fridge-magnets',
  'photo-stands',
  'keychains',
  'luggage-tags',
  'car-dashboard',
  'mugs-coasters',
  'frames',
  'bespoke frames',
]);

export function isPhotoCustomizableProduct(category?: string, title?: string): boolean {
  if (!category) return false;
  const norm = category.toLowerCase().trim();
  if (norm === 'toys' || norm === 'nameplates') return false;
  if (PHOTO_CUSTOMIZABLE_CATEGORIES.has(norm)) return true;
  if (title && title.toLowerCase().includes('clock')) return true;
  return false;
}

export function isClockItem(category?: string, title?: string): boolean {
  if (category?.toLowerCase() === 'wall-clocks') return true;
  if (title && title.toLowerCase().includes('clock')) return true;
  return false;
}

export type ClockShapeType =
  | 'circle'
  | 'heart'
  | 'leaf'
  | 'square-round'
  | 'floral'
  | 'curved'
  | 'symmetrical'
  | 'square';

export function detectClockShape(titleOrId: string): ClockShapeType {
  const s = titleOrId.toLowerCase();
  if (s.includes('heart')) return 'heart';
  if (s.includes('leaf')) return 'leaf';
  if (s.includes('floral')) return 'floral';
  if (s.includes('curved')) return 'curved';
  if (s.includes('symmetrical')) return 'symmetrical';
  if (s.includes('square round') || s.includes('square-round') || s.includes('wall-clock-2')) return 'square-round';
  if (s.includes('circle')) return 'circle';
  return 'square';
}

/**
 * Compresses an uploaded image File to a crisp JPEG data URL (max 900px edge)
 * so it stores reliably inside localStorage and updates instantaneously across all products.
 */
export function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.86
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
