import crypto from 'node:crypto';

/**
 * Server-side Chilean legal & security validations:
 * - RUT Módulo 11 verification & formatting
 * - Birthdate >= 18 verification (Leyes 20.526 y 21.430)
 * - Anti-doxxing content check (Leyes 19.628 y 21.719)
 * - Safe ID/filename sanitization & outbound webhook URL SSRF guard
 */

export function cleanRut(raw) {
  return String(raw || '').replace(/[^0-9kK]/g, '').toUpperCase();
}

export function formatChileanRut(raw) {
  const cleaned = cleanRut(raw);
  if (cleaned.length <= 1) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}

export function validateChileanRut(raw) {
  const cleaned = cleanRut(raw);
  if (cleaned.length < 8 || cleaned.length > 9) return false;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);

  if (!/^\d+$/.test(body)) return false;
  if (/^(\d)\1+$/.test(body)) return false;

  let sum = 0;
  let multiplier = 2;
  for (let i = body.length - 1; i >= 0; i -= 1) {
    sum += Number(body[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const expectedDv = remainder === 11 ? '0' : remainder === 10 ? 'K' : String(remainder);
  return dv === expectedDv;
}

export function calculateAgeFromBirthDate(birthDateStr) {
  if (typeof birthDateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) {
    return null;
  }
  const [year, month, day] = birthDateStr.split('-').map(Number);
  const dob = new Date(year, month - 1, day);
  if (
    Number.isNaN(dob.getTime()) ||
    dob.getFullYear() !== year ||
    dob.getMonth() !== month - 1 ||
    dob.getDate() !== day
  ) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export function isAdultBirthDate(birthDateStr) {
  const age = calculateAgeFromBirthDate(birthDateStr);
  return age !== null && age >= 18 && age <= 99;
}

export function detectDoxxingContent(text) {
  const value = String(text || '');
  const rutPattern = /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/;
  if (rutPattern.test(value)) {
    return 'Por política anti-doxxing y Ley 19.628/21.719, no se permite publicar números de RUT.';
  }
  const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
  if (emailPattern.test(value)) {
    return 'No se permite publicar correos electrónicos personales en espacios públicos.';
  }
  const fullPhonePattern = /(?:\+?56\s?9|\b9)\s?\d{4}\s?\d{4}\b/;
  if (fullPhonePattern.test(value)) {
    return 'Por política anti-doxxing, no publiques números telefónicos completos en el foro o reseñas.';
  }
  return null;
}

export function clampString(value, maxLength) {
  return String(value ?? '').trim().slice(0, maxLength);
}

export function sanitizeId(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function sanitizeFileName(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 120);
}

export function generateSafeId(prefix) {
  const rand = crypto.randomBytes(4).toString('hex');
  return sanitizeId(`${prefix}-${Date.now()}-${rand}`);
}

export function formatChileDateTime(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('es-CL', {
      timeZone: 'America/Santiago',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

/**
 * Validates that an uploaded image buffer genuinely starts with WebP, JPEG, or PNG magic bytes.
 */
export function detectImageMagicMime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  // WebP: "RIFF" .... "WEBP"
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  return null;
}

/**
 * Validates that an uploaded video buffer genuinely starts with MP4 (ftyp) or WebM (EBML) magic bytes.
 */
export function detectVideoMagicMime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  // MP4 / ISO BMFF: bytes 4..7 == 'ftyp'
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    return { mime: 'video/mp4', ext: 'mp4' };
  }
  // WebM / Matroska EBML: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mime: 'video/webm', ext: 'webm' };
  }
  return null;
}

/**
 * SSRF guard for server-configured ALERT_WEBHOOK_URL.
 */
export function isSafeOutboundWebhookUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
