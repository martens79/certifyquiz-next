// src/features/paths/model.ts
// PathDefinition + live data -> serializable view model for one language.

import {
  certPath,
  guidePath,
  interactiveLabsJobTrackPath,
  interactiveLabsPath,
  mapsPath,
  reviewsCertPath,
  type Locale,
} from "@/lib/paths";
import { deriveAvailability } from "./availability";
import type { PathUiCopy } from "./ui-copy";
import {
  RESOURCE_KEYS,
  type Availability,
  type MapCopy,
  type MapModel,
  type NodeModel,
  type PathDefinition,
  type PathLiveInput,
  type PathNodeDefinition,
  type ResourceKey,
  type ResourceModel,
  type ResourcesInput,
} from "./types";

/** Text that comes from the published page of the path, not from the engine. */
export type PathEditorialInput = {
  mapLabel: string;
  levelLabels: readonly string[];
  levelGoals: readonly (string | undefined)[];
  entryLabels: Readonly<Record<string, string>>;
  practiceCta: string;
  certCta: string;
  studyPath: { title: string; intro: string; badge: string; cta: string };
};

const fill = (template: string, value: string | number) =>
  template.replace(/\{(n|name)\}/, String(value));

const quizHref = (lang: Locale, slug: string) => `/${lang}/quiz/${slug}`;

function statusLabel(ui: PathUiCopy, availability: Availability): string {
  switch (availability.state) {
    case "complete":
      return ui.status.complete;
    case "available":
      return fill(ui.status.partialTemplate, availability.present.length);
    case "quiz-only":
      return ui.status.quizOnly;
    case "no-language":
      return ui.status.noLanguage;
    default:
      return ui.status.unknown;
  }
}

function resourceModels(
  ui: PathUiCopy,
  lang: Locale,
  slug: string,
  data: ResourcesInput | null,
  availability: Availability
): ResourceModel[] {
  if (!data) return [];
  const count = (template: string, n: number | null | undefined) =>
    n && n > 0 ? fill(template, n.toLocaleString(lang)) : null;

  const href: Record<ResourceKey, string | null> = {
    quiz: quizHref(lang, slug),
    mock: `${quizHref(lang, slug)}/mock-exam`,
    reviews: reviewsCertPath(lang, slug),
    guide: data.guide.slug ? guidePath(lang, data.guide.slug) : null,
    maps: mapsPath(lang),
    labs: `${interactiveLabsPath(lang)}?certification=${encodeURIComponent(slug)}`,
  };
  const meta: Record<ResourceKey, string | null> = {
    quiz: count(ui.questionsTemplate, data.quiz.questionCount),
    mock: null,
    reviews: count(ui.topicsReviewsTemplate, data.reviews.count),
    guide: null,
    maps: count(ui.mapsCountTemplate, data.maps.mapCount),
    labs: count(ui.labsTemplate, data.labs?.count),
  };
  const access: Record<ResourceKey, string | null> = {
    quiz: ui.access.quiz,
    mock: null,
    reviews: null,
    guide: ui.access.preview,
    maps: ui.access.preview,
    labs: null,
  };

  return RESOURCE_KEYS.map((key) => {
    const present = availability.present.includes(key);
    return {
      key,
      present,
      label: ui.resourceNames[key],
      meta: present ? meta[key] : null,
      access: present ? access[key] : null,
      href: present ? href[key] : null,
    };
  });
}

function relationFor(
  ui: PathUiCopy,
  definition: PathDefinition,
  node: PathNodeDefinition,
  nameOf: (id: string) => string
): string | null {
  const pair = definition.alternatives.find((p) => p.includes(node.id));
  if (pair) return fill(ui.alternativeToTemplate, nameOf(pair[0] === node.id ? pair[1] : pair[0]));
  if (node.kind === "study-path") return fill(ui.toolForTemplate, nameOf("ccna"));
  if (node.kind === "job-track") {
    const linked = definition.edges
      .filter((e) => e.kind === "tool" && (e.from === node.id || e.to === node.id))
      .map((e) => nameOf(e.from === node.id ? e.to : e.from));
    return linked.length ? fill(ui.toolForTemplate, linked.join(" + ")) : null;
  }
  return null;
}

export function buildMapModel(
  definition: PathDefinition,
  lang: Locale,
  ui: PathUiCopy,
  editorial: PathEditorialInput,
  live: PathLiveInput
): MapModel {
  const nameOf = (id: string) => {
    const node = definition.nodes.find((n) => n.id === id);
    if (!node) return id;
    if (node.kind === "certification" || node.kind === "exit") return node.name;
    return node.kind === "study-path" ? editorial.studyPath.title : node.fallbackName;
  };

  const nodes: NodeModel[] = definition.nodes.map((node) => {
    const base: NodeModel = {
      id: node.id,
      kind: node.kind,
      level: node.level,
      column: node.column,
      tone: node.tone,
      icon: node.icon,
      code: node.code,
      name: nameOf(node.id),
      badge: null,
      availability: null,
      statusLabel: null,
      description: null,
      relation: relationFor(ui, definition, node, nameOf),
      resources: [],
      links: [],
      href: null,
      levelAnchor: node.kind === "certification" ? `level-${node.level}` : null,
    };

    if (node.kind === "certification") {
      const data = live.resources[node.certSlug] ?? null;
      const availability = deriveAvailability(data);
      const canPractise = availability.state !== "no-language";
      return {
        ...base,
        availability,
        statusLabel: statusLabel(ui, availability),
        description: editorial.levelGoals[node.level] ?? null,
        resources: resourceModels(ui, lang, node.certSlug, data, availability),
        links: [
          ...(canPractise
            ? [{ label: editorial.practiceCta, href: quizHref(lang, node.certSlug), primary: true }]
            : []),
          { label: editorial.certCta, href: certPath(lang, node.certSlug), primary: !canPractise },
        ],
      };
    }

    if (node.kind === "study-path") {
      return {
        ...base,
        badge: editorial.studyPath.badge,
        statusLabel: ui.access.account,
        description: editorial.studyPath.intro,
        links: [{ label: editorial.studyPath.cta, href: `/${lang}/study-path/${node.certSlug}`, primary: true }],
      };
    }

    if (node.kind === "job-track") {
      const track = live.jobTracks[node.trackSlug] ?? { state: "unknown" as const };
      const href = interactiveLabsJobTrackPath(lang, node.trackSlug);
      if (track.state === "ok") {
        const labs = fill(ui.labsTemplate, track.labCount);
        return {
          ...base,
          name: track.title,
          badge: labs,
          statusLabel: labs,
          description: track.description,
          links: [{ label: ui.openJobTrack, href, primary: true }],
        };
      }
      return {
        ...base,
        statusLabel: track.state === "missing" ? ui.unavailable : ui.status.unknown,
        // A missing track has no page to link; an unknown one still does.
        links: track.state === "missing" ? [] : [{ label: ui.openJobTrack, href, primary: true }],
      };
    }

    return { ...base, href: node.hrefByLang[lang] };
  });

  // Only what the client map shows travels to the browser.
  const copy: MapCopy = {
    mapLabel: editorial.mapLabel,
    startQuestion: ui.startQuestion,
    selectHint: ui.selectHint,
    close: ui.close,
    or: ui.or,
    resourcesTitle: ui.resourcesTitle,
    unavailable: ui.unavailable,
    moreAboutLevel: ui.moreAboutLevel,
    resourceCountTemplate: ui.resourceCountTemplate,
    legendTitle: ui.legendTitle,
    legendSuggested: ui.legendSuggested,
    legendTool: ui.legendTool,
    legendExit: ui.legendExit,
    orderNote: ui.orderNote,
    resourceNames: ui.resourceNames,
  };

  return {
    levels: definition.levels.map((l) => ({ ...l, label: editorial.levelLabels[l.level] ?? "" })),
    nodes,
    edges: definition.edges,
    alternatives: definition.alternatives,
    entryPoints: definition.entryPoints.map((e) => ({ ...e, label: editorial.entryLabels[e.id] ?? e.id })),
    copy,
  };
}
