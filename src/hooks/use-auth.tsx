import * as React from "react";
import { onAuthStateChanged, type User } from "firebase/auth";

import { getFirebaseAuth, isFirebaseConfigured, setFirebaseConfig } from "@/lib/firebase/client";
import { getFirebaseConfig } from "@/lib/firebase/config.functions";

type AuthState = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  getToken: () => Promise<string | null>;
};

const AuthContext = React.createContext<AuthState>({
  user: null,
  loading: true,
  configured: false,
  getToken: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [configured, setConfigured] = React.useState(false);

  React.useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;

    (async () => {
      try {
        const ok = isFirebaseConfigured() || setFirebaseConfig(await getFirebaseConfig());
        if (!active) return;
        setConfigured(ok);
        if (!ok) {
          setLoading(false);
          return;
        }
        unsubscribe = onAuthStateChanged(getFirebaseAuth(), (next) => {
          setUser(next);
          setLoading(false);
        });
      } catch {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const getToken = React.useCallback(async () => {
    if (!user) return null;
    return user.getIdToken();
  }, [user]);

  const value = React.useMemo(
    () => ({ user, loading, configured, getToken }),
    [user, loading, configured, getToken],
  );


  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return React.useContext(AuthContext);
}
