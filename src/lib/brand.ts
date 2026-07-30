export const BRAND = {
  name: "Energy Fitness Center",
  nameAr: "إنرچي فيتنس سنتر",
  tagline: "#STRONG BY SCIENCE",
  phones: ["01024999925", "01554457567", "01002010907"],
  social: "ENERGY.KFS",
  instagram: "https://instagram.com/energy.kfs",
  facebook: "https://facebook.com/energy.kfs",
  branches: [
    "كفر الشيخ – بجوار مدرسة الزهور – إنرچي فيتنس سنتر",
    "كفر الشيخ – سيتي كلوب",
  ],
  menHours: "من ٧ مساءً حتى ١٢ ظهرًا",
  womenHours: "من ١٢ ظهرًا حتى ٧ مساءً",
} as const;

/** الأسبوع المصري بيبدأ من السبت */
export const DAYS_AR = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
] as const;

/** ترتيب العرض: السبت -> الجمعة (قيم getDay) */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

export const GENDER_AR: Record<string, string> = {
  men: "رجال",
  women: "سيدات",
  all: "الجميع",
};

export function formatTimeAr(time: string) {
  const [hRaw, m] = time.split(":");
  const h = Number(hRaw);
  const period = h >= 12 ? "م" : "ص";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

/** بيحوّل الرقم المصري لصيغة موحدة 01XXXXXXXXX */
export function normalizePhone(input: string) {
  const digits = input.replace(/[^\d]/g, "").replace(/^0020/, "0").replace(/^20/, "0");
  return digits.startsWith("0") ? digits : `0${digits}`;
}

/** Firebase Auth بيحتاج إيميل، فبنشتق إيميل ثابت من رقم الموبايل */
export function phoneToEmail(phone: string) {
  return `${normalizePhone(phone)}@energy.kfs`;
}

export function emailToPhone(email: string) {
  return email.split("@")[0];
}

/** وصف مدة الاشتراك بالشهور بدل الأيام. */
export function monthsLabelAr(durationDays: number) {
  const m = Math.max(1, Math.round(durationDays / 30));
  if (m === 1) return "شهر";
  if (m === 2) return "شهرين";
  if (m <= 10) return `${m} شهور`;
  if (m === 12) return "سنة";
  return `${m} شهر`;
}

/** عدد التمارين في الشهر لخطة اشتراك. */
export function passesPerMonth(passes: number, durationDays: number) {
  const m = Math.max(1, Math.round(durationDays / 30));
  return Math.round(passes / m);
}
