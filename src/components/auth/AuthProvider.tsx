"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { authMe } from "@/lib/apiClient";
import { isPremiumLocked } from "@/lib/flags";
import { isPasswordRecoveryPath } from '@/lib/password-recovery';
import { markSessionExpired, authGeneration, assertAuthGeneration, isExplicitlyLoggedOut, onAuthBoundaryChange } from '@/lib/auth-session';
import {
  getToken,
  getUser as getCachedUser,
  setUser as setCachedUser,
  clearToken,
  onTokenChange,
  onUserChange,
  type MinimalUser,
} from "@/lib/auth";

type User = {
  id: number;
  username: string;
  email: string;
  role: string;
  premium: boolean;
  trial: boolean;
};

type AuthState = {
  token: string | null;
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  isPremiumUser: boolean;
  premiumLocked: boolean;
  refreshMe: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | null>(null);

function toUser(u: MinimalUser | User | null): User | null {
  if (!u) return null;
  const anyU = u as any;

  const premiumRaw = anyU.premium;
  const premium =
    premiumRaw === true ||
    premiumRaw === 1 ||
    premiumRaw === "1";

  return {
    id: Number(anyU.id),
    username: String(anyU.username ?? anyU.name ?? "").trim() || "User",
    email: String(anyU.email ?? "").trim(),
    role: String(anyU.role ?? "user"),
    premium,
    trial: anyU.trial === true || anyU.trial === 1 || anyU.trial === "1",
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // ✅ bootstrap immediato da storage (niente flicker)
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [user, setUserState] = useState<User | null>(() => toUser(getCachedUser()));

  const [loading, setLoading] = useState(true);
  const [lostSession, setLostSession] = useState(false);

  const didInit = useRef(false);
  const refreshInFlight = useRef<Promise<void> | null>(null);

  // Identita' stabile: usa solo ref, setter e funzioni di modulo. Se cambiasse a ogni aggiornamento dell'utente, chi la mette
  // fra le dipendenze di un effetto (pagina di conferma Premium) richiamerebbe /auth/me senza fine, fino al 429.
  const refreshMe = useCallback(async () => {
    if (refreshInFlight.current) return refreshInFlight.current;

    refreshInFlight.current = (async () => {
      const generation = authGeneration();
      const hadToken = !!getToken();
      const tokenAtStart = getToken();
      let rerunWithNewToken = false;
      try {
        const t = getToken();

        // ✅ aggiorna token state solo se cambia
        setTokenState((prev) => (prev === t ? prev : t));

        // Anche senza access token locale proviamo /me: apiClient puo' recuperare
        // la sessione dal refresh cookie HttpOnly.
        setLostSession(false);

        // se ho già user cache, non devo per forza chiamare /me ogni volta
        // (ma la facciamo comunque in bootstrap e quando token cambia)
        const me = await authMe();
        assertAuthGeneration(generation);
        const refreshedToken = getToken();
        const normalized = toUser(me.user);

        setTokenState(refreshedToken);
        setUserState(normalized);

        // ✅ aggiorna anche cache locale, così header/slot restano coerenti
        setCachedUser(
          {
            id: normalized!.id,
            email: normalized!.email,
            username: normalized!.username,
            role: normalized!.role,
            premium: normalized!.premium,
            trial: normalized!.trial,
          },
          true
        );
      } catch (err: any) {
        if (generation !== authGeneration() || isExplicitlyLoggedOut()) return;
        const status = err?.status ?? err?.response?.status;

        if ((status === 401 || status === 403) && getToken() !== tokenAtStart) {
          // Un token nuovo e' arrivato mentre la richiesta era in volo (es. ritorno da Google):
          // questo 401 riguarda lo stato precedente e non deve cancellare la sessione appena creata.
          // Il refreshMe() del cambio di token e' stato assorbito da questa richiesta in volo: si rifa' qui.
          rerunWithNewToken = true;
        } else if (status === 401 || status === 403) {
          // Per un visitatore senza token e senza refresh cookie e' normale
          // ricevere 401: resta guest e non forzare il redirect al login.
          if (hadToken) markSessionExpired();
          clearToken();
          setCachedUser(null, true);
          setTokenState(null);
          setUserState(null);
          setLostSession(hadToken);
        } else {
          // rete/502: NON distruggere sessione
          // lascia token/user come stanno
        }
      } finally {
        refreshInFlight.current = null;
        if (generation !== authGeneration() && !isExplicitlyLoggedOut() && getToken()) queueMicrotask(() => { void refreshMe(); });
      }
      if (rerunWithNewToken) await refreshMe();
    })();

    return refreshInFlight.current;
  }, []);

  // ✅ bootstrap una sola volta
  useEffect(() => onAuthBoundaryChange(() => {
    if (isExplicitlyLoggedOut()) {
      clearToken();
      setCachedUser(null);
      setTokenState(null);
      setUserState(null);
      setLostSession(false);
    }
  }), []);

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    (async () => {
      setLoading(true);
      await refreshMe();
      setLoading(false);
    })();
  }, []);

  // ✅ ascolta cambi token (login/logout) dal tuo lib/auth.ts
  useEffect(() => {
    const off = onTokenChange(async (t) => {
      setTokenState(t);

      if (!t) {
        setUserState(null);
        setLostSession(false);
        return;
      }

      // appena arriva un token nuovo → valida con /me
      await refreshMe();
    });

    return off;
  }, []);

  // ✅ ascolta cambi user cache (es. login che setta cq_user)
  useEffect(() => {
    const off = onUserChange((u) => {
      setUserState(toUser(u));
    });
    return off;
  }, []);

  // ✅ redirect solo se session persa e non siamo già su /login
  useEffect(() => {
    if (loading) return;
    if (!lostSession) return;
    if (pathname?.includes("/login")) return;
    // Recupero password: chi ha una sessione scaduta deve poter restare sulla pagina.
    if (isPasswordRecoveryPath(pathname)) return;

    const returnTo =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : pathname ?? "/";

    const langPrefix =
      pathname?.startsWith("/it")
        ? "/it"
        : pathname?.startsWith("/fr")
        ? "/fr"
        : pathname?.startsWith("/es")
        ? "/es"
        : "";

    router.replace(`${langPrefix}/login?returnTo=${encodeURIComponent(returnTo)}`);
  }, [lostSession, loading, pathname, router]);

  const value = useMemo<AuthState>(() => {
    const isAdmin = user?.role === "admin";
    const isPremiumUser = !!user?.premium || isAdmin;
    const premiumLocked = isPremiumLocked(isPremiumUser);

    return {
      token,
      user,
      loading,
      isAdmin,
      isPremiumUser,
      premiumLocked,
      refreshMe,
    };
  }, [token, user, loading, refreshMe]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
