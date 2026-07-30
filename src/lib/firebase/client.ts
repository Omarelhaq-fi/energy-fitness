import { getApp, getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

let config: FirebaseOptions | null = null;

/** بيتحقن من الخادم عند التشغيل (المفاتيح متخزنة كأسرار مش VITE_). */
export function setFirebaseConfig(next: FirebaseOptions | null) {
  if (!next?.apiKey || !next.projectId || !next.appId) return false;
  config = next;
  return true;
}

export function isFirebaseConfigured() {
  return Boolean(config?.apiKey && config?.projectId && config?.appId);
}

/**
 * العميل بيستخدم Firebase Auth فقط.
 * كل قراءة/كتابة على Firestore بتمر من خلال server functions.
 */
export function getFirebaseAuth(): Auth {
  if (!config || !isFirebaseConfigured()) {
    throw new Error("Firebase غير مهيأ. أضف أسرار FIREBASE_API_KEY و FIREBASE_APP_ID أولاً.");
  }
  const app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}
