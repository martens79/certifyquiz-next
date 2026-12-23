"use client";

import { checkoutRequest } from "@/lib/checkout-analytics";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/paths";
import { pricingPath } from "@/lib/paths";
import { premiumClickMetadata, withCtaParam } from "@/lib/commercial-origin";
import { withLang } from "@/lib/i18n";
import { apiFetch } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { useTwa } from "@/hooks/useTwa";
import TwaNotice from "@/components/twa/TwaNotice";
import { EOY_COPY, formatMoney, formatSaleEnd } from "@/lib/promo-end-of-year";
import { useEndOfYearSale } from "@/lib/promo-end-of-year-client";
import SalePriceTag from "@/components/promo/SalePriceTag";
import WithdrawalConsentCheckbox from "@/components/legal/WithdrawalConsentCheckbox";
import { WITHDRAWAL_CONSENT_UI, isWithdrawalConsentError, withdrawalConsentPayload } from "@/lib/withdrawal-consent";
import {
  analyticsUserStateFrom,
  getAnonymousSessionId,
  getAnonymousVisitorId,
  trackEvent,
  trackCheckoutCreated,
  trackFunnelEvent,
  trackFunnelEventOnce,
} from "@/lib/analytics";

type Props = {
  lang: Locale;
  slug: string;
  price: number;
  trialRestricted?: boolean;
  /** Il server dice che la guida e' gia' dell'utente: chi contiene il gate rilegge l'accesso e mostra il download. */
  onOwned?: () => void;
};

const COPY = {
  badge: {
    it: "Anteprima gratuita",
    en: "Free preview",
    fr: "Aperçu gratuit",
    es: "Vista previa gratuita",
  },
  title: {
    it: "Sblocca la guida completa",
    en: "Unlock the full guide",
    fr: "Débloquez le guide complet",
    es: "Desbloquea la guía completa",
  },
  sub: {
    it: "Con Premium hai accesso a questa guida, a tutte le altre guide e agli strumenti di preparazione inclusi.",
    en: "Premium includes this guide, every other guide, and the complete preparation toolkit.",
    fr: "Premium inclut ce guide, tous les autres guides et les outils de préparation complets.",
    es: "Premium incluye esta guía, todas las demás guías y las herramientas de preparación completas.",
  },
  premiumCta: {
    it: "Sblocca guida e mappe",
    en: "Unlock guide and maps",
    fr: "Débloquer le guide et les cartes",
    es: "Desbloquear guía y mapas",
  },
  login: {
    it: "Accedi per continuare",
    en: "Log in to continue",
    fr: "Connectez-vous pour continuer",
    es: "Inicia sesión para continuar",
  },
  error: {
    it: "Qualcosa è andato storto. Riprova.",
    en: "Something went wrong. Please try again.",
    fr: "Une erreur s'est produite. Réessayez.",
    es: "Algo salió mal. Inténtalo de nuevo.",
  },
  pending: {
    it: "C'è già un pagamento in corso per questa guida. Attendi qualche istante e riprova: non ti verrà addebitato due volte.",
    en: "A payment for this guide is already in progress. Wait a moment and try again: you will not be charged twice.",
    fr: "Un paiement est déjà en cours pour ce guide. Patientez un instant puis réessayez : vous ne serez pas débité deux fois.",
    es: "Ya hay un pago en curso para esta guía. Espera un momento y vuelve a intentarlo: no se te cobrará dos veces.",
  },
  premiumTeaserTitle: {
    it: "Con Premium sblocchi anche questa guida",
    en: "With Premium you unlock this guide too",
    fr: "Avec Premium, débloquez aussi ce guide",
    es: "Con Premium desbloqueas también esta guía",
  },
  premiumTeaserNote: {
    it: "Tutte le guide incluse, spiegazioni complete e Tutor AI. Prova gratuita di 3 giorni solo sul piano mensile, per gli account idonei; gli altri piani sono a pagamento immediato, con rinnovo automatico.",
    en: "All guides included, full explanations and AI Tutor. Free 3-day trial on the monthly plan only, for eligible accounts; other plans are charged immediately, with automatic renewal.",
    fr: "Guides inclus, explications complètes et Tutor IA. Essai gratuit de 3 jours uniquement sur l’offre mensuelle, pour les comptes éligibles ; les autres offres sont débitées immédiatement, avec renouvellement automatique.",
    es: "Guías incluidas, explicaciones completas y Tutor IA. Prueba gratuita de 3 días solo en el plan mensual, para cuentas elegibles; los demás planes se cobran de inmediato, con renovación automática.",
  },
  premiumTeaserCta: {
    it: "Scopri Premium",
    en: "Explore Premium",
    fr: "Découvrir Premium",
    es: "Descubre Premium",
  },
} as const;

const BUY_CTA = {
  it: (price: string) => `Acquista questa guida (${price})`,
  en: (price: string) => `Buy this guide (${price})`,
  fr: (price: string) => `Acheter ce guide (${price})`,
  es: (price: string) => `Comprar esta guía (${price})`,
} as const;

function formatPrice(lang: Locale, price: number) {
  const locale =
    lang === "it" ? "it-IT" : lang === "fr" ? "fr-FR" : lang === "es" ? "es-ES" : "en-US";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  }).format(price);
}

/**
 * Nell'app Android (TWA) il gate non offre acquisto ne' link a Premium
 * (app "consumption-only" per Google Play): resta solo l'accesso con l'account.
 * Sul web non cambia nulla.
 */
export default function GuideAccessGate(props: Props) {
  const isTwa = useTwa();
  if (isTwa) return <TwaNotice lang={props.lang} variant="guide" />;
  return <GuideAccessGateInner {...props} />;
}

function GuideAccessGateInner({ lang, slug, price, trialRestricted, onOwned }: Props) {
  const pathname = usePathname();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Consenso sul recesso: mai preselezionato, richiesto prima del pagamento.
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const consentRef = useRef<HTMLInputElement>(null);
  const paywallTrackedRef = useRef(false);
  // Due clic nello stesso istante arrivano prima che il pulsante risulti disabilitato: li ferma questo riferimento.
  const buyingRef = useRef(false);

  // Tornando indietro da Stripe il browser puo' ripristinare la pagina com'era, con il pulsante bloccato.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      buyingRef.current = false;
      setLoading(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  useEffect(() => {
    if (authLoading || paywallTrackedRef.current) return;
    paywallTrackedRef.current = true;
    trackEvent("paywall_viewed", {
      language: lang,
      user_state: analyticsUserStateFrom(user),
      paywall_type: "guide",
      guide_slug: slug,
      source_page: "guide_preview",
    });
    trackFunnelEventOnce(
      `paywall_viewed:guide:${lang}:${slug}`,
      {
        event: "paywall_viewed",
        cert_slug: null,
        topic_slug: null,
        lang,
        paywall_type: "guide",
        metadata: { guide_slug: slug },
      }
    );
  }, [authLoading, lang, slug, user]);

  const loggedIn = !!user;
  // Prezzo promozionale solo se il server lo conferma adesso: `price` (listino) arriva da una pagina in cache.
  const campaign = useEndOfYearSale(lang);
  const sale = campaign.priceOf("guide", slug);
  const priceLabel = sale ? formatMoney(sale.amountMinor, sale.currency, lang) : formatPrice(lang, price);
  const gateDescription = loggedIn
    ? lang === "it"
      ? "Sblocca tutte le guide con Premium oppure acquista solo questa guida."
      : lang === "fr"
      ? "Débloquez tous les guides avec Premium ou achetez uniquement celui-ci."
      : lang === "es"
      ? "Desbloquea todas las guías con Premium o compra solo esta guía."
      : "Unlock every guide with Premium or buy this guide separately."
    : COPY.sub[lang];

  function trackPremiumGateClick() {
    trackEvent("premium_cta_clicked", {
      language: lang,
      user_state: analyticsUserStateFrom(user),
      source_page: "guide_preview",
      content_type: "guide",
      guide_slug: slug,
    });
    trackFunnelEvent({
      event: "premium_clicked_guide_gate",
      cert_slug: slug,
      topic_slug: null,
      lang,
      metadata: premiumClickMetadata("guide_gate"),
    });
  }

  async function handleBuy() {
    setError(null);
    if (!consent) {
      setConsentMissing(true);
      consentRef.current?.focus();
      return;
    }
    if (buyingRef.current) return;
    buyingRef.current = true;
    setLoading(true);

    try {
      trackEvent("single_guide_cta_clicked", {
        language: lang,
        user_state: analyticsUserStateFrom(user),
        source_page: "guide_preview",
        content_type: "guide",
        guide_slug: slug,
        purchase_type: "single_guide",
      });
      trackEvent("checkout_attempted", {
        language: lang,
        user_state: analyticsUserStateFrom(user),
        source_page: "guide_preview",
        guide_slug: slug,
        purchase_type: "single_guide",
      });
      // Percorso commerciale dell'acquisto singolo: stesso filo di identita'
      // del checkout Premium. La certificazione la risolve il backend dalla guida.
      trackFunnelEvent({
        event: "checkout_attempted",
        cert_slug: slug,
        topic_slug: null,
        lang,
        paywall_type: "guide",
        metadata: { product_type: "guide", purchase_type: "single_guide", origin_cert_slug: slug },
      });
      const checkoutContext = await checkoutRequest(`guide:${slug}:${lang}`);
      const res = await apiFetch(`/guides/${encodeURIComponent(slug)}/checkout`, {
        method: "POST",
        body: JSON.stringify({
          lang,
          checkout_request_id: checkoutContext.requestId,
          analytics: checkoutContext.analytics,
          session_id: getAnonymousSessionId() ?? null,
          visitor_id: getAnonymousVisitorId() ?? null,
          paywall_type: "guide",
          withdrawal_consent: withdrawalConsentPayload(lang),
          // Prezzo mostrato: se non vale piu' il server rifiuta invece di addebitare un importo diverso.
          ...(sale ? { expected_amount_minor: sale.amountMinor } : {}),
        }),
      });

      const data = await res.json().catch(() => null);

      if (isWithdrawalConsentError(data?.error)) {
        setError(WITHDRAWAL_CONSENT_UI[lang].outdated);
        buyingRef.current = false;
        setLoading(false);
        return;
      }

      if (data?.error === "already_has_access") {
        onOwned?.();
        buyingRef.current = false;
        setLoading(false);
        return;
      }

      if (data?.error === "checkout_in_progress" || data?.error === "payment_pending") {
        setError(COPY.pending[lang]);
        buyingRef.current = false;
        setLoading(false);
        return;
      }

      if (data?.error === "price_changed") {
        setError(EOY_COPY[lang].priceChanged);
        campaign.refresh();
        buyingRef.current = false;
        setLoading(false);
        return;
      }

      if (!res.ok || !data?.url) {
        throw new Error("checkout_failed");
      }

      trackCheckoutCreated(data.sessionId, {purchase_type:"single_guide", guide_slug:slug, language:lang});
      window.location.href = data.url;
    } catch {
      setError(COPY.error[lang]);
      buyingRef.current = false;
      setLoading(false);
    }
  }

  const redirect = encodeURIComponent(pathname ?? `/guide/${slug}`);
  const loginHref = withLang(lang, `/login?redirect=${redirect}`);
  const premiumHref = `${pricingPath(lang)}?source=guide_preview&guide_slug=${encodeURIComponent(slug)}&cta=guide_gate`;

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-gray-900 shadow-xl sm:p-8">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">
        🔒 {COPY.badge[lang]}
      </div>

      <h2 className="mb-1 text-xl font-semibold text-gray-900">{COPY.title[lang]}</h2>
      <p className="mb-6 text-sm text-gray-600">{gateDescription}</p>

      {trialRestricted && (
        <p role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {{ it: "Durante la prova Premium puoi consultare l’anteprima, ma non scaricare il PDF completo. Il download si attiva dopo il primo pagamento oppure acquistando questa guida.", en: "During your Premium trial you can view the preview, but cannot download the full PDF. Downloads unlock after the first payment or by buying this guide.", fr: "Pendant votre essai Premium, vous pouvez consulter l’aperçu, mais pas télécharger le PDF complet. Le téléchargement est débloqué après le premier paiement ou l’achat de ce guide.", es: "Durante tu prueba Premium puedes ver la vista previa, pero no descargar el PDF completo. La descarga se habilita tras el primer pago o al comprar esta guía." }[lang]}
        </p>
      )}

      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}

      {sale ? (
        <div data-testid="eoy-guide-price" className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-indigo-950">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide">{EOY_COPY[lang].name}</p>
          <SalePriceTag lang={lang} sale={sale} />
          <p className="mt-1 text-xs">{EOY_COPY[lang].until(formatSaleEnd(campaign.endsAt, lang))} {loggedIn ? "" : EOY_COPY[lang].signInToBuy}</p>
        </div>
      ) : null}

      {!loggedIn ? (
        <>
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="mb-1 text-sm font-semibold text-gray-900">
              {COPY.premiumTeaserTitle[lang]}
            </p>
            <p className="mb-3 text-xs text-gray-600">{COPY.premiumTeaserNote[lang]}</p>
            <a
              href={premiumHref}
              onClick={trackPremiumGateClick}
              className="flex w-full items-center justify-center rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-600"
            >
              {COPY.premiumTeaserCta[lang]}
            </a>
          </div>

          <a
            href={loginHref}
            className="flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            {COPY.login[lang]}
          </a>
        </>
      ) : (
        <>
          <Link
            href={withCtaParam(pricingPath(lang), "guide_gate")}
            onClick={trackPremiumGateClick}
            className="mb-3 flex w-full items-center justify-center rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {COPY.premiumCta[lang]}
          </Link>

          {/* Riguarda solo l'acquisto singolo della guida, non Premium. */}
          <div className="mb-3">
            <WithdrawalConsentCheckbox
              lang={lang}
              id="guide-withdrawal-consent"
              checked={consent}
              invalid={consentMissing}
              inputRef={consentRef}
              onChange={(value) => {
                setConsent(value);
                if (value) setConsentMissing(false);
              }}
            />
          </div>

          <button
            type="button"
            onClick={handleBuy}
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
          >
            {BUY_CTA[lang](priceLabel)}
          </button>
        </>
      )}
    </div>
  );
}
