// Backend MOCK locale per il collaudo del Christmas Pack. Nessun contatto con produzione, Stripe o database.
// Riproduce il contratto reale: /promo/christmas-2026/status (senza prezzo), /offers (prezzo, valuta, durata, 16 offerte),
// /promo/active (solo campagna active), /checkout (rifiuta se non active). Orologio del mock = monotono, con transizioni automatiche.
//   node tests/helpers/christmas-mock-backend.mjs 4010
import http from "node:http";

const PORT = Number(process.argv[2] || 4010);
const CERTS = [
  ["aws-ai-practitioner", "AWS AI Practitioner"], ["aws-cloud-practitioner", "AWS Cloud Practitioner"], ["ccna", "Cisco CCNA"], ["ceh", "CEH"],
  ["cisco-ccst-cybersecurity", "Cisco CCST Cybersecurity"], ["cisco-ccst-networking", "Cisco CCST Networking"], ["cissp", "CISSP"],
  ["comptia-a-plus", "CompTIA A+"], ["comptia-network-plus", "CompTIA Network+"], ["security-plus", "CompTIA Security+"], ["icdl", "ICDL"],
  ["eipass", "EIPASS"], ["eipass-standard", "EIPASS Standard"], ["isc2-cc", "ISC2 CC"], ["itil-4-foundation", "ITIL 4 Foundation"],
  ["pl-300-power-bi-data-analyst", "PL-300 Power BI Data Analyst"],
];
const OFFERS = CERTS.map(([slug, name]) => ({ code: `study-pass-${slug}`, certificationSlug: slug, certificationName: name, amountMinor: 790, currency: "EUR", durationDays: 30 }));
const WINDOW_MS = 14 * 86400000;

// stato controllabile
let cfg = { state: "upcoming", remainingMs: 49312163, statusFail: null, offersFail: null, activeFail: null, auto: true };
let setAt = Date.now();
const checkoutPosts = [];

function current() {
  let { state, remainingMs } = cfg;
  let left = remainingMs - (Date.now() - setAt);
  if (cfg.auto) {
    if (state === "upcoming" && left <= 0) { cfg = { ...cfg, state: "active", remainingMs: WINDOW_MS }; setAt = Date.now() + left; state = "active"; left = WINDOW_MS + left; }
    if (state === "active" && left <= 0) { cfg = { ...cfg, state: "ended", remainingMs: 0 }; setAt = Date.now(); state = "ended"; left = 0; }
  }
  return { state, remainingMs: Math.max(0, left) };
}
const send = (res, code, body) => { res.writeHead(code, { "content-type": "application/json" }); res.end(typeof body === "string" ? body : JSON.stringify(body)); };

http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const p = u.pathname.replace(/^\/api/, "");
  let raw = ""; req.on("data", (c) => (raw += c)); req.on("end", () => {
    if (p === "/__ctl") { if (JSON.parse(raw || "{}").clear) checkoutPosts.length = 0; cfg = { ...cfg, ...JSON.parse(raw || "{}") }; setAt = Date.now(); return send(res, 200, { ok: true, cfg }); }
    if (p === "/__checkouts") return send(res, 200, checkoutPosts);
    const { state, remainingMs } = current();
    const now = Date.now();
    if (p === "/promo/christmas-2026/status") {
      if (cfg.statusFail === "500") return send(res, 500, { error: "boom" });
      if (cfg.statusFail === "bad") return send(res, 200, "<html>not json</html>");
      if (cfg.statusFail === "wrongid") return send(res, 200, { success: true, id: "other", state: "active", startsAt: 1, endsAt: 2, remainingMs: 5 });
      return send(res, 200, { success: true, id: "christmas-2026", type: "study_pass", enabled: state !== "disabled", state, startsAt: 1797634800000, endsAt: 1798758000000, serverNow: now, remainingMs, timezone: "Europe/Rome" });
    }
    if (p === "/promo/christmas-2026/offers") {
      if (cfg.offersFail === "500") return send(res, 500, { error: "boom" });
      return send(res, 200, { success: true, state, serverNow: now, offers: state === "disabled" || state === "ended" ? [] : OFFERS });
    }
    if (p === "/promo/active") {
      if (cfg.activeFail === "500") return send(res, 500, {});
      return send(res, 200, { success: true, serverNow: now, campaign: state === "active" ? { id: "christmas-2026", state: "active", startsAt: 1797634800000, endsAt: 1798758000000, serverNow: now, remainingMs, amountMinor: 790, currency: "EUR", durationDays: 30 } : null });
    }
    if (p === "/promo/christmas-2026/checkout" && req.method === "POST") {
      checkoutPosts.push({ at: now, state, body: raw });
      if (state !== "active") return send(res, 409, { error: "PROMO_NOT_ACTIVE" });
      return send(res, 200, { url: "https://checkout.stripe.com/c/pay/cs_test_stub" });
    }
    if (p === "/promo/christmas-2026/eligibility") return send(res, 200, { eligible: true });
    if (p === "/auth/me" && /bearer test-token-not-real/i.test(req.headers.authorization || "")) return send(res, 200, { user: { id: 4242, username: "e2e", email: "e2e@example.test", role: "user", premium: false, trial: false } });
    if (p.startsWith("/auth/")) return send(res, 401, { error: "UNAUTHORIZED" });
    send(res, 200, { success: true });
  });
}).listen(PORT, "127.0.0.1", () => console.log(`christmas mock backend on ${PORT}`));
