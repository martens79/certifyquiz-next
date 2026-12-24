// src/lib/review-render-mode.ts
//
// Unico punto di verità per decidere COME renderizzare una pagina Review.
// Serve a supportare le review strutturate (Review Structure v1: solo
// `structure_*` nel DB, `content_*` vuoto) senza rompere le review legacy
// basate su `content` e senza aprire buchi nel paywall.
//
// Regole (in ordine):
// 1. nessun content e nessuna structure utilizzabile -> fallback "in arrivo";
// 2. review locked -> SEMPRE paywall/outline (ReviewPremiumContent), anche se
//    la structure è presente: il full body non deve mai arrivare al client
//    per una review bloccata;
// 3. structure utilizzabile -> nuova UX a moduli (ReviewModuleShell);
// 4. solo content -> markdown legacy, comportamento invariato.

import type { ReviewModuleStructure } from "./review-module-types";

export type ReviewRenderMode = "coming-soon" | "premium" | "modules" | "legacy";

export type ReviewRenderabilityInput = {
  content?: string | null;
  structure?: ReviewModuleStructure | null;
  locked?: boolean;
};

/** True solo se la structure è presente e contiene almeno una sezione. */
export function hasUsableReviewStructure(
  structure: ReviewModuleStructure | null | undefined
): boolean {
  return !!structure && Array.isArray(structure.sections) && structure.sections.length > 0;
}

/** True solo se il content è una stringa con testo renderizzabile. */
export function hasReviewContent(content: string | null | undefined): boolean {
  return typeof content === "string" && content.trim().length > 0;
}

export function resolveReviewRenderMode(
  review: ReviewRenderabilityInput | null | undefined
): ReviewRenderMode {
  if (!review) return "coming-soon";

  const usableStructure = hasUsableReviewStructure(review.structure);
  if (!hasReviewContent(review.content) && !usableStructure) return "coming-soon";

  // Il gate del paywall ha precedenza sulla struttura: una review locked non
  // deve mai finire in ReviewModuleShell, nemmeno se il backend manda l'outline.
  if (review.locked) return "premium";

  if (usableStructure) return "modules";
  return "legacy";
}
