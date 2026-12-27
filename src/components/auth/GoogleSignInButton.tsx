"use client";
// Pulsante Google unico per accesso e registrazione: stesso indirizzo, stesso ritorno, quattro lingue.
import type { Locale } from "@/lib/i18n";
import { withLang } from "@/lib/i18n";

const LABEL: Record<Locale, string> = {
  it: "Continua con Google",
  en: "Continue with Google",
  fr: "Continuer avec Google",
  es: "Continuar con Google",
};

export function googleSignInHref(lang: Locale, redirect: string | null, remember: boolean): string {
  const target = redirect || withLang(lang, "/profile");
  const local = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_BUSINESS_SANDBOX === "1";
  return `${local ? "http://127.0.0.1:8084" : "https://api.certifyquiz.com"}/api/auth/google?redirect=${encodeURIComponent(
    target
  )}&remember=${remember ? 1 : 0}`;
}

export default function GoogleSignInButton({ lang, redirect, remember = true }: { lang: Locale; redirect: string | null; remember?: boolean }) {
  return (
    <a
      href={googleSignInHref(lang, redirect, remember)}
      className="flex min-h-11 w-full items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
    >
      <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.38 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.1 24.5c0-1.64-.15-3.21-.43-4.73H24v9.01h12.44c-.54 2.91-2.18 5.38-4.63 7.04l7.49 5.81c4.38-4.04 6.8-9.98 6.8-17.13z"
        />
        <path
          fill="#FBBC05"
          d="M10.54 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.01 0 19.91 0 24c0 4.09.92 7.99 2.56 11.78l7.98-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.91-5.81l-7.49-5.81c-2.08 1.39-4.74 2.21-8.42 2.21-6.26 0-11.57-3.88-13.46-9.41l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      <span>{LABEL[lang]}</span>
    </a>
  );
}
