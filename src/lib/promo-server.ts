// Gate lato server delle pagine campagna: se il kill switch e' spento il backend risponde "disabled" e la pagina e' 404.
const API_REMOTE = process.env.API_BASE_URL || "https://api.certifyquiz.com/api";
export async function christmasPageVisible(): Promise<boolean> {
  try {
    const r = await fetch(`${API_REMOTE}/promo/christmas-2026/status`, { cache: "no-store" });
    if (!r.ok) return false;
    const j = await r.json();
    return j?.state === "active" || j?.state === "upcoming" || j?.state === "ended";
  } catch { return false; }
}
