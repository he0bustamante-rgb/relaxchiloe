import { uploadKycFile, uploadPublicFile } from '../services/api';

/**
 * Client-side image processing pipeline (zero external cloud dependency):
 * 1. Strips ALL EXIF/GPS camera metadata via HTML5 Canvas re-encoding.
 * 2. Converts to WebP (with graceful JPEG fallback).
 * 3. Optional subtle 'RelaxChiloé' watermark on public listing photos (never on KYC docs).
 * 4. Dual-size generation (thumb ~400px + full ~960px) and upload to self-hosted Express /uploads.
 */

export interface ProcessedImageResult {
  fullDataUrl: string;
  thumbDataUrl: string;
  fullBlob: Blob;
  thumbBlob: Blob;
  mimeType: string;
}

function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  const fontSize = Math.max(13, Math.round(Math.min(width, height) * 0.032));
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'right';

  const padX = Math.round(width * 0.035);
  const padY = Math.round(height * 0.03);
  const label = 'RelaxChiloé';

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = 'rgba(245, 241, 235, 0.42)';
  ctx.fillText(label, width - padX, height - padY);
  ctx.restore();
}

function renderScaledCanvas(
  img: HTMLImageElement,
  maxDimension: number,
  watermark: boolean
): HTMLCanvasElement {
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
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el procesador de imagen.');
  }
  // Re-drawing onto canvas completely strips EXIF, GPS, device & camera metadata
  ctx.drawImage(img, 0, 0, width, height);
  if (watermark) {
    drawWatermark(ctx, width, height);
  }
  return canvas;
}

function canvasToBlobAndDataUrl(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<{ blob: Blob; dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const preferredType = 'image/webp';
    const dataUrlWebp = canvas.toDataURL(preferredType, quality);
    const mimeType = dataUrlWebp.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
    const dataUrl = mimeType === 'image/webp' ? dataUrlWebp : canvas.toDataURL('image/jpeg', quality);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('No se pudo codificar la imagen optimizada.'));
          return;
        }
        resolve({ blob, dataUrl, mimeType });
      },
      mimeType,
      quality
    );
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido o dañado.'));
      img.onload = () => resolve(img);
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function processImageForUpload(
  file: File,
  options: { maxDimension?: number; thumbDimension?: number; quality?: number; watermark?: boolean } = {}
): Promise<ProcessedImageResult> {
  const { maxDimension = 960, thumbDimension = 400, quality = 0.72, watermark = false } = options;
  const img = await loadImageFromFile(file);

  const fullCanvas = renderScaledCanvas(img, maxDimension, watermark);
  const thumbCanvas = renderScaledCanvas(img, thumbDimension, watermark);

  const [fullOut, thumbOut] = await Promise.all([
    canvasToBlobAndDataUrl(fullCanvas, quality),
    canvasToBlobAndDataUrl(thumbCanvas, Math.min(0.68, quality)),
  ]);

  return {
    fullDataUrl: fullOut.dataUrl,
    thumbDataUrl: thumbOut.dataUrl,
    fullBlob: fullOut.blob,
    thumbBlob: thumbOut.blob,
    mimeType: fullOut.mimeType,
  };
}

export async function compressImageFile(
  file: File,
  maxDimension = 720,
  quality = 0.68,
  watermark = false
): Promise<string> {
  const result = await processImageForUpload(file, {
    maxDimension,
    thumbDimension: Math.min(360, maxDimension),
    quality,
    watermark,
  });
  return result.fullDataUrl;
}

/**
 * Uploads a processed WebP blob to the self-hosted Express server:
 * - `public/listings/{ownerUid}/{listingId}/{file}` -> POST /api/uploads/public (scope: listing)
 * - `public/motels/{file}` -> POST /api/uploads/public (scope: motel)
 * - `private/kyc/{ownerUid}/{listingId}/{file}` -> POST /api/uploads/kyc
 */
export async function uploadBlobWithFallback(
  storagePath: string,
  blob: Blob,
  fallbackDataUrl: string,
  _mimeType: string
): Promise<string> {
  try {
    const parts = storagePath.split('/').filter(Boolean);

    if (parts[0] === 'private' && parts[1] === 'kyc') {
      // Expected format: private/kyc/{ownerUid}/{listingId}/{kind}.webp OR private/kyc/{listingId}/{kind}.webp
      const listingId = parts.length >= 5 ? parts[3] : parts[2] || generateSafeDocId('ad');
      const rawFile = parts[parts.length - 1] || 'kyc_doc';
      const kind = rawFile.replace(/\.[^.]+$/, '');
      return await uploadKycFile(blob, { listingId, kind });
    }

    if (parts[0] === 'public' && parts[1] === 'motels') {
      const targetId = parts.length >= 4 ? parts[2] : generateSafeDocId('motel');
      const rawFile = parts[parts.length - 1] || 'motel';
      const kind = rawFile.replace(/\.[^.]+$/, '');
      return await uploadPublicFile(blob, { scope: 'motel', targetId, kind });
    }

    // Default: public/listings/{ownerUid}/{listingId}/{file}
    const targetId = parts.length >= 5 ? parts[3] : parts[2] || generateSafeDocId('ad');
    const rawFile = parts[parts.length - 1] || 'photo';
    const kind = rawFile.replace(/\.[^.]+$/, '');
    return await uploadPublicFile(blob, { scope: 'listing', targetId, kind });
  } catch {
    return fallbackDataUrl;
  }
}

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function generateSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}-${Date.now()}-${rand}`);
}

export function formatChileDateTime(date = new Date()): string {
  return `${date.toLocaleDateString('es-CL')} ${date.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}
