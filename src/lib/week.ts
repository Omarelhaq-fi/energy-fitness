/** أدوات التاريخ بتوقيت القاهرة — تصلح للعميل والسيرفر */

const CAIRO = "Africa/Cairo";

export function cairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function cairoNowMinutes(): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CAIRO,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
  const [h, m] = parts.split(":").map(Number);
  return h * 60 + m;
}

/** getDay() للتاريخ بصيغة yyyy-mm-dd */
export function dayOfWeek(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** أول يوم في الأسبوع (السبت) بالنسبة لتاريخ معيّن */
export function weekStart(iso: string): string {
  const dow = dayOfWeek(iso); // 0=الأحد ... 6=السبت
  const backToSaturday = (dow + 1) % 7;
  return addDays(iso, -backToSaturday);
}

/** تواريخ الأسبوع كله بدايةً من السبت */
export function weekDates(startIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(startIso, i));
}

export function formatDateAr(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
