// Ripetizione periodica solo a scheda visibile.
// Con la scheda nascosta non c'e' nulla da aggiornare e ogni giro e' una richiesta al backend
// (19-26/12/2026: /promo/active 31.765 e /push/inbox 28.367 richieste). Al ritorno si aggiorna subito.
type VisibilityDoc = Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;

export function startVisibleInterval(run: () => void, everyMs: number, doc: VisibilityDoc = document): () => void {
  const timer = setInterval(() => { if (doc.visibilityState === "visible") run(); }, everyMs);
  const onChange = () => { if (doc.visibilityState === "visible") run(); };
  doc.addEventListener("visibilitychange", onChange);
  return () => { clearInterval(timer); doc.removeEventListener("visibilitychange", onChange); };
}
