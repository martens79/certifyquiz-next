// src/lib/server/certs.ts
import { withAi103Copy } from "@/lib/server/ai103-copy";
import "server-only";
import { EIPASS_USER_COPY, EIPASS_USER_OFFICIAL_URL } from "@/lib/eipass-user-release";

/**
 * Base URL del backend lato SERVER.
 * In Vercel imposta: API_BASE_URL=https://api.certifyquiz.com/api
 * Fallback: proxy interno Next → /api/backend
 */
import { backendGetJson } from "@/lib/server/backend-fetch";

const BASE_URL = (process.env.API_BASE_URL || "http://localhost:3000/api/backend").replace(/\/+$/, "");

/** Tag ISR riutilizzabili */
export const CERTS_LIST_TAG = "certs:list";
export const certTag = (slug: string) => `cert:${slug}`;

/** Tipi minimi per SEO rendering (allineati al payload del backend) */
export type Localized<T = string> = T | Record<string, T>;

export interface CertListItem {
  id: number;
  slug: string;
  category_id: number | null;
  name: string | null;
  name_en?: string | null;
  name_fr?: string | null;
  name_es?: string | null;
  image_url?: string | null;
  level?: string | null;
  level_en?: string | null;
  level_fr?: string | null;
  level_es?: string | null;
  description?: string | null;
  description_en?: string | null;
  description_fr?: string | null;
  description_es?: string | null;
}

export interface CertDetail extends CertListItem {
  official_url?: string | null;
  questionCountByLang?: Partial<Record<"it" | "en" | "fr" | "es", number>>;
  topics?: Array<{
    id: number;
    certification_id: number;
    title_it: string;
    title_en: string;
    title_fr: string;
    title_es: string;
    description_it?: string;
    description_en?: string;
    description_fr?: string;
    description_es?: string;
  }>;
}

/** Helper fetch JSON lato server con revalidate & tags */
async function serverJson<T>(
  path: string,
  init?: RequestInit & { revalidate?: number; tags?: string[] }
): Promise<T> {
  const url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const { revalidate = 86400, tags = [], ...rest } = init || {};

  const res = await fetch(url, {
    ...rest,
    headers: { "Content-Type": "application/json", ...(rest?.headers || {}) },
    next: { revalidate, tags },
  });

  if (!res.ok) {
    // piccolo messaggio utile in console server
    const body = await res.text().catch(() => "");
    throw new Error(`Server fetch failed ${res.status} ${url} :: ${body.slice(0, 200)}`);
  }

  return (await res.json()) as T;
}

/**
 * Lista certificazioni (ISR, SEO)
 * Tag: certs:list
 */
export async function getCertificationsListRSC(revalidateSeconds = 300) {
  const rows = await serverJson<CertListItem[]>("/certifications", {
    revalidate: revalidateSeconds,
    tags: [CERTS_LIST_TAG],
  });
  return rows.map((row) => row.id === 3 && row.slug === "eipass" ? { ...row, name: EIPASS_USER_COPY.name.it, name_en: EIPASS_USER_COPY.name.en, name_fr: EIPASS_USER_COPY.name.fr, name_es: EIPASS_USER_COPY.name.es, description: EIPASS_USER_COPY.description.it, description_en: EIPASS_USER_COPY.description.en, description_fr: EIPASS_USER_COPY.description.fr, description_es: EIPASS_USER_COPY.description.es, official_url: EIPASS_USER_OFFICIAL_URL } : withAi103Copy(row));
}

/**
 * Dettaglio certificazione per slug (ISR, SEO)
 * Tag: certs:list + cert:<slug>
 * NB: usa l'endpoint già usato nel client: /certifications/by-slug/:slug
 */
export async function getCertificationDetailRSC(slug: string, revalidateSeconds = 86400) {
  try {
    return withAi103Copy(await serverJson<CertDetail>(`/certifications/by-slug/${encodeURIComponent(slug)}`, {
      revalidate: revalidateSeconds,
      tags: [CERTS_LIST_TAG, certTag(slug)],
    }));
  } catch (e: any) {
    if (e.message?.includes("404")) return null;
    throw e;
  }
}

/**
 * Come getCertificationDetailRSC ma senza lanciare: distingue `not_found` (il backend
 * dice che la certificazione non esiste) da `error` (429/timeout/5xx: inventario
 * SCONOSCIUTO, non "zero domande"). Usata dai metadata, dove un errore temporaneo
 * non deve mai diventare noindex.
 */
export async function getCertificationDetailResult(slug: string, revalidateSeconds = 300) {
  const result = await backendGetJson<CertDetail>(`${BASE_URL}/certifications/by-slug/${encodeURIComponent(slug)}`, {
    revalidate: revalidateSeconds,
    tags: [CERTS_LIST_TAG, certTag(slug)],
  });
  return result.kind === "ok" ? { ...result, data: withAi103Copy(result.data) } : result;
}
