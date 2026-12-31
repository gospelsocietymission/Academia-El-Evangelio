import { TmiPhotoItem } from '../types/tmiReport';

export const createUid = (prefix = 'id'): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function drawToCompressedJpeg(
  source: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  const natW = source.naturalWidth || source.width || 800;
  const natH = source.naturalHeight || source.height || 600;

  let targetW = natW;
  let targetH = natH;

  if (targetW > maxWidth) {
    const ratio = maxWidth / targetW;
    targetW = maxWidth;
    targetH = Math.round(targetH * ratio);
  }
  if (targetH > maxHeight) {
    const ratio = maxHeight / targetH;
    targetH = maxHeight;
    targetW = Math.round(targetW * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetW));
  canvas.height = Math.max(1, Math.round(targetH));

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen en el navegador.');
  }

  // White background avoids black transparency when converting PNG/WebP to JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width: canvas.width,
    height: canvas.height,
  };
}

export function compressImageFile(
  file: File,
  options?: { maxWidth?: number; maxHeight?: number; quality?: number }
): Promise<TmiPhotoItem> {
  const maxWidth = options?.maxWidth ?? 1100;
  const maxHeight = options?.maxHeight ?? 1100;
  const quality = options?.quality ?? 0.8;

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const result = drawToCompressedJpeg(img, maxWidth, maxHeight, quality);
        URL.revokeObjectURL(objectUrl);
        resolve({
          id: createUid('photo'),
          dataUrl: result.dataUrl,
          width: result.width,
          height: result.height,
          caption: '',
          fileName: file.name,
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`No se pudo cargar la imagen "${file.name}".`));
    };

    img.src = objectUrl;
  });
}

export function urlToCompressedJpeg(
  url: string,
  options?: { maxWidth?: number; maxHeight?: number; quality?: number }
): Promise<{ dataUrl: string; width: number; height: number }> {
  const maxWidth = options?.maxWidth ?? 480;
  const maxHeight = options?.maxHeight ?? 600;
  const quality = options?.quality ?? 0.84;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        resolve(drawToCompressedJpeg(img, maxWidth, maxHeight, quality));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error(`No se pudo cargar la imagen desde ${url}`));
    };

    img.src = url;
  });
}

export function estimateBytes(str: string): number {
  return new Blob([str]).size;
}
