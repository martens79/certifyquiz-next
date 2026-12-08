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

export type ContentUpdateType = "new_question_bank" | "new_questions" | "updated_content" | "new_guides_maps";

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
  /** Su cosa si basa l'attivazione. */
  evidence: string;
}>;

export const CONTENT_UPDATES: ReadonlyArray<ContentUpdate> = [
  {
    slug: "network-plus",
    name: "CompTIA Network+",
    type: "new_question_bank",
    // SPENTO: attivare solo dopo l'importazione in Production e il postcheck (500 domande attive).
    enabled: false,
    publishedAt: null,
    verifiedQuestionCount: 500,
    evidence: "Backend PR #219: importazione non ancora eseguita in Production.",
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

/** Tutti i badge attivi in una lingua: uno solo per certificazione (il più recente), dal più nuovo. */
export function getActiveContentBadges(
  lang: Locale,
  now: Date = new Date(),
  updates: ReadonlyArray<ContentUpdate> = CONTENT_UPDATES,
): ActiveContentBadge[] {
  const t = now.getTime();
  const active = updates
    .flatMap((u) => {
      const w = activeWindow(u);
      const inLang = !u.languages || u.languages.includes(lang);
      return w && inLang && t >= w.start && t < w.end ? [{ u, start: w.start }] : [];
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
