// src/features/paths/networking-model.ts
// Binds the Networking definition to the copy already published on the page.

import { CONTENT, PATH_SUMMARY } from "@/components/roadmaps/NetworkingRoadmapPage";
import { studyCopy } from "@/lib/ccna-study-path";
import type { Locale } from "@/lib/paths";
import {
  NETWORKING_ENTRY_LABELS,
  NETWORKING_LEVEL_LABELS,
  NETWORKING_PATH,
} from "./definitions/networking";
import { buildMapModel } from "./model";
import type { PathLiveInput } from "./types";
import { PATH_UI } from "./ui-copy";

/** The Study Path diagnostic is fixed at 30 questions. */
const STUDY_PATH_QUESTIONS = "30";

export function buildNetworkingModel(lang: Locale, live: PathLiveInput) {
  const content = CONTENT[lang];
  const ui = PATH_UI[lang];
  const study = studyCopy[lang];

  return buildMapModel(
    NETWORKING_PATH,
    lang,
    ui,
    {
      mapLabel: PATH_SUMMARY[lang].label,
      levelLabels: NETWORKING_LEVEL_LABELS[lang],
      levelGoals: content.levels.map((level) => level.goal),
      entryLabels: NETWORKING_ENTRY_LABELS[lang],
      practiceCta: content.practiceCta,
      certCta: content.certCta,
      studyPath: {
        title: study.eyebrow,
        intro: study.intro,
        badge: ui.questionsTemplate.replace("{n}", STUDY_PATH_QUESTIONS),
        cta: study.start,
      },
    },
    live
  );
}
