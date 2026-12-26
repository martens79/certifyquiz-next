// Dati minimi per le pagine rese dal server in tests/twa-parity.spec.ts (guida CCNA e indice dei ripassi). Solo locale.
import { createServer } from "node:http";

const guide = { id: 1, slug: "ccna", certification_id: 10, certification_slug: "ccna", title: "CCNA guide", price: 4.99, page_count: 40 };
const review = (lang) => ({
  id: 1, topicId: 83, title: "Routing", certificationId: 10, certificationTitle: "CCNA", certSlug: "ccna", topicSlug: "routing",
  href: lang === "it" ? "/it/ripassi/ccna" : "/reviews/ccna",
});

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
  if (url.pathname === "/api/guides/ccna") return send(200, { success: true, guide });
  if (url.pathname === "/api/topic-reviews") return send(200, [review(url.searchParams.get("lang"))]);
  return send(404, { error: "NOT_FOUND" });
}).listen(Number(process.env.PORT || 4310), "127.0.0.1");
