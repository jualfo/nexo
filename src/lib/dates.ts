import { todayISO } from "./utils";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const at = (s: string) => new Date(`${s}T12:00:00Z`);

export function addDays(date: string, n: number) {
  const d = at(date);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

/** Los últimos n días terminando en `end` (incluido), del más antiguo al más reciente. */
export function lastDays(n: number, end = todayISO()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

/** Lunes de la semana de `date`. */
export function weekStart(date = todayISO()) {
  const dow = (at(date).getUTCDay() + 6) % 7; // 0 = lunes
  return addDays(date, -dow);
}

export function weekDays(start: string) {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function fmt(date: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("es-DO", { timeZone: "UTC", ...opts }).format(at(date));
}

/** Racha actual: días seguidos con registro terminando hoy (o ayer, si hoy aún no se marcó). */
export function streak(dates: Set<string>, today = todayISO()) {
  let day = dates.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (dates.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
