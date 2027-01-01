"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { apiFetch, getToken } from "@/lib/auth";
import { isCheckoutAllowedHost, CHECKOUT_BLOCKED_NOTICE } from "@/lib/checkout-intent";
import PurchaseWithdrawalNotice from "@/components/legal/PurchaseWithdrawalNotice";
import { trackEvent, trackEventOnce } from "@/lib/analytics";
import { COPY, CHRISTMAS_CAMPAIGN, loginPath, formatMoney, christmasSelection } from "@/lib/promo-christmas";
import { certPath, pricingPath, type Locale } from "@/lib/paths";

export type PromoOffer = { code: string; certificationSlug: string; certificationName: string; amountMinor: number; currency: string; durationDays: number };

/** Selettore certificazione + acquisto. `fixedSlug` (card di certificazione) nasconde il selettore. */
export default function ChristmasCheckout({ lang, fixedSlug, source, preview = false }: { lang: Locale; fixedSlug?: string; source: string; preview?: boolean }) {
  const t = COPY[lang];
  const [offers, setOffers] = useState<PromoOffer[] | null>(null);
  const [offersState, setOffersState] = useState<string | null>(null);
  // Acquisto possibile SOLO se il server dichiara "active" e la landing non e' in anteprima (upcoming).
  const canBuy = !preview && offersState === "active";
  const [slug, setSlug] = useState(fixedSlug || "");
  const selectRef = useRef<HTMLSelectElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const pending = useRef(false);
  const idem = useRef<string>("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await apiFetch("/promo/christmas-2026/offers", { cache: "no-store" });
        const j = r.ok ? await r.json() : null;
        if (alive) { setOffersState(j?.state ?? null); setOffers(j?.state === "active" || (preview && j?.state === "upcoming") ? (j.offers as PromoOffer[]) : []); }
      } catch { if (alive) setOffers([]); }
    })();
    return () => { alive = false; };
  }, [preview]);

  const offer = useMemo(() => offers?.find((o) => o.certificationSlug === slug) || null, [offers, slug]);

  // Idoneita' (solo utenti autenticati): messaggio chiaro invece di un errore dopo il click.
  useEffect(() => {
    setBlockedReason(null);
    if (!offer || !canBuy || !getToken()) return;
    let alive = true;
    apiFetch(`/promo/christmas-2026/eligibility?certificationSlug=${encodeURIComponent(offer.certificationSlug)}`, { cache: "no-store" }, { redirectOnUnauthorized: false })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive && j && j.eligible === false) setBlockedReason(String(j.reason || "")); })
      .catch(() => {});
    return () => { alive = false; };
  }, [offer, canBuy]);

  useEffect(() => { if (fixedSlug) setSlug(fixedSlug); }, [fixedSlug]);
  useEffect(() => {
    if (!fixedSlug && offers?.length) setSlug((current) => current || christmasSelection(window.location.search, offers));
  }, [fixedSlug, offers]);
  useEffect(() => { if (offer) trackEventOnce(`promo_offer_view:${offer.code}`, "promo_offer_view", { campaign: CHRISTMAS_CAMPAIGN, source, certification: offer.certificationSlug }); }, [offer, source]);

  if (offers === null) return <div className="h-24 animate-pulse rounded-xl bg-slate-200/60 dark:bg-slate-700/40" aria-hidden />;
  if (!offers.length) return null;

  async function buy() {
    if (!offer || !canBuy || pending.current) return;
    if (!isCheckoutAllowedHost(window.location.hostname)) { setError(CHECKOUT_BLOCKED_NOTICE); return; }
    if (!getToken()) {
      trackEvent("promo_login_click", { campaign: CHRISTMAS_CAMPAIGN, source, certification: offer.certificationSlug });
      const back = window.location.pathname + `?cert=${encodeURIComponent(offer.certificationSlug)}`;
      window.location.assign(`${loginPath(lang)}?redirect=${encodeURIComponent(back)}`);
      return;
    }
    pending.current = true; setBusy(true); setError(null);
    if (!idem.current) idem.current = `${CHRISTMAS_CAMPAIGN}:${offer.code}:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    trackEvent("promo_checkout_click", { campaign: CHRISTMAS_CAMPAIGN, source, certification: offer.certificationSlug });
    try {
      const r = await apiFetch("/promo/christmas-2026/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerCode: offer.code, lang, source, idempotencyKey: idem.current }),
      }, { redirectOnUnauthorized: false });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = j?.error === "NOT_ELIGIBLE" ? (t.reasons[j.reason] || t.errors.NOT_ELIGIBLE) : t.errors[j?.error] || t.errors.GENERIC;
        if (j?.error !== "CHECKOUT_ALREADY_IN_PROGRESS" && j?.error !== "CHECKOUT_STATE_UNCERTAIN") idem.current = "";
        setError(msg); setBusy(false); pending.current = false; return;
      }
      const url = new URL(String(j.url));
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") throw new Error("bad url");
      window.location.assign(url.toString());
    } catch { setError(t.errors.GENERIC); setBusy(false); pending.current = false; }
  }

  const price = offer ? formatMoney(offer.amountMinor, offer.currency, lang) : "";
  const blocked = blockedReason !== null;
  return (
    <div className="space-y-3" data-testid="christmas-checkout">
      {!fixedSlug && (
        <div>
          <label htmlFor="xmas-cert" className="block text-sm font-semibold">{t.chooseCert}</label>
          <p className="text-xs opacity-70">{t.chooseHint}</p>
          <select ref={selectRef} id="xmas-cert" value={slug} onChange={(e) => { setSlug(e.target.value); idem.current = ""; setError(null); }}
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
            <option value="">—</option>
            {offers.map((o) => <option key={o.code} value={o.certificationSlug}>{o.certificationName}</option>)}
          </select>
        </div>
      )}
      {!offer && !fixedSlug && (
        <button type="button" disabled={!canBuy} data-testid="christmas-choose-continue"
          onClick={() => selectRef.current?.focus()}
          className="w-full rounded-xl bg-red-700 px-5 py-4 text-base font-bold text-white shadow hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
          {canBuy ? t.chooseContinue : t.notYet}
        </button>
      )}
      {offer && (
        <>
          <button type="button" disabled={busy || blocked || !canBuy} data-testid="christmas-buy" onClick={() => void buy()}
            className="w-full rounded-xl bg-red-700 px-5 py-4 text-base font-bold text-white shadow hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
            {!canBuy ? t.notYet : getToken() || busy ? t.buy(offer.certificationName) : t.loginFirst} · {price}
          </button>
          {blocked && <p role="status" className="text-sm font-medium text-amber-800 dark:text-amber-300">{t.reasons[blockedReason as string] || t.errors.NOT_ELIGIBLE}</p>}
          <p className="text-xs opacity-80">{t.noRenew}</p>
          <PurchaseWithdrawalNotice lang={lang} kind="package" />
          <p className="text-xs opacity-70">{t.terms}</p>
          <p className="text-xs">{t.permanent}{" "}<Link className="underline" href={`${certPath(lang, offer.certificationSlug)}#packages`}>{t.permanentCta}</Link>{" · "}<Link className="underline" href={pricingPath(lang)}>Premium</Link></p>
        </>
      )}
      {error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
