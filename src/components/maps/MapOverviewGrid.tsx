"use client";

import ContentUpdateBadge from "@/components/certification/ContentUpdateBadge";
import { normalizeSlug } from "@/lib/cert-slug";
import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/paths";
import { useTwa } from "@/hooks/useTwa";
import { withLang } from "@/lib/i18n";
import { pricingPath } from "@/lib/paths";
import { premiumClickMetadata } from "@/lib/commercial-origin";
import type { MapOverviewItem } from "@/lib/data";
import { canDownloadMap } from "@/lib/map-access";
import { checkoutOutcome, readPurchaseReturn, waitForPurchase, withoutPurchaseParams, type ConfirmationResult } from "@/lib/map-purchase";
import { apiFetch } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import WithdrawalConsentCheckbox from "@/components/legal/WithdrawalConsentCheckbox";
import { WITHDRAWAL_CONSENT_UI, withdrawalConsentPayload } from "@/lib/withdrawal-consent";
import { EOY_COPY, formatDayAfter, formatMoney, type SalePrice } from "@/lib/promo-end-of-year";
import { useEndOfYearSale } from "@/lib/promo-end-of-year-client";
import { EndOfYearStrip } from "@/components/promo/EndOfYearBanner";
import SalePriceTag from "@/components/promo/SalePriceTag";
import { trackEvent, trackFunnelEvent, userStatusFrom, type UserStatus } from "@/lib/analytics";

/** Item arricchito lato server col logo preso dal registry certificazioni */
export type MapCardItem = MapOverviewItem & { imageUrl: string | null };

type Props = {
  lang: Locale;
  items: MapCardItem[];
  /** Etichette "novità" per slug canonico, calcolate lato server. */
  updateLabels?: Record<string, string>;
};

const LABELS = {
  it: {
    badge: "CertifyQuiz Mappe",
    title: "Mappe concettuali PDF",
    subtitle:
      "Mappe concettuali scaricabili in PDF per fissare i concetti chiave delle certificazioni: anteprima gratuita, versione completa inclusa in Premium.",
    search: "Cerca certificazione o mappa...",
    empty:
      "Non ci sono ancora mappe pubblicate. Stiamo lavorando alle prime: torna a trovarci a breve.",
    noResults: "Nessun risultato trovato.",
    count: "mappe",
    premium: "Premium",
    pages: "pagine",
    preview: "Anteprima gratuita",
    download: "Scarica il PDF",
    downloading: "Download in corso…",
    trialBlocked: "Durante la prova gratuita non puoi scaricare le mappe PDF complete. Sono disponibili le anteprime; il download si sblocca dopo il primo pagamento.",
    downloadError: "Download non riuscito. Riprova.",
    unlock: "Sblocca guida e mappe",
    buy: "Acquista queste mappe",
    buying: "Apertura pagamento…",
    buyError: "Pagamento non disponibile. Riprova o aggiorna la pagina.",
    buyPending: "C'è già un pagamento in corso per questa raccolta. Attendi qualche istante e riprova: non ti verrà addebitato due volte.",
    alreadyOwned: "Hai già accesso a questa raccolta: puoi scaricarla.",
    purchased: "Acquistata",
    returnVerifying: "Stiamo confermando il tuo pagamento…",
    returnPaid: "Acquisto completato: la raccolta è sbloccata e resta tua, in tutte le lingue disponibili.",
    returnPending: "Il pagamento è ancora in elaborazione. Aggiorna la pagina tra qualche minuto: non ripetere l'acquisto.",
    returnClosed: "Questo ordine non è attivo (non completato, rimborsato o contestato). Se hai un addebito che non ti spieghi, scrivici.",
    returnUnknown: "Non troviamo questo ordine sul tuo account. Accedi con l'account usato per l'acquisto.",
    returnLogin: "Accedi con l'account usato per l'acquisto per vedere la raccolta.",
    returnCancelled: "Pagamento annullato: non è stato addebitato nulla.",
    login: "Accedi",
    italianOnly: "",
  },
  en: {
    badge: "CertifyQuiz Maps",
    title: "PDF concept maps",
    subtitle:
      "Downloadable PDF concept maps to lock in the key ideas of each certification: free preview, full version included in Premium.",
    search: "Search certification or map...",
    empty:
      "No maps published yet. The first ones are on their way — check back soon.",
    noResults: "No results found.",
    count: "maps",
    premium: "Premium",
    pages: "pages",
    preview: "Free preview",
    download: "Download PDF",
    downloading: "Downloading…",
    trialBlocked: "Full PDF map downloads are unavailable during the free trial. Previews remain available; downloads unlock after the first payment.",
    downloadError: "Download failed. Please try again.",
    unlock: "Unlock guide and maps",
    buy: "Buy these maps",
    buying: "Opening checkout…",
    buyError: "Checkout unavailable. Please retry or refresh.",
    buyPending: "A payment for this collection is already in progress. Wait a moment and try again: you will not be charged twice.",
    alreadyOwned: "You already have access to this collection: you can download it.",
    purchased: "Purchased",
    returnVerifying: "Confirming your payment…",
    returnPaid: "Purchase complete: the collection is unlocked and yours to keep, in every available language.",
    returnPending: "Your payment is still being processed. Refresh this page in a few minutes: do not buy it again.",
    returnClosed: "This order is not active (not completed, refunded or disputed). If you see a charge you do not recognise, contact us.",
    returnUnknown: "We cannot find this order on your account. Log in with the account used for the purchase.",
    returnLogin: "Log in with the account used for the purchase to see your collection.",
    returnCancelled: "Payment cancelled: you have not been charged.",
    login: "Log in",
    italianOnly: "🇮🇹 Currently in Italian only",
  },
  fr: {
    badge: "CertifyQuiz Cartes",
    title: "Cartes conceptuelles PDF",
    subtitle:
      "Cartes conceptuelles PDF téléchargeables pour ancrer les notions clés de chaque certification : aperçu gratuit, version complète incluse dans Premium.",
    search: "Rechercher une certification ou une carte...",
    empty:
      "Aucune carte publiée pour le moment. Les premières arrivent bientôt.",
    noResults: "Aucun résultat trouvé.",
    count: "cartes",
    premium: "Premium",
    pages: "pages",
    preview: "Aperçu gratuit",
    download: "Télécharger le PDF",
    downloading: "Téléchargement…",
    trialBlocked: "Le téléchargement des cartes PDF complètes est indisponible pendant l’essai gratuit. Les aperçus restent disponibles ; le téléchargement est débloqué après le premier paiement.",
    downloadError: "Échec du téléchargement. Réessayez.",
    unlock: "Débloquer le guide et les cartes",
    buy: "Acheter ces cartes",
    buying: "Ouverture du paiement…",
    buyError: "Paiement indisponible. Réessayez ou actualisez la page.",
    buyPending: "Un paiement est déjà en cours pour cette collection. Patientez un instant puis réessayez : vous ne serez pas débité deux fois.",
    alreadyOwned: "Vous avez déjà accès à cette collection : vous pouvez la télécharger.",
    purchased: "Achetée",
    returnVerifying: "Confirmation de votre paiement…",
    returnPaid: "Achat terminé : la collection est débloquée et vous la conservez, dans toutes les langues disponibles.",
    returnPending: "Votre paiement est encore en cours de traitement. Actualisez la page dans quelques minutes : ne rachetez pas la collection.",
    returnClosed: "Cette commande n’est pas active (non finalisée, remboursée ou contestée). Si un débit vous semble inexpliqué, contactez-nous.",
    returnUnknown: "Cette commande est introuvable sur votre compte. Connectez-vous avec le compte utilisé pour l’achat.",
    returnLogin: "Connectez-vous avec le compte utilisé pour l’achat pour retrouver votre collection.",
    returnCancelled: "Paiement annulé : aucun montant n’a été débité.",
    login: "Se connecter",
    italianOnly: "🇮🇹 Disponible uniquement en italien pour l'instant",
  },
  es: {
    badge: "CertifyQuiz Mapas",
    title: "Mapas conceptuales PDF",
    subtitle:
      "Mapas conceptuales en PDF descargables para fijar las ideas clave de cada certificación: vista previa gratuita, versión completa incluida en Premium.",
    search: "Buscar certificación o mapa...",
    empty:
      "Todavía no hay mapas publicados. Los primeros están en camino: vuelve pronto.",
    noResults: "No se encontraron resultados.",
    count: "mapas",
    premium: "Premium",
    pages: "páginas",
    preview: "Vista previa gratuita",
    download: "Descargar PDF",
    downloading: "Descargando…",
    trialBlocked: "Durante la prueba gratuita no puedes descargar los mapas PDF completos. Las vistas previas siguen disponibles; la descarga se habilita tras el primer pago.",
    downloadError: "Error al descargar. Inténtalo de nuevo.",
    unlock: "Desbloquear guía y mapas",
    buy: "Comprar estos mapas",
    buying: "Abriendo el pago…",
    buyError: "Pago no disponible. Reintenta o actualiza la página.",
    buyPending: "Ya hay un pago en curso para esta colección. Espera un momento y vuelve a intentarlo: no se te cobrará dos veces.",
    alreadyOwned: "Ya tienes acceso a esta colección: puedes descargarla.",
    purchased: "Comprada",
    returnVerifying: "Confirmando tu pago…",
    returnPaid: "Compra completada: la colección está desbloqueada y es tuya, en todos los idiomas disponibles.",
    returnPending: "Tu pago aún se está procesando. Actualiza la página en unos minutos: no vuelvas a comprarla.",
    returnClosed: "Este pedido no está activo (no completado, reembolsado o disputado). Si ves un cargo que no reconoces, escríbenos.",
    returnUnknown: "No encontramos este pedido en tu cuenta. Inicia sesión con la cuenta usada en la compra.",
    returnLogin: "Inicia sesión con la cuenta usada en la compra para ver tu colección.",
    returnCancelled: "Pago cancelado: no se te ha cobrado nada.",
    login: "Iniciar sesión",
    italianOnly: "🇮🇹 Por ahora solo en italiano",
  },
} as const;

/**
 * Base comune ai tre CTA della card: stessa altezza (il bordo è sempre
 * presente, trasparente dove non serve, così i bottoni impilati si allineano)
 * e tap target di 44px come da linee guida mobile.
 */
const ACTION_BASE =
  "inline-flex min-h-[44px] items-center justify-center rounded-xl border px-4 py-2 text-center text-sm font-semibold transition";

/** Pagina di login nella lingua corrente, con ritorno al percorso indicato. */
const loginHref = (lang: Locale, returnTo: string) => withLang(lang, "/login?redirect=" + encodeURIComponent(returnTo));

/**
 * Secondo passo dell'acquisto: dichiarazione sul recesso (casella mai preselezionata) e conferma. Sta nella card
 * solo dopo il clic su "Acquista", per non ripetere il testo in tutta la griglia.
 */
export function PurchaseConsentPanel({
  lang, id, price, checked, invalid, buying, onChange, onProceed, onCancel, inputRef,
}: {
  lang: Locale;
  id: string;
  price: string;
  checked: boolean;
  invalid: boolean;
  buying: boolean;
  onChange: (checked: boolean) => void;
  onProceed: () => void;
  onCancel: () => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const t = LABELS[lang];
  const ui = WITHDRAWAL_CONSENT_UI[lang];
  return (
    <div data-twa-hide="1" className="flex flex-col gap-2">
      <WithdrawalConsentCheckbox lang={lang} id={id} checked={checked} invalid={invalid} onChange={onChange} inputRef={inputRef} />
      <button type="button" onClick={onProceed} disabled={buying}
        className={`${ACTION_BASE} border-transparent bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60`}>
        {buying ? t.buying : `${ui.proceed} (${price})`}
      </button>
      <button type="button" onClick={onCancel} disabled={buying}
        className="min-h-[44px] text-sm font-semibold text-slate-600 underline disabled:opacity-60">
        {ui.cancel}
      </button>
    </div>
  );
}

export function MapCard({
  lang,
  item,
  access,
  userStatus,
  updateLabel,
  purchase,
  sale = null,
  saleEndsAt = 0,
}: {
  lang: Locale;
  item: MapCardItem;
  access: MapOverviewItem["access"];
  userStatus: UserStatus;
  /**
   * Presente solo quando l'acquisto singolo si puo' proporre (deciso dalla griglia: sessione risolta, fuori
   * dall'app Android, vendita attiva). La card resta senza dipendenze di contesto.
   */
  purchase?: { signedIn: boolean; onAccessChanged: () => void; onPriceChanged?: () => void };
  /** Prezzo Speciale Fine Anno calcolato dal server; assente fuori campagna. */
  sale?: SalePrice | null;
  /** Fine della campagna (server), per indicare da quando vale il prezzo successivo. */
  saleEndsAt?: number;
  updateLabel?: string;
}) {
  const t = LABELS[lang];
  const [downloading, setDownloading] = useState(false);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const showBuy = !!purchase && item.purchase_available === true && (access === "locked" || access === "trial");
  const price = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(sale ? sale.amountMinor / 100 : item.price);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const consentRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (confirming) consentRef.current?.focus();
  }, [confirming]);

  // Tornando indietro dalla pagina Stripe il browser puo' ripristinare la pagina dalla cache con il pulsante
  // ancora in "Apertura pagamento…": si riattiva.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setBuying(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  const previewHref = `/api/backend/maps/${encodeURIComponent(
    item.slug
  )}/preview?lang=${lang}`;

  const trackMapEvent = (eventName: string) =>
    trackEvent(eventName, {
      certification_slug: item.certification_slug,
      map_slug: item.slug,
      language: lang,
      user_status: userStatus,
      source_page: "maps_page",
      resource_type: "map",
    });

  function handlePreviewClick() {
    trackMapEvent("map_preview_viewed");
  }

  function handleLockedClick() {
    trackMapEvent("premium_cta_clicked");

    // ✅ Tracking click Premium nel funnel (DB), oltre a GA4 sopra
    trackFunnelEvent({
      event: "premium_clicked_map_locked",
      cert_slug: item.certification_slug,
      topic_slug: null,
      lang,
      metadata: premiumClickMetadata("map_locked"),
    });
  }

  const goToLogin = () => window.location.assign(loginHref(lang, window.location.pathname));

  /** Primo clic: accesso se serve, altrimenti apre il riquadro con la dichiarazione. Nessun pagamento qui. */
  function handleBuy() {
    if (!purchase || !showBuy) return;
    if (!purchase.signedIn) {
      goToLogin();
      return;
    }
    setError(null);
    setNotice(null);
    setConfirming(true);
  }

  function handleCancel() {
    setConfirming(false);
    setConsent(false);
    setConsentMissing(false);
    setError(null);
  }

  async function handleProceed() {
    if (buying || !purchase || !showBuy) return;
    if (!consent) {
      setConsentMissing(true);
      consentRef.current?.focus();
      return;
    }
    setBuying(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch(
        `/maps/${encodeURIComponent(item.slug)}/checkout`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, withdrawal_consent: withdrawalConsentPayload(lang), ...(sale ? { expected_amount_minor: sale.amountMinor } : {}) }) },
        // il rientro al login lo gestisce questa pagina, nella lingua corrente
        { redirectOnUnauthorized: false }
      );
      const outcome = checkoutOutcome(res.status, await res.json().catch(() => null));
      if (outcome.type === "redirect") {
        window.location.assign(outcome.url);
        return;
      }
      if (outcome.type === "login") {
        goToLogin();
        return;
      }
      if (outcome.type === "owned") {
        setNotice(t.alreadyOwned);
        setConfirming(false);
        purchase.onAccessChanged();
      } else if (outcome.type === "consent") {
        setError(WITHDRAWAL_CONSENT_UI[lang].outdated);
      } else if (outcome.type === "price_changed") {
        setError(EOY_COPY[lang].priceChanged);
        purchase.onPriceChanged?.();
      } else {
        setError(outcome.type === "pending" ? t.buyPending : t.buyError);
      }
    } catch {
      setError(t.buyError);
    }
    setBuying(false);
  }

  async function handleDownload() {
    trackMapEvent("study_map_download_clicked");
    setError(null);
    setDownloading(true);

    try {
      const res = await apiFetch(
        `/maps/${encodeURIComponent(item.slug)}/download?lang=${lang}`
      );

      if (!res.ok) {
        if (res.status === 403 && (await res.json().catch(() => null))?.error === "trial_pdf_restricted") { setError(t.trialBlocked); return; }
        throw new Error("download_failed");
      }

      const blob = await res.blob();
      if (!blob.size) throw new Error("empty_pdf");

      const pdfBlob =
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], { type: "application/pdf" });

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${item.slug}.pdf`;
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      console.error("Map PDF download failed:", err);
      setError(t.downloadError);
    } finally {
      setDownloading(false);
    }
  }

  const meta = item.page_count ? `${item.page_count} ${t.pages}` : null;

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-sm transition hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-0.5"
            />
          ) : null}
          <p
            className="truncate text-xs font-semibold text-slate-500"
            title={item.certification_name}
          >
            {item.certification_name}
          </p>
        </div>

        {access === "purchased" ? (
          <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            ✓ {t.purchased}
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            ⭐ {t.premium}
          </span>
        )}
      </div>

      {updateLabel ? <ContentUpdateBadge label={updateLabel} className="mb-2 w-fit" /> : null}

      <h2
        className="mb-2 line-clamp-2 text-lg font-extrabold text-slate-950"
        title={item.title}
      >
        {item.title}
      </h2>

      {item.description ? (
        <p className="mb-3 line-clamp-3 text-sm leading-5 text-slate-600">
          {item.description}
        </p>
      ) : null}

      {lang !== "it" && !item.lang_available && t.italianOnly ? (
        <p className="mb-2 inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          {t.italianOnly}
        </p>
      ) : null}

      {meta ? (
        <p className="mb-3 text-xs font-semibold text-slate-500">
          {meta}
        </p>
      ) : null}

      {error ? <p role="alert" className="mb-2 text-xs text-red-600">{error}</p> : null}
      {notice ? <p role="status" className="mb-2 text-xs text-emerald-700">{notice}</p> : null}

      <div className="mt-auto flex flex-col gap-2 pt-2">
        <a
          href={previewHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handlePreviewClick}
          className={`${ACTION_BASE} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`}
        >
          👁️ {t.preview}
        </a>

        {showBuy && sale ? (
          <p className="text-center">
            <SalePriceTag lang={lang} sale={sale} className="justify-center" />
            {sale.kind === "launch" && saleEndsAt ? (
              <span className="block text-xs text-slate-600">{EOY_COPY[lang].later(formatDayAfter(saleEndsAt, lang), formatMoney(sale.laterAmountMinor, sale.currency, lang))}</span>
            ) : null}
          </p>
        ) : null}

        {showBuy && !confirming ? (
          <button type="button" onClick={handleBuy} data-twa-hide="1"
            className={`${ACTION_BASE} border-transparent bg-indigo-600 text-white hover:bg-indigo-700`}>
            {`${t.buy} (${price})`}
          </button>
        ) : null}

        {showBuy && confirming ? (
          <PurchaseConsentPanel
            lang={lang}
            id={`map-consent-${item.slug}`}
            price={price}
            checked={consent}
            invalid={consentMissing}
            buying={buying}
            inputRef={consentRef}
            onChange={(value) => {
              setConsent(value);
              if (value) setConsentMissing(false);
            }}
            onProceed={handleProceed}
            onCancel={handleCancel}
          />
        ) : null}

        {canDownloadMap(access) ? (
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className={`${ACTION_BASE} border-transparent bg-slate-900 text-white hover:opacity-90 disabled:opacity-60`}
          >
            {downloading ? t.downloading : `⬇️ ${t.download}`}
          </button>
        ) : (
          <Link
            href={`${pricingPath(lang)}?source=map_preview&cta=map_locked&certification_slug=${encodeURIComponent(item.certification_slug)}&map_slug=${encodeURIComponent(item.slug)}`}
            onClick={handleLockedClick}
            className={`${ACTION_BASE} border-transparent bg-amber-500 text-white hover:bg-amber-600`}
          >
            🔒 {t.unlock}
          </Link>
        )}
      </div>
    </article>
  );
}

type LiveAccess = {
  owner: number;
  values: Record<number, { access: MapOverviewItem["access"]; purchasable: boolean }>;
};

export type ReturnState =
  | { status: "verifying" | "cancelled" }
  | { status: ConfirmationResult; returnTo: string };

/**
 * Ritorno da Stripe sulla pagina mappe (?purchase=success&order=… oppure ?purchase=cancel). Il parametro non
 * concede nulla: per il successo si chiede al backend lo stato dell'ordine finche' non e' definitivo.
 */
function usePurchaseReturn(authLoading: boolean, userId: number | null, onPaid: () => void): ReturnState | null {
  // Letto dopo il montaggio: la pagina e' statica e non conosce la query string.
  const [arrival, setArrival] = useState<{ query: ReturnType<typeof readPurchaseReturn>; returnTo: string } | null>(null);
  const [state, setState] = useState<ReturnState | null>(null);

  useEffect(() => {
    const query = readPurchaseReturn(window.location.search);
    if (!query) return;
    setArrival({ query, returnTo: window.location.pathname + window.location.search });
    if (query.kind === "cancel") {
      setState({ status: "cancelled" });
      window.history.replaceState(window.history.state, "", withoutPurchaseParams(window.location.href));
    } else {
      setState({ status: "verifying" });
    }
  }, []);

  useEffect(() => {
    if (arrival?.query?.kind !== "success" || authLoading) return;
    const { orderId } = arrival.query;
    const { returnTo } = arrival;
    if (userId === null) {
      setState({ status: "unauthorized", returnTo });
      return;
    }
    let cancelled = false;
    setState({ status: "verifying" });
    waitForPurchase(
      async () => {
        const res = await apiFetch(`/map-purchases/${orderId}/confirm`, { method: "POST" }, { redirectOnUnauthorized: false });
        return { status: res.status, body: await res.json().catch(() => null) };
      },
      { cancelled: () => cancelled }
    ).then((result) => {
      if (cancelled) return;
      setState({ status: result, returnTo });
      // L'URL si ripulisce solo a esito definitivo: finche' e' in elaborazione, ricaricare riprende la verifica.
      if (result === "paid" || result === "closed") {
        window.history.replaceState(window.history.state, "", withoutPurchaseParams(window.location.href));
      }
      if (result === "paid") onPaid();
    });
    return () => {
      cancelled = true;
    };
  }, [arrival, authLoading, userId, onPaid]);

  return state;
}

export function PurchaseReturnBanner({ lang, state }: { lang: Locale; state: ReturnState }) {
  const t = LABELS[lang];
  const message: Record<ReturnState["status"], string> = {
    verifying: t.returnVerifying,
    paid: t.returnPaid,
    pending: t.returnPending,
    closed: t.returnClosed,
    not_found: t.returnUnknown,
    unauthorized: t.returnLogin,
    cancelled: t.returnCancelled,
  };
  const tone =
    state.status === "paid"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : state.status === "verifying" || state.status === "cancelled"
        ? "border-slate-200 bg-white text-slate-800"
        : "border-amber-200 bg-amber-50 text-amber-900";

  return (
    <section role="status" aria-live="polite" data-purchase-status={state.status} className={`mt-5 rounded-2xl border p-4 text-sm font-semibold ${tone}`}>
      <p>{message[state.status]}</p>
      {"returnTo" in state && (state.status === "unauthorized" || state.status === "not_found") ? (
        <a href={loginHref(lang, state.returnTo)} className="mt-2 inline-flex min-h-[44px] items-center font-bold underline">
          {t.login}
        </a>
      ) : null}
    </section>
  );
}

export default function MapOverviewGrid({ lang, items, updateLabels = {} }: Props) {
  const t = LABELS[lang];
  const [query, setQuery] = useState("");
  const { loading: authLoading, user } = useAuth();
  const userId = user?.id ?? null;
  const isTwa = useTwa();
  const [liveAccess, setLiveAccess] = useState<LiveAccess | null>(null);
  const [accessVersion, setAccessVersion] = useState(0);
  const refreshAccess = useCallback(() => setAccessVersion((v) => v + 1), []);
  const purchaseReturn = usePurchaseReturn(authLoading, userId, refreshAccess);
  const sale = useEndOfYearSale(lang);

  // items arriva da un fetch server-side non autenticato (cache 1h): per un
  // utente Premium mostrerebbe sempre "locked". Qui rifacciamo la stessa
  // chiamata col token per avere lo stato reale.
  useEffect(() => {
    let cancelled = false;

    async function loadAccess() {
      if (userId === null) {
        setLiveAccess(null);
        return;
      }
      try {
        const res = await apiFetch(`/maps?lang=${lang}`);
        const json = await res.json().catch(() => null);
        if (!cancelled && Array.isArray(json?.items)) {
          const values: LiveAccess["values"] = {};
          for (const it of json.items) values[it.id] = { access: it.access, purchasable: it.purchase_available === true };
          setLiveAccess({ owner: userId, values });
        }
      } catch {
        // silenzioso: si resta sul fallback SSR (locked)
      }
    }

    if (!authLoading) loadAccess();

    return () => {
      cancelled = true;
    };
  }, [authLoading, userId, lang, accessVersion]);

  // Vista lista: una volta sola quando la pagina ha risorse da mostrare.
  // authLoading in dipendenza cosi' lo status utente e' quello vero, non
  // sempre "anonymous" per la finestra prima che /me risponda.
  useEffect(() => {
    if (authLoading || items.length === 0) return;

    trackEvent("study_map_list_viewed", {
      language: lang,
      user_status: userStatusFrom(user),
      source_page: "maps_page",
      resource_type: "map",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, items.length, lang]);

  const userStatus = userStatusFrom(authLoading ? null : user);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;

    return items.filter(
      (item) =>
        item.certification_name.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:py-8">
      <section className="rounded-3xl bg-slate-950 px-5 py-6 text-white shadow-sm md:px-8 md:py-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="mb-3 inline-flex rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-200">
              {t.badge}
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
              {t.title}
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-200 md:text-base">
              {t.subtitle}
            </p>
          </div>

          {items.length > 0 ? (
            <div className="rounded-2xl bg-white/10 px-4 py-3 text-center">
              <div className="text-2xl font-extrabold">{items.length}</div>
              <div className="text-xs font-semibold text-slate-300">
                {t.count}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {purchaseReturn ? <PurchaseReturnBanner lang={lang} state={purchaseReturn} /> : null}

      {/* Sulla pagina mappe solo se le mappe si possono davvero comprare scontate. */}
      {sale.mapsIncluded ? <EndOfYearStrip lang={lang} sale={sale} placement="maps" className="mt-5" /> : null}

      {items.length === 0 ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">
          {t.empty}
        </section>
      ) : (
        <>
          <section className="mt-5">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </section>

          {filtered.length === 0 ? (
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">
              {t.noResults}
            </section>
          ) : (
            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((item) => {
                // Per un utente autenticato valgono solo i SUOI dati: finche' non arrivano niente pulsante di
                // acquisto (un abbonato vedrebbe altrimenti "Acquista" per un istante).
                // Per un anonimo l'elenco e' in cache per un'ora: un'offerta appena confermata dal server dice gia' che
                // la vendita e' aperta.
                const mine = userId !== null && liveAccess?.owner === userId ? liveAccess.values[item.id] : undefined;
                return (
                  <MapCard
                    key={item.id}
                    lang={lang}
                    item={{ ...item, purchase_available: userId === null ? item.purchase_available || !!sale.priceOf("map", item.slug) : mine?.purchasable === true }}
                    access={mine?.access ?? item.access}
                    updateLabel={updateLabels[normalizeSlug(item.certification_slug)]}
                    userStatus={userStatus}
                    // Nell'app Android (TWA) nessun checkout, per le norme di pagamento di Google Play.
                    purchase={authLoading || isTwa ? undefined : { signedIn: userId !== null, onAccessChanged: refreshAccess, onPriceChanged: sale.refresh }}
                    sale={sale.priceOf("map", item.slug)}
                    saleEndsAt={sale.endsAt}
                  />
                );
              })}
            </section>
          )}
        </>
      )}
    </main>
  );
}
