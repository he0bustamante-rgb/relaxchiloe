/**
 * Chilean legal & compliance validators:
 * - RUT Módulo 11 verification & formatting
 * - Birthdate >= 18 verification (Leyes 20.526 y 21.430)
 * - Anti-doxxing content check for community forums
 */

export function cleanRut(raw: string): string {
  return raw.replace(/[^0-9kK]/g, '').toUpperCase();
}

export function formatChileanRut(raw: string): string {
  const cleaned = cleanRut(raw);
  if (cleaned.length <= 1) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}

export function validateChileanRut(raw: string): boolean {
  const cleaned = cleanRut(raw);
  if (cleaned.length < 8 || cleaned.length > 9) return false;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);

  if (!/^\d+$/.test(body)) return false;
  // Reject trivial repeating digits like 11111111-1
  if (/^(\d)\1+$/.test(body)) return false;

  let sum = 0;
  let multiplier = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const expectedDv = remainder === 11 ? '0' : remainder === 10 ? 'K' : String(remainder);
  return dv === expectedDv;
}

export function calculateAgeFromBirthDate(birthDateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) return null;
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
    age--;
  }
  return age;
}

export function isAdultBirthDate(birthDateStr: string): boolean {
  const age = calculateAgeFromBirthDate(birthDateStr);
  return age !== null && age >= 18 && age <= 99;
}

export function getMaxAdultBirthDate(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().split('T')[0];
}

export function isAvailableTodayActive(availableTodayUntil?: number): boolean {
  return typeof availableTodayUntil === 'number' && availableTodayUntil > Date.now();
}

export function formatRemainingHours(untilMs?: number): string {
  if (!untilMs || untilMs <= Date.now()) return '';
  const diffMin = Math.ceil((untilMs - Date.now()) / 60000);
  if (diffMin < 60) return `${diffMin} min restantes`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins > 0 ? `${hrs}h ${mins}m restantes` : `${hrs}h restantes`;
}

/**
 * Detects potential doxxing patterns (Chilean RUTs, full personal phone numbers, or emails)
 * in community forum posts/replies to enforce anti-doxxing policy.
 */
export function detectDoxxingContent(text: string): string | null {
  const rutPattern = /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/;
  if (rutPattern.test(text)) {
    return 'Por política anti-doxxing y Ley 19.628/21.719, no se permite publicar números de RUT en el foro.';
  }
  const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
  if (emailPattern.test(text)) {
    return 'No se permite publicar correos electrónicos personales en el foro público.';
  }
  const fullPhonePattern = /(?:\+?56\s?9|\b9)\s?\d{4}\s?\d{4}\b/;
  if (fullPhonePattern.test(text)) {
    return 'Por política anti-doxxing, no publiques números telefónicos completos. Usa el canal de Denuncias en la ficha del anuncio.';
  }
  return null;
}
