// src/lib/password-recovery.ts
//
// Pagine del recupero password. Il link ricevuto via email porta un token monouso nella query:
// va usato dalla pagina di reset e poi tolto dall'URL, senza perderlo se la pagina si ricarica
// o se l'utente cambia lingua.

const RECOVERY_PATH_RE = /^\/(?:(?:it|en|fr|es)\/)?(?:forgot-password|reset-password)(?:\/|$)/i;
const STORAGE_KEY = "cq_password_reset_token";

/** Pagine pubbliche usate da chi non riesce ad accedere: una sessione scaduta non deve portare al login. */
export function isPasswordRecoveryPath(pathname: unknown): boolean {
  return typeof pathname === "string" && RECOVERY_PATH_RE.test(pathname);
}

/** Conserva il token solo per la scheda corrente. false se lo storage non e' disponibile. */
export function rememberResetToken(token: string): boolean {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, token);
    return true;
  } catch {
    return false;
  }
}

export function recallResetToken(): string {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function forgetResetToken(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

/** Toglie il token dalla barra degli indirizzi e dalla cronologia, lasciando il resto dell'URL. */
export function removeResetTokenFromAddressBar(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("token")) return;
  url.searchParams.delete("token");
  // Stato null: il router di Next riallinea pathname e query al nuovo URL.
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}
