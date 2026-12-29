/**
 * WhatsApp phone numbers.
 *
 * Meta identifies senders by `wa_id` (country code + number, digits only).
 * Brazilian mobile numbers are a known trap: the `wa_id` of many of them has
 * no ninth digit ("55 51 9501-6805" for "55 51 99501-6805"). Lookups therefore
 * use a canonical key that drops that digit, so both spellings match.
 */

/**
 * Digits only, with country code. A number typed without "+" and with 10–11
 * digits is a Brazilian DDD + number, so it gets the 55.
 */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  const international = input.trim().startsWith("+");
  if (!international && (digits.length === 10 || digits.length === 11)) return `55${digits}`;
  return digits;
}

/** True when the normalized number looks like a full international number. */
export function isValidPhone(digits: string): boolean {
  if (digits.startsWith("55")) return digits.length === 12 || digits.length === 13;
  return digits.length >= 8 && digits.length <= 15;
}

/**
 * Canonical lookup key for a full international number (a `wa_id`, or the
 * result of `normalizePhone`): Brazilian mobiles lose the ninth digit
 * (55 + DDD + 9 + 8 digits → 55 + DDD + 8 digits).
 */
export function phoneKey(digits: string): string {
  if (digits.startsWith("55") && digits.length === 13 && digits[4] === "9") {
    return digits.slice(0, 4) + digits.slice(5);
  }
  return digits;
}

/** "+55 51 99501-6805" style, for display. */
export function formatPhone(digits: string): string {
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    const ddd = digits.slice(2, 4);
    const rest = digits.slice(4);
    const split = rest.length - 4;
    return `+55 ${ddd} ${rest.slice(0, split)}-${rest.slice(split)}`;
  }
  return `+${digits}`;
}
