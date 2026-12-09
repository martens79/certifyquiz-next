"use client";

import { checkoutRequest, discardCheckoutRequest } from "@/lib/checkout-analytics";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { useTwa } from "@/hooks/useTwa";
import { detectTwa } from "@/lib/twa";
import type { CertificationResources } from "@/lib/data";
import { EIPASS_STANDARD_SLUG, isPackageCertificationOfferedInLang } from "@/lib/eipass-standard";
import { pricingPath, type Locale } from "@/lib/paths";
import {
  analyticsUserStateFrom,
  getAnonymousSessionId,
  getAnonymousVisitorId,
  trackEvent,
  trackCheckoutCreated,
  trackEventOnce,
  trackFunnelEvent,
  trackFunnelEventOnce,
} from "@/lib/analytics";
import { resolveCommercialOrigin } from "@/lib/commercial-origin";
import { readPostGateCohort } from "@/lib/post-gate-tracking";
import { packageReturnPath, readPackageIntent, savePackageIntent } from "@/lib/package-intent";
import { isCheckoutAllowedHost, CHECKOUT_BLOCKED_NOTICE } from "@/lib/checkout-intent";
import PurchaseWithdrawalNotice from "@/components/legal/PurchaseWithdrawalNotice";
import PackageMascot from "./PackageMascot";
import {
  accessValidityLabel,
  activeUntilLabel,
  oneTimePaymentLabel,
  packageDisplayName,
  packageFeatures,
  packageKind,
  packageTagline,
} from "@/lib/commercial-packages";

type Offer = {
  code: string; productCode: string; name: string; amountMinor: number; effectiveAmountMinor: number | null;
  creditMinor: number; purchaseType: string | null; blockedReason: string | null; currency: string; status: string;
  checkoutAvailable: boolean; accessDurationDays?: number | null;
  /** Risorse realmente incluse (backend); assente sulle risposte precedenti. */
  includedResources?: string[] | null;
};
type Payload = {
  offers: Offer[]; owned: { tier: string; expiresAt?: string | null } | null; premium: boolean; darkLaunch: boolean;
  certificationId?: number | null;
};

const TEXT = {
  it: { title: "Scegli come prepararti", free: "Free", freeBody: "Inizia gratis: quiz, assessment e Mock Exam con punteggio.", premium: "Accesso completo a tutto il catalogo CertifyQuiz, per chi prepara più certificazioni.", premiumCta: "Scopri Premium", buy: "Ottieni l'accesso", renew: "Estendi l'accesso", upgrade: "Passa a Complete", owned: "Già attivo", recommended: "Consigliato", inactive: "Dark launch — solo anteprima admin", warning: "Questo contenuto è già incluso nel tuo Premium. Acquista il pass solo se vuoi mantenere l'accesso a questa certificazione indipendentemente dall'abbonamento.", getPack: "Ottieni", renewNote: "Il nuovo periodo si somma a quello attuale.", errors: { generic: "Non è stato possibile avviare il pagamento. Riprova tra poco.", unavailable: "Questa offerta non è ancora disponibile.", inProgress: "Hai già un pagamento in corso per questa offerta.", owned: "Hai già accesso a questo pacchetto.", expired: "La sessione di pagamento è scaduta. Premi di nuovo il pulsante per avviarne una nuova.", completed: "Questo pagamento risulta già completato. Controlla nel tuo profilo se l'accesso è attivo: l'attivazione può richiedere qualche istante.", verifying: "Stiamo ancora verificando lo stato del pagamento. Riprova tra poco." } },
  en: { title: "Choose how to prepare", free: "Free", freeBody: "Start free: quizzes, assessment and a scored Mock Exam.", premium: "Full access to the whole CertifyQuiz catalog, for learners preparing several certifications.", premiumCta: "Explore Premium", buy: "Get access", renew: "Extend access", upgrade: "Upgrade to Complete", owned: "Already active", recommended: "Recommended", inactive: "Dark launch — admin preview only", warning: "This content is already included in your Premium. Buy the pass only if you want to keep access to this certification regardless of your subscription.", getPack: "Get", renewNote: "The new period is added to your current one.", errors: { generic: "We could not start the payment. Please try again shortly.", unavailable: "This offer is not available yet.", inProgress: "You already have a payment in progress for this offer.", owned: "You already have access to this package.", expired: "The payment session has expired. Press the button again to start a new one.", completed: "This payment is already completed. Check your profile to see whether your access is active: activation can take a few moments.", verifying: "We are still verifying the payment status. Please try again shortly." } },
  fr: { title: "Choisissez votre préparation", free: "Gratuit", freeBody: "Commencez gratuitement : quiz, évaluation et Mock Exam noté.", premium: "Accès complet à tout le catalogue CertifyQuiz, pour préparer plusieurs certifications.", premiumCta: "Découvrir Premium", buy: "Obtenir l'accès", renew: "Prolonger l'accès", upgrade: "Passer à Complete", owned: "Déjà actif", recommended: "Recommandé", inactive: "Lancement privé — aperçu administrateur", warning: "Ce contenu est déjà inclus dans votre Premium. Achetez le pass uniquement pour conserver cette certification indépendamment de l'abonnement.", getPack: "Obtenir", renewNote: "La nouvelle période s'ajoute à la période en cours.", errors: { generic: "Impossible de lancer le paiement. Réessayez dans un instant.", unavailable: "Cette offre n'est pas encore disponible.", inProgress: "Un paiement est déjà en cours pour cette offre.", owned: "Vous avez déjà accès à ce pack.", expired: "La session de paiement a expiré. Appuyez à nouveau sur le bouton pour en démarrer une nouvelle.", completed: "Ce paiement est déjà terminé. Vérifiez dans votre profil si l'accès est actif : l'activation peut prendre quelques instants.", verifying: "Nous vérifions encore l'état du paiement. Réessayez dans un instant." } },
  es: { title: "Elige cómo prepararte", free: "Gratis", freeBody: "Empieza gratis: cuestionarios, evaluación y Mock Exam con puntuación.", premium: "Acceso completo a todo el catálogo de CertifyQuiz, para quien prepara varias certificaciones.", premiumCta: "Ver Premium", buy: "Obtener acceso", renew: "Ampliar acceso", upgrade: "Pasar a Complete", owned: "Ya activo", recommended: "Recomendado", inactive: "Lanzamiento privado — vista admin", warning: "Este contenido ya está incluido en tu Premium. Compra el pase solo si quieres conservar esta certificación independientemente de la suscripción.", getPack: "Obtener", renewNote: "El nuevo periodo se suma al actual.", errors: { generic: "No se pudo iniciar el pago. Inténtalo de nuevo en breve.", unavailable: "Esta oferta aún no está disponible.", inProgress: "Ya tienes un pago en curso para esta oferta.", owned: "Ya tienes acceso a este paquete.", expired: "La sesión de pago ha caducado. Pulsa de nuevo el botón para iniciar una nueva.", completed: "Este pago ya está completado. Comprueba en tu perfil si el acceso está activo: la activación puede tardar unos instantes.", verifying: "Aún estamos verificando el estado del pago. Inténtalo de nuevo en breve." } },
} as const;

function errorMessage(code: string, t: (typeof TEXT)[Locale]) {
  if (code === "OFFER_NOT_AVAILABLE" || code === "OFFER_NOT_CONFIGURED" || code === "PACKAGE_BILLING_DISABLED") return t.errors.unavailable;
  if (code === "CHECKOUT_ALREADY_IN_PROGRESS") return t.errors.inProgress;
  if (code === "CHECKOUT_SESSION_NOT_REUSABLE") return t.errors.expired;
  if (code === "CHECKOUT_ALREADY_COMPLETED") return t.errors.completed;
  if (code === "CHECKOUT_STATE_UNCERTAIN") return t.errors.verifying;
  if (code === "already_owned" || code === "downgrade_not_allowed") return t.errors.owned;
  return t.errors.generic;
}

type CertificationPackageOffersProps = {
  lang: Locale; certificationSlug: string; resources: CertificationResources | null;
  /** Nome mostrato nella card quando quello del DB e' ambiguo (es. "EIPASS 7 Moduli User" vs "EIPASS Standard"). */
  certificationName?: string;
  freeQuizHref?: string;
  /** Nota di perimetro sotto i vantaggi (lingue, copertura): nessuna promessa oltre i contenuti disponibili. */
  scopeNote?: string;
};

/**
 * Nell'app Android (TWA) le offerte a pagamento non vengono ne' caricate ne'
 * mostrate (app "consumption-only" per Google Play). Sul web non cambia nulla.
 */
export default function CertificationPackageOffers(props: CertificationPackageOffersProps) {
  const isTwa = useTwa();
  if (isTwa) return null;
  // Packages promoted only in their commercial languages (EIPASS: see isPackageCertificationOfferedInLang).
  if (!isPackageCertificationOfferedInLang(props.certificationSlug, props.lang)) return null;
  return <CertificationPackageOffersInner {...props} />;
}

function CertificationPackageOffersInner({ lang, certificationSlug, resources, certificationName: nameOverride, scopeNote, freeQuizHref }: CertificationPackageOffersProps) {
  const t = TEXT[lang];
  const comparison = {
    it: { free: ["Quiz di esercitazione", "Test diagnostico", "Mock Exam con punteggio"], subscription: "Abbonamento", premium: ["Tutte le certificazioni", "Spiegazioni illimitate", "Mock Review", "Ripasso degli errori", "Guide PDF e mappe disponibili", "Scenari pratici disponibili"] },
    en: { free: ["Practice quizzes", "Diagnostic assessment", "Scored Mock Exam"], subscription: "Subscription", premium: ["All certifications", "Unlimited explanations", "Mock Review", "Mistake review", "Available PDF guides and maps", "Available practice scenarios"] },
    fr: { free: ["Quiz d’entraînement", "Évaluation diagnostique", "Examen blanc noté"], subscription: "Abonnement", premium: ["Toutes les certifications", "Explications illimitées", "Mock Review", "Révision des erreurs", "Guides PDF et cartes disponibles", "Scénarios pratiques disponibles"] },
    es: { free: ["Cuestionarios de práctica", "Evaluación diagnóstica", "Simulacro con puntuación"], subscription: "Suscripción", premium: ["Todas las certificaciones", "Explicaciones ilimitadas", "Mock Review", "Repaso de errores", "Guías PDF y mapas disponibles", "Escenarios prácticos disponibles"] },
  }[lang];
  const { user, isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<Payload | null>(null);
  const [standardResources, setStandardResources] = useState<CertificationResources | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<string | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (detectTwa() || authLoading) return;
    setData(null); // Reload ownership and offer availability after authentication.
    let alive = true;
    apiFetch(`/packages/offers/${encodeURIComponent(certificationSlug)}${isAdmin ? "?include_inactive=1" : ""}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => { if (alive) setData(v); })
      .catch(() => {});
    return () => { alive = false; };
  }, [certificationSlug, isAdmin, user?.id, authLoading]);

  const offers = useMemo(() => data?.offers || [], [data]);
  const standardResourceData = certificationSlug === EIPASS_STANDARD_SLUG ? standardResources : null;
  const certificationId = data?.certificationId ?? resources?.certificationId ?? standardResourceData?.certificationId ?? null;
  const certificationName = nameOverride || resources?.certificationName || standardResourceData?.certificationName || null;

  useEffect(() => {
    if (resources || certificationSlug !== EIPASS_STANDARD_SLUG || !offers.some((o) => o.productCode === "dolphin-study")) return;

    let alive = true;
    apiFetch(`/certifications/${encodeURIComponent(certificationSlug)}/resources?lang=${lang}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((payload: {
        certification?: { name?: string; id?: number | string | null };
        resources?: Omit<CertificationResources, "certificationName" | "certificationId">;
      } | null) => {
        if (!alive || !payload?.resources) return;
        setStandardResources({
          certificationName: payload.certification?.name ?? null,
          certificationId: payload.certification?.id != null ? Number(payload.certification.id) : null,
          ...payload.resources,
        });
      })
      .catch(() => {
        if (alive) setStandardResources(null);
      });

    return () => { alive = false; };
  }, [certificationSlug, lang, offers, resources]);

  // Offers load after hydration, so native fragment scrolling can run too early.
  useEffect(() => {
    const target = offers.find(o => window.location.hash === `#package-offer-${o.code}`);
    if (target) {
      document.getElementById(`package-offer-${target.code}`)?.scrollIntoView({ block: "start" });
    }
  }, [offers]);

  // package_viewed: evento esistente package_offer_viewed, ora anche nel funnel V2
  // (visitor/session/pathname) oltre che in GA4. Una volta per sessione e cert.
  useEffect(() => {
    if (!offers.length) return;
    const metadata = {
      certification_id: certificationId,
      offer_codes: offers.map((o) => o.code).join(","),
      product_types: offers.map((o) => o.productCode).join(","),
      source_page: "certification_page",
    };
    trackFunnelEventOnce(`package_offer_viewed:${certificationSlug}`, {
      event: "package_offer_viewed", cert_slug: certificationSlug, lang, metadata,
    });
    trackEventOnce(`package_offer_viewed:${certificationSlug}`, "package_offer_viewed", {
      language: lang, user_state: analyticsUserStateFrom(user), certification_slug: certificationSlug,
      certification_id: certificationId, source_page: "certification_page",
    });
  }, [offers, certificationSlug, certificationId, lang, user]);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("package_offer");
    const saved = readPackageIntent(certificationSlug, lang);
    // A copied URL can highlight a public offer, never authorize or start checkout.
    const code = fromUrl || saved;
    const offer = offers.find(o => o.code === code);
    setSelectedOffer(offer?.code ?? null);
  }, [offers, certificationSlug, lang]);

  useEffect(() => {
    if (selectedOffer) document.getElementById("package-resume")?.closest("article")?.scrollIntoView({ block: "start" });
  }, [selectedOffer, offers]);

  if (!offers.length) return null;

  const shortcutHost = typeof document !== "undefined" ? document.getElementById("cert-package-shortcut") : null;
  const publicOfferAvailable = offers.some(o => o.status === "active" && o.checkoutAvailable && !o.blockedReason);

  const money = (o: Offer) =>
    new Intl.NumberFormat(lang === "en" ? "en-IE" : `${lang}-${lang.toUpperCase()}`, { style: "currency", currency: o.currency })
      .format((o.effectiveAmountMinor ?? o.amountMinor) / 100);

  const checkout = async (o: Offer) => {
    if (authLoading || inFlight.current || o.blockedReason) return;
    inFlight.current = true;
    setBusy(o.code);
    setError(null);
    const purchaseType = o.purchaseType || "purchase";
    const gateInstanceId = user?.id != null ? readPostGateCohort(user.id)?.gateInstanceId ?? null : null;
    const origin = resolveCommercialOrigin(window.location.search);
    const commercialMeta = {
      certification_id: certificationId,
      offer_code: o.code,
      product_type: o.productCode,
      purchase_type: "certification_package",
      package_purchase_type: purchaseType,
      access_duration_days: o.accessDurationDays ?? null,
      source_page: "certification_page",
    };
    // package_cta_clicked: evento esistente package_selected (anche per guest,
    // prima del redirect al login, per misurare l'intenzione).
    trackFunnelEvent({
      event: "package_selected", cert_slug: certificationSlug, lang, paywall_type: origin.paywallType,
      gate_instance_id: gateInstanceId, metadata: commercialMeta,
    });
    trackEvent("package_selected", {
      language: lang, user_state: analyticsUserStateFrom(user), certification_slug: certificationSlug,
      product_type: o.productCode, purchase_type: purchaseType, source_page: "certification_page",
    });
    if (!user) {
      savePackageIntent({ offerCode: o.code, certificationSlug, lang });
      const returnPath = packageReturnPath(pathname || "/", window.location.search, o.code);
      router.push(`${lang === "en" ? "" : `/${lang}`}/login?redirect=${encodeURIComponent(returnPath || pathname || "/")}`);
      return;
    }
    if (!o.checkoutAvailable || !isCheckoutAllowedHost(window.location.hostname)) {
      setError(o.checkoutAvailable ? CHECKOUT_BLOCKED_NOTICE : t.inactive);
      inFlight.current = false;
      setBusy(null);
      return;
    }
    const checkoutScope = `package:${o.code}:${lang}:${origin.paywallType || ""}:${gateInstanceId || ""}`;
    try {
      trackFunnelEvent({
        event: "checkout_attempted", cert_slug: certificationSlug, lang, paywall_type: origin.paywallType,
        gate_instance_id: gateInstanceId, metadata: commercialMeta,
      });
      trackEvent("checkout_attempted", {
        language: lang, certification_slug: certificationSlug, user_state: analyticsUserStateFrom(user), plan_type: o.productCode,
        purchase_type: "certification_package", source_page: "certification_page", gate_instance_id: gateInstanceId,
      });
      // Ledger commerce esistente (commerce_events).
      void apiFetch("/packages/events", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "package_selected", offerCode: o.code, source: "certification_page" }),
      }).catch(() => {});
      const checkoutContext = await checkoutRequest(checkoutScope);
      const r = await apiFetch("/packages/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerCode: o.code, lang, source: "certification_page", idempotencyKey: checkoutContext.requestId,
          // Solo attribuzione funnel: il backend ricava offerta/prezzo/certificazione dal server.
          analytics: checkoutContext.analytics,
          session_id: getAnonymousSessionId() ?? null,
          visitor_id: getAnonymousVisitorId() ?? null,
          gate_instance_id: gateInstanceId,
          paywall_type: origin.paywallType,
        }),
      });
      const body = await r.json().catch(() => ({}));
      if (r.status === 401) {
        savePackageIntent({ offerCode: o.code, certificationSlug, lang });
        const returnPath = packageReturnPath(pathname || "/", window.location.search, o.code);
        router.push(`${lang === "en" ? "" : `/${lang}`}/login?redirect=${encodeURIComponent(returnPath || pathname || "/")}`);
        return;
      }
      if (!r.ok) throw new Error(body.error || "CHECKOUT_FAILED");
      const checkoutUrl = typeof body.url === "string" ? body.url.trim() : "";
      if (!checkoutUrl) throw new Error("CHECKOUT_FAILED");
      trackCheckoutCreated(body.sessionId, {purchase_type:"certification_package", plan_type:o.productCode, certification_slug:certificationSlug, language:lang});
      window.location.href = checkoutUrl;
    } catch (e) {
      const code = e instanceof Error ? e.message : "CHECKOUT_FAILED";
      // Only a backend-proven dead session lets the next explicit click use a new
      // request id. Completed/uncertain/other errors keep the key (no duplicate order).
      if (code === "CHECKOUT_SESSION_NOT_REUSABLE") discardCheckoutRequest(checkoutScope);
      setError(errorMessage(code, t));
      setBusy(null);
      inFlight.current = false;
    }
  };

  const offerResources = resources ?? standardResourceData;
  const counts = {
    questionCount: offerResources?.quiz.questionCount,
    labCount: offerResources?.labs?.count,
    scenarioCount: offerResources?.scenarios?.count,
    guidePages: offerResources?.guide?.pageCount,
    mapPages: offerResources?.maps?.pageCount,
  };
  const requireIncludedResources = certificationSlug === "eipass" || certificationSlug === EIPASS_STANDARD_SLUG;
  const ownsTier = (o: Offer) => data?.owned?.tier === o.productCode;

  return <>
    {shortcutHost?.nodeType === 1 && publicOfferAvailable && !data?.premium ? createPortal(<a href="#packages" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-blue-600 px-4 py-2 text-sm font-bold text-blue-800 hover:bg-blue-50">{{it:"Scopri i pacchetti di studio",en:"Explore study packages",fr:"Découvrir les packs de préparation",es:"Ver paquetes de estudio"}[lang]}</a>, shortcutHost) : null}
    <section id="packages" className="mb-6 scroll-mt-24 rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 p-4 sm:p-6 [&_article:has([data-package-selected])]:scroll-mt-24 [&_article:has([data-package-selected])]:ring-2 [&_article:has([data-package-selected])]:ring-indigo-600" aria-labelledby="package-title">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 id="package-title" className="text-xl font-black text-slate-950">{t.title}</h2>
      {data?.darkLaunch && isAdmin ? <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{t.inactive}</span> : null}
    </div>
    {data?.premium ? <p className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950">{t.warning}</p> : null}
    {/* Ogni scheda ha cinque righe: nome, prezzo, durata/pagamento, pulsante, poi informativa e funzioni. Le prime quattro sono
        condivise (subgrid): i pulsanti restano alla stessa quota anche se titoli e note hanno altezze diverse; aprire
        l'accordion allunga solo la propria scheda. */}
    <div className={`grid items-stretch gap-x-3 gap-y-0 sm:grid-cols-2 ${offers.length === 2 ? "xl:grid-cols-4" : offers.length === 1 ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}>
      <article className="mb-3 grid min-w-0 grid-rows-subgrid content-start rounded-xl border bg-white p-3 sm:p-4 row-span-5">
        <h3 className="flex min-w-0 flex-col items-start gap-2 text-lg! leading-tight! font-black"><PackageMascot tier="free" /><span className="min-w-0">Sloth Free</span></h3>
        <p className="mt-3 text-2xl font-black">{new Intl.NumberFormat(lang === "en" ? "en-IE" : lang, { style: "currency", currency: offers[0].currency, maximumFractionDigits: 0 }).format(0)}</p>
        <p className="mt-2 text-sm leading-snug text-slate-600">{{it:"Inizia senza pagare",en:"Start without paying",fr:"Commencez sans payer",es:"Empieza sin pagar"}[lang]}</p>
        <div>{freeQuizHref ? <a href={freeQuizHref} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-2 py-2 text-center text-sm font-bold text-white! hover:bg-blue-700">{{it:"Inizia gratis",en:"Start free",fr:"Commencer gratuitement",es:"Empezar gratis"}[lang]}</a> : null}</div>
        <ul className="mt-4 border-t border-slate-200 pt-3 space-y-1 text-sm leading-snug">{comparison.free.map(feature => <li key={feature}>✓ {feature}</li>)}</ul>
      </article>
      {offers.map((o) => {
        const complete = packageKind(o.productCode) === "complete";
        const hasDolphinBadge = o.productCode === "dolphin-study" && (certificationSlug === "eipass" || certificationSlug === EIPASS_STANDARD_SLUG) && Boolean(certificationName?.trim());
        const owned = ownsTier(o);
        const activeUntil = owned ? activeUntilLabel(data?.owned?.expiresAt, lang) : null;
        const renewal = o.purchaseType === "renewal";
        const blocked = !!o.blockedReason;
        const label = blocked ? t.owned
          : busy === o.code ? "…"
          : renewal ? t.renew
          : data?.premium ? `${t.getPack} ${complete ? "Complete" : "Study"}`
          : complete && data?.owned?.tier === "dolphin-study" ? t.upgrade
          : t.buy;
        return <article key={o.code} className={`relative mb-3 grid min-w-0 grid-rows-subgrid content-start rounded-xl border p-3 sm:p-4 row-span-5 ${complete ? "border-indigo-400 bg-indigo-50 shadow-sm" : "bg-white"}`}>
          {complete ? <span className="absolute -top-2.5 right-3 rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-bold uppercase text-white">{t.recommended}</span> : null}
          <div className="flex min-w-0 flex-col items-start gap-2">
            {o.productCode === "dolphin-study" ? <PackageMascot tier="dolphin-study" /> : o.productCode === "octopus-complete" ? <PackageMascot tier="octopus-complete" /> : null}
            <div className="flex min-w-0 flex-col items-start gap-1">
              <h3 className="min-w-0 text-lg! leading-tight! font-black text-slate-950 break-normal">{hasDolphinBadge ? certificationName : packageDisplayName(o.productCode, certificationName, lang)}</h3>
              {hasDolphinBadge
                ? <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-bold text-cyan-900">Dolphin Study</span>
                : null}
            </div>
          </div>
          <p className="mt-3 text-2xl font-black">{money(o)}</p>
          <div className="mt-1">
            <p className="text-xs font-bold uppercase text-slate-500">{oneTimePaymentLabel(lang)}</p>
            <p className="mt-1 text-sm font-semibold text-indigo-900">{accessValidityLabel(o.accessDurationDays, lang)}</p>
            {scopeNote ? <p className="mt-2 text-xs text-slate-600">{scopeNote}</p> : null}
            {activeUntil ? <p className="mt-2 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">{activeUntil}</p> : null}
          </div>
          <div className="mt-3">
            {/* Ancora dell'offerta: assoluta (si posiziona sulla scheda, non occupa una riga) e accanto al messaggio di selezione. */}
            <div id={`package-offer-${o.code}`} className="pointer-events-none absolute inset-x-0 top-0 scroll-mt-24" aria-hidden="true" />
            <button type="button" disabled={blocked || authLoading || busy !== null} onClick={() => checkout(o)} className="min-h-11 w-full rounded-lg bg-slate-950 px-2 py-2 text-sm font-bold text-white disabled:opacity-50">{label}</button>
            {renewal ? <p className="mt-1 text-xs text-slate-500">{t.renewNote}</p> : null}
            {selectedOffer === o.code ? <p id="package-resume" data-package-selected role="status" className="mt-2 text-sm font-semibold text-indigo-900">{{
              it: "Pacchetto selezionato. Verifica l'offerta e conferma per continuare.",
              en: "Selected package. Review the offer and confirm to continue.",
              fr: "Pack sélectionné. Vérifiez l'offre et confirmez pour continuer.",
              es: "Paquete seleccionado. Revisa la oferta y confirma para continuar.",
            }[lang]}</p> : null}
          </div>
          {/* Dolphin e Octopus: informativa sul recesso subito sotto il pulsante di acquisto. */}
          <div>
            {blocked ? null : <PurchaseWithdrawalNotice lang={lang} kind="package" className="mt-3" />}
            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="text-sm leading-snug text-slate-600">{packageTagline(o.productCode, lang)}</p>
              <ul className="mt-2 space-y-1 text-sm leading-snug">{packageFeatures(o.productCode, counts, lang, o.includedResources, requireIncludedResources).map((f) => <li key={f}>✓ {f}</li>)}</ul>
            </div>
          </div>
        </article>;
      })}
      <article className="mb-3 grid min-w-0 grid-rows-subgrid content-start rounded-xl border border-blue-300 bg-blue-950 p-3 text-white sm:p-4 row-span-5">
        <h3 className="flex min-w-0 flex-col items-start gap-2 text-lg! leading-tight! font-black"><PackageMascot tier="premium" /><span className="min-w-0">Owl Premium</span></h3>
        <p className="mt-3 text-lg font-black">{comparison.subscription}</p>
        <p className="mt-2 text-sm leading-snug text-blue-100">{{it:"Accesso all’intero catalogo",en:"Access the entire catalog",fr:"Accès à tout le catalogue",es:"Acceso a todo el catálogo"}[lang]}</p>
        <div><a href={`${pricingPath(lang)}?source=package_offers&cta=package_offers_premium&certification_slug=${encodeURIComponent(certificationSlug)}`} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-white px-2 py-2 text-center text-sm font-bold text-blue-950!">{t.premiumCta}</a></div>
        <ul className="mt-4 border-t border-blue-300/40 pt-3 space-y-1 text-sm leading-snug text-blue-100">{comparison.premium.map(feature => <li key={feature}>✓ {feature}</li>)}</ul>
      </article>
    </div>
    {error ? <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p> : null}
  </section></>;
}
