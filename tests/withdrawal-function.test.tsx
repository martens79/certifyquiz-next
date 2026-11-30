import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import LegalPage from "../src/app/[lang]/[page]/page";
import TermsPage from "../src/app/[lang]/terms/page";
import Footer from "../src/components/Footer";
import PurchaseWithdrawalNotice from "../src/components/legal/PurchaseWithdrawalNotice";
import { PURCHASE_NOTICE, withdrawalTermsAnchor } from "../src/lib/legal/purchase-withdrawal-notice";
import { DeclarationStep, ReceiptStep, ReviewStep, type FormValues } from "../src/components/withdrawal/WithdrawalForm";
import { WithdrawalDetail, WithdrawalList } from "../src/app/admin/withdrawals/AdminWithdrawalsClient";
import { dueState, noteRequired, type AdminDetail } from "../src/lib/admin-withdrawals";
import { digitalContentTerms } from "../src/lib/legal/digital-content-terms";
import { withdrawalTerms } from "../src/lib/legal/withdrawal-terms";
import { WITHDRAW_SLUG_BY_LANG } from "../src/lib/paths";
import { legalPath } from "../src/lib/routes";
import {
  CONFIRM_LABEL, OTHER_CONTRACT, WITHDRAW_COPY, WITHDRAW_LABEL, WITHDRAW_PATH,
  declarationFrom, errorKind, isReceipt, mailtoHref, missingFields, type Contract, type Receipt,
} from "../src/lib/withdrawal";

const LANGS = ["it", "en", "fr", "es"] as const;
const decode = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => decode(renderToStaticMarkup(element));
const EMPTY: FormValues = { choice: "", type: "", name: "", email: "", details: "", website: "" };
const noop = () => {};

test("official labels and paths, identical to the backend, with a page for each language", () => {
  // Stessi valori di services/withdrawalPaths.js nel backend (verificati anche dai suoi test).
  assert.deepEqual(WITHDRAW_LABEL, { it: "Recedere dal contratto qui", en: "Withdraw from contract here", fr: "Renoncer au contrat ici", es: "Desistir del contrato aquí" });
  assert.deepEqual(CONFIRM_LABEL, { it: "Conferma recesso", en: "Confirm withdrawal", fr: "Confirmer la rétractation", es: "Confirmar desistimiento" });
  assert.deepEqual(WITHDRAW_PATH, { it: "/it/recesso", en: "/withdraw", fr: "/fr/retractation", es: "/es/desistimiento" });
  for (const lang of LANGS) {
    assert.ok(existsSync(`src/app${WITHDRAW_PATH[lang]}/page.tsx`), lang);
    assert.equal(WITHDRAW_PATH[lang], `${lang === "en" ? "" : `/${lang}`}/${WITHDRAW_SLUG_BY_LANG[lang]}`);
  }
  assert.match(readFileSync("src/components/LocaleSwitcher.tsx", "utf8"), /WITHDRAW_RE\.test\(pathname\)/);
});

test("the function is reachable from every page footer and from the profile, without an account", () => {
  for (const lang of LANGS) {
    const footer = html(createElement(Footer, { lang }));
    assert.match(footer, new RegExp(`href="${WITHDRAW_PATH[lang]}"[^>]*>${WITHDRAW_LABEL[lang]}<`), lang);
  }
  assert.match(readFileSync("src/components/layout/LayoutShellClient.tsx", "utf8"), /<Footer lang=\{lang\} \/>/);
  const profile = readFileSync("src/app/[lang]/profile/profile-client.tsx", "utf8");
  assert.match(profile, /href=\{WITHDRAW_PATH\[lang\]\}/);
  assert.match(profile, /WITHDRAW_COPY\[lang\]\.notCancel/);
});

test("form data: a chosen contract or a description, never both; nothing about the reason", () => {
  const values: FormValues = { ...EMPTY, choice: "package:1", type: "premium", name: " Ada ", email: " ada@example.test ", details: "" };
  assert.deepEqual(declarationFrom("it", values, true), { lang: "it", name: "Ada", email: "ada@example.test", details: "", website: "", contract_ref: "package:1" });
  assert.equal(declarationFrom("it", { ...values, choice: OTHER_CONTRACT }, true).contract_type, "premium");
  assert.equal(declarationFrom("it", values, false).contract_ref, undefined);
  assert.deepEqual(missingFields(EMPTY, false), ["type", "name", "email", "details"]);
  assert.deepEqual(missingFields(EMPTY, true), ["choice", "name", "email"]);
  assert.deepEqual(missingFields(values, true), []);
  assert.deepEqual(missingFields({ ...values, choice: OTHER_CONTRACT, details: "acquisto del 3 ottobre" }, true), []);
});

test("server answers map to messages, and email remains available", () => {
  assert.equal(errorKind(401, null).kind, "session");
  assert.equal(errorKind(429, { error: "too_many_requests" }).kind, "limit");
  assert.equal(errorKind(409, { error: "statement_changed" }).kind, "changed");
  assert.equal(errorKind(404, { error: "contract_not_found" }).kind, "contract");
  assert.deepEqual(errorKind(400, { error: "invalid_field", field: "contract_type" }), { kind: "fields", field: "type" });
  assert.deepEqual(errorKind(400, { error: "links_not_allowed", field: "details" }), { kind: "links", field: "details" });
  for (const status of [0, 500, 503]) assert.equal(errorKind(status, null).kind, "unavailable");
  assert.equal(isReceipt({ reference: "R", submitted_at: "x" }), false);
  const href = mailtoHref("fr", "ligne 1\nligne 2 & fin");
  assert.ok(href.startsWith("mailto:certifyquiz@gmail.com?subject="));
  assert.ok(href.includes(encodeURIComponent("ligne 1\nligne 2 & fin")));
});

test("first step: guests describe the contract; account holders pick it, grouped by kind", () => {
  const contracts: Contract[] = [
    { ref: "premium:current", type: "premium", label: "Premium", purchasedAt: null, refunded: false },
    { ref: "package:a", type: "package", label: "Octopus", purchasedAt: null, refunded: true },
    { ref: "guide:1", type: "guide", label: "Guida", purchasedAt: null, refunded: false },
  ];
  for (const lang of LANGS) {
    const t = WITHDRAW_COPY[lang];
    const guest = html(createElement(DeclarationStep, { lang, values: EMPTY, errors: {}, contracts: [], signedIn: false, busy: false, onChange: noop, onSubmit: noop }));
    for (const part of [t.typeLabel, t.detailsLabel, t.name, t.email, t.guestHint, t.next]) assert.ok(guest.includes(part), `${lang}: ${part}`);
    assert.doesNotMatch(guest, /type="radio"/);
    assert.match(guest, /<input[^>]*aria-hidden="true"[^>]*class="hidden"[^>]*name="website"/);
    assert.doesNotMatch(guest, /motivo del recesso|reason for withdrawal/i);
    const account = html(createElement(DeclarationStep, { lang, values: EMPTY, errors: { choice: t.required.choice }, contracts, signedIn: true, busy: false, onChange: noop, onSubmit: noop }));
    for (const part of [t.groups.premium, t.groups.package, t.groups.digital, t.other, t.refunded, t.required.choice]) assert.ok(account.includes(part), `${lang}: ${part}`);
    assert.equal(account.match(/type="radio"/g)?.length, 4);
    assert.doesNotMatch(account, /checked=""/);
    assert.ok(!account.includes(t.guestHint));
  }
});

test("second step shows the exact statement and the statutory confirm button; the receipt can be kept", () => {
  const receipt: Receipt = {
    reference: "R-20261130-ABCDEFGH", submitted_at: "2026-11-30T10:15:00.000Z", refund_due_at: "2026-12-14T10:15:00.000Z",
    statement: "S", contract_label: "L", confirmation_email: "ada@example.test", receipt: { subject: "Sub", text: "Riga uno\nRiga due" }, duplicate: true,
  };
  for (const lang of LANGS) {
    const review = html(createElement(ReviewStep, { lang, statement: "Dichiarazione esatta", busy: false, onConfirm: noop, onBack: noop }));
    assert.ok(review.includes("Dichiarazione esatta") && review.includes(`>${CONFIRM_LABEL[lang]}</button>`), lang);
    const done = html(createElement(ReceiptStep, { lang, receipt, onDownload: noop, onPrint: noop, onAnother: noop }));
    for (const part of [receipt.reference, "Riga uno\nRiga due", receipt.confirmation_email, WITHDRAW_COPY[lang].download, WITHDRAW_COPY[lang].duplicate, "(Europe/Rome)"]) {
      assert.ok(done.includes(part), `${lang}: ${part}`);
    }
  }
});

test("an expired session or a slow contract list can never lock the form", () => {
  // Regressione trovata nel collaudo: con la sessione scaduta la pagina restava su "Caricamento".
  const page = readFileSync("src/components/withdrawal/WithdrawalPage.tsx", "utf8");
  assert.match(page, /if \(authLoading \|\| !signedIn\) \{[^}]*setLoadingContracts\(false\)/);
  assert.match(page, /\(authLoading \|\| loadingContracts\) && !waitedEnough/);
  assert.match(page, /setTimeout\(\(\) => setWaitedEnough\(true\), LOADING_LIMIT_MS\)/);
  // Chi non ha sessione invia con una richiesta semplice: dopo un logout apiFetch bloccherebbe le scritture.
  assert.match(page, /: await fetch\(`\/api\/backend\$\{path\}`/);
});

test("withdrawal is explained as different from cancelling renewal, in pages and terms", () => {
  const word = { it: /disdetta del rinnovo/, en: /cancelling (automatic )?renewal/, fr: /résiliation du renouvellement/, es: /cancela(r|ción de) la renovación/ };
  for (const lang of LANGS) {
    assert.match(WITHDRAW_COPY[lang].notCancel, word[lang], lang);
    const terms = withdrawalTerms(lang).paragraphs.join(" ");
    assert.match(terms, word[lang], lang);
    assert.ok(terms.includes(WITHDRAW_LABEL[lang]) && terms.includes(CONFIRM_LABEL[lang]) && terms.includes("14"), lang);
    assert.ok(digitalContentTerms(lang).withdrawal[1].includes(WITHDRAW_LABEL[lang]), lang);
  }
  assert.match(readFileSync("src/components/legal/ConsumerTermsSections.tsx", "utf8"), /<section id="withdrawal"/);
});

test("no analytics or consent changes in the withdrawal feature", () => {
  for (const file of ["src/lib/withdrawal.ts", "src/components/withdrawal/WithdrawalPage.tsx", "src/components/withdrawal/WithdrawalForm.tsx", "src/app/admin/withdrawals/AdminWithdrawalsClient.tsx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /lib\/analytics|gtag|trackEvent|trackFunnelEvent|fbq/, file);
  }
});

test("admin panel: deadlines, unverified identity, mandatory notes and no automatic actions", () => {
  assert.deepEqual(dueState({ status: "received", daysLeft: 10, overdue: false }), { text: "10 giorni", tone: "ok" });
  assert.equal(dueState({ status: "in_review", daysLeft: 2, overdue: false }).tone, "soon");
  assert.equal(dueState({ status: "refund_pending", daysLeft: -1, overdue: true }).tone, "late");
  assert.equal(dueState({ status: "refunded", daysLeft: -9, overdue: false }).tone, "closed");
  assert.equal(noteRequired("received", "in_review"), false);
  assert.equal(noteRequired("received", "closed_no_refund"), true);
  assert.equal(noteRequired("refunded", "in_review"), true);
  const item = {
    id: 1, reference: "R-1", identity: "unverified" as const, userId: null, name: "Ada", email: "ada@example.test", lang: "it",
    contractType: "premium", contractLabel: "Abbonamento", status: "received" as const, version: 0, submittedAt: "2026-11-01T00:00:00Z",
    refundDueAt: "2026-11-15T00:00:00Z", daysLeft: -15, overdue: true, receiptSentAt: null, receiptAttempts: 3, notifiedAt: null,
  };
  const list = html(createElement(WithdrawalList, { items: [item], selected: null, onOpen: noop }));
  for (const part of ["SCADUTO", "Identità non verificata", "Ricevuta non ancora inviata (3)"]) assert.ok(list.includes(part), part);
  const detail: AdminDetail = {
    ...item, statement: "Testo dichiarazione", contractRef: null, snapshot: null, receipt: { subject: "s", text: "t" },
    assessment: { level: "to_check", notes: ["Nota A"], actions: ["Azione B"] }, currentState: null, accounts: null, related: [],
    allowedStatuses: ["in_review", "closed_no_refund"], events: [{ id: 1, at: "2026-11-01T00:00:00Z", actorUserId: null, action: "received", from: null, to: "received", note: null }],
  };
  const view = html(createElement(WithdrawalDetail, { detail, busy: false, message: null, onStatus: noop, onResend: noop }));
  for (const part of ["già stato esercitato", "Niente rimborsi o disdette automatiche", "Testo dichiarazione", "Azione B", "Da verificare", "Nessun account trovato"]) {
    assert.ok(view.includes(part), part);
  }
});

test("every Premium, Dolphin and Octopus buy button shows the pre-contract withdrawal notice", () => {
  const pricing = readFileSync("src/app/(marketing)/pricing/PremiumComingSoonView.tsx", "utf8");
  const buttons = pricing.match(/onClick=\{(onCta|startCheckout)\}/g)?.length ?? 0;
  const notices = pricing.match(/<PurchaseWithdrawalNotice /g)?.length ?? 0;
  assert.equal(buttons, 4, "un nuovo pulsante di acquisto richiede la sua informativa");
  assert.equal(notices, buttons);
  assert.match(pricing, /<PurchaseWithdrawalNotice lang=\{lang\} kind="subscription" compact/);
  assert.match(readFileSync("src/components/billing/BlackFridayOffer.tsx", "utf8"), /<PurchaseWithdrawalNotice lang=\{lang\} kind="subscription"/);
  const packages = readFileSync("src/components/certification/CertificationPackageOffers.tsx", "utf8");
  assert.equal(packages.match(/onClick=\{\(\) => checkout\(o\)\}/g)?.length, 1);
  assert.match(packages, /\{blocked \? null : <PurchaseWithdrawalNotice lang=\{lang\} kind="package"/);
});

test("the notice informs clearly, links function and terms, separates renewal and never asks a waiver", () => {
  const waiver = /scaric|download|télécharg|descarg|rinunci|waiv|renonc[ei]r? à|renunci|perd(i|ere|ez|erás|re) (il|your|votre|el|le) /i;
  const renewal = { it: /disdetta del rinnovo automatico/, en: /cancelling automatic renewal/, fr: /résiliation du renouvellement automatique/, es: /cancelación de la renovación automática/ };
  const oneOff = { it: /senza rinnovo automatico/, en: /no automatic renewal/, fr: /sans renouvellement automatique/, es: /sin renovación automática/ };
  for (const lang of LANGS) {
    for (const kind of ["subscription", "package"] as const) {
      const out = html(createElement(PurchaseWithdrawalNotice, { lang, kind }));
      assert.ok(out.includes("14") && out.includes(PURCHASE_NOTICE[lang].title), `${lang} ${kind}`);
      assert.ok(out.includes(`href="${WITHDRAW_PATH[lang]}"`) && out.includes(WITHDRAW_LABEL[lang]));
      assert.ok(out.includes(`href="${withdrawalTermsAnchor(lang)}"`));
      assert.equal(out.match(/target="_blank"/g)?.length, 2, "non interrompe la scelta in corso");
      assert.match(out, kind === "subscription" ? renewal[lang] : oneOff[lang]);
      assert.doesNotMatch(out.replace(/<[^>]+>/g, " ").replaceAll(WITHDRAW_LABEL[lang], ""), waiver, `${lang} ${kind}: nessuna rinuncia per i servizi`);
      assert.doesNotMatch(out, /type="checkbox"/);
      const compact = html(createElement(PurchaseWithdrawalNotice, { lang, kind, compact: true }));
      assert.ok(compact.includes("14") && compact.includes(`href="${withdrawalTermsAnchor(lang)}"`));
    }
  }
});

test("terms carry the model form for subscriptions and packages, with the seller address when configured", () => {
  for (const lang of LANGS) {
    const plain = withdrawalTerms(lang);
    assert.ok(plain.formTitle && plain.form.includes("certifyquiz@gmail.com") && plain.form.includes("____"), lang);
    assert.doesNotMatch(plain.form, /undefined|null/);
    assert.ok(withdrawalTerms(lang, { address: "Via Prova 1" }).form.includes("Via Prova 1"));
    assert.equal(withdrawalTermsAnchor(lang).endsWith("#withdrawal"), true);
  }
  assert.match(readFileSync("src/components/legal/ConsumerTermsSections.tsx", "utf8"), /\{withdrawal\.form\}/);
});

// Tutte le pagine termini raggiungibili dal sito: TSX (inglese e indirizzi /terms) e Markdown (footer IT, FR, ES).
const TERMS_PAGES = {
  "/it/termini": { lang: "it", render: () => LegalPage({ params: Promise.resolve({ lang: "it" as const, page: "termini" }) }) },
  "/fr/conditions": { lang: "fr", render: () => LegalPage({ params: Promise.resolve({ lang: "fr" as const, page: "conditions" }) }) },
  "/es/terminos": { lang: "es", render: () => LegalPage({ params: Promise.resolve({ lang: "es" as const, page: "terminos" }) }) },
  "/terms": { lang: "en", render: () => TermsPage({ params: Promise.resolve({ lang: "en" as const }) }) },
  "/fr/terms": { lang: "fr", render: () => TermsPage({ params: Promise.resolve({ lang: "fr" as const }) }) },
  "/es/terms": { lang: "es", render: () => TermsPage({ params: Promise.resolve({ lang: "es" as const }) }) },
} as const;

test("every reachable terms page explains withdrawal, links the function and carries the model form", async () => {
  for (const [path, { lang, render }] of Object.entries(TERMS_PAGES)) {
    const page = html(await render());
    assert.equal(page.split('id="withdrawal"').length - 1, 1, path);
    assert.ok(page.includes(`href="${WITHDRAW_PATH[lang]}"`) && page.includes(withdrawalTerms(lang).formTitle), path);
  }
});

test("the terms links of the footer and of the purchase notice lead to a page with that section", () => {
  for (const lang of LANGS) {
    assert.ok(legalPath(lang, "terms") in TERMS_PAGES, legalPath(lang, "terms"));
    const [path, anchor] = withdrawalTermsAnchor(lang).split("#");
    assert.ok(path in TERMS_PAGES && anchor === "withdrawal", withdrawalTermsAnchor(lang));
  }
});
