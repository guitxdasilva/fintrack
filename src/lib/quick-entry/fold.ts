/** Lowercase, no accents, trimmed: for comparing names the user typed. */
export function fold(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
