import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { clientComponent } from "./helpers/client-component";

const noop = () => null;
const mocks: Record<string, unknown> = {
  "next/navigation": { usePathname: () => "/it/prezzi" },
  "@/components/analytics/ConsentProvider": { useConsent: () => ({ status: "denied" }) },
  "@/components/promo/ChristmasPricingCard": noop,
  "@/lib/checkout-analytics": {}, "@/lib/auth": {},
  "@/components/auth/AuthProvider": { useAuth: () => ({ user: null, loading: false, isPremiumUser: false }) },
  "@/lib/metaPixel": {}, "@/lib/analytics": {}, "@/lib/post-gate-tracking": {}, "@/lib/commercial-origin": {},
  "@/lib/checkout-intent": {}, "./PackagesUpsell": noop, "@/hooks/useTwa": { useTwa: () => false },
  "@/lib/billing-recovery": {}, "@/components/billing/AlreadyPremiumNotice": noop,
  "@/components/billing/PaymentRecoveryNotice": noop, "@/components/billing/PlanChangePanel": noop,
  "@/components/billing/BlackFridayOffer": noop, "@/lib/twa": {}, "@/components/twa/TwaNotice": noop,
};
const TRIAL = {
  it: "Prova gratuita di 3 giorni solo sul piano mensile",
  en: "Free 3-day trial on the monthly plan only",
  es: "Prueba gratuita de 3 días solo en el plan mensual",
  fr: "Essai gratuit de 3 jours uniquement sur l’offre mensuelle",
} as const;

test("condizioni della prova: una volta per ogni pulsante di acquisto, mai due", () => {
  const View = clientComponent("../../src/app/(marketing)/pricing/PremiumComingSoonView.tsx", mocks, {
    process: { env: { NEXT_PUBLIC_PREMIUM_WEEKLY_ENABLED: "1", NEXT_PUBLIC_PREMIUM_QUARTERLY_ENABLED: "1" } },
  });
  for (const [lang, text] of Object.entries(TRIAL)) {
    const html = renderToStaticMarkup(React.createElement(View, { forceLang: lang }));
    const buttons = (html.match(/rounded-xl bg-black px-6 py-3/g) || []).length;
    assert.equal(buttons, 4, lang);
    // 4 pulsanti + riepilogo "Prezzi chiari" + due risposte delle domande frequenti (addebito, dopo la prova)
    const inFaq = 2;
    assert.equal(html.split(text).length - 1, buttons + 1 + inFaq, `${lang}: condizioni ripetute`);
    // ogni pulsante e' seguito dalle condizioni complete, con rinnovo e disdetta
    for (const block of html.split("rounded-xl bg-black px-6 py-3").slice(1)) assert.ok(block.slice(0, 900).includes(text), `${lang}: condizioni assenti sotto un pulsante`);
  }
});

test("l'avviso cookie non copre la barra di acquisto su smartphone", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.match(css, /body:has\(\[data-sticky-cta\]\) \[data-cq-notice\]/);
  assert.match(readFileSync(new URL("../src/app/(marketing)/pricing/PremiumComingSoonView.tsx", import.meta.url), "utf8"), /data-sticky-cta/);
});
