/** Accepts a decimal comma or point. Returns null when the text is not a number. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : null;
}

/** Text for a form field, with a decimal comma. */
export function decimalText(value: number | null | undefined): string {
  return value === undefined || value === null ? '' : String(value).replace('.', ',');
}

export function isWithin(value: number | null, limit: { min: number; max: number }): boolean {
  return value !== null && value >= limit.min && value <= limit.max;
}

export function formatNumber(value: number, digits = 2): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: digits });
}
