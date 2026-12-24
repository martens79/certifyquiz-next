// src/lib/content-update-badges.ts
// Badge "certificazione aggiornata di recente": UNICA fonte di verità. Procedura: docs/content-update-badges.md
//
// Regole:
// - un badge si attiva solo per contenuti già pubblicati e verificati (mai bozze o staging);
// - `publishedAt` è la data di pubblicazione editoriale effettiva, scritta a mano: non si usano
//   updated_at o altre date generiche del database;
// - senza `expiresAt` il badge dura DEFAULT_BADGE_DAYS giorni da `publishedAt`;
// - `enabled: false` lo spegne subito.
//
// getActiveContentBadge va chiamata lato server e il risultato passato come prop ai componenti
// client: così server e client non possono divergere sulla scadenza.

import { normalizeSlug } from "@/lib/cert-slug";
import type { Locale } from "@/lib/i18n";

export const DEFAULT_BADGE_DAYS = 30;

export type ContentUpdateType = "new_question_bank" | "new_questions" | "updated_content" | "new_guides_maps" | "new_maps";

/** Risorsa toccata dall'aggiornamento: nei cataloghi guide/mappe compaiono solo le voci che la riguardano. */
export type ContentResource = "quiz" | "guides" | "maps";

export type ContentUpdate = Readonly<{
  /** Slug canonico (gli alias passano da normalizeSlug). */
  slug: string;
  /** Nome breve mostrato nella striscia della home quiz. */
  name: string;
  type: ContentUpdateType;
  enabled: boolean;
  /** YYYY-MM-DD (UTC). null = non ancora pubblicato. */
  publishedAt: string | null;
  /** YYYY-MM-DD (UTC), primo giorno in cui il badge NON si vede più. */
  expiresAt?: string;
  /** Totale verificato dopo la pubblicazione: il testo diventa "Ora con N domande!". */
  verifiedQuestionCount?: number;
  /** Lingue in cui il contenuto nuovo esiste davvero. Assente = tutte e quattro. */
  languages?: ReadonlyArray<Locale>;
  /** Risorse toccate. Assente = quelle implicite nel tipo (updated_content: nessuna, va indicata). */
  resources?: ReadonlyArray<ContentResource>;
  /** Su cosa si basa l'attivazione. */
  evidence: string;
}>;

export const CONTENT_UPDATES: ReadonlyArray<ContentUpdate> = [
  {
    slug: "network-plus",
    name: "CompTIA Network+",
    type: "updated_content",
    resources: ["quiz", "guides", "maps"],
    enabled: true,
    publishedAt: "2026-12-17",
    evidence: "Attivazione commerciale in Production del 2026-12-17 (banco da 500 domande importato l'8/12, guide e mappe). Classificato come aggiornamento sostanziale di una certificazione esistente.",
  },
  {
    slug: "aws-cloud-practitioner",
    name: "AWS Cloud Practitioner",
    type: "new_maps",
    enabled: true,
    publishedAt: "2026-11-28",
    evidence: "Backend #199 (2026-11-28); elenco pubblico con 12 mappe in quattro lingue, verificato il 2026-12-17. Data = merge del backend.",
  },
  {
    slug: "az-802",
    name: "AZ-802",
    type: "new_questions",
    // SPENTO: l'API pubblica conta 400 domande, ma la data di attivazione non è documentata.
    enabled: false,
    publishedAt: null,
    verifiedQuestionCount: 400,
    evidence: "API pubblica: 400 domande il 2026-12-17. Inserire la data di attivazione prima di accendere.",
  },
  {
    slug: "eipass",
    name: "EIPASS 7 Moduli User",
    type: "new_guides_maps",
    enabled: true,
    publishedAt: "2026-12-04",
    languages: ["it"],
    evidence: "Backend #218 (2026-12-04); elenchi pubblici IT di guide (72 pagine) e mappe (11 pagine), verificati il 2026-12-06.",
  },
  {
    slug: "eipass-standard",
    name: "EIPASS Standard",
    type: "new_guides_maps",
    enabled: true,
    publishedAt: "2026-12-04",
    languages: ["it"],
    evidence: "Backend #218 (2026-12-04); elenchi pubblici IT di guide (78 pagine) e mappe (11 pagine), verificati il 2026-12-06.",
  },
  {
    slug: "icdl",
    name: "ICDL",
    // Solo le guide EN/FR/ES sono state ricostruite: guida IT e mappe (4 lingue) sono di luglio 2026.
    type: "updated_content",
    resources: ["guides"],
    enabled: true,
    publishedAt: "2026-11-26",
    languages: ["en", "fr", "es"],
    evidence: "Backend #197 (2026-11-26): guide EN/FR/ES ricostruite; landing pubbliche con guida (68 pagine) e mappe (11 pagine), verificate il 2026-12-06.",
  },
  {
    slug: "pl-300-power-bi-data-analyst",
    name: "PL-300",
    type: "new_guides_maps",
    enabled: true,
    publishedAt: "2026-12-07",
    evidence: "Attivazione Dolphin PL-300 del 2026-12-07 (backend #223, frontend #263); pagine pubbliche con guida PDF (IT 50, EN 50, FR 52, ES 50 pagine) e mappe PDF (25 pagine in tutte le lingue), verificate il 2026-12-08.",
  },
];

const TYPE_LABELS: Record<ContentUpdateType, Record<Locale, string>> = {
  new_question_bank: {
    it: "Nuovo banco domande",
    en: "New question bank",
    fr: "Nouvelle banque de questions",
    es: "Nuevo banco de preguntas",
  },
  new_questions: { it: "Nuove domande", en: "New questions", fr: "Nouvelles questions", es: "Nuevas preguntas" },
  updated_content: { it: "Contenuti aggiornati", en: "Updated content", fr: "Contenu mis à jour", es: "Contenido actualizado" },
  new_guides_maps: {
    it: "Nuove guide e mappe",
    en: "New study guides & mind maps",
    fr: "Nouveaux guides et cartes mentales",
    es: "Nuevas guías y mapas mentales",
  },
  new_maps: { it: "Nuove mappe", en: "New mind maps", fr: "Nouvelles cartes mentales", es: "Nuevos mapas mentales" },
};

const COUNT_LABELS: Record<Locale, (n: number) => string> = {
  it: (n) => `Ora con ${n} domande!`,
  en: (n) => `Now with ${n} questions!`,
  fr: (n) => `Désormais ${n} questions !`,
  es: (n) => `¡Ahora con ${n} preguntas!`,
};

export const RECENT_UPDATES_HEADING: Record<Locale, string> = {
  it: "Aggiornati di recente",
  en: "Recently updated",
  fr: "Mis à jour récemment",
  es: "Actualizados recientemente",
};

export type ActiveContentBadge = Readonly<{ slug: string; name: string; type: ContentUpdateType; label: string }>;

const DAY_MS = 86_400_000;

const TYPE_RESOURCES: Record<ContentUpdateType, ReadonlyArray<ContentResource>> = {
  new_question_bank: ["quiz"],
  new_questions: ["quiz"],
  updated_content: [],
  new_guides_maps: ["guides", "maps"],
  new_maps: ["maps"],
};

function parseDay(value: string | null | undefined): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== value ? null : ms;
}

/** Finestra di visibilità [start, end) in millisecondi; null se il badge è spento o le date non sono valide. */
function activeWindow(u: ContentUpdate): { start: number; end: number } | null {
  if (!u.enabled) return null;
  const start = parseDay(u.publishedAt);
  if (start === null) return null;
  const end = u.expiresAt ? parseDay(u.expiresAt) : start + DEFAULT_BADGE_DAYS * DAY_MS;
  return end === null ? null : { start, end };
}

const LOCALES: ReadonlyArray<Locale> = ["it", "en", "fr", "es"];
const RESOURCES: ReadonlyArray<ContentResource> = ["quiz", "guides", "maps"];
const strings = (v: unknown): string[] => (typeof v === "string" ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);

/**
 * Voci registrate dal backend al momento della pubblicazione (GET /content-updates).
 * Una riga non valida viene ignorata: un dato sbagliato non deve accendere un badge.
 */
export function parseRemoteUpdates(payload: unknown): ContentUpdate[] {
  const items = (payload as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw): ContentUpdate[] => {
    const r = (raw ?? {}) as Record<string, unknown>;
    if (typeof r.slug !== "string" || !r.slug || typeof r.name !== "string" || !r.name) return [];
    if (typeof r.type !== "string" || !Object.prototype.hasOwnProperty.call(TYPE_LABELS, r.type)) return [];
    if (typeof r.published_at !== "string" || parseDay(r.published_at) === null) return [];
    const languages = strings(r.languages).filter((l): l is Locale => (LOCALES as ReadonlyArray<string>).includes(l));
    if (!languages.length) return [];
    const resources = strings(r.resources).filter((x): x is ContentResource => (RESOURCES as ReadonlyArray<string>).includes(x));
    const count = Number(r.question_count);
    return [{
      slug: r.slug,
      name: r.name,
      type: r.type as ContentUpdateType,
      enabled: true,
      publishedAt: r.published_at,
      languages,
      ...(resources.length ? { resources } : {}),
      ...(Number.isInteger(count) && count > 0 ? { verifiedQuestionCount: count } : {}),
      evidence: "Registrato dalla procedura di rilascio in Production.",
    }];
  });
}

/** Etichetta per slug canonico, per i cataloghi di una sola risorsa. */
export function contentBadgeLabels(
  lang: Locale,
  resource: ContentResource,
  updates: ReadonlyArray<ContentUpdate> = CONTENT_UPDATES,
  now: Date = new Date(),
): Record<string, string> {
  return Object.fromEntries(getActiveContentBadges(lang, now, updates, resource).map((b) => [b.slug, b.label]));
}

/** Tutti i badge attivi in una lingua: uno solo per certificazione (il più recente), dal più nuovo. */
export function getActiveContentBadges(
  lang: Locale,
  now: Date = new Date(),
  updates: ReadonlyArray<ContentUpdate> = CONTENT_UPDATES,
  resource?: ContentResource,
): ActiveContentBadge[] {
  const t = now.getTime();
  const active = updates
    .flatMap((u) => {
      const w = activeWindow(u);
      const inLang = !u.languages || u.languages.includes(lang);
      const inResource = !resource || (u.resources ?? TYPE_RESOURCES[u.type]).includes(resource);
      return w && inLang && inResource && t >= w.start && t < w.end ? [{ u, start: w.start }] : [];
    })
    .sort((a, b) => b.start - a.start);

  const seen = new Set<string>();
  const out: ActiveContentBadge[] = [];
  for (const { u } of active) {
    const slug = normalizeSlug(u.slug);
    if (seen.has(slug)) continue;
    seen.add(slug);
    const label = u.verifiedQuestionCount ? COUNT_LABELS[lang](u.verifiedQuestionCount) : TYPE_LABELS[u.type][lang];
    out.push({ slug, name: u.name, type: u.type, label });
  }
  return out;
}

export function getActiveContentBadge(
  slug: string,
  lang: Locale,
  now: Date = new Date(),
  updates: ReadonlyArray<ContentUpdate> = CONTENT_UPDATES,
): ActiveContentBadge | null {
  const key = normalizeSlug(slug);
  return getActiveContentBadges(lang, now, updates).find((b) => b.slug === key) ?? null;
}

/**
 * Etichette "NEW" di funzionalità del sito (non certificazioni): stessa regola dei badge, 30 giorni dalla
 * pubblicazione. Data = commit che ha pubblicato la funzionalità. Senza data l'etichetta resta spenta.
 */
export const FEATURE_LAUNCHES = {
  games: "2026-08-01",
  interactiveLabsOfficeSql: "2026-08-03",
  dataAnalyticsArea: "2026-06-03",
  offensiveSecurityPath: "2026-09-27",
} as const satisfies Record<string, string>;

export type FeatureKey = keyof typeof FEATURE_LAUNCHES;

export function isFeatureNew(feature: FeatureKey, now: Date = new Date()): boolean {
  const w = activeWindow({ slug: feature, name: feature, type: "new_questions", enabled: true, publishedAt: FEATURE_LAUNCHES[feature], evidence: "feature" });
  return !!w && now.getTime() >= w.start && now.getTime() < w.end;
}
