// Backend MOCK per il collaudo dello Speciale Fine Anno. Nessun contatto con produzione, Stripe o database.
// Riproduce il contratto di /promo/end-of-year-2026/{status,offers}, /promo/active (Christmas), /guides, /maps e dei checkout.
//   node tests/helpers/end-of-year-mock-backend.mjs 4011
import http from "node:http";
const PORT = Number(process.argv[2] || 4011);
const START = Date.parse("2026-12-26T00:00:00+01:00"), END = Date.parse("2027-01-01T00:00:00+01:00");
const CERTS = [["ccna", "CCNA"], ["aws-cloud-practitioner", "AWS Cloud Practitioner"], ["security-plus", "CompTIA Security+"], ["itil-4-foundation", "ITIL 4 Foundation"]];
const DEFAULTS = { state: "active", remainingMs: 5 * 86400000, maps: true, christmas: true, fail: null, user: "free", guideCheckout: null, clear: true };
let cfg = { ...DEFAULTS }, setAt = Date.now();
const posts = [];
const left = () => Math.max(0, cfg.remainingMs - (Date.now() - setAt));
function state() {
  if (cfg.state === "upcoming" && left() <= 0) { cfg = { ...cfg, state: "active", remainingMs: END - START }; setAt = Date.now(); }
  if (cfg.state === "active" && left() <= 0) cfg = { ...cfg, state: "ended", remainingMs: 0 };
  return cfg.state;
}
const send = (res, code, body) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
const access = (slug) => (cfg.user === "premium" ? "premium" : cfg.user === "dolphin" && slug.startsWith("ccna") ? "package" : "locked");
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"), p = u.pathname.replace(/^\/api/, "");
  let raw = ""; req.on("data", (c) => (raw += c)); req.on("end", () => {
    if (p === "/__ctl") { const b = JSON.parse(raw || "{}"); if (b.reset) { cfg = { ...DEFAULTS }; posts.length = 0; } cfg = { ...cfg, ...b }; setAt = Date.now(); return send(res, 200, { ok: true }); }
    if (p === "/__posts") return send(res, 200, posts);
    const st = state(), signed = /bearer test-token-not-real/i.test(req.headers.authorization || "");
    const base = { success: true, id: "end-of-year-2026", state: st, enabled: st !== "disabled", startsAt: START, endsAt: END, serverNow: Date.now(), remainingMs: left(), percentOff: 50, mapsIncluded: cfg.maps };
    if (p === "/promo/end-of-year-2026/status") return st === "disabled" ? send(res, 200, { success: true, state: "disabled" }) : send(res, 200, base);
    if (p === "/promo/end-of-year-2026/offers") {
      if (cfg.fail === "500") return send(res, 500, {});
      if (cfg.fail === "404") return send(res, 404, {});
      const row = (type, slug, title, name, list, amount) => ({ type, slug, title, certificationSlug: slug.replace("-maps", ""), certificationName: name, amountMinor: amount, currency: "EUR", ...(type === "map" ? { kind: "launch", laterAmountMinor: list } : { kind: "discount", listAmountMinor: list }) });
      return send(res, 200, { ...base, offers: st !== "active" ? [] : [...CERTS.map(([s, n]) => row("guide", s, `${n} PDF`, n, 499, 249)), ...(cfg.maps ? CERTS.map(([s, n]) => row("map", `${s}-maps`, `${n} maps`, n, 299, 149)) : [])] });
    }
    if (p === "/promo/active") return send(res, 200, { success: true, campaign: cfg.christmas ? { id: "christmas-2026", state: "active", startsAt: 1, endsAt: END, remainingMs: 5 * 86400000, amountMinor: 790, currency: "EUR", durationDays: 30 } : null });
    if (p === "/promo/christmas-2026/status") return send(res, 200, { success: true, id: "christmas-2026", state: "active", enabled: true, startsAt: 1, endsAt: END, remainingMs: 5 * 86400000 });
    if (p === "/promo/christmas-2026/offers") return send(res, 200, { success: true, state: "active", offers: [{ code: "study-pass-ccna", certificationSlug: "ccna", certificationName: "CCNA", amountMinor: 790, currency: "EUR", durationDays: 30 }] });
    const co = p.match(/^\/(guides|maps)\/([^/]+)\/checkout$/);
    if (co && req.method === "POST") {
      const body = JSON.parse(raw || "{}"), list = co[1] === "guides" ? 499 : 299, now = st === "active" ? (list === 499 ? 249 : 149) : list;
      posts.push({ kind: co[1], slug: co[2], expected: body.expected_amount_minor ?? null });
      if (body.expected_amount_minor !== undefined && body.expected_amount_minor !== now) return send(res, 409, { error: "price_changed", amountMinor: now });
      if (co[1] === "guides" && cfg.guideCheckout === "owned") { cfg = { ...cfg, user: "dolphin" }; return send(res, 400, { error: "already_has_access" }); }
      if (co[1] === "guides" && cfg.guideCheckout) return send(res, 409, { error: cfg.guideCheckout });
      return send(res, 200, { url: "https://checkout.stripe.com/c/pay/cs_test_stub", sessionId: "cs_test_stub", orderId: "x" });
    }
    const guide = ([slug, name], i) => ({ id: i + 1, slug, title: `${name} PDF`, lang_available: true, price: 4.99, page_count: 30, certification_slug: slug, certification_name: name, access: signed ? access(slug) : "locked" });
    if (p === "/guides") return send(res, 200, { success: true, items: CERTS.map(guide) });
    const g = p.match(/^\/guides\/([^/]+)$/);
    if (g) { const i = CERTS.findIndex(([s]) => s === g[1]); if (i < 0) return send(res, 404, {}); const x = guide(CERTS[i], i); return send(res, 200, { success: true, guide: { ...x, hasAccess: x.access !== "locked", accessReason: x.access } }); }
    if (p === "/maps") return send(res, 200, { success: true, items: CERTS.map(([slug, name], i) => ({ id: i + 1, slug: `${slug}-maps`, title: `${name} maps`, description: null, lang_available: true, price: 2.99, purchase_available: cfg.maps, page_count: 9, map_count: 8, certification_slug: slug, certification_name: name, access: signed ? access(`${slug}-maps`) : "locked" })) });
    if (p === "/auth/me" && signed) return send(res, 200, { user: { id: 4242, username: "e2e", email: "e2e@example.test", role: "user", premium: ["premium", "trial"].includes(cfg.user), trial: cfg.user === "trial" } });
    if (p.startsWith("/auth/")) return send(res, 401, { error: "UNAUTHORIZED" });
    if (p === "/topic-reviews" || p === "/certifications" || /^\/topics\//.test(p)) return send(res, 200, []);
    if (p.startsWith("/topic-pages/")) return send(res, 404, { error: "NOT_FOUND" });
    if (p === "/public/home-stats") return send(res, 200, { questions: 12000, topics: 400, certifications: 50 });
    send(res, 200, { success: true });
  });
}).listen(PORT, "127.0.0.1", () => console.log(`end-of-year mock backend on ${PORT}`));
