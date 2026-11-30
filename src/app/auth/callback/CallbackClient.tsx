"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { backendUrl, acceptLoginToken, setUser } from "@/lib/auth";
import { authGeneration, assertAuthGeneration } from '@/lib/auth-session';
import { buildPostAuthRecoveryHref, safePostAuthRedirect } from "@/lib/conversion-context";

const safeRedirectPath = safePostAuthRedirect;

export default function CallbackClient() {
  const router = useRouter();
  const sp = useSearchParams();
  // I parametri vengono tolti dall'URL (replaceState): senza guardia l'effetto ripartirebbe senza parametri
  // e rimanderebbe al login mentre l'accesso e' gia' avvenuto. Una sola esecuzione per visita.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    // Il ritorno dall'accesso porta "redirect" e "remember"; la sessione e' nel cookie HttpOnly.
    const returningFromSignIn = sp.has("remember");
    const redirect = safeRedirectPath(sp.get("redirect"));
    const remember = (sp.get("remember") ?? "1") === "1";

    (async () => {
      const generation = authGeneration();

      // Una ricarica o una visita diretta alla pagina non devono avviare un accesso.
      window.history.replaceState(null, "", "/auth/callback");

      if (returningFromSignIn) {
        try {
          const refreshRes = await fetch(backendUrl("/auth/refresh"), {
            method: "POST",
            headers: { Accept: "application/json" },
            credentials: "include",
            cache: "no-store",
          });
          const token = refreshRes.ok ? ((await refreshRes.json()) as { token?: string }).token : undefined;
          if (token && generation === authGeneration()) {
            const meRes = await fetch(backendUrl("/auth/me"), {
              method: "GET",
              headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
              credentials: "include",
              cache: "no-store",
            });
            if (meRes.ok) {
              const me = await meRes.json();
              assertAuthGeneration(generation, true);
              acceptLoginToken(token, remember, generation);
              setUser(me.user ?? me, remember);
              router.replace(redirect);
              return;
            }
          }
        } catch {}
      }

      if (generation === authGeneration()) router.replace(buildPostAuthRecoveryHref(redirect));
    })();
  }, [router, sp]);

  return (
    <div className="mx-auto max-w-md p-6 text-center text-sm text-gray-600">
      Sto completando il login…
    </div>
  );
}
