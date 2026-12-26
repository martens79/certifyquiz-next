// src/features/paths/availability.ts
// Availability is derived from live data, never declared in a definition.

import { RESOURCE_KEYS, type Availability, type ResourceKey, type ResourcesInput } from "./types";

const STUDY_KEYS: ResourceKey[] = ["reviews", "guide", "maps", "labs"];

export function deriveAvailability(resources: ResourcesInput | null | undefined): Availability {
  // A failed request is "unknown": it must never read as "nothing available".
  if (!resources) return { state: "unknown", present: [] };

  const hasQuestions = resources.quiz.questionCount > 0;
  const flags: Record<ResourceKey, boolean> = {
    quiz: hasQuestions,
    mock: hasQuestions,
    reviews: resources.reviews.count > 0,
    guide: resources.guide.available,
    maps: resources.maps.available,
    labs: (resources.labs?.count ?? 0) > 0,
  };
  const present = RESOURCE_KEYS.filter((key) => flags[key]);

  if (!hasQuestions) return { state: "no-language", present };
  if (present.length === RESOURCE_KEYS.length) return { state: "complete", present };
  if (STUDY_KEYS.some((key) => flags[key])) return { state: "available", present };
  return { state: "quiz-only", present };
}
