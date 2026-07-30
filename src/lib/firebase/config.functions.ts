import { createServerFn } from "@tanstack/react-start";

export type PublicFirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
} | null;

/** مفاتيح Firebase العامة (آمنة للمتصفح) بتتقرا من أسرار الخادم. */
export const getFirebaseConfig = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicFirebaseConfig> => {
    const apiKey = process.env.FIREBASE_API_KEY;
    const appId = process.env.FIREBASE_APP_ID;

    let projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId && process.env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        projectId = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT).project_id;
      } catch {
        projectId = undefined;
      }
    }

    if (!apiKey || !appId || !projectId) return null;

    return {
      apiKey,
      authDomain: process.env.FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`,
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || undefined,
      appId,
    };
  },
);
