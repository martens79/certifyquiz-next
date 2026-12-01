// src/components/Footer.tsx
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { dict, type Locale, legalPath } from "@/lib/i18n";
import { getUser, onUserChange, type MinimalUser } from "@/lib/auth";
import { WITHDRAW_LABEL, WITHDRAW_PATH } from "@/lib/withdrawal";

type Status = "idle" | "loading" | "ok" | "err";

function aboutPath(lang: Locale) {
  if (lang === "it") return "/it/chi-sono";
  if (lang === "fr") return "/fr/a-propos";
  if (lang === "es") return "/es/sobre-mi";
  return "/about"; // en
}

const LS_KEY = "newsletter_subscribed_v1";

export default function Footer({ lang }: { lang: Locale }) {
  const t = dict[lang];
  const year = new Date().getFullYear();

  // ✅ user (come in Header)
  const [user, setUser] = useState<MinimalUser | null>(null);

  // ✅ newsletter state
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState(""); // honeypot
  const [status, setStatus] = useState<Status>("idle");
  const [msg, setMsg] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ✅ già iscritto (browser)
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);

  useEffect(() => {
    // sync user
    setUser(getUser());
    const unsub = onUserChange(() => setUser(getUser()));
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  useEffect(() => {
    try {
      setAlreadySubscribed(localStorage.getItem(LS_KEY) === "1");
    } catch {
      // ignore
    }
  }, []);

  const hideNewsletter = Boolean(user) || alreadySubscribed;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Bot trap: se compilato, fingi successo e non fare nulla
    if (hp) {
      setStatus("ok");
      setMsg(t.newsletterOk ?? "Subscribed!");
      setEmail("");
      try {
        localStorage.setItem(LS_KEY, "1");
        setAlreadySubscribed(true);
      } catch {}
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || status === "loading") return;

    setStatus("loading");
    setMsg("");

    try {
      const res = await fetch("/api/backend/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, lang }),
      });

      let data: { message?: string } = {};
      try {
        data = await res.json();
      } catch {
        // ignore non-JSON
      }

      if (res.ok) {
        setStatus("ok");
        setMsg(data.message || t.newsletterOk || "Subscribed!");
        setEmail("");

        // ✅ memorizza => non ricompare su questo browser
        try {
          localStorage.setItem(LS_KEY, "1");
          setAlreadySubscribed(true);
        } catch {}

        return;
      }

      // ✅ messaggio umano
      setStatus("err");
      setMsg(
        t.newsletterErr ||
          "We couldn't complete the subscription. Please try again in a moment."
      );
    } catch {
      setStatus("err");
      setMsg(
        t.newsletterErr ||
          "We couldn't complete the subscription. Please try again in a moment."
      );
    }
  }

  return (
    <footer className="border-t bg-white">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-4">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-gray-900 text-xs font-bold text-white">
              CQ
            </div>
            <span className="font-semibold">CertifyQuiz</span>
          </div>

          <p className="mt-3 text-sm text-gray-600">
            {lang === "it"
              ? "Quiz realistici, spiegazioni dettagliate e badge per certificazioni IT."
              : lang === "es"
              ? "Tests realistas, explicaciones detalladas y badges para certificaciones IT."
              : lang === "fr"
              ? "Tests réalistes, explications détaillées et badges pour les certifications IT."
              : "Realistic quizzes, detailed explanations and badges for IT certifications."}
          </p>
        </div>

        {/* Links */}
        <nav>
          <h3 className="mb-2 text-sm font-semibold">{t.links ?? "Useful links"}</h3>
          <ul className="space-y-1">
            <li>
              <Link href={legalPath(lang, "privacy")} className="text-sm text-gray-700 hover:underline">
                {t.nav.privacy ?? "Privacy"}
              </Link>
            </li>
            <li>
              <Link href={legalPath(lang, "terms")} className="text-sm text-gray-700 hover:underline">
                {t.nav.terms ?? "Terms"}
              </Link>
            </li>
            <li>
              <Link href={legalPath(lang, "cookies")} className="text-sm text-gray-700 hover:underline">
                {t.nav.cookies ?? "Cookies"}
              </Link>
            </li>
            <li>
              <Link href={legalPath(lang, "contact")} className="text-sm text-gray-700 hover:underline">
                {t.nav.contact ?? "Contact"}
              </Link>
            </li>

            {/* ✅ About link qui dentro */}
            <li>
              <Link href={aboutPath(lang)} className="text-sm text-gray-700 hover:underline">
                {lang === "it"
                  ? "Chi sono"
                  : lang === "fr"
                  ? "À propos"
                  : lang === "es"
                  ? "Sobre mí"
                  : "About"}
              </Link>
            </li>
          </ul>
        </nav>

                  {/* Support */}
<div>
  <h3 className="mb-2 text-sm font-semibold">
    {lang === "it"
      ? "Supporto"
      : lang === "es"
      ? "Soporte"
      : lang === "fr"
      ? "Support"
      : "Support"}
  </h3>

  <p className="mb-3 text-sm text-gray-600">
    {lang === "it"
      ? "Domande, problemi o suggerimenti? Scrivici."
      : lang === "es"
      ? "¿Preguntas, problemas o sugerencias? Escríbenos."
      : lang === "fr"
      ? "Questions, problèmes ou suggestions ? Écrivez-nous."
      : "Questions, issues or suggestions? Contact us."}
  </p>

  {/* Hydrate mailto locally: Cloudflare must not rewrite SSR email anchors into crawlable /cdn-cgi URLs. */}
  <a
    href={mounted ? "mailto:certifyquiz@gmail.com?subject=Support%20Request%20-%20CertifyQuiz" : undefined}
    className="inline-flex items-center justify-center rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
  >
    {lang === "it"
      ? "Contatta il supporto"
      : lang === "es"
      ? "Contactar soporte"
      : lang === "fr"
      ? "Contacter le support"
      : "Contact Support"}
  </a>

  <div className="mt-3">
    <a
      href={mounted ? "mailto:certifyquiz@gmail.com" : undefined}
      className="text-sm text-gray-700 underline hover:text-gray-900"
    >
      {mounted ? "certifyquiz@gmail.com" : "Email"}
    </a>
  </div>
</div>
        {/* Newsletter */}
        <div>
          <h3 className="mb-2 text-sm font-semibold">{t.newsletterTitle ?? "Newsletter"}</h3>

          {mounted && hideNewsletter ? (
            <p className="text-sm text-gray-600">
              {t.newsletterOk ?? "Subscribed!"}
            </p>
          ) : (
            <>
              <p className="text-sm text-gray-600">
                {t.newsletterBlurb ?? "Subscribe for updates on new certifications and features."}
              </p>

              {status === "ok" ? (
                <p className="mt-3 text-sm text-emerald-700" role="status" aria-live="polite">
                  {msg || (t.newsletterOk ?? "Subscribed!")}
                </p>
              ) : (
                <>
                  <form onSubmit={onSubmit} className="mt-3 flex gap-2" noValidate>
                    {/* honeypot */}
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                      value={hp}
                      onChange={(e) => setHp(e.target.value)}
                    />

                    <label htmlFor="newsletter-email" className="sr-only">
                      Email
                    </label>

                    <input
                      id="newsletter-email"
                      type="email"
                      name="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.newsletterPlaceholder ?? "you@example.com"}
                      className="w-full rounded-md border px-3 py-2 text-sm"
                      autoComplete="email"
                      inputMode="email"
                      disabled={status === "loading"}
                    />

                    <button
                      type="submit"
                      disabled={status === "loading"}
                      className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                      aria-busy={status === "loading"}
                    >
                      {status === "loading" ? "…" : (t.newsletterCta ?? "Subscribe")}
                    </button>
                  </form>

                  {status === "err" && msg ? (
                    <p className="mt-2 text-sm text-red-600" role="status" aria-live="polite">
                      {msg}
                    </p>
                  ) : null}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Funzione di recesso (art. 54-bis Codice del consumo): sempre visibile, su ogni pagina e anche senza account. */}
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl justify-center px-4 py-3">
          <Link
            href={WITHDRAW_PATH[lang]}
            data-withdrawal-link
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-gray-900 px-5 py-2 text-sm font-bold text-gray-900 hover:bg-gray-100"
          >
            {WITHDRAW_LABEL[lang]}
          </Link>
        </div>
      </div>

      {/* Bottom bar (su mobile lascia spazio alla barra di navigazione fissa, che altrimenti copre il footer) */}
      <div className="border-t pb-16 md:pb-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-xs text-gray-500">
          <span>
            © {year} CertifyQuiz. {t.rights ?? "All rights reserved."}
          </span>
          <span>certifyquiz.com</span>
        </div>
      </div>
    </footer>
  );
}
