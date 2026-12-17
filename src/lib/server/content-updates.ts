// src/lib/server/content-updates.ts
import "server-only";

import { CONTENT_UPDATES, parseRemoteUpdates, type ContentUpdate } from "@/lib/content-update-badges";

const API = process.env.API_BASE_URL || "https://api.certifyquiz.com/api";

/**
 * Registro statico + pubblicazioni registrate dal backend al rilascio.
 * La revalidate di un'ora rende ISR le pagine che lo usano: così i badge scadono
 * e compaiono senza un nuovo deploy. Se il backend non risponde resta il registro statico.
 */
export async function getContentUpdates(): Promise<ReadonlyArray<ContentUpdate>> {
  try {
    const res = await fetch(`${API}/content-updates`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return CONTENT_UPDATES;
    return [...CONTENT_UPDATES, ...parseRemoteUpdates(await res.json())];
  } catch {
    return CONTENT_UPDATES;
  }
}
