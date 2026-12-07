const WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

/** Fecha local YYYY-MM-DD */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDayLabel(d = new Date()): string {
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function greetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function isMonday(d = new Date()): boolean {
  return d.getDay() === 1;
}

/** Lunes de la semana local de `d` (si ya es lunes, el mismo día) */
export function mondayOfWeek(d = new Date()): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatWeightDate(key: string): string {
  const d = parseDateKey(key);
  const short = WEEKDAYS[d.getDay()].slice(0, 3);
  return `${short} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

/** 7 días de la semana (lun→dom) a partir del lunes de `d` */
export function weekDays(d = new Date()): Date[] {
  const start = mondayOfWeek(d);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    return day;
  });
}

export function weekRangeLabel(d = new Date()): string {
  const days = weekDays(d);
  const a = days[0];
  const b = days[6];
  const year = a.getFullYear();
  const showYear = year !== new Date().getFullYear();
  const sameMonth = a.getMonth() === b.getMonth();
  const base = sameMonth
    ? `${a.getDate()} – ${b.getDate()} ${MONTHS_SHORT[a.getMonth()]}`
    : `${a.getDate()} ${MONTHS_SHORT[a.getMonth()]} – ${b.getDate()} ${MONTHS_SHORT[b.getMonth()]}`;
  return showYear ? `${base} ${year}` : base;
}

export function addDays(d: Date, n: number): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() + n);
  return copy;
}

/** Desplaza `weeks` semanas desde el lunes de `d`. */
export function shiftWeek(d: Date, weeks: number): Date {
  return addDays(mondayOfWeek(d), weeks * 7);
}

export function isCurrentWeek(d: Date, now = new Date()): boolean {
  return todayKey(mondayOfWeek(d)) === todayKey(mondayOfWeek(now));
}

export function weekBoundsKeys(d = new Date()): { start: string; end: string } {
  const days = weekDays(d);
  return { start: todayKey(days[0]), end: todayKey(days[6]) };
}

export function isDateInWeek(dateKey: string, weekRef = new Date()): boolean {
  const { start, end } = weekBoundsKeys(weekRef);
  return dateKey >= start && dateKey <= end;
}

/** Letras típicas ES: L M X J V S D */
const WEEKDAY_LETTERS = ["D", "L", "M", "X", "J", "V", "S"] as const;

export function weekdayLetter(d: Date): string {
  return WEEKDAY_LETTERS[d.getDay()];
}

export { WEEKDAYS, MONTHS_SHORT };
