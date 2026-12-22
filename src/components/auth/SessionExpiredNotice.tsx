"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isSessionExpired, onSessionExpiredChange } from "@/lib/auth-session";
import { withLang } from "@/lib/i18n";
import type { Locale } from "@/lib/quiz-types";

const copy: Record<Locale, { title: string; body: string; cta: string }> = {
  it: { title: "La tua sessione è scaduta", body: "Accedi di nuovo per continuare il quiz.", cta: "Accedi" },
  en: { title: "Your session has expired", body: "Log in again to continue the quiz.", cta: "Log in" },
  fr: { title: "Votre session a expiré", body: "Reconnectez-vous pour continuer le quiz.", cta: "Se connecter" },
  es: { title: "Tu sesión ha caducado", body: "Vuelve a iniciar sesión para continuar el quiz.", cta: "Iniciar sesión" },
};

export function useSessionExpired(): boolean {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const update = () => setExpired(isSessionExpired());
    update();
    return onSessionExpiredChange(update);
  }, []);
  return expired;
}

export default function SessionExpiredNotice({ lang }: { lang: Locale }) {
  const t = copy[lang] ?? copy.it;
  const back = typeof window !== "undefined" ? window.location.pathname + window.location.search : "";
  const href = `${withLang(lang, "/login")}?redirect=${encodeURIComponent(back)}`;
  return (
    <div role="alert" className="mx-auto mt-6 max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-5 text-center text-amber-950">
      <p className="text-lg font-bold">{t.title}</p>
      <p className="mt-2 text-sm">{t.body}</p>
      <Link href={href} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white">
        {t.cta}
      </Link>
    </div>
  );
}
