export const numberInt = (n: number) => Math.round(n).toLocaleString('es-PE');

export const numberDec = (n: number, digits = 1) =>
  n.toLocaleString('es-PE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const percent = (v: number, digits = 1) => `${numberDec(v * 100, digits)}%`;

export const signedPercent = (v: number, digits = 1) => `${v > 0 ? '+' : ''}${numberDec(v * 100, digits)}%`;

export const fixed = (v: number, digits = 2) => v.toFixed(digits);

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function formatDate(iso: string, style: 'short' | 'long' = 'short') {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  if (style === 'long') return `${d} de ${MONTHS_LONG[m - 1]} de ${y}`;
  return `${String(d).padStart(2, '0')} ${MONTHS_SHORT[m - 1]} ${y}`;
}

export function formatMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`;
}

export function formatMonthLong(m: number) {
  return MONTHS_LONG[m - 1] ?? String(m);
}

export function monthShort(m: number) {
  return MONTHS_SHORT[m - 1] ?? String(m);
}

export function relativeTime(iso: string) {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 30) return `hace ${days} días`;
  const months = Math.floor(days / 30);
  return `hace ${months} ${months === 1 ? 'mes' : 'meses'}`;
}
