import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const locale = process.env.NEXT_PUBLIC_LOCALE || "es-DO";
const currency = process.env.NEXT_PUBLIC_CURRENCY || "DOP";

export function money(n: number, opts: { compact?: boolean; decimals?: boolean } = {}) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: opts.compact ? "compact" : "standard",
    maximumFractionDigits: opts.decimals ? 2 : 0,
  }).format(n || 0);
}

export function num(n: number) {
  return new Intl.NumberFormat(locale).format(n || 0);
}

export function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

export function minutesToHours(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h ${m ? `${m} min` : ""}`.trim() : `${m} min`;
}

export function shortDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat(locale, opts).format(new Date(`${iso.slice(0, 10)}T12:00:00`));
}

export function todayISO() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

/** Primera letra en mayúscula (las fechas en español vienen en minúscula). */
export function cap(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
