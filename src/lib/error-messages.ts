const GENERIC = "حصلت مشكلة، جرّب تاني";

export const AUTH_ERRORS: Record<string, string> = {
  "auth/email-already-in-use": "الرقم ده مسجّل قبل كده — سجّل دخول",
  "auth/invalid-credential": "الرقم أو الباسورد غلط",
  "auth/wrong-password": "الباسورد غلط",
  "auth/user-not-found": "مفيش حساب بالرقم ده",
  "auth/too-many-requests": "محاولات كتير — استنى شوية وجرّب تاني",
  "auth/invalid-email": "اكتب رقم موبايل مصري صحيح",
  "auth/weak-password": "الباسورد ضعيف — خليه ٦ حروف على الأقل",
  "auth/network-request-failed": "النت مش شغال — اتأكد من الاتصال",
  "auth/user-disabled": "الحساب ده متوقف — كلّم الإدارة",
  "auth/operation-not-allowed": "الطريقة دي مش متاحة دلوقتي",
  "auth/internal-error": GENERIC,
  "auth/requires-recent-login": "سجّل دخول تاني عشان تكمّل",
  "auth/missing-password": "اكتب الباسورد",
};

/** Turns any thrown error into a friendly Arabic message. Never leaks raw text. */
export function toArabicError(error: unknown, fallback?: string): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  if (code && AUTH_ERRORS[code]) return AUTH_ERRORS[code];

  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : "";

  const matched = Object.keys(AUTH_ERRORS).find((key) => raw.includes(key));
  if (matched) return AUTH_ERRORS[matched];

  if (/network|fetch failed|Failed to fetch|offline/i.test(raw)) {
    return AUTH_ERRORS["auth/network-request-failed"];
  }

  // Arabic messages thrown intentionally by our own server functions are safe to show.
  if (raw && /[\u0600-\u06FF]/.test(raw)) return raw;

  return fallback ?? GENERIC;
}
