"use client";
import NewYearCountdown from "./NewYearCountdown";
import { useEffect, useRef, useState } from "react";
import { apiFetch, getToken } from "@/lib/auth";
import { isCheckoutAllowedHost, CHECKOUT_BLOCKED_NOTICE } from "@/lib/checkout-intent";
import PurchaseWithdrawalNotice from "@/components/legal/PurchaseWithdrawalNotice";
import { trackEvent, trackEventOnce } from "@/lib/analytics";
import { NY_COPY, NEWYEAR_CAMPAIGN, NEWYEAR_PATH, formatDate, formatMoney, isCheckoutUrl, offerIsPurchasable, type NewYearOffer } from "@/lib/promo-newyear";
import { loginPath } from "@/lib/promo-christmas";
import type { Locale } from "@/lib/paths";

/** Card di acquisto. Mostra prezzo e condizioni di rinnovo SOLO se il server le conferma; l'importo del pagamento lo decide sempre il server. */
export default function NewYearOffer({ lang, offer, source }: { lang: Locale; offer: NewYearOffer; source: string }) {
  const t = NY_COPY[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const pending = useRef(false);
  const purchasable = offerIsPurchasable(offer);

  useEffect(() => {
    setBlocked(null);
    if (!purchasable || !getToken()) return;
    let alive = true;
    apiFetch("/billing/newyear/eligibility", { cache: "no-store" }, { redirectOnUnauthorized: false })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive && j && j.eligible === false) setBlocked(String(j.code || "")); })
      .catch(() => {});
    return () => { alive = false; };
  }, [purchasable]);
  useEffect(() => { if (purchasable) trackEventOnce(`promo_offer_view:${NEWYEAR_CAMPAIGN}`, "promo_offer_view", { campaign: NEWYEAR_CAMPAIGN, source }); }, [purchasable, source]);

  if (!purchasable) return <p role="status" className="text-sm opacity-80" data-testid="newyear-unavailable">{offer.state === "upcoming" ? t.notYet : offer.state === "ended" ? t.ended : t.unavailable}</p>;
  const price = formatMoney(offer.amountMinor, offer.currency || "EUR", lang);

  async function buy() {
    if (pending.current) return;
    if (!isCheckoutAllowedHost(window.location.hostname)) { setError(CHECKOUT_BLOCKED_NOTICE); return; }
    if (!getToken()) { window.location.assign(`${loginPath(lang)}?redirect=${encodeURIComponent(NEWYEAR_PATH[lang])}`); return; }
    pending.current = true; setBusy(true); setError(null);
    trackEvent("promo_checkout_click", { campaign: NEWYEAR_CAMPAIGN, source });
    try {
      // Il corpo contiene SOLO la lingua: prezzo, utente e cliente non sono mai scelti dal client.
      const r = await apiFetch("/billing/newyear/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang }) }, { redirectOnUnauthorized: false });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(t.reasons[j?.code] || t.errors[j?.code] || t.errors.GENERIC); setBusy(false); pending.current = false; return; }
      if (!isCheckoutUrl(String(j.url))) throw new Error("bad url");
      window.location.assign(String(j.url));
    } catch { setError(t.errors.GENERIC); setBusy(false); pending.current = false; }
  }

  return (
    <div className="space-y-3" data-testid="newyear-checkout">
      <p className="text-4xl font-black" data-testid="newyear-price">{price}</p>
      {offer.endsAt && offer.serverNow ? <NewYearCountdown lang={lang} endsAt={offer.endsAt} serverNow={offer.serverNow} /> : null}
      <section aria-label={t.legalTitle} className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-slate-900 dark:border-amber-700 dark:bg-slate-800 dark:text-slate-100" data-testid="newyear-terms">
        <h3 className="font-bold">{t.legalTitle}</h3>
        <p className="mt-1">{offer.terms.renewal}</p>
        <p className="mt-1">{offer.terms.cancel}</p>
        <p className="mt-1" data-testid="newyear-purchase-limit">{offer.terms.purchaseLimit || t.purchaseLimit}</p>
      </section>
      <button type="button" disabled={busy || blocked !== null} onClick={() => void buy()}
        className="w-full rounded-xl bg-indigo-700 px-5 py-4 text-base font-bold text-white shadow hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
        {getToken() || busy ? t.buy : t.loginFirst} · {price}
      </button>
      {blocked !== null && <p role="status" className="text-sm font-medium text-amber-800 dark:text-amber-300">{t.reasons[blocked] || t.errors.OFFER_NOT_ACTIVE}</p>}
      <PurchaseWithdrawalNotice lang={lang} kind="subscription" />
      <p className="text-xs opacity-70">{t.endsOn} {formatDate(offer.endsAt - 1, lang)} · {t.legalText}</p>
      {error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
