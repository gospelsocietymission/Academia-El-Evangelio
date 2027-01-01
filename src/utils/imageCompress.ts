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

/**
 * Estimates actual binary byte size of a base64 data URL.
 */
export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/**
 * Compresses receipt/invoice photographs aggressively while keeping text/totals crisp.
 * Targets <= ~85 KB per receipt via adaptive JPEG quality and optional high-contrast grayscale.
 */
export function compressReceiptImage(
  file: File,
  options?: {
    maxDimension?: number;
    targetMaxBytes?: number;
    grayscale?: boolean;
  }
): Promise<TmiPhotoItem> {
  const maxDimension = options?.maxDimension ?? 920;
  const targetMaxBytes = options?.targetMaxBytes ?? 85 * 1024;
  const grayscale = options?.grayscale ?? true;

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width || 800;
        const natH = img.naturalHeight || img.height || 1000;

        let targetW = natW;
        let targetH = natH;
        const longest = Math.max(targetW, targetH);
        if (longest > maxDimension) {
          const ratio = maxDimension / longest;
          targetW = Math.round(targetW * ratio);
          targetH = Math.round(targetH * ratio);
        }

        const renderAttempt = (
          w: number,
          h: number,
          quality: number
        ): { dataUrl: string; width: number; height: number; bytes: number } => {
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w));
          canvas.height = Math.max(1, Math.round(h));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('No se pudo procesar el recibo en el navegador.');
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          if (grayscale && 'filter' in ctx) {
            ctx.filter = 'grayscale(1) contrast(1.18) brightness(1.03)';
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          if (grayscale && 'filter' in ctx) {
            ctx.filter = 'none';
          }

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          return {
            dataUrl,
            width: canvas.width,
            height: canvas.height,
            bytes: estimateDataUrlBytes(dataUrl),
          };
        };

        // First try crisp legible quality, stepping down gently until lightweight
        const attempts: Array<{ scale: number; quality: number }> = [
          { scale: 1, quality: 0.7 },
          { scale: 1, quality: 0.58 },
          { scale: 0.85, quality: 0.54 },
          { scale: 0.74, quality: 0.5 },
        ];

        let best = renderAttempt(targetW, targetH, 0.7);
        for (const step of attempts) {
          const candidate = renderAttempt(
            targetW * step.scale,
            targetH * step.scale,
            step.quality
          );
          best = candidate;
          if (candidate.bytes <= targetMaxBytes) {
            break;
          }
        }

        URL.revokeObjectURL(objectUrl);
        resolve({
          id: createUid('rec'),
          dataUrl: best.dataUrl,
          width: best.width,
          height: best.height,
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
      reject(new Error(`No se pudo cargar el recibo "${file.name}".`));
    };

    img.src = objectUrl;
  });
}
